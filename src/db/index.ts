import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite, type PgliteDatabase } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { BOOTSTRAP_SQL } from "@/db/bootstrap-sql";
import * as schema from "@/db/schema";

export type AppDb = PgliteDatabase<typeof schema>;

interface DbState {
  db: AppDb;
  driver: "postgres" | "pglite";
  readyPromise: Promise<void>;
}

const globalForDb = globalThis as unknown as {
  __agencyHqDb?: DbState;
};

function resolveDatabaseUrl(): string | undefined {
  return (
    process.env.DATABASE_URL?.trim() ||
    process.env.AGENCY_HQ_POSTGRES_URL?.trim() ||
    process.env.AGENCY_HQ_POSTGRES_PRISMA_URL?.trim() ||
    process.env.AGENCY_HQ_POSTGRES_URL_NON_POOLING?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.POSTGRES_URL_NON_POOLING?.trim() ||
    undefined
  );
}

async function createDbState(): Promise<DbState> {
  const databaseUrl = resolveDatabaseUrl();

  if (databaseUrl) {
    const client = postgres(databaseUrl, {
      max: 10,
      prepare: false,
    });
    const pgDb: PostgresJsDatabase<typeof schema> = drizzlePostgres(client, { schema });
    const readyPromise = (async () => {
      if (process.env.HQ_AUTO_BOOTSTRAP !== "false") {
        await client.unsafe(BOOTSTRAP_SQL);
      }
      if (process.env.HQ_AUTO_SEED !== "false") {
        const { ensureInitialSeed } = await import("@/db/seed-data");
        await ensureInitialSeed(pgDb as unknown as AppDb);
      }
    })();

    return {
      db: pgDb as unknown as AppDb,
      driver: "postgres",
      readyPromise,
    };
  }

  const useMemory = process.env.HQ_DB_MEMORY === "1";
  let pglite: PGlite;
  if (useMemory) {
    pglite = new PGlite();
  } else {
    const dataDir = path.resolve(process.cwd(), ".hq-data/pglite");
    fs.mkdirSync(dataDir, { recursive: true });
    pglite = new PGlite(dataDir);
  }

  const localDb = drizzlePglite(pglite, { schema });
  const readyPromise = (async () => {
    await pglite.exec(BOOTSTRAP_SQL);
    if (process.env.HQ_AUTO_SEED !== "false") {
      const { ensureInitialSeed } = await import("@/db/seed-data");
      await ensureInitialSeed(localDb);
    }
  })();

  return {
    db: localDb,
    driver: "pglite",
    readyPromise,
  };
}

let initPromise: Promise<DbState> | null = null;

export async function getDb(): Promise<AppDb> {
  if (globalForDb.__agencyHqDb) {
    await globalForDb.__agencyHqDb.readyPromise;
    return globalForDb.__agencyHqDb.db;
  }
  if (!initPromise) {
    initPromise = createDbState().then((state) => {
      globalForDb.__agencyHqDb = state;
      return state;
    });
  }
  const state = await initPromise;
  await state.readyPromise;
  return state.db;
}

export function getDbDriver(): "postgres" | "pglite" {
  return resolveDatabaseUrl() ? "postgres" : "pglite";
}

export async function resetDbForTests(): Promise<void> {
  globalForDb.__agencyHqDb = undefined;
  initPromise = null;
}

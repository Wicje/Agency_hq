import { getDb } from "@/db";
import { ensureInitialSeed } from "@/db/seed-data";

async function main() {
  const db = await getDb();
  await ensureInitialSeed(db);
  console.log("Agency HQ database seeded successfully.");
  process.exit(0);
}

main().catch((error) => {
  console.error("Failed to seed database:", error);
  process.exit(1);
});

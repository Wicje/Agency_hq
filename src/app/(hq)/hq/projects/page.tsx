import { desc, eq, inArray } from "drizzle-orm";
import { NewProjectButton } from "@/components/new-project-modal";
import { ProjectsTableClient, type ProjectTableRow } from "@/components/projects-table-client";
import { getDb } from "@/db";
import { projectMembers, projects } from "@/db/schema";
import { requireHqAccess } from "@/lib/auth";
import { PROJECT_STATUSES } from "@/lib/domain";
import { formatDate, formatRelativeDays } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HqProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; status?: string }>;
}) {
  const currentUser = await requireHqAccess();
  const params = await searchParams;
  const typeFilter = params.type === "client" || params.type === "internal" ? params.type : "all";
  const statusFilter =
    params.status && (PROJECT_STATUSES as readonly string[]).includes(params.status)
      ? params.status
      : "all";

  const db = await getDb();
  let rows = await db.select().from(projects).orderBy(desc(projects.updatedAt));

  if (currentUser.globalRole !== "admin") {
    const memberships = await db
      .select({ projectId: projectMembers.projectId })
      .from(projectMembers)
      .where(eq(projectMembers.userId, currentUser.id));
    const allowedIds = memberships.map((m) => m.projectId);
    rows =
      allowedIds.length > 0
        ? await db
            .select()
            .from(projects)
            .where(inArray(projects.id, allowedIds))
            .orderBy(desc(projects.updatedAt))
        : [];
  }

  const tableRows: ProjectTableRow[] = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    type: row.type,
    status: row.status,
    clientName: row.clientName,
    clientCompany: row.clientCompany,
    clientEmail: row.clientEmail,
    targetLaunchLabel: row.targetLaunchDate
      ? formatRelativeDays(row.targetLaunchDate)
      : formatDate(row.updatedAt),
    updatedLabel: formatDate(row.updatedAt),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[12px] font-medium text-[var(--hq-text-muted)]">Workspace</p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-[var(--hq-text)]">
            Projects
          </h1>
        </div>
        <NewProjectButton />
      </div>

      <ProjectsTableClient
        rows={tableRows}
        initialType={typeFilter}
        initialStatus={statusFilter}
      />
    </div>
  );
}

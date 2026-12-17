import { desc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { NewProjectButton } from "@/components/new-project-modal";
import { ProjectStatusBadge, ProjectTypePill } from "@/components/ui";
import { getDb } from "@/db";
import { projectMembers, projects } from "@/db/schema";
import { requireHqAccess } from "@/lib/auth";
import { PROJECT_STATUSES, STATUS_META } from "@/lib/domain";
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

  const filtered = rows.filter((row) => {
    if (typeFilter !== "all" && row.type !== typeFilter) return false;
    if (statusFilter !== "all" && row.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--hq-text-muted)]">
            Workspace
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-[var(--hq-text)]">
            Projects
          </h1>
        </div>
        <NewProjectButton />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-3">
        <div className="flex items-center gap-1">
          {[
            { key: "all", label: "All Projects" },
            { key: "client", label: "Client Builds" },
            { key: "internal", label: "Internal Labs" },
          ].map((item) => (
            <Link
              key={item.key}
              href={`/hq/projects?type=${item.key}${statusFilter !== "all" ? `&status=${statusFilter}` : ""}`}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                typeFilter === item.key
                  ? "bg-[var(--hq-cta-bg)] text-[var(--hq-cta-text)]"
                  : "text-[var(--hq-text-secondary)] hover:bg-[var(--hq-pill-active)] hover:text-[var(--hq-text)]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <Link
            href={`/hq/projects?type=${typeFilter}`}
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
              statusFilter === "all"
                ? "bg-[var(--hq-pill-active)] text-[var(--hq-text)]"
                : "text-[var(--hq-text-muted)] hover:bg-[var(--hq-pill-active)]/60"
            }`}
          >
            Any stage
          </Link>
          {PROJECT_STATUSES.filter((s) => s !== "archived").map((status) => (
            <Link
              key={status}
              href={`/hq/projects?type=${typeFilter}&status=${status}`}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                statusFilter === status
                  ? "bg-[var(--hq-cta-bg)] text-[var(--hq-cta-text)]"
                  : "text-[var(--hq-text-muted)] hover:bg-[var(--hq-pill-active)]/60"
              }`}
            >
              {STATUS_META[status].label}
            </Link>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--hq-border)] bg-[var(--hq-well)] font-mono text-[11px] uppercase tracking-wider text-[var(--hq-text-muted)]">
                <th className="px-5 py-3 font-medium">Project</th>
                <th className="px-5 py-3 font-medium">Client / Owner</th>
                <th className="px-5 py-3 font-medium">Stage</th>
                <th className="px-5 py-3 font-medium">Last Checkpoint</th>
                <th className="px-5 py-3 font-medium">Target</th>
                <th className="px-5 py-3 font-medium text-right">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hq-border-subtle)]">
              {filtered.map((project) => (
                <tr key={project.id} className="transition hover:bg-[var(--hq-surface-hover)]">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/hq/projects/${project.id}`}
                        className="font-semibold text-[var(--hq-text)] hover:underline"
                      >
                        {project.name}
                      </Link>
                      <ProjectTypePill type={project.type} />
                    </div>
                    {project.summary ? (
                      <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-[var(--hq-text-muted)]">
                        {project.summary}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[var(--hq-text-secondary)]">
                    {project.type === "client" ? (
                      <div>
                        <p className="font-medium text-[var(--hq-text)]">
                          {project.clientName || "—"}
                        </p>
                        <p className="text-[var(--hq-text-muted)]">
                          {project.clientCompany || project.clientEmail}
                        </p>
                      </div>
                    ) : (
                      <span className="font-mono text-[var(--hq-text-muted)]">Studio Internal</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <ProjectStatusBadge status={project.status} />
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[var(--hq-text-secondary)]">
                    {formatRelativeDays(project.lastCheckpointAt)}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-[var(--hq-text-muted)]">
                    {formatDate(project.targetLaunchDate)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/hq/projects/${project.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--hq-border)] px-2.5 py-1 text-xs font-medium text-[var(--hq-text)] transition hover:border-[var(--hq-text-muted)]"
                    >
                      Open
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-xs text-[var(--hq-text-muted)]"
                  >
                    No projects match those filters yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import { getDb } from "@/db";
import { activityEvents, projects, proposals } from "@/db/schema";
import { requireHqAccess } from "@/lib/auth";
import { STATUS_META, type ProjectStatus } from "@/lib/domain";
import { listCalendarEvents } from "@/lib/integrations/calendar";
import { formatDate, formatRelativeDays } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PHASE_SEGMENTS: ProjectStatus[] = [
  "lead",
  "proposal",
  "onboarding",
  "active",
  "delivery",
  "completed",
];

function getPhaseProgress(status: ProjectStatus): number {
  if (status === "offboarding") return 5;
  const idx = PHASE_SEGMENTS.indexOf(status);
  return idx === -1 ? 1 : idx + 1;
}

const BADGE_BG = [
  "bg-emerald-600/20 text-emerald-400 border-emerald-500/30",
  "bg-blue-600/20 text-blue-400 border-blue-500/30",
  "bg-violet-600/20 text-violet-400 border-violet-500/30",
  "bg-orange-600/20 text-orange-400 border-orange-500/30",
];

export default async function HqCommandCenterPage() {
  const user = await requireHqAccess();
  const db = await getDb();

  const [allProjects, pendingProposals, recentEvents, upcomingEvents] = await Promise.all([
    db.select().from(projects).orderBy(desc(projects.updatedAt)),
    db
      .select({
        proposal: proposals,
        project: projects,
      })
      .from(proposals)
      .innerJoin(projects, eq(proposals.projectId, projects.id))
      .where(eq(proposals.status, "internal_review"))
      .orderBy(desc(proposals.createdAt)),
    db
      .select({
        event: activityEvents,
        project: projects,
      })
      .from(activityEvents)
      .innerJoin(projects, eq(activityEvents.projectId, projects.id))
      .orderBy(desc(activityEvents.occurredAt))
      .limit(6),
    listCalendarEvents(user.id, 7),
  ]);

  const todayFormatted = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  const activeClientProjects = allProjects.filter(
    (p) => p.type === "client" && p.status !== "archived",
  );
  const internalProjects = allProjects.filter(
    (p) => p.type === "internal" && p.status !== "archived",
  );

  const now = Date.now();
  const staleClients = activeClientProjects.filter((p) => {
    if (!["onboarding", "active", "delivery", "offboarding"].includes(p.status)) return false;
    const thresholdMs = (p.staleAfterDays || 4) * 24 * 60 * 60 * 1000;
    const ref = p.lastCheckpointAt ? p.lastCheckpointAt.getTime() : p.createdAt.getTime();
    return now - ref >= thresholdMs;
  });

  return (
    <div className="space-y-8">
      {/* Greeting Header (@leobenzoni Post 1 signature) */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[var(--hq-text-muted)]">{todayFormatted}</p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-[var(--hq-text)]">
            Welcome to your HQ, {user.name.split(" ")[0]}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/hq/search"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--hq-border)] bg-[var(--hq-surface)] px-3 py-1.5 text-xs font-medium text-[var(--hq-text)] transition hover:bg-[var(--hq-surface-hover)]"
          >
            <Search className="h-3.5 w-3.5 text-[var(--hq-text-muted)]" />
            Start Session
          </Link>
          <Link
            href="/hq/projects"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--hq-cta-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--hq-cta-text)] transition hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            New client
          </Link>
        </div>
      </div>

      {/* Upcoming Schedule Strip */}
      <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[var(--hq-text-secondary)]" />
            <h2 className="text-xs font-semibold text-[var(--hq-text)]">Upcoming Schedule</h2>
          </div>
          <Link
            href="/hq/calendar"
            className="text-xs font-medium text-[var(--hq-text-secondary)] hover:text-[var(--hq-text)]"
          >
            Open Calendar →
          </Link>
        </div>

        {upcomingEvents.length > 0 ? (
          <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {upcomingEvents.slice(0, 3).map((evt) => (
              <Link
                key={evt.id}
                href="/hq/calendar"
                className="rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] p-3 transition hover:border-[var(--hq-text-muted)]"
              >
                <p className="truncate text-xs font-semibold text-[var(--hq-text)]">{evt.title}</p>
                <p className="mt-1 font-mono text-[10px] text-[var(--hq-text-muted)]">
                  {new Intl.DateTimeFormat("en-US", {
                    weekday: "short",
                    hour: "numeric",
                    minute: "2-digit",
                  }).format(new Date(evt.startAt))}
                  {evt.location ? ` · ${evt.location}` : ""}
                </p>
                {evt.matchedProject ? (
                  <span className="mt-2 inline-block rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-400">
                    {evt.matchedProject.name}
                  </span>
                ) : null}
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-2.5 text-xs text-[var(--hq-text-muted)]">
            No upcoming meetings — schedule blocks or client calls in Calendar.
          </p>
        )}
      </section>

      {/* Everyone on One Page — Segmented Phase Bars (@leobenzoni Post 1 Card 3) */}
      <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--hq-border-subtle)]">
          <div>
            <h2 className="text-sm font-semibold text-[var(--hq-text)]">
              Client Projects — Everyone on One Page
            </h2>
            <p className="mt-0.5 text-xs text-[var(--hq-text-muted)]">
              Live phase progress from first inquiry to completed handover.
            </p>
          </div>
          <Link
            href="/hq/projects?type=client"
            className="text-xs font-medium text-[var(--hq-text-secondary)] hover:text-[var(--hq-text)]"
          >
            View all →
          </Link>
        </div>

        <div className="mt-4 space-y-3">
          {activeClientProjects.map((project, idx) => {
            const filled = getPhaseProgress(project.status);
            const isStale = staleClients.some((s) => s.id === project.id);
            const monogram = (project.clientCompany || project.name).slice(0, 1).toUpperCase();
            return (
              <Link
                key={project.id}
                href={`/hq/projects/${project.id}`}
                className="group flex flex-col gap-3 rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-canvas)] p-3.5 transition hover:border-[var(--hq-text-muted)] sm:flex-row sm:items-center"
              >
                <div className="flex min-w-[200px] items-center gap-2.5">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-[11px] font-semibold ${
                      BADGE_BG[idx % BADGE_BG.length]
                    }`}
                  >
                    {monogram}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--hq-text)]">
                      {project.name}
                    </p>
                    <p className="truncate text-[11px] text-[var(--hq-text-muted)]">
                      {project.clientCompany || project.clientName || "Client"}
                    </p>
                  </div>
                </div>

                {/* 6-Segment Phase Progress Bar */}
                <div className="grid flex-1 grid-cols-6 gap-1">
                  {PHASE_SEGMENTS.map((seg, segIdx) => (
                    <div
                      key={seg}
                      className={`h-1.5 rounded-full ${
                        segIdx < filled
                          ? isStale
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                          : "bg-[var(--hq-border)]"
                      }`}
                    />
                  ))}
                </div>

                <div className="flex shrink-0 items-center justify-between gap-3 sm:min-w-[155px] sm:justify-end">
                  {isStale ? (
                    <span className="font-mono text-[11px] font-medium text-rose-500">
                      {formatRelativeDays(project.lastCheckpointAt)}
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-[var(--hq-text-muted)]">
                      {STATUS_META[project.status].label}
                    </span>
                  )}
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--hq-text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--hq-text)]" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3-Column Structured Board (@leobenzoni Post 2 Kanban Card Anatomy) */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Column 1: Needs Attention (Amber/Crimson bar) */}
        <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-well)] p-3.5">
          <div className="mb-3 flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-[3px] rounded-full bg-amber-500" />
              <h3 className="text-xs font-semibold text-[var(--hq-text)]">Needs Attention</h3>
              <span className="font-mono text-[11px] text-[var(--hq-text-muted)]">
                {pendingProposals.length + staleClients.length}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {pendingProposals.map(({ proposal, project }) => (
              <Link
                key={proposal.id}
                href={`/hq/projects/${project.id}?tab=proposal`}
                className="block rounded-lg border border-[var(--hq-border)] bg-[var(--hq-surface)] transition hover:border-[var(--hq-text-muted)]"
              >
                <div className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-[var(--hq-text)]">
                      Approve proposal: {project.name}
                    </p>
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[11px]">
                    <span className="truncate text-[var(--hq-text-secondary)]">
                      {project.clientName || "New Lead"}
                    </span>
                    <span className="font-medium text-amber-500">{proposal.priceDisplay}</span>
                  </div>
                </div>
                <div className="border-t border-[var(--hq-border-subtle)] px-3 py-1.5 font-mono text-[10px] text-[var(--hq-text-muted)]">
                  Created {formatDate(proposal.createdAt)}
                </div>
              </Link>
            ))}

            {staleClients.map((project) => (
              <Link
                key={project.id}
                href={`/hq/projects/${project.id}`}
                className="block rounded-lg border border-[var(--hq-border)] bg-[var(--hq-surface)] transition hover:border-[var(--hq-text-muted)]"
              >
                <div className="p-3">
                  <p className="text-xs font-medium text-[var(--hq-text)]">
                    Publish client checkpoint
                  </p>
                  <div className="mt-2.5 flex items-center justify-between text-[11px]">
                    <span className="truncate text-[var(--hq-text-secondary)]">{project.name}</span>
                    <span className="inline-flex items-center gap-1 font-medium text-rose-500">
                      <CalendarClock className="h-3 w-3" />
                      {formatRelativeDays(project.lastCheckpointAt)}
                    </span>
                  </div>
                </div>
                <div className="border-t border-[var(--hq-border-subtle)] px-3 py-1.5 font-mono text-[10px] text-[var(--hq-text-muted)]">
                  Cadence: every {project.staleAfterDays}d
                </div>
              </Link>
            ))}

            {pendingProposals.length === 0 && staleClients.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--hq-border)] p-5 text-center text-xs text-[var(--hq-text-muted)]">
                <CheckCircle2 className="mx-auto mb-1.5 h-4 w-4 text-emerald-500" />
                Every client is in the loop.
              </div>
            ) : null}
          </div>
        </section>

        {/* Column 2: Internal Lab / Personal OS (Blue bar) */}
        <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-well)] p-3.5">
          <div className="mb-3 flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-[3px] rounded-full bg-blue-500" />
              <h3 className="text-xs font-semibold text-[var(--hq-text)]">Internal Lab Builds</h3>
              <span className="font-mono text-[11px] text-[var(--hq-text-muted)]">
                {internalProjects.length}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {internalProjects.map((project) => (
              <Link
                key={project.id}
                href={`/hq/projects/${project.id}`}
                className="block rounded-lg border border-[var(--hq-border)] bg-[var(--hq-surface)] transition hover:border-[var(--hq-text-muted)]"
              >
                <div className="p-3">
                  <p className="text-xs font-medium text-[var(--hq-text)]">{project.name}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] text-[var(--hq-text-secondary)]">
                    {project.summary || "Personal studio build"}
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-[var(--hq-border-subtle)] px-3 py-1.5 font-mono text-[10px] text-[var(--hq-text-muted)]">
                  <span>{STATUS_META[project.status].label}</span>
                  <span>Updated {formatDate(project.updatedAt)}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Column 3: Recent Activity Feed (Emerald bar) */}
        <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-well)] p-3.5">
          <div className="mb-3 flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-[3px] rounded-full bg-emerald-500" />
              <h3 className="text-xs font-semibold text-[var(--hq-text)]">Live Feed</h3>
              <span className="font-mono text-[11px] text-[var(--hq-text-muted)]">
                {recentEvents.length}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {recentEvents.map(({ event, project }) => (
              <Link
                key={event.id}
                href={`/hq/projects/${project.id}`}
                className="block rounded-lg border border-[var(--hq-border)] bg-[var(--hq-surface)] transition hover:border-[var(--hq-text-muted)]"
              >
                <div className="p-3">
                  <p className="text-xs font-medium text-[var(--hq-text)]">{event.title}</p>
                  <p className="mt-1.5 text-[11px] text-[var(--hq-text-secondary)]">
                    {project.name}
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-[var(--hq-border-subtle)] px-3 py-1.5 font-mono text-[10px] text-[var(--hq-text-muted)]">
                  <span>{event.source.toUpperCase()}</span>
                  <span>{formatRelativeDays(event.occurredAt)}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

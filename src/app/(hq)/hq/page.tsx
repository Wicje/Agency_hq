import { desc, eq } from "drizzle-orm";
import {
  HqHomeClient,
  type HomeClientRow,
  type HomeTaskCard,
} from "@/components/hq-home-client";
import { getDb } from "@/db";
import { projects, proposals } from "@/db/schema";
import { requireHqAccess } from "@/lib/auth";
import type { ProjectStatus } from "@/lib/domain";
import { listCalendarEvents } from "@/lib/integrations/calendar";
import { formatDate, formatRelativeDays } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PHASE_ORDER: ProjectStatus[] = [
  "lead",
  "proposal",
  "onboarding",
  "active",
  "delivery",
  "completed",
];

function getFilledSegments(status: ProjectStatus): number {
  if (status === "offboarding") return 5;
  const idx = PHASE_ORDER.indexOf(status);
  return idx === -1 ? 1 : idx + 1;
}

export default async function HqCommandCenterPage() {
  const user = await requireHqAccess();
  const db = await getDb();

  const [allProjects, pendingProposals, upcomingEvents] = await Promise.all([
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
    listCalendarEvents(user.id, 14),
  ]);

  const todayLabel = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  const initial = user.name.slice(0, 1).toUpperCase();
  const now = Date.now();

  const clientProjects = allProjects.filter(
    (p) => p.type === "client" && p.status !== "archived",
  );

  const clientRows: HomeClientRow[] = clientProjects.map((p) => {
    const isActive = ["onboarding", "active", "delivery", "offboarding"].includes(p.status);
    const ref = p.lastCheckpointAt ? p.lastCheckpointAt.getTime() : p.createdAt.getTime();
    const diffDays = Math.floor((now - ref) / (1000 * 60 * 60 * 24));
    const isStale = isActive && diffDays >= (p.staleAfterDays || 4);

    return {
      id: p.id,
      name: p.name,
      company: p.clientCompany,
      status: p.status,
      filledSegments: getFilledSegments(p.status),
      isStale,
      lastUpdateLabel: diffDays > 0 ? `${diffDays}d overdue` : formatRelativeDays(p.lastCheckpointAt),
    };
  });

  // Column 1: To do (Proposals awaiting review + overdue client checkpoints)
  const attentionCards: HomeTaskCard[] = [
    ...pendingProposals.map(({ proposal, project }) => ({
      id: proposal.id,
      title: `Approve & send proposal`,
      clientLabel: project.clientCompany || project.name,
      clientSeed: project.clientCompany || project.name,
      href: `/hq/projects/${project.id}?tab=proposal`,
      dueLabel: "Needs review",
      dueTone: "today" as const,
      createdLabel: `Created  ${formatDate(proposal.createdAt)}`,
      assigneeInitial: initial,
    })),
    ...clientRows
      .filter((r) => r.isStale)
      .map((r) => ({
        id: `stale-${r.id}`,
        title: `Publish client checkpoint`,
        clientLabel: r.company || r.name,
        clientSeed: r.company || r.name,
        href: `/hq/projects/${r.id}`,
        dueLabel: r.lastUpdateLabel,
        dueTone: "overdue" as const,
        createdLabel: `Project  ${r.name}`,
        assigneeInitial: initial,
      })),
  ];

  // Column 2: Doing (Active client + internal builds)
  const activeCards: HomeTaskCard[] = allProjects
    .filter((p) => ["onboarding", "active", "delivery", "offboarding"].includes(p.status))
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      title: p.name,
      clientLabel: p.type === "internal" ? "Studio Internal" : p.clientCompany || p.clientName || "Client",
      clientSeed: p.clientCompany || p.name,
      href: `/hq/projects/${p.id}`,
      dueLabel: p.targetLaunchDate ? formatDate(p.targetLaunchDate) : "Active",
      dueTone: "normal" as const,
      createdLabel: `Updated  ${formatDate(p.updatedAt)}`,
      assigneeInitial: initial,
    }));

  // Column 3: Schedule (Upcoming meetings with Google Meet / Calendar logos)
  const scheduleCards: HomeTaskCard[] = upcomingEvents.slice(0, 5).map((evt) => {
    const start = new Date(evt.startAt);
    const isToday = start.toDateString() === new Date().toDateString();
    const timeStr = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }).format(start);
    const isMeet = Boolean(evt.location?.toLowerCase().includes("meet"));

    return {
      id: evt.id,
      title: evt.title,
      clientLabel: evt.matchedProject?.name || evt.location || "Calendar",
      clientSeed: evt.matchedProject?.name || "__calendar__",
      href: "/hq/calendar",
      dueLabel: isToday ? `Today ${timeStr}` : `${formatDate(start)}`,
      dueTone: isToday ? "today" : "normal",
      createdLabel: evt.attendees.length > 0 ? `With  ${evt.attendees[0]}` : "Focus block",
      assigneeInitial: initial,
      isMeet,
    };
  });

  return (
    <HqHomeClient
      firstName={user.name.split(" ")[0]}
      todayLabel={todayLabel}
      clientRows={clientRows}
      attentionCards={attentionCards}
      activeCards={activeCards}
      scheduleCards={scheduleCards}
    />
  );
}

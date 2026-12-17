import { desc } from "drizzle-orm";
import { HqSearchSession, type SearchableItem } from "@/components/hq-search-session";
import { getDb } from "@/db";
import { emailLogs, leads, projectIntegrations, projects, proposals } from "@/db/schema";
import { requireHqAccess } from "@/lib/auth";
import { getGoogleConnectionStatus } from "@/lib/integrations/google";
import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export default async function HqSearchPage() {
  const user = await requireHqAccess();
  const db = await getDb();

  const [allProjects, allLeads, allProposals, recentEmails, googleStatus, allIntegrations] =
    await Promise.all([
      db.select().from(projects).orderBy(desc(projects.updatedAt)),
      db.select().from(leads).orderBy(desc(leads.createdAt)).limit(30),
      db.select().from(proposals).orderBy(desc(proposals.updatedAt)).limit(30),
      db.select().from(emailLogs).orderBy(desc(emailLogs.createdAt)).limit(25),
      getGoogleConnectionStatus(user.id),
      db.select().from(projectIntegrations),
    ]);

  const connectedSummary = {
    github: allIntegrations.some((i) => Boolean(i.githubRepoFullName)),
    vercel: allIntegrations.some((i) => Boolean(i.vercelProjectId)),
    figma: allIntegrations.some((i) => Boolean(i.figmaUrl)),
    notion: allIntegrations.some(
      (i) => Array.isArray(i.notionPageLinksJson) && i.notionPageLinksJson.length > 0,
    ),
    supabase: Boolean(process.env.AGENCY_HQ_POSTGRES_URL || process.env.DATABASE_URL),
    gmail: googleStatus.connected,
    calendar: googleStatus.connected,
    meet: googleStatus.connected,
  };

  const projectMap = new Map(allProjects.map((p) => [p.id, p]));

  const items: SearchableItem[] = [
    ...allProjects.map((p) => ({
      id: p.id,
      kind: "project" as const,
      title: p.name,
      subtitle:
        p.type === "client"
          ? `${p.clientName || "Client"}${p.clientCompany ? ` · ${p.clientCompany}` : ""}`
          : p.summary || "Internal lab build",
      href: `/hq/projects/${p.id}`,
      meta: p.status,
      projectType: p.type,
      projectId: p.id,
    })),
    ...allLeads.map((l) => ({
      id: l.id,
      kind: "lead" as const,
      title: `${l.name}${l.company ? ` (${l.company})` : ""}`,
      subtitle: l.brief.slice(0, 120),
      href: l.projectId ? `/hq/projects/${l.projectId}?tab=proposal` : "/hq/leads",
      meta: l.budgetRange,
      projectType: "client" as const,
      projectId: l.projectId ?? undefined,
    })),
    ...allProposals.map((pr) => {
      const parent = projectMap.get(pr.projectId);
      return {
        id: pr.id,
        kind: "proposal" as const,
        title: pr.title,
        subtitle: `${parent?.name || "Project"} · ${pr.priceDisplay}`,
        href: `/hq/projects/${pr.projectId}?tab=proposal`,
        meta: pr.status.replace("_", " "),
        projectType: parent?.type,
        projectId: pr.projectId,
      };
    }),
    ...recentEmails.map((em) => ({
      id: em.id,
      kind: "email" as const,
      title: em.subject,
      subtitle: `To ${em.toEmail}`,
      href: "/hq/outbox",
      meta: em.category.replace("_", " "),
    })),
  ];

  const activeClient = allProjects.find(
    (p) => p.type === "client" && ["active", "onboarding", "delivery"].includes(p.status),
  );

  return (
    <HqSearchSession
      firstName={user.name.split(" ")[0]}
      brandName={siteConfig.brandName}
      items={items}
      projectOptions={allProjects.map((p) => ({ id: p.id, name: p.name }))}
      nextClientProjectHref={activeClient ? `/hq/projects/${activeClient.id}` : "/hq/projects"}
      googleStatus={{
        connected: googleStatus.connected,
        oauthConfigured: googleStatus.configured,
        accountEmail: googleStatus.accountEmail,
      }}
      connectedSummary={connectedSummary}
    />
  );
}

import { count, desc, eq } from "drizzle-orm";
import { HqShell } from "@/components/hq-shell";
import { getDb } from "@/db";
import { emailLogs, projects, proposals } from "@/db/schema";
import { requireHqAccess } from "@/lib/auth";
import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export default async function HqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireHqAccess();
  const db = await getDb();

  const [allProjects, pendingProposals, [{ value: emailCount }]] = await Promise.all([
    db.select().from(projects).orderBy(desc(projects.updatedAt)),
    db
      .select({ id: proposals.id })
      .from(proposals)
      .where(eq(proposals.status, "internal_review")),
    db.select({ value: count() }).from(emailLogs),
  ]);

  const railClients = allProjects
    .filter((p) => p.type === "client" && p.status !== "archived")
    .slice(0, 6)
    .map((p) => ({
      id: p.id,
      name: p.name,
      company: p.clientCompany,
      status: p.status,
    }));

  // Compute live setup progress out of 6
  let setupCompleted = 2; // Admin auth + Public showroom active
  if (allProjects.some((p) => p.type === "client")) setupCompleted += 1;
  if (allProjects.some((p) => p.type === "internal")) setupCompleted += 1;
  if (emailCount > 0) setupCompleted += 1;
  if (allProjects.some((p) => p.status === "onboarding" || p.status === "active")) {
    setupCompleted = Math.min(6, setupCompleted + 1);
  }

  return (
    <HqShell
      brandName={siteConfig.brandName}
      user={{ name: user.name, email: user.email }}
      railClients={railClients}
      counts={{
        projects: allProjects.length,
        pendingProposals: pendingProposals.length,
        emails: emailCount,
        setupCompleted,
        setupTotal: 6,
      }}
    >
      {children}
    </HqShell>
  );
}

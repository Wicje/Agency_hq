import { and, eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { getDb, resetDbForTests } from "@/db";
import { assets, projects, users } from "@/db/schema";
import {
  addProjectAsset,
  deleteProjectAsset,
  getAgencyAnalytics,
  inviteCollaboratorToProject,
  removeCollaboratorFromProject,
  saveProjectCaseStudy,
  toggleAssetVisibility,
} from "@/lib/agency-scale";
import { getUserProjectRole } from "@/lib/auth";

describe("Agency HQ — Milestone 4 Agency Scale & Closing the Loop", () => {
  beforeAll(async () => {
    process.env.HQ_DB_MEMORY = "1";
    delete process.env.DATABASE_URL;
    delete process.env.RESEND_API_KEY;
    await resetDbForTests();
    await getDb();
  });

  it("enforces project-scoped collaborator isolation, asset visibility, case study publishing, and analytics", async () => {
    const db = await getDb();
    const [admin] = await db.select().from(users).where(eq(users.globalRole, "admin")).limit(1);
    const [meridian] = await db
      .select()
      .from(projects)
      .where(eq(projects.slug, "meridian-patient-portal"))
      .limit(1);
    const [kestrel] = await db
      .select()
      .from(projects)
      .where(eq(projects.slug, "kestrel-analytics"))
      .limit(1);

    // 1. Invite collaborator to Meridian ONLY -> verify cannot access Kestrel
    const invite = await inviteCollaboratorToProject(
      {
        projectId: meridian.id,
        name: "Sora Takahashi",
        email: "sora@freelance.example",
        specialty: "frontend",
        bio: "UI engineer",
        showOnPublicSite: true,
      },
      "http://localhost:3000",
    );
    expect(invite.magicUrl).toContain("/api/auth/magic?token=");

    const [collabUser] = await db.select().from(users).where(eq(users.id, invite.userId)).limit(1);
    expect(await getUserProjectRole(collabUser, meridian.id)).toBe("collaborator");
    expect(await getUserProjectRole(collabUser, kestrel.id)).toBeNull();

    // 2. Deliverables visibility isolation (client vs internal)
    const clientAsset = await addProjectAsset(
      {
        projectId: meridian.id,
        name: "Final Handover Loom",
        url: "https://www.loom.com/share/example",
        mimeType: "video/loom",
        visibility: "client",
      },
      admin.id,
    );
    const internalAsset = await addProjectAsset(
      {
        projectId: meridian.id,
        name: "Internal Architecture Notes",
        url: "https://www.notion.so/internal-notes",
        mimeType: "doc/internal",
        visibility: "internal",
      },
      admin.id,
    );

    const visibleToClient = await db
      .select()
      .from(assets)
      .where(and(eq(assets.projectId, meridian.id), eq(assets.visibility, "client")));
    expect(visibleToClient.map((a) => a.id)).toContain(clientAsset.id);
    expect(visibleToClient.map((a) => a.id)).not.toContain(internalAsset.id);

    await toggleAssetVisibility(internalAsset.id, "client");
    await deleteProjectAsset(internalAsset.id);

    // 3. Close the loop -> publish Meridian as a Public Showroom Case Study
    const published = await saveProjectCaseStudy({
      projectId: meridian.id,
      tagline: "Async patient intake built in four weekly checkpoints.",
      challenge: "Clinicians were buried in manual PDF intake forms and delayed triage.",
      solution: "Built a Next.js + Postgres intake portal with real-time clinician triage filters.",
      outcome: "Reduced intake processing time by 64% within two weeks of launch.",
      techStack: ["Next.js", "TypeScript", "Postgres", "Vercel"],
      metrics: "-64% intake time",
      liveUrl: "https://meridian.example.com",
      year: "2026",
      isPublicCaseStudy: true,
    });
    expect(published?.isPublicCaseStudy).toBe(true);
    expect(published?.caseStudyJson?.metrics).toBe("-64% intake time");

    // 4. Verify live Agency Analytics reflects collaborators & newly published case study
    const analytics = await getAgencyAnalytics();
    expect(analytics.totals.uniqueCollaborators).toBeGreaterThanOrEqual(1);
    expect(analytics.totals.publicCaseStudies).toBeGreaterThanOrEqual(3);
    expect(analytics.totals.totalProjects).toBeGreaterThanOrEqual(4);

    // 5. Remove collaborator & confirm access revoked
    await removeCollaboratorFromProject(meridian.id, collabUser.id);
    expect(await getUserProjectRole(collabUser, meridian.id)).toBeNull();
  });
});

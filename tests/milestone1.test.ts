import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { getDb, resetDbForTests } from "@/db";
import { checklists, emailLogs, leads, projects, proposals } from "@/db/schema";
import { consumeMagicLink, getUserProjectRole, sanitizeRedirectPath } from "@/lib/auth";
import {
  acceptProposalAsClient,
  approveAndSendProposal,
  captureLeadAndDraftProposal,
  createManualProject,
  updateProjectStatus,
  updateProposalDetails,
} from "@/lib/workflows";

describe("Agency HQ — Milestone 1 End-to-End Lifecycle", () => {
  beforeAll(async () => {
    process.env.HQ_DB_MEMORY = "1";
    delete process.env.DATABASE_URL;
    delete process.env.RESEND_API_KEY;
    delete process.env.AI_GATEWAY_API_KEY;
    await resetDbForTests();
    await getDb();
  });

  it("executes Lead Capture -> Founder Approval -> Magic Link -> Client Acceptance -> Auto-Onboarding", async () => {
    const db = await getDb();

    // 1. Public lead inquiry creates Lead + Project(lead) + Proposal(internal_review) + Founder email
    const captured = await captureLeadAndDraftProposal(
      {
        name: "Samira Patel",
        email: "samira@northstar.example",
        company: "Northstar Ops",
        projectName: "Northstar Dispatch Portal",
        budgetRange: "$10k – $25k",
        timeline: "1–2 months",
        brief:
          "We need a dispatch operations portal with real-time job tracking, customer magic-link updates, and clean GitHub/Vercel deployment pipelines.",
      },
      "http://localhost:3000",
    );

    const [projectAfterLead] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, captured.projectId));
    expect(projectAfterLead.status).toBe("lead");
    expect(projectAfterLead.type).toBe("client");

    const [proposalAfterLead] = await db
      .select()
      .from(proposals)
      .where(eq(proposals.id, captured.proposalId));
    expect(proposalAfterLead.status).toBe("internal_review");
    expect(proposalAfterLead.milestonesJson.length).toBeGreaterThanOrEqual(3);

    const [reviewEmail] = await db
      .select()
      .from(emailLogs)
      .where(eq(emailLogs.id, captured.emailLogId));
    expect(reviewEmail.category).toBe("proposal_review");

    // 2. Founder edits proposal & adds external invoice URL
    const updatedProp = await updateProposalDetails(captured.proposalId, {
      title: "Northstar Dispatch Portal — Fixed-Scope Proposal",
      priceDisplay: "$18,500 fixed",
      timelineDisplay: "5 weeks",
      scopeMd: "### Scope\nBuild the dispatch portal in 3 weekly checkpoints.",
      externalInvoiceUrl: "https://buy.stripe.com/test_deposit",
      milestones: [
        { title: "M1: Schema & Auth", deliverable: "Magic-link portal + DB", duration: "Week 1" },
        { title: "M2: Dispatch Board", deliverable: "Live dispatch UI", duration: "Weeks 2-4" },
        { title: "M3: Launch", deliverable: "Production handover", duration: "Week 5" },
      ],
    });
    expect(updatedProp?.priceDisplay).toBe("$18,500 fixed");

    // 3. Founder approves & emails proposal to client with Magic Link
    const sent = await approveAndSendProposal(captured.proposalId, "http://localhost:3000");
    expect(sent.magicUrl).toContain("/api/auth/magic?token=");

    const [projectAfterSend] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, captured.projectId));
    expect(projectAfterSend.status).toBe("proposal");

    // 4. Client consumes the single-use Magic Link (and replay fails)
    const parsedUrl = new URL(sent.magicUrl);
    const rawToken = parsedUrl.searchParams.get("token")!;
    expect(rawToken).toBeTruthy();

    const firstConsume = await consumeMagicLink(rawToken);
    expect(firstConsume.ok).toBe(true);
    if (!firstConsume.ok) throw new Error("Expected magic link consumption to succeed");
    expect(firstConsume.redirectTo).toBe(`/portal/${captured.projectSlug}`);
    expect(firstConsume.user.email).toBe("samira@northstar.example");

    const replayConsume = await consumeMagicLink(rawToken);
    expect(replayConsume.ok).toBe(false);

    // 5. Verify strict project-scoped RBAC (Client can access own project, NOT other projects)
    const ownRole = await getUserProjectRole(firstConsume.user, captured.projectId);
    expect(ownRole).toBe("client");

    const [otherProject] = await db
      .select()
      .from(projects)
      .where(eq(projects.slug, "meridian-patient-portal"));
    expect(otherProject).toBeDefined();
    const otherRole = await getUserProjectRole(firstConsume.user, otherProject.id);
    expect(otherRole).toBeNull();

    // 6. Client accepts proposal -> auto-transitions to Onboarding + provisions checklist
    const accepted = await acceptProposalAsClient({
      proposalId: captured.proposalId,
      signerName: "Samira Patel",
      signerIp: "127.0.0.1",
      baseUrl: "http://localhost:3000",
    });
    expect(accepted.status).toBe("onboarding");

    const [projectAfterAccept] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, captured.projectId));
    expect(projectAfterAccept.status).toBe("onboarding");

    const [leadAfterAccept] = await db
      .select()
      .from(leads)
      .where(eq(leads.id, captured.leadId));
    expect(leadAfterAccept.status).toBe("converted");

    const onboardingTasks = await db
      .select()
      .from(checklists)
      .where(eq(checklists.projectId, captured.projectId));
    expect(onboardingTasks.length).toBeGreaterThanOrEqual(5);
  });

  it("supports internal projects, offboarding checklist provisioning, and safe redirects", async () => {
    const db = await getDb();
    const [admin] = await db.select().from(projects).limit(1);
    expect(admin).toBeDefined();

    // Test open-redirect guard
    expect(sanitizeRedirectPath("/portal/acme", "/")).toBe("/portal/acme");
    expect(sanitizeRedirectPath("//evil.com/phish", "/")).toBe("/");
    expect(sanitizeRedirectPath("https://evil.com", "/")).toBe("/");

    // Create internal project and transition to offboarding
    const [founder] = await db.query.users.findMany({ limit: 1 });
    const created = await createManualProject(
      {
        name: "Personal Synth Experiment",
        type: "internal",
        status: "active",
        summary: "Weekend personal build tracked inside Agency HQ",
        clientName: "",
        clientEmail: "",
        clientCompany: "",
        githubRepoFullName: "founder/synth-lab",
        figmaUrl: "",
      },
      founder.id,
    );

    await updateProjectStatus(created.projectId, "offboarding");
    const offboardingItems = await db
      .select()
      .from(checklists)
      .where(eq(checklists.projectId, created.projectId));
    expect(offboardingItems.some((item) => item.phase === "offboarding")).toBe(true);
  });
});

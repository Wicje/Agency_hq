import { count, eq } from "drizzle-orm";
import type { AppDb } from "@/db";
import {
  activityEvents,
  calendarEvents,
  checklists,
  checkpoints,
  commsMessages,
  projectIntegrations,
  projectMembers,
  projects,
  users,
} from "@/db/schema";
import { hashPassword, newId } from "@/lib/crypto";
import { DEFAULT_ONBOARDING_CHECKLIST } from "@/lib/domain";
import { siteConfig } from "@/lib/site-config";

export async function ensureInitialSeed(db: AppDb): Promise<void> {
  const adminEmail = siteConfig.adminEmail.toLowerCase();
  const adminPassword = process.env.HQ_ADMIN_PASSWORD || "hq-admin-dev";

  let [adminUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, adminEmail))
    .limit(1);

  if (!adminUser) {
    const adminId = newId("usr");
    const [inserted] = await db
      .insert(users)
      .values({
        id: adminId,
        email: adminEmail,
        name: siteConfig.adminName,
        passwordHash: hashPassword(adminPassword),
        globalRole: "admin",
        specialty: "founder",
        bio: "Founder & principal product engineer. Building full-stack web apps, design systems, and human-in-the-loop AI tools.",
        socialsJson: {
          github: "https://github.com",
          x: "https://x.com",
        },
        showOnPublicSite: true,
      })
      .onConflictDoNothing()
      .returning();

    adminUser = inserted;
    if (!adminUser) {
      [adminUser] = await db.select().from(users).where(eq(users.email, adminEmail)).limit(1);
    }
  }

  const [{ value: existingProjects }] = await db.select({ value: count() }).from(projects);
  if (existingProjects > 0) {
    return;
  }

  // Seed collaborators for Public Showroom (solo builder + occasional trusted collaborators)
  const collaboratorSeeds = [
    {
      email: "maya@studiohq.dev",
      name: "Maya Lin",
      specialty: "designer" as const,
      bio: "Product designer focused on crisp SaaS workflows, Figma systems, and interactive prototypes.",
      socialsJson: { website: "https://figma.com" },
      showOnPublicSite: true,
    },
    {
      email: "devon@studiohq.dev",
      name: "Devon Brooks",
      specialty: "frontend" as const,
      bio: "Design engineer specializing in Next.js, motion polish, and high-throughput web interfaces.",
      socialsJson: { github: "https://github.com" },
      showOnPublicSite: true,
    },
  ];

  for (const collab of collaboratorSeeds) {
    await db
      .insert(users)
      .values({
        id: newId("usr"),
        email: collab.email,
        name: collab.name,
        globalRole: "member",
        specialty: collab.specialty,
        bio: collab.bio,
        socialsJson: collab.socialsJson,
        showOnPublicSite: collab.showOnPublicSite,
      })
      .onConflictDoNothing();
  }

  // Seed 2 public case studies (completed client projects)
  const kestrelId = newId("prj");
  const lumenId = newId("prj");
  const meridianId = newId("prj");
  const hqInternalId = newId("prj");

  const sixDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  const nextMonth = new Date(Date.now() + 28 * 24 * 60 * 60 * 1000);

  await db
    .insert(projects)
    .values([
      {
        id: kestrelId,
        slug: "kestrel-analytics",
        name: "Kestrel Telemetry Cloud",
        summary: "Real-time observability dashboard and SDK portal for high-volume API teams.",
        type: "client",
        status: "completed",
        clientName: "Elena Vance",
        clientEmail: "elena@kestrel.example",
        clientCompany: "Kestrel Labs",
        lastCheckpointAt: twoDaysAgo,
        isPublicCaseStudy: true,
        caseStudyJson: {
          tagline: "Sub-second API telemetry built in six weekly checkpoints.",
          challenge:
            "Kestrel's engineering team had powerful ingestion pipelines, but customers struggled with sluggish queries and a fragmented onboarding flow.",
          solution:
            "Designed and engineered a unified Next.js App Router workspace with streaming trace views, role-based API key controls, and zero-downtime Vercel deploys.",
          outcome:
            "Cut onboarding time from 4 days to 18 minutes and shipped 100% on schedule across six client-approved milestones.",
          techStack: ["Next.js", "TypeScript", "Postgres", "Drizzle", "Vercel"],
          metrics: "4d -> 18m onboarding",
          year: "2026",
        },
      },
      {
        id: lumenId,
        slug: "lumen-commerce",
        name: "Lumen Design System & Storefront",
        summary: "Headless commerce storefront and shared Figma-to-React component library.",
        type: "client",
        status: "completed",
        clientName: "Marcus Reid",
        clientEmail: "marcus@lumen.example",
        clientCompany: "Lumen Goods",
        lastCheckpointAt: twoDaysAgo,
        isPublicCaseStudy: true,
        caseStudyJson: {
          tagline: "Editorial speed meets modular checkout architecture.",
          challenge:
            "Legacy templates slowed mobile checkout and made landing page iterations dependent on week-long agency handoffs.",
          solution:
            "Translated a 42-component Figma system into strict Tailwind tokens and a fast storefront with live staging previews for every merchandising change.",
          outcome:
            "Mobile conversion lifted 29% within 30 days of launch while cutting new campaign build times by half.",
          techStack: ["Next.js", "Tailwind CSS", "Figma", "Stripe", "Vercel"],
          metrics: "+29% mobile conversion",
          year: "2026",
        },
      },
      {
        id: meridianId,
        slug: "meridian-patient-portal",
        name: "Meridian Care Portal",
        summary: "Async intake workflow, appointment tracker, and clinician triage portal.",
        type: "client",
        status: "active",
        clientName: "Dr. Hannah Park",
        clientEmail: "hannah@meridiancare.example",
        clientCompany: "Meridian Care",
        targetLaunchDate: nextMonth,
        lastCheckpointAt: sixDaysAgo,
        staleAfterDays: 4,
        isPublicCaseStudy: false,
      },
      {
        id: hqInternalId,
        slug: "agency-hq-os",
        name: "Agency HQ Operating System",
        summary: "Personal + agency command center unifying GitHub, Vercel, Figma, Notion, Calendar & client portals.",
        type: "internal",
        status: "active",
        targetLaunchDate: nextMonth,
        lastCheckpointAt: twoDaysAgo,
        staleAfterDays: 7,
        isPublicCaseStudy: false,
      },
    ])
    .onConflictDoNothing();

  // Create client user for Meridian so client portal preview works right away
  const meridianClientId = newId("usr");
  await db
    .insert(users)
    .values({
      id: meridianClientId,
      email: "hannah@meridiancare.example",
      name: "Dr. Hannah Park",
      globalRole: "member",
      showOnPublicSite: false,
    })
    .onConflictDoNothing();

  if (adminUser) {
    for (const pid of [kestrelId, lumenId, meridianId, hqInternalId]) {
      await db
        .insert(projectMembers)
        .values({
          id: newId("pm"),
          projectId: pid,
          userId: adminUser.id,
          role: "owner",
          specialtyLabel: "Founder",
        })
        .onConflictDoNothing();
    }
  }

  await db
    .insert(projectMembers)
    .values({
      id: newId("pm"),
      projectId: meridianId,
      userId: meridianClientId,
      role: "client",
      specialtyLabel: "Client Sponsor",
    })
    .onConflictDoNothing();

  await db
    .insert(projectIntegrations)
    .values([
      {
        id: newId("int"),
        projectId: meridianId,
        githubRepoFullName: "studio-hq/meridian-care-portal",
        vercelProjectId: "prj_meridian_demo",
        figmaUrl: "https://www.figma.com/file/example-meridian-ui",
        notionPageLinksJson: [
          { title: "Architecture & Intake Spec", url: "https://www.notion.so" },
        ],
        gmailFilterAddressesJson: ["hannah@meridiancare.example"],
      },
      {
        id: newId("int"),
        projectId: hqInternalId,
        githubRepoFullName: "studio-hq/hq",
        notionPageLinksJson: [
          { title: "Agency SOPs & Playbook", url: "https://www.notion.so" },
        ],
        gmailFilterAddressesJson: [],
      },
    ])
    .onConflictDoNothing();

  await db.insert(checkpoints).values({
    id: newId("chk"),
    projectId: meridianId,
    title: "Checkpoint 01 — Auth Flow & Patient Intake Wireframes",
    summaryMd:
      "- Shipped passwordless patient sign-in flow and intake validation\n- Connected staging database and preview environment on Vercel\n- Ready for your review on the 3-step intake screens before we wire clinician triage",
    previewUrl: "https://meridian-preview.vercel.app",
    status: "approved",
    publishedAt: sixDaysAgo,
    decidedAt: new Date(sixDaysAgo.getTime() + 1000 * 60 * 60 * 6),
  });

  await db.insert(activityEvents).values([
    {
      id: newId("evt"),
      projectId: meridianId,
      source: "github",
      eventType: "pull_request.merged",
      title: "PR #14: Add clinician triage queue filters and status pills",
      url: "https://github.com",
      occurredAt: twoDaysAgo,
    },
    {
      id: newId("evt"),
      projectId: meridianId,
      source: "vercel",
      eventType: "deployment.ready",
      title: "Preview deployment ready (branch: feat/triage-queue)",
      url: "https://meridian-preview.vercel.app",
      occurredAt: twoDaysAgo,
    },
  ]);

  await db.insert(checklists).values(
    DEFAULT_ONBOARDING_CHECKLIST.map((item, index) => ({
      id: newId("cl"),
      projectId: meridianId,
      phase: "onboarding" as const,
      title: item.title,
      ownerSide: item.ownerSide,
      completedAt: index < 4 ? sixDaysAgo : null,
      sortOrder: index,
    })),
  );

  // Seed initial local calendar events & focused client email thread
  if (adminUser) {
    const now = new Date();
    const inTwoHours = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const inThreeHours = new Date(now.getTime() + 3 * 60 * 60 * 1000);
    const tomorrowMorning = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const tomorrowEnd = new Date(tomorrowMorning.getTime() + 45 * 60 * 1000);

    await db.insert(calendarEvents).values([
      {
        id: newId("cal"),
        userId: adminUser.id,
        projectId: meridianId,
        title: "Meridian Care — Checkpoint Walkthrough",
        description: "Review clinician triage queue staging preview and confirm launch checklist.",
        location: "Google Meet",
        startAt: inTwoHours,
        endAt: inThreeHours,
        attendeesJson: ["hannah@meridiancare.example"],
      },
      {
        id: newId("cal"),
        userId: adminUser.id,
        projectId: hqInternalId,
        title: "Deep Work: Agency HQ Ship Block",
        description: "Protected founder build block — no calls.",
        location: "Studio Desk",
        startAt: tomorrowMorning,
        endAt: tomorrowEnd,
        attendeesJson: [],
      },
    ]);

    const threadId = newId("thr");
    await db.insert(commsMessages).values([
      {
        id: newId("msg"),
        threadId,
        projectId: meridianId,
        fromEmail: "hannah@meridiancare.example",
        fromName: "Dr. Hannah Park",
        toEmail: adminUser.email,
        subject: "Quick question on the triage queue mobile view",
        bodyText:
          "Hi! The team loved the first checkpoint. Before our walkthrough today, can we confirm whether clinicians will be able to filter urgent intake forms from their tablet view?",
        direction: "inbound",
        isUnread: true,
        isStarred: true,
        sentAt: new Date(now.getTime() - 3 * 60 * 60 * 1000),
      },
    ]);
  }
}

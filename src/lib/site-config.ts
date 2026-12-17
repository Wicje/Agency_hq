export const siteConfig = {
  brandName: process.env.NEXT_PUBLIC_BRAND_NAME || "Studio HQ",
  tagline:
    process.env.NEXT_PUBLIC_BRAND_TAGLINE ||
    "Design & engineering partner for ambitious founders.",
  appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  adminEmail: process.env.HQ_ADMIN_EMAIL || "founder@studiohq.dev",
  adminName: process.env.HQ_ADMIN_NAME || "Founder",
  emailFrom: process.env.EMAIL_FROM || "Studio HQ <hq@studiohq.local>",
  heroHeadline: "Ship ambitious digital products without losing the plot.",
  heroSubheadline:
    "A focused product engineering studio with transparent, build-in-the-loop checkpoints from kickoff to launch.",
  services: [
    {
      title: "0 -> 1 Product Engineering",
      description:
        "Architecture, full-stack TypeScript & Next.js builds, database design, and production Vercel launches.",
    },
    {
      title: "Design Systems & UI Craft",
      description:
        "Figma prototypes translated directly into responsive, high-contrast interfaces and reusable component libraries.",
    },
    {
      title: "AI Workflows & Internal Tools",
      description:
        "Human-in-the-loop AI assistants, automations, and custom back-office dashboards wired to your real stack.",
    },
  ],
  processSteps: [
    {
      step: "01",
      title: "Scope & Proposal",
      description:
        "Submit your brief. Within 24 hours you receive a concrete milestone proposal with timeline and transparent pricing.",
    },
    {
      step: "02",
      title: "Build-in-the-Loop",
      description:
        "No radio silence. Every week brings curated checkpoints with live Vercel preview URLs and Figma embeds inside your private portal.",
    },
    {
      step: "03",
      title: "Approve, Ship & Handover",
      description:
        "Approve milestones or leave structured change requests in one click. Clean offboarding with full repo, docs, and asset ownership.",
    },
  ],
} as const;

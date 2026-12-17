"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import {
  FigmaLogo,
  GitHubLogo,
  GmailLogo,
  GoogleCalendarLogo,
  NextJsLogo,
  NotionLogo,
  ResendLogo,
  SupabaseLogo,
  VercelLogo,
} from "@/components/brand-logos";
import { Accordion, AccordionItem } from "@/components/fabricui/accordion";
import { CardStack } from "@/components/fabricui/card-stack";

const SERVICES_LIST = [
  {
    num: "01",
    title: "Custom Product Engineering",
    summary:
      "Full-stack Next.js, TypeScript, and Postgres builds architected for speed, clean data models, and zero-downtime Vercel deployments.",
    bullets: [
      "App Router architecture, Drizzle/Postgres schema & role-based auth",
      "GitHub, Vercel, Supabase, and Resend wired cleanly from day one",
      "Weekly curated staging checkpoints inside your private Client Portal",
    ],
    deliverableTitle: "Production Stack",
    deliverableMetric: "Weekly live Vercel previews",
    logos: [
      { label: "Next.js", icon: <NextJsLogo className="h-5 w-5 text-[#03111c]" /> },
      { label: "Supabase", icon: <SupabaseLogo className="h-5 w-5" /> },
      { label: "Vercel", icon: <VercelLogo className="h-4 w-4 text-[#03111c]" /> },
      { label: "GitHub", icon: <GitHubLogo className="h-5 w-5 text-[#03111c]" /> },
    ],
  },
  {
    num: "02",
    title: "Design Systems & UI Craft",
    summary:
      "High-contrast editorial interfaces translated directly from Figma into responsive Tailwind component libraries with zero handoff drift.",
    bullets: [
      "Interactive Figma prototypes embedded directly inside client checkpoints",
      "Accessible, responsive component kits with crisp light & dark parity",
      "High-converting landing pages engineered for speed and clarity",
    ],
    deliverableTitle: "Design-to-Code System",
    deliverableMetric: "Pixel-faithful Figma builds",
    logos: [
      { label: "Figma", icon: <FigmaLogo className="h-5 w-5" /> },
      { label: "Next.js", icon: <NextJsLogo className="h-5 w-5 text-[#03111c]" /> },
      { label: "Vercel", icon: <VercelLogo className="h-4 w-4 text-[#03111c]" /> },
      { label: "Notion", icon: <NotionLogo className="h-5 w-5 text-[#03111c]" /> },
    ],
  },
  {
    num: "03",
    title: "AI Workflows & Internal OS",
    summary:
      "Human-in-the-loop AI assistants, automated proposal & checkpoint pipelines, and bespoke back-office dashboards wired to your real stack.",
    bullets: [
      "Structured AI SDK workflows with founder approval before client send",
      "Custom client portals, CRM pipelines, and live operational dashboards",
      "Clean Notion SOPs and full repository ownership at offboarding",
    ],
    deliverableTitle: "Connected Operations",
    deliverableMetric: "Human-in-the-loop reliability",
    logos: [
      { label: "Gmail", icon: <GmailLogo className="h-5 w-5" /> },
      { label: "Calendar", icon: <GoogleCalendarLogo className="h-5 w-5" /> },
      { label: "Resend", icon: <ResendLogo className="h-5 w-5" /> },
      { label: "Notion", icon: <NotionLogo className="h-5 w-5 text-[#03111c]" /> },
    ],
  },
] as const;

const STUDIO_CARDS = [
  {
    eyebrow: "Build in the loop",
    title: "Zero-friction client checkpoints",
    body: "Every GitHub PR and Vercel preview is synthesized into a calm client update with one-click Approve or Request Changes.",
  },
  {
    eyebrow: "Passwordless Portal",
    title: "Magic links, never forgotten passwords",
    body: "Clients review proposals, sign directly on the page, and track live milestones from one clean link.",
  },
  {
    eyebrow: "Connected Stack",
    title: "GitHub, Vercel, Figma & Notion unified",
    body: "No duplicate project trackers — your agency OS reads directly from the engineering tools you ship in every day.",
  },
] as const;

export function ServicesAccordion() {
  return (
    <div data-theme="light" className="grid gap-10 lg:grid-cols-12 lg:items-start">
      <div className="lg:col-span-7">
        <Accordion defaultValue={0}>
          {SERVICES_LIST.map((service) => (
            <AccordionItem
              key={service.num}
              title={
                <span className="flex items-baseline gap-4">
                  <span className="text-sm font-medium tabular-nums text-[rgb(3_17_28_/_0.4)]">
                    {service.num}
                  </span>
                  <span className="text-lg font-semibold tracking-[-0.015em] text-[#03111c]">
                    {service.title}
                  </span>
                </span>
              }
            >
              <div className="space-y-4 pt-2 pb-1">
                <p className="text-[14px] leading-relaxed text-[rgb(3_17_28_/_0.72)]">
                  {service.summary}
                </p>

                <ul className="space-y-2">
                  {service.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2.5 text-[13.5px] text-[rgb(3_17_28_/_0.78)]"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0561ff]" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[rgb(3_17_28_/_0.08)] pt-4">
                  <div className="flex items-center gap-3">
                    {service.logos.map((logo) => (
                      <span
                        key={logo.label}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[rgb(3_17_28_/_0.1)] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#03111c]"
                      >
                        {logo.icon}
                        {logo.label}
                      </span>
                    ))}
                  </div>

                  <Link
                    href="/inquire"
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0561ff] hover:underline"
                  >
                    Start a build
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </AccordionItem>
          ))}
        </Accordion>
      </div>

      {/* Interactive Fabric Kit CardStack */}
      <div className="flex flex-col items-center lg:col-span-5">
        <p className="mb-4 text-[12px] font-medium text-[rgb(3_17_28_/_0.5)]">
          Drag or flick cards to explore how we work
        </p>
        <CardStack label="Studio workflow cards" className="w-full max-w-[340px]">
          {STUDIO_CARDS.map((card) => (
            <div
              key={card.title}
              className="flex h-full flex-col justify-between rounded-2xl border border-[rgb(3_17_28_/_0.1)] bg-white p-6 shadow-sm"
            >
              <div>
                <p className="text-[11.5px] font-medium text-[#0561ff]">{card.eyebrow}</p>
                <h3 className="mt-2 text-[18px] font-semibold tracking-[-0.02em] text-[#03111c]">
                  {card.title}
                </h3>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-[rgb(3_17_28_/_0.72)]">
                  {card.body}
                </p>
              </div>
              <Link
                href="/inquire"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#03111c] hover:text-[#0561ff]"
              >
                Book a discovery build
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </CardStack>
      </div>
    </div>
  );
}

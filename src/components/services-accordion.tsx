"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Minus, Plus } from "lucide-react";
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

export function ServicesAccordion() {
  const [openIdx, setOpenIdx] = useState<number>(0);

  return (
    <div className="divide-y divide-[rgb(3_17_28_/_0.10)] border-y border-[rgb(3_17_28_/_0.10)]">
      {SERVICES_LIST.map((service, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={service.num} className="py-6 md:py-8">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? -1 : idx)}
              className="group flex w-full items-center justify-between gap-6 text-left"
            >
              <div className="flex items-baseline gap-6 md:gap-10">
                <span className="font-mono text-xl font-medium tracking-tight text-[rgb(3_17_28_/_0.35)] md:text-2xl">
                  {service.num}
                </span>
                <span className="text-2xl font-semibold tracking-[-0.02em] text-[#03111c] transition group-hover:text-[#0561ff] md:text-3xl">
                  {service.title}
                </span>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[rgb(3_17_28_/_0.12)] text-[#0561ff] transition group-hover:border-[#0561ff]">
                {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </span>
            </button>

            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="mt-7 grid gap-8 md:grid-cols-12 md:pl-16">
                    <div className="flex flex-col justify-between border border-[rgb(3_17_28_/_0.10)] bg-[#fafafa] p-6 md:col-span-5">
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-wider text-[rgb(3_17_28_/_0.52)]">
                          {service.deliverableTitle}
                        </p>
                        <div className="mt-5 grid grid-cols-2 gap-2.5">
                          {service.logos.map((tool) => (
                            <div
                              key={tool.label}
                              className="flex items-center gap-2.5 border border-[rgb(3_17_28_/_0.08)] bg-white px-3 py-2.5"
                            >
                              {tool.icon}
                              <span className="text-xs font-medium text-[#03111c]">
                                {tool.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <p className="mt-6 border-t border-[rgb(3_17_28_/_0.08)] pt-4 font-mono text-xs font-medium text-[#03111c]">
                        {service.deliverableMetric}
                      </p>
                    </div>

                    <div className="flex flex-col justify-between md:col-span-7">
                      <div>
                        <p className="text-base leading-relaxed text-[rgb(3_17_28_/_0.75)]">
                          {service.summary}
                        </p>
                        <ul className="mt-5 space-y-2.5">
                          {service.bullets.map((b) => (
                            <li
                              key={b}
                              className="flex items-start gap-2.5 text-sm text-[rgb(3_17_28_/_0.78)]"
                            >
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0561ff]" />
                              {b}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-7">
                        <Link
                          href="/inquire"
                          className="inline-flex items-center gap-1.5 border-b-2 border-[#03111c] pb-0.5 text-sm font-semibold text-[#03111c] transition hover:border-[#0561ff] hover:text-[#0561ff]"
                        >
                          Start a {service.title.toLowerCase()} brief
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

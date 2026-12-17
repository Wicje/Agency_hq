"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus } from "lucide-react";

const SERVICES_LIST = [
  {
    num: "01",
    title: "Custom Product Engineering",
    summary:
      "Full-stack Next.js, TypeScript, and Postgres builds architected for speed, clean data models, and zero-downtime Vercel deployments.",
    bullets: [
      "App Router architecture, Drizzle/Postgres schema & role-based auth",
      "Stripe, GitHub, Vercel, Notion, and Google Workspace integrations",
      "Weekly curated staging checkpoints inside your private Client Portal",
    ],
    previewLabel: "NEXT.JS · POSTGRES · VERCEL",
    previewMetric: "Weekly live preview URLs",
  },
  {
    num: "02",
    title: "Design Systems & UI Craft",
    summary:
      "Sharp, high-contrast interfaces translated straight from Figma into production Tailwind component libraries with zero handoff drift.",
    bullets: [
      "Interactive Figma prototypes embedded directly in client checkpoints",
      "Accessible, responsive component kits with light & dark token parity",
      "Editorial landing pages built to convert attention into pipeline",
    ],
    previewLabel: "FIGMA · DESIGN TOKENS · UI",
    previewMetric: "Pixel-true implementation",
  },
  {
    num: "03",
    title: "AI Workflows & Internal OS",
    summary:
      "Human-in-the-loop AI assistants, automated proposal & digest pipelines, and bespoke internal tools wired to the stack your team lives in.",
    bullets: [
      "Structured AI SDK workflows with human approval before customer send",
      "Custom client portals, CRM pipelines, and live operational dashboards",
      "Clean documentation and full repository ownership at offboarding",
    ],
    previewLabel: "AI SDK · AUTOMATIONS · HQ",
    previewMetric: "Human-in-the-loop reliability",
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
              className="flex w-full items-center justify-between gap-6 text-left group"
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

            {isOpen ? (
              <div className="mt-7 grid gap-8 md:grid-cols-12 md:pl-16">
                <div className="flex flex-col justify-between border border-[rgb(3_17_28_/_0.10)] bg-[#f5f5f5] p-6 md:col-span-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[rgb(3_17_28_/_0.58)]">
                      {service.previewLabel}
                    </span>
                    <span className="h-2 w-2 rounded-full bg-[#0561ff]" />
                  </div>
                  <div className="my-8 space-y-2.5">
                    <div className="h-2.5 w-3/4 bg-[rgb(3_17_28_/_0.12)]" />
                    <div className="h-2.5 w-1/2 bg-[rgb(3_17_28_/_0.08)]" />
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      <div className="h-14 border border-[rgb(3_17_28_/_0.10)] bg-white" />
                      <div className="h-14 border border-[rgb(3_17_28_/_0.10)] bg-white" />
                      <div className="h-14 border border-[#0561ff]/30 bg-[#f0f4ff]" />
                    </div>
                  </div>
                  <p className="font-mono text-xs font-medium text-[#03111c]">
                    {service.previewMetric}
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
                          className="flex items-start gap-2.5 text-sm text-[rgb(3_17_28_/_0.75)]"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-[#0561ff]" />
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
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

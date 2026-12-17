"use client";

import { useMemo, useState } from "react";
import {
  ChartCard,
  ChartDelta,
  ChartFigure,
  ChartHeader,
  ChartLegend,
  ChartTitle,
  LineChart,
  type ChartSeries,
} from "@/components/fabricui/chart";
import { Globe } from "@/components/fabricui/globe";
import { IdCard } from "@/components/fabricui/id-card";
import { Tabs } from "@/components/fabricui/tabs";

interface AnalyticsStudioClientProps {
  founderName: string;
  brandName: string;
  communicationHealthPct: number;
  winRatePct: number;
  funnelCounts: number[];
  funnelLabels: string[];
  totalCheckpoints: number;
  approvedCheckpoints: number;
}

export function AnalyticsStudioClient({
  founderName,
  brandName,
  communicationHealthPct,
  winRatePct,
  funnelCounts,
  funnelLabels,
  totalCheckpoints,
  approvedCheckpoints,
}: AnalyticsStudioClientProps) {
  const [selectedCountry, setSelectedCountry] = useState("US");

  const series = useMemo<ChartSeries[]>(
    () => [
      {
        name: "Pipeline projects",
        values: funnelCounts,
        color: "#2563eb",
        area: true,
      },
      {
        name: "Target cadence",
        values: funnelCounts.map((v, i) => Math.max(1, v + (i % 2 === 0 ? 1 : 0))),
        color: "#16a34a",
      },
    ],
    [funnelCounts],
  );

  return (
    <Tabs
      label="Studio intelligence views"
      defaultValue="velocity"
      items={[
        {
          value: "velocity",
          label: "Pipeline chart",
          content: (
            <div className="pt-4">
              <ChartCard>
                <ChartHeader>
                  <div>
                    <ChartTitle>Pipeline &amp; checkpoint velocity</ChartTitle>
                    <div className="mt-1 flex items-baseline gap-2.5">
                      <ChartFigure>{communicationHealthPct}%</ChartFigure>
                      <ChartDelta value={`${winRatePct}% win rate`}>
                        {approvedCheckpoints}/{totalCheckpoints} checkpoints approved
                      </ChartDelta>
                    </div>
                  </div>
                  <ChartLegend items={series.map((s) => ({ name: s.name, color: s.color }))} />
                </ChartHeader>
                <LineChart
                  labels={funnelLabels}
                  series={series}
                  ticks="all"
                  readout="tooltip"
                  glow
                  format={(v) => `${v} ${v === 1 ? "project" : "projects"}`}
                  title="Pipeline stages distribution"
                />
              </ChartCard>
            </div>
          ),
        },
        {
          value: "globe",
          label: "Global presence",
          content: (
            <div className="flex flex-col items-center justify-between gap-6 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-6 pt-6 sm:flex-row">
              <div className="max-w-sm space-y-2">
                <h3 className="text-[15px] font-semibold text-[var(--hq-text)]">
                  Client timezone &amp; studio reach
                </h3>
                <p className="text-[13px] leading-relaxed text-[var(--hq-text-secondary)]">
                  Spin or scroll the dial to inspect client regions. Selected region:{" "}
                  <strong className="font-semibold text-[var(--hq-text)]">{selectedCountry}</strong>.
                </p>
              </div>
              <Globe
                value={selectedCountry}
                onValueChange={setSelectedCountry}
                layout="side"
                label="Client region selector"
              />
            </div>
          ),
        },
        {
          value: "pass",
          label: "Studio ID card",
          content: (
            <div className="grid gap-6 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-6 lg:grid-cols-12">
              <div className="flex flex-col justify-center space-y-2 lg:col-span-5">
                <h3 className="text-[15px] font-semibold text-[var(--hq-text)]">
                  Founder studio credential
                </h3>
                <p className="text-[13px] leading-relaxed text-[var(--hq-text-secondary)]">
                  Grab and swing your woven studio pass — printed into Fabric Kit cloth physics.
                </p>
              </div>
              <div className="overflow-hidden rounded-xl lg:col-span-7">
                <IdCard
                  name={founderName}
                  role="Founder & Principal Builder"
                  org={brandName}
                  year="2026"
                  member="HQ-001"
                  access="ADMIN · ALL WORKSPACES"
                  zoom={false}
                />
              </div>
            </div>
          ),
        },
      ]}
    />
  );
}

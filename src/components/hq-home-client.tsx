"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import {
  ClientBrandMark,
  GoogleCalendarLogo,
  GoogleMeetLogo,
} from "@/components/brand-logos";
import { STATUS_META, type ProjectStatus } from "@/lib/domain";

export interface HomeClientRow {
  id: string;
  name: string;
  company: string | null;
  status: ProjectStatus;
  filledSegments: number;
  isStale: boolean;
  lastUpdateLabel: string;
}

export interface HomeTaskCard {
  id: string;
  title: string;
  clientLabel: string;
  clientSeed: string;
  href: string;
  dueLabel: string;
  dueTone: "overdue" | "today" | "normal";
  createdLabel: string;
  assigneeInitial: string;
  isDone?: boolean;
  isMeet?: boolean;
}

const SEGMENTS = [0, 1, 2, 3, 4, 5];

export function HqHomeClient({
  firstName,
  todayLabel,
  clientRows,
  attentionCards,
  activeCards,
  scheduleCards,
}: {
  firstName: string;
  todayLabel: string;
  clientRows: HomeClientRow[];
  attentionCards: HomeTaskCard[];
  activeCards: HomeTaskCard[];
  scheduleCards: HomeTaskCard[];
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-8"
    >
      {/* Clean Greeting Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[var(--hq-text-muted)]">{todayLabel}</p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.02em] text-[var(--hq-text)]">
            Welcome to your HQ, {firstName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/hq/search"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--hq-border)] bg-[var(--hq-surface)] px-3 py-1.5 text-xs font-medium text-[var(--hq-text)] shadow-2xs transition hover:border-[var(--hq-text-muted)]"
          >
            <Search className="h-3.5 w-3.5 text-[var(--hq-text-muted)]" />
            New session
          </Link>
          <Link
            href="/hq/projects"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--hq-cta-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--hq-cta-text)] shadow-2xs transition hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            New client
          </Link>
        </div>
      </div>

      {/* Everyone on One Page — Segmented Phase Progress */}
      <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5 shadow-[var(--hq-card-shadow)]">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--hq-border-subtle)] pb-3.5">
          <div>
            <h2 className="text-[13px] font-semibold text-[var(--hq-text)]">
              Client pipeline
            </h2>
            <p className="mt-0.5 text-xs text-[var(--hq-text-muted)]">
              Where every client stands from first inquiry to handover.
            </p>
          </div>
          <Link
            href="/hq/projects?type=client"
            className="text-xs font-medium text-[var(--hq-text-secondary)] transition hover:text-[var(--hq-text)]"
          >
            View all →
          </Link>
        </div>

        <div className="mt-3 divide-y divide-[var(--hq-border-subtle)]">
          {clientRows.map((row, idx) => (
            <motion.div
              key={row.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04, duration: 0.24 }}
            >
              <Link
                href={`/hq/projects/${row.id}`}
                className="group flex flex-col gap-3 py-3 transition hover:opacity-95 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-[215px] items-center gap-2.5">
                  <ClientBrandMark seed={row.company || row.name} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[var(--hq-text)] group-hover:underline">
                      {row.name}
                    </p>
                    <p className="truncate text-[11px] text-[var(--hq-text-muted)]">
                      {row.company || "Client"}
                    </p>
                  </div>
                </div>

                <div className="grid flex-1 grid-cols-6 gap-1.5">
                  {SEGMENTS.map((seg) => (
                    <div
                      key={seg}
                      className={`h-[5px] rounded-full transition-colors ${
                        seg < row.filledSegments
                          ? row.isStale
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                          : "bg-[var(--hq-well)]"
                      }`}
                    />
                  ))}
                </div>

                <div className="flex shrink-0 items-center justify-between gap-3 sm:min-w-[140px] sm:justify-end">
                  <span
                    className={`text-xs font-medium ${
                      row.isStale ? "text-rose-600" : "text-[var(--hq-text-secondary)]"
                    }`}
                  >
                    {row.isStale ? row.lastUpdateLabel : STATUS_META[row.status].label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--hq-text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--hq-text)]" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Pixel-Faithful @leobenzoni Post 2 Kanban Columns */}
      <div className="grid gap-4 lg:grid-cols-3">
        <KanbanColumn
          title="To do"
          barColor="bg-zinc-400"
          cards={attentionCards}
          emptyText="All client proposals & checkpoints are up to date."
        />
        <KanbanColumn
          title="Doing"
          barColor="bg-blue-500"
          cards={activeCards}
          emptyText="No active builds yet."
        />
        <KanbanColumn
          title="Schedule"
          barColor="bg-emerald-500"
          cards={scheduleCards}
          emptyText="No upcoming calls on your calendar."
          headerLink={{ href: "/hq/calendar", label: "Calendar" }}
        />
      </div>
    </motion.div>
  );
}

function KanbanColumn({
  title,
  barColor,
  cards,
  emptyText,
  headerLink,
}: {
  title: string;
  barColor: string;
  cards: HomeTaskCard[];
  emptyText: string;
  headerLink?: { href: string; label: string };
}) {
  return (
    <section className="rounded-2xl bg-[var(--hq-well)] p-3">
      <div className="mb-3 flex items-center justify-between px-1.5 pt-0.5">
        <div className="flex items-center gap-2">
          <ChevronDown className="h-3.5 w-3.5 text-[var(--hq-text-muted)]" />
          <span className={`h-3.5 w-[3px] rounded-full ${barColor}`} />
          <h3 className="text-[13px] font-semibold text-[var(--hq-text)]">{title}</h3>
          <span className="text-xs text-[var(--hq-text-muted)]">{cards.length}</span>
        </div>
        {headerLink ? (
          <Link
            href={headerLink.href}
            className="text-[11px] font-medium text-[var(--hq-text-muted)] transition hover:text-[var(--hq-text)]"
          >
            {headerLink.label} →
          </Link>
        ) : null}
      </div>

      <div className="space-y-2.5">
        {cards.map((card, idx) => (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -1 }}
            transition={{ delay: idx * 0.04, duration: 0.2 }}
          >
            <Link
              href={card.href}
              className="block rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] shadow-[var(--hq-card-shadow)] transition hover:border-[var(--hq-text-muted)]"
            >
              <div className="p-3.5">
                {/* Row 1: Checkbox + Title + Assignee Pill */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border ${
                        card.isDone
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : "border-[var(--hq-border)] bg-[var(--hq-canvas)]"
                      }`}
                    >
                      {card.isDone ? <Check className="h-3 w-3" strokeWidth={2.5} /> : null}
                    </span>
                    <p className="text-[13px] font-medium leading-snug text-[var(--hq-text)]">
                      {card.title}
                    </p>
                  </div>

                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-500/15 font-mono text-[10px] font-semibold text-teal-700">
                    {card.assigneeInitial}
                  </span>
                </div>

                {/* Row 2: Client Brand Mark (or Google Meet/Cal Logo) + Due Badge */}
                <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
                  <span className="flex min-w-0 items-center gap-1.5 text-[var(--hq-text-secondary)]">
                    {card.isMeet ? (
                      <GoogleMeetLogo className="h-4 w-4 shrink-0" />
                    ) : card.clientSeed === "__calendar__" ? (
                      <GoogleCalendarLogo className="h-4 w-4 shrink-0" />
                    ) : (
                      <ClientBrandMark seed={card.clientSeed} size="sm" />
                    )}
                    <span className="truncate">{card.clientLabel}</span>
                  </span>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 font-medium ${
                      card.dueTone === "overdue"
                        ? "text-[#DC2626]"
                        : card.dueTone === "today"
                          ? "text-[#D97706]"
                          : "text-[var(--hq-text-muted)]"
                    }`}
                  >
                    <Calendar className="h-3 w-3" />
                    {card.dueLabel}
                  </span>
                </div>
              </div>

              {/* Internal hairline footer (@leobenzoni Post 2 exact detail) */}
              <div className="border-t border-[var(--hq-border-subtle)] px-3.5 py-2 text-[11px] text-[var(--hq-text-muted)]">
                {card.createdLabel}
              </div>
            </Link>
          </motion.div>
        ))}

        {cards.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--hq-border)] bg-[var(--hq-surface)]/60 p-6 text-center text-xs text-[var(--hq-text-muted)]">
            <Sparkles className="mx-auto mb-1.5 h-4 w-4 opacity-60" />
            {emptyText}
          </div>
        ) : null}
      </div>
    </section>
  );
}

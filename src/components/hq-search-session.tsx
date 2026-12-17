"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  FileText,
  Folder,
  FolderKanban,
  Inbox,
  Layers,
  Mail,
  Plug,
  Plus,
  Sparkles,
  X,
} from "lucide-react";

export interface SearchableItem {
  id: string;
  kind: "project" | "lead" | "proposal" | "email";
  title: string;
  subtitle: string;
  href: string;
  meta: string;
  projectType?: "client" | "internal";
  projectId?: string;
}

interface HqSearchSessionProps {
  firstName: string;
  brandName: string;
  items: SearchableItem[];
  projectOptions: Array<{ id: string; name: string }>;
  nextClientProjectHref: string;
}

const TOOL_BADGES = [
  { label: "GH", title: "GitHub", color: "bg-zinc-900 text-white" },
  { label: "▲", title: "Vercel", color: "bg-black text-white" },
  { label: "Fg", title: "Figma", color: "bg-violet-600 text-white" },
  { label: "N", title: "Notion", color: "bg-stone-800 text-white" },
  { label: "M", title: "Gmail", color: "bg-rose-600 text-white" },
  { label: "31", title: "Google Calendar", color: "bg-blue-600 text-white" },
];

export function HqSearchSession({
  firstName,
  brandName,
  items,
  projectOptions,
  nextClientProjectHref,
}: HqSearchSessionProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | "project" | "lead" | "proposal" | "email">(
    "all",
  );
  const [workspaceFilter, setWorkspaceFilter] = useState<"all" | "client" | "internal">("all");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("all");
  const [showToolsStrip, setShowToolsStrip] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (kindFilter !== "all" && item.kind !== kindFilter) return false;
      if (workspaceFilter !== "all" && item.projectType && item.projectType !== workspaceFilter) {
        return false;
      }
      if (selectedProjectId !== "all" && item.projectId && item.projectId !== selectedProjectId) {
        return false;
      }
      if (!q) return false;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q)
      );
    });
  }, [items, query, kindFilter, workspaceFilter, selectedProjectId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (filtered.length > 0) {
      router.push(filtered[0].href);
    } else if (selectedProjectId !== "all") {
      router.push(`/hq/projects/${selectedProjectId}`);
    } else {
      router.push("/hq/projects");
    }
  };

  const quickChips = [
    { label: "Review proposals", href: "/hq/leads", icon: Sparkles },
    { label: "Client builds", href: "/hq/projects?type=client", icon: FolderKanban },
    { label: "Internal labs", href: "/hq/projects?type=internal", icon: Layers },
    { label: "Email outbox", href: "/hq/outbox", icon: Mail },
    { label: "Public inquiry form", href: "/inquire", icon: Inbox },
  ];

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-[640px] flex-col justify-between py-6 md:py-10">
      <div className="my-auto space-y-6">
        {/* Centered 8-spoke radial mark + Editorial Serif Greeting (@adriankuleszo signature) */}
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-9 w-9 items-center justify-center text-[var(--hq-text)]">
            <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none" aria-hidden="true">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <rect
                  key={deg}
                  x="14.6"
                  y="2.5"
                  width="2.8"
                  height="8.5"
                  rx="1.4"
                  fill="currentColor"
                  transform={`rotate(${deg} 16 16)`}
                />
              ))}
            </svg>
          </div>
          <h1 className="font-editorial text-3xl font-normal tracking-[-0.02em] text-[var(--hq-text)] sm:text-[34px]">
            What are we building today, {firstName}?
          </h1>
          <p className="mt-2 text-[13px] text-[var(--hq-text-muted)]">
            {brandName} indexes your clients, proposals, and builds. Search anything or jump into a
            session.
          </p>
        </div>

        {/* Two-Tier Central Composer Card */}
        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-2xl border border-[var(--hq-border)] bg-[var(--hq-surface)] shadow-sm"
        >
          <div className="p-4">
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              rows={2}
              autoFocus
              placeholder={`Search ${brandName} projects, leads, proposals, or emails...`}
              className="w-full resize-none bg-transparent text-sm text-[var(--hq-text)] placeholder:text-[var(--hq-text-muted)] outline-none"
            />

            {/* Bottom Control Bar inside Composer */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Link
                  href="/hq/projects"
                  title="New project"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--hq-border)] text-[var(--hq-text-secondary)] transition hover:border-[var(--hq-text-muted)] hover:text-[var(--hq-text)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </Link>

                <span className="mx-1 h-4 w-px bg-[var(--hq-border)]" />

                {/* Scope Pill */}
                <label className="relative inline-flex items-center">
                  <FileText className="pointer-events-none absolute left-2.5 h-3 w-3 text-[var(--hq-text-muted)]" />
                  <select
                    aria-label="Filter by type"
                    value={kindFilter}
                    onChange={(e) =>
                      setKindFilter(
                        e.target.value as "all" | "project" | "lead" | "proposal" | "email",
                      )
                    }
                    className="appearance-none rounded-full border border-[var(--hq-border)] bg-[var(--hq-canvas)] py-1 pr-6 pl-7 text-xs font-medium text-[var(--hq-text)] outline-none hover:border-[var(--hq-text-muted)]"
                  >
                    <option value="all">All ({items.length})</option>
                    <option value="project">Projects</option>
                    <option value="lead">Leads</option>
                    <option value="proposal">Proposals</option>
                    <option value="email">Emails</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-[var(--hq-text-muted)]" />
                </label>

                {/* Workspace Pill */}
                <label className="relative inline-flex items-center">
                  <select
                    aria-label="Filter by workspace"
                    value={workspaceFilter}
                    onChange={(e) =>
                      setWorkspaceFilter(e.target.value as "all" | "client" | "internal")
                    }
                    className="appearance-none rounded-full border border-[var(--hq-border)] bg-[var(--hq-canvas)] py-1 pr-6 pl-3 text-xs font-medium text-[var(--hq-text)] outline-none hover:border-[var(--hq-text-muted)]"
                  >
                    <option value="all">Client + Internal</option>
                    <option value="client">Client only</option>
                    <option value="internal">Internal labs</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-[var(--hq-text-muted)]" />
                </label>

                {/* Project Context Pill */}
                <label className="relative inline-flex items-center">
                  <Folder className="pointer-events-none absolute left-2.5 h-3 w-3 text-emerald-500" />
                  <select
                    aria-label="Scope to project"
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="max-w-[160px] appearance-none truncate rounded-full border border-[var(--hq-border)] bg-[var(--hq-canvas)] py-1 pr-6 pl-7 text-xs font-medium text-[var(--hq-text)] outline-none hover:border-[var(--hq-text-muted)]"
                  >
                    <option value="all">Any project</option>
                    {projectOptions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-[var(--hq-text-muted)]" />
                </label>
              </div>

              <button
                type="submit"
                aria-label="Go"
                className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                  query.trim().length > 0
                    ? "bg-[var(--hq-cta-bg)] text-[var(--hq-cta-text)]"
                    : "bg-[var(--hq-pill-active)] text-[var(--hq-text-muted)]"
                }`}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Docked Tool Integration Strip */}
          {showToolsStrip ? (
            <div className="flex items-center justify-between gap-3 border-t border-[var(--hq-border-subtle)] bg-[var(--hq-composer-strip)] px-4 py-2.5">
              <span className="flex items-center gap-2 text-xs text-[var(--hq-text-muted)]">
                <Plug className="h-3.5 w-3.5" />
                Connect your tools to {brandName}
              </span>
              <div className="flex items-center gap-1.5">
                {TOOL_BADGES.map((tool) => (
                  <span
                    key={tool.title}
                    title={`${tool.title} (M2–M3 integration)`}
                    className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[9px] font-bold ${tool.color}`}
                  >
                    {tool.label}
                  </span>
                ))}
                <button
                  type="button"
                  onClick={() => setShowToolsStrip(false)}
                  aria-label="Dismiss"
                  className="ml-1 rounded p-0.5 text-[var(--hq-text-muted)] hover:text-[var(--hq-text)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : null}
        </form>

        {/* Live Search Results */}
        {query.trim().length > 0 ? (
          <div className="overflow-hidden rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)]">
            {filtered.length > 0 ? (
              <ul className="divide-y divide-[var(--hq-border-subtle)]">
                {filtered.slice(0, 8).map((item) => (
                  <li key={`${item.kind}-${item.id}`}>
                    <Link
                      href={item.href}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-[var(--hq-surface-hover)]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded border border-[var(--hq-border)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
                            {item.kind}
                          </span>
                          <p className="truncate text-xs font-semibold text-[var(--hq-text)]">
                            {item.title}
                          </p>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[var(--hq-text-muted)]">
                          {item.subtitle}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-[10px] text-[var(--hq-text-muted)]">
                          {item.meta}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[var(--hq-text-muted)]" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-6 text-center text-xs text-[var(--hq-text-muted)]">
                No matches for &ldquo;{query}&rdquo; in the current filter.
              </div>
            )}
          </div>
        ) : (
          /* Quick Action Chips Row */
          <div className="flex flex-wrap items-center justify-center gap-2">
            {quickChips.map((chip) => {
              const Icon = chip.icon;
              return (
                <Link
                  key={chip.label}
                  href={chip.href}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hq-border)] bg-[var(--hq-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--hq-text)] shadow-2xs transition hover:border-[var(--hq-text-muted)] hover:bg-[var(--hq-surface-hover)]"
                >
                  <Icon className="h-3.5 w-3.5 text-[var(--hq-text-muted)]" />
                  {chip.label}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom "Start from a template" 2-Column Starter Cards (@adriankuleszo signature) */}
      <section className="mt-12 pt-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[var(--hq-text)]">Start from a workflow</h2>
          <Link
            href="/hq/projects"
            className="text-xs text-[var(--hq-text-muted)] transition hover:text-[var(--hq-text)]"
          >
            See all
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href="/hq/leads"
            className="group flex items-center justify-between gap-4 overflow-hidden rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-4 transition hover:border-[var(--hq-text-muted)]"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--hq-text)]">
                Proposal & Kickoff Review
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--hq-text-muted)]">
                Refine an inbound brief and send a magic-link proposal.
              </p>
            </div>
            {/* Subtle monochrome wireframe preview */}
            <div className="hidden h-16 w-20 shrink-0 flex-col justify-between rounded-lg border border-[var(--hq-border)] bg-[var(--hq-well)] p-2 sm:flex">
              <div className="h-1.5 w-10 rounded bg-[var(--hq-border)]" />
              <div className="space-y-1">
                <div className="h-1 w-full rounded bg-[var(--hq-border)]" />
                <div className="h-1 w-3/4 rounded bg-[var(--hq-border)]" />
              </div>
              <div className="h-2.5 w-8 rounded bg-[var(--hq-text-muted)]/30" />
            </div>
          </Link>

          <Link
            href={nextClientProjectHref}
            className="group flex items-center justify-between gap-4 overflow-hidden rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-4 transition hover:border-[var(--hq-text-muted)]"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--hq-text)]">
                Client Checkpoint Drop
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--hq-text-muted)]">
                Jump into your next active build and keep the client in the loop.
              </p>
            </div>
            <div className="hidden h-16 w-20 shrink-0 flex-col justify-between rounded-lg border border-[var(--hq-border)] bg-[var(--hq-well)] p-2 sm:flex">
              <div className="flex gap-1">
                <span className="h-1.5 w-4 rounded-full bg-emerald-500/70" />
                <span className="h-1.5 w-4 rounded-full bg-emerald-500/70" />
                <span className="h-1.5 w-4 rounded-full bg-[var(--hq-border)]" />
              </div>
              <div className="h-6 w-full rounded border border-[var(--hq-border)] bg-[var(--hq-surface)]" />
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}

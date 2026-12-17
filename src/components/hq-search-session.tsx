"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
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
  Mic,
  Plug,
  Plus,
  X,
} from "lucide-react";
import {
  FigmaLogo,
  GitHubLogo,
  GmailLogo,
  GoogleCalendarLogo,
  GoogleMeetLogo,
  NotionLogo,
  SupabaseLogo,
  VercelLogo,
} from "@/components/brand-logos";
import { Drape } from "@/components/fabricui/drape";
import {
  ToolConnectSheet,
  renderToolIcon,
  type StudioToolKey,
} from "@/components/tool-connect-sheet";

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
  googleStatus: {
    connected: boolean;
    oauthConfigured: boolean;
    accountEmail?: string | null;
  };
  connectedSummary?: Partial<Record<StudioToolKey, boolean>>;
}

export function HqSearchSession({
  firstName,
  brandName,
  items,
  projectOptions,
  nextClientProjectHref,
  googleStatus,
  connectedSummary,
}: HqSearchSessionProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | "project" | "lead" | "proposal" | "email">(
    "all",
  );
  const [workspaceFilter, setWorkspaceFilter] = useState<"all" | "client" | "internal">("all");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("all");
  const [showToolsStrip, setShowToolsStrip] = useState(true);
  const [activeTool, setActiveTool] = useState<StudioToolKey | null>(null);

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
    { label: "Review proposals", href: "/hq/leads", icon: FileText },
    { label: "Client builds", href: "/hq/projects?type=client", icon: FolderKanban },
    { label: "Internal labs", href: "/hq/projects?type=internal", icon: Layers },
    { label: "Client inbox", href: "/hq/comms", icon: Mail },
    { label: "Inquiry form", href: "/inquire", icon: Inbox },
  ];

  return (
    <div className="mx-auto flex min-h-[calc(100vh-7.5rem)] max-w-[640px] flex-col justify-between py-6 md:py-10">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="my-auto space-y-5"
      >
        {/* Centered Fabric Kit Drape AI Orb + Editorial Headline */}
        <div className="text-center">
          <div className="mx-auto mb-3.5 flex items-center justify-center text-[var(--hq-text)]">
            <Drape
              state={query.trim().length > 0 ? "searching" : "idle"}
              size={56}
              label={query.trim().length > 0 ? "Searching workspace" : "Studio ready"}
            />
          </div>
          <h1 className="font-editorial text-[36px] font-normal leading-[1.12] tracking-[-0.015em] text-[var(--hq-text)] sm:text-[42px]">
            What are we making today, {firstName}?
          </h1>
          <p className="mt-2 text-[13px] text-[var(--hq-text-muted)]">
            {brandName} knows your clients, proposals, and builds. Start from an idea or search
            anything.
          </p>
        </div>

        {/* Two-Tier Central Composer Card (@adriankuleszo exact anatomy) */}
        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-2xl border border-[var(--hq-border)] bg-[var(--hq-surface)] shadow-[0_6px_28px_-6px_rgba(0,0,0,0.06)] transition focus-within:border-[var(--hq-text-muted)]"
        >
          <div className="px-4 pt-4 pb-3.5">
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
              placeholder={`Ask ${brandName} or search projects, leads, proposals...`}
              className="w-full resize-none bg-transparent text-[14px] text-[var(--hq-text)] placeholder:text-[var(--hq-text-muted)] outline-none"
            />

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
                    className="appearance-none rounded-full border border-[var(--hq-border)] bg-[var(--hq-canvas)] py-1 pr-6 pl-7 text-xs font-medium text-[var(--hq-text)] outline-none transition hover:border-[var(--hq-text-muted)]"
                  >
                    <option value="all">All ({items.length})</option>
                    <option value="project">Projects</option>
                    <option value="lead">Leads</option>
                    <option value="proposal">Proposals</option>
                    <option value="email">Emails</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-[var(--hq-text-muted)]" />
                </label>

                <label className="relative inline-flex items-center">
                  <select
                    aria-label="Filter by workspace"
                    value={workspaceFilter}
                    onChange={(e) =>
                      setWorkspaceFilter(e.target.value as "all" | "client" | "internal")
                    }
                    className="appearance-none rounded-full border border-[var(--hq-border)] bg-[var(--hq-canvas)] py-1 pr-6 pl-3 text-xs font-medium text-[var(--hq-text)] outline-none transition hover:border-[var(--hq-text-muted)]"
                  >
                    <option value="all">Client + Internal</option>
                    <option value="client">Client only</option>
                    <option value="internal">Internal labs</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-[var(--hq-text-muted)]" />
                </label>

                <label className="relative inline-flex items-center">
                  <Folder className="pointer-events-none absolute left-2.5 h-3 w-3 text-emerald-600" />
                  <select
                    aria-label="Scope to project"
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="max-w-[165px] appearance-none truncate rounded-full border border-[var(--hq-border)] bg-[var(--hq-canvas)] py-1 pr-6 pl-7 text-xs font-medium text-[var(--hq-text)] outline-none transition hover:border-[var(--hq-text-muted)]"
                  >
                    <option value="all">All workspaces</option>
                    {projectOptions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-[var(--hq-text-muted)]" />
                </label>
              </div>

              <div className="flex items-center gap-1.5">
                <span
                  title="Voice search ready"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--hq-text-muted)]"
                >
                  <Mic className="h-3.5 w-3.5" />
                </span>
                <button
                  type="submit"
                  aria-label="Start session or open top match"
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
          </div>

          {/* Docked Tool Integration Strip with Real Brand Logos */}
          <AnimatePresence>
            {showToolsStrip ? (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hq-border-subtle)] bg-[var(--hq-composer-strip)] px-4 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => setActiveTool("github")}
                  className="flex items-center gap-2 text-xs font-medium text-[var(--hq-text-secondary)] transition hover:text-[var(--hq-text)]"
                >
                  <Plug className="h-3.5 w-3.5" />
                  Connect your tools to {brandName}
                </button>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { key: "github", label: "Connect GitHub" },
                      { key: "vercel", label: "Connect Vercel" },
                      { key: "figma", label: "Connect Figma" },
                      { key: "notion", label: "Connect Notion" },
                      { key: "gmail", label: "Connect Gmail" },
                      { key: "calendar", label: "Connect Google Calendar" },
                      { key: "meet", label: "Connect Google Meet" },
                      { key: "supabase", label: "Connect Supabase" },
                    ] as const
                  ).map((tool) => {
                    const isConn = Boolean(connectedSummary?.[tool.key]);
                    return (
                    <button
                      key={tool.key}
                      type="button"
                      onClick={() => setActiveTool(tool.key)}
                      aria-label={tool.label}
                      data-tip={isConn ? `${tool.label} (Connected)` : tool.label}
                      data-side="top"
                      className="relative inline-flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-[var(--hq-text)] transition hover:border-[var(--hq-border)] hover:bg-[var(--hq-surface)]"
                    >
                      {renderToolIcon(tool.key, "h-3.5 w-3.5")}
                      {isConn ? (
                        <span className="absolute right-0.5 bottom-0.5 h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      ) : null}
                    </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setShowToolsStrip(false)}
                    aria-label="Dismiss"
                    className="ml-1 rounded p-0.5 text-[var(--hq-text-muted)] hover:text-[var(--hq-text)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </form>

        {/* Live Search Results OR Centered Quick Action Chips */}
        {query.trim().length > 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="overflow-hidden rounded-2xl border border-[var(--hq-border)] bg-[var(--hq-surface)] shadow-xs"
          >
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
                          <span className="rounded border border-[var(--hq-border)] bg-[var(--hq-well)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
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
          </motion.div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {quickChips.map((chip) => {
              const Icon = chip.icon;
              return (
                <motion.div key={chip.label} whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    href={chip.href}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hq-border)] bg-[var(--hq-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--hq-text)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:border-[var(--hq-text-muted)]"
                  >
                    <Icon className="h-3.5 w-3.5 text-[var(--hq-text-muted)]" />
                    {chip.label}
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>

      {/* Bottom "Start from a template" 2-Column Starter Cards (@adriankuleszo exact feel) */}
      <section className="mt-12 pt-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-[var(--hq-text)]">Start from a workflow</h2>
          <Link
            href="/hq/projects"
            className="text-xs text-[var(--hq-text-muted)] transition hover:text-[var(--hq-text)]"
          >
            See all
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <motion.div whileHover={{ y: -2 }} transition={{ type: "spring", stiffness: 400, damping: 28 }}>
            <Link
              href="/hq/leads"
              className="flex h-full items-center justify-between gap-4 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-4 shadow-[var(--hq-card-shadow)] transition hover:border-[var(--hq-text-muted)]"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[var(--hq-text)]">
                  Proposal & kickoff review
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--hq-text-muted)]">
                  Refine an inbound brief and send a 1-click portal proposal
                </p>
              </div>
              <div className="hidden shrink-0 rounded-lg border border-[var(--hq-border)] bg-[var(--hq-well)] px-2.5 py-2 text-right font-mono text-[10px] text-[var(--hq-text-secondary)] sm:block">
                <p className="font-semibold text-[var(--hq-text)]">Proposal</p>
                <p className="mt-0.5 text-emerald-600">Magic link →</p>
              </div>
            </Link>
          </motion.div>

          <motion.div whileHover={{ y: -2 }} transition={{ type: "spring", stiffness: 400, damping: 28 }}>
            <Link
              href={nextClientProjectHref}
              className="flex h-full items-center justify-between gap-4 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-4 shadow-[var(--hq-card-shadow)] transition hover:border-[var(--hq-text-muted)]"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[var(--hq-text)]">
                  Weekly checkpoint drop
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--hq-text-muted)]">
                  Summarize merged PRs & Vercel preview for client sign-off
                </p>
              </div>
              <div className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-[var(--hq-border)] bg-[var(--hq-well)] px-2.5 py-2 sm:flex">
                <GitHubLogo className="h-3.5 w-3.5 text-[var(--hq-text)]" />
                <VercelLogo className="h-3 w-3 text-[var(--hq-text)]" />
                <FigmaLogo className="h-3.5 w-3.5" />
              </div>
            </Link>
          </motion.div>
        </div>
      </section>

      <ToolConnectSheet
        activeTool={activeTool}
        onClose={() => setActiveTool(null)}
        projectOptions={projectOptions}
        googleStatus={googleStatus}
        connectedSummary={connectedSummary}
      />
    </div>
  );
}

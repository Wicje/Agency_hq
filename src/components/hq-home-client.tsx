"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  GripVertical,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  ClientBrandMark,
  GitHubLogo,
  GoogleCalendarLogo,
  GoogleMeetLogo,
  VercelLogo,
} from "@/components/brand-logos";
import { Avatar } from "@/components/fabricui/avatar";
import { Badge } from "@/components/fabricui/badge";
import { Button } from "@/components/fabricui/button";
import { ContextMenu, type ContextMenuItem } from "@/components/fabricui/context-menu";
import { Progress } from "@/components/fabricui/progress";
import { PullToRefresh } from "@/components/fabricui/pull-refresh";
import { toast } from "@/components/fabricui/toast";
import { STATUS_META, type ProjectStatus } from "@/lib/domain";

export interface HomeClientRow {
  id: string;
  name: string;
  company: string | null;
  status: ProjectStatus;
  progressPct: number;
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
  isMeet?: boolean;
}

export interface HomeActivityItem {
  id: string;
  source: string;
  title: string;
  projectName: string;
  projectId: string;
  url: string | null;
  createdLabel: string;
}

type ColumnKey = "todo" | "doing" | "scheduled" | "completed";

const COLUMN_META: Array<{ key: ColumnKey; title: string; emptyText: string }> = [
  { key: "todo", title: "To do", emptyText: "No urgent items right now." },
  { key: "doing", title: "Doing", emptyText: "Drag a card here to start working on it." },
  { key: "scheduled", title: "Scheduled", emptyText: "No upcoming meetings scheduled." },
  { key: "completed", title: "Completed", emptyText: "Drag finished cards here." },
];

const STORAGE_KEY = "hq_home_board_overrides_v1";

export function HqHomeClient({
  todayLabel,
  clientRows,
  initialColumns,
  activityItems,
}: {
  todayLabel: string;
  clientRows: HomeClientRow[];
  initialColumns: Record<ColumnKey, HomeTaskCard[]>;
  activityItems: HomeActivityItem[];
}) {
  const router = useRouter();
  const [columns, setColumns] = useState<Record<ColumnKey, HomeTaskCard[]>>(initialColumns);
  const [dragged, setDragged] = useState<{ cardId: string; from: ColumnKey } | null>(null);
  const [dropTarget, setDropTarget] = useState<ColumnKey | null>(null);
  const [syncingGithub, setSyncingGithub] = useState(false);

  // Restore user-moved column overrides from localStorage so moves persist cleanly
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const overrides = JSON.parse(raw) as Record<string, ColumnKey>;
      const allCards = [
        ...initialColumns.todo,
        ...initialColumns.doing,
        ...initialColumns.scheduled,
        ...initialColumns.completed,
      ];
      const next: Record<ColumnKey, HomeTaskCard[]> = {
        todo: [],
        doing: [],
        scheduled: [],
        completed: [],
      };
      for (const card of allCards) {
        const defaultCol: ColumnKey = initialColumns.todo.some((c) => c.id === card.id)
          ? "todo"
          : initialColumns.doing.some((c) => c.id === card.id)
            ? "doing"
            : initialColumns.scheduled.some((c) => c.id === card.id)
              ? "scheduled"
              : "completed";
        const targetCol = overrides[card.id] ?? defaultCol;
        next[targetCol].push(card);
      }
      setColumns(next);
    } catch {
      // ignore storage errors
    }
  }, [initialColumns]);

  const persistMove = (cardId: string, to: ColumnKey) => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const overrides: Record<string, ColumnKey> = raw ? JSON.parse(raw) : {};
      overrides[cardId] = to;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
    } catch {
      // ignore
    }
  };

  const moveCard = (cardId: string, from: ColumnKey, to: ColumnKey) => {
    if (from === to) return;
    setColumns((prev) => {
      const sourceList = prev[from];
      const card = sourceList.find((c) => c.id === cardId);
      if (!card) return prev;
      return {
        ...prev,
        [from]: sourceList.filter((c) => c.id !== cardId),
        [to]: [card, ...prev[to]],
      };
    });
    persistMove(cardId, to);
    const label = COLUMN_META.find((m) => m.key === to)?.title ?? to;
    toast.success(`Moved to ${label}`, { duration: 2000 });
  };

  const syncGitHub = async () => {
    setSyncingGithub(true);
    try {
      const res = await fetch("/api/integrations/github/sync", { method: "POST" });
      const data = (await res.json()) as { message?: string; synced?: number; error?: string };
      if (!res.ok) {
        toast.error(data.error || "Could not sync GitHub activity");
      } else {
        toast.success(data.message || "GitHub activity synced");
        router.refresh();
      }
    } catch {
      toast.error("Network error while syncing GitHub");
    } finally {
      setSyncingGithub(false);
    }
  };

  const cardContextItems: ContextMenuItem[] = [
    { group: "Move card to" },
    { id: "move:todo", text: "To do" },
    { id: "move:doing", text: "Doing" },
    { id: "move:scheduled", text: "Scheduled" },
    { id: "move:completed", text: "Completed" },
    { sep: true },
    { id: "open", text: "Open workspace" },
  ];

  const findCardByElement = (
    el: HTMLElement,
  ): { card: HomeTaskCard; col: ColumnKey } | null => {
    const node = el.closest<HTMLElement>("[data-card-id]");
    if (!node) return null;
    const id = node.dataset.cardId;
    const col = node.dataset.cardCol as ColumnKey | undefined;
    if (!id || !col) return null;
    const card = columns[col].find((c) => c.id === id);
    return card ? { card, col } : null;
  };

  return (
    <div className="space-y-8 font-sans">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-[var(--fabric-text-dim)]">{todayLabel}</p>
          <h1 className="mt-0.5 text-[24px] font-semibold tracking-[-0.025em] text-[var(--fabric-text)]">
            Studio overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={syncGitHub}
            disabled={syncingGithub}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncingGithub ? "animate-spin" : ""}`} />
            {syncingGithub ? "Syncing GitHub…" : "Sync GitHub"}
          </Button>
          <Link href="/hq/search">
            <Button type="button" variant="primary" size="sm">
              Connect tools
            </Button>
          </Link>
        </div>
      </div>

      {/* Top Grid: Projects Smooth Progress Table (Fixes Screenshot 1) + Pull-to-Refresh Live Team Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="overflow-hidden rounded-[15px] border border-[var(--fabric-line)] bg-[var(--fabric-surface)] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[var(--fabric-line)] px-5 py-3.5">
            <div>
              <h2 className="text-[13.5px] font-semibold text-[var(--fabric-text)]">
                Active projects
              </h2>
              <p className="text-[12px] text-[var(--fabric-text-dim)]">
                Delivery progress across client builds and studio labs
              </p>
            </div>
            <Link
              href="/hq/projects"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--fabric-text-mid)] hover:text-[var(--fabric-text)]"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[var(--fabric-hairline)]">
            {clientRows.map((row) => (
              <Link
                key={row.id}
                href={`/hq/projects/${row.id}`}
                className="grid grid-cols-12 items-center gap-4 px-5 py-3.5 transition-colors hover:bg-[var(--fabric-tint)]"
              >
                <div className="col-span-5 flex min-w-0 items-center gap-3">
                  <ClientBrandMark seed={row.company || row.name} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[var(--fabric-text)]">
                      {row.name}
                    </p>
                    <p className="truncate text-[11.5px] text-[var(--fabric-text-dim)]">
                      {STATUS_META[row.status]?.label ?? row.status} · {row.lastUpdateLabel}
                    </p>
                  </div>
                </div>

                {/* Smooth Fabric Kit Horizontal Progress Bar (replaces segmented dashes) */}
                <div className="col-span-5">
                  <Progress
                    value={row.progressPct}
                    size="sm"
                    state={row.status === "completed" ? "done" : row.isStale ? "paused" : undefined}
                    aria-label={`${row.name} progress`}
                  />
                </div>

                <div className="col-span-2 text-right">
                  <span className="tabular-nums text-[12px] font-medium text-[var(--fabric-text-mid)]">
                    {row.progressPct}%
                  </span>
                </div>
              </Link>
            ))}

            {clientRows.length === 0 ? (
              <div className="px-5 py-10 text-center text-[13px] text-[var(--fabric-text-dim)]">
                No active projects yet.{" "}
                <Link href="/hq/projects" className="font-medium text-[var(--fabric-text)] underline">
                  Create your first project
                </Link>
                .
              </div>
            ) : null}
          </div>
        </section>

        {/* Live Team & GitHub Build Activity Feed with Fabric Kit PullToRefresh */}
        <section className="flex flex-col overflow-hidden rounded-[15px] border border-[var(--fabric-line)] bg-[var(--fabric-surface)] lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[var(--fabric-line)] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <GitHubLogo className="h-4 w-4 text-[var(--fabric-text)]" />
              <div>
                <h2 className="text-[13.5px] font-semibold text-[var(--fabric-text)]">
                  Team build activity
                </h2>
                <p className="text-[11.5px] text-[var(--fabric-text-dim)]">
                  Pull down to sync co-founder GitHub pushes &amp; previews
                </p>
              </div>
            </div>
            <Badge variant={activityItems.length > 0 ? "success" : "default"}>
              {activityItems.length} events
            </Badge>
          </div>

          <PullToRefresh
            className="h-[290px] w-full"
            onRefresh={syncGitHub}
            labels={{
              pull: "Pull to sync GitHub commits",
              release: "Release to sync team pushes",
              refreshing: "Checking GitHub & Vercel…",
              done: "Up to date",
            }}
          >
            <div className="divide-y divide-[var(--fabric-hairline)]">
              {activityItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 px-4 py-3 text-[12.5px]"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--fabric-line)] bg-[var(--fabric-panel)]">
                      {item.source === "vercel" ? (
                        <VercelLogo className="h-3 w-3 text-[var(--fabric-text)]" />
                      ) : (
                        <GitHubLogo className="h-3.5 w-3.5 text-[var(--fabric-text)]" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="line-clamp-2 font-medium text-[var(--fabric-text)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--fabric-text-dim)]">
                        <Link
                          href={`/hq/projects/${item.projectId}`}
                          className="hover:text-[var(--fabric-text)] hover:underline"
                        >
                          {item.projectName}
                        </Link>{" "}
                        · {item.createdLabel}
                      </p>
                    </div>
                  </div>
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 text-[var(--fabric-text-dim)] hover:text-[var(--fabric-text)]"
                      aria-label="Open commit or deployment"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </div>
              ))}

              {activityItems.length === 0 ? (
                <div className="px-5 py-10 text-center text-[12.5px] text-[var(--fabric-text-dim)]">
                  No GitHub commits synced yet. Connect a repo in{" "}
                  <Link href="/hq/search" className="font-medium text-[var(--fabric-text)] underline">
                    Connect tools
                  </Link>{" "}
                  and pull down to sync.
                </div>
              ) : null}
            </div>
          </PullToRefresh>
        </section>
      </div>

      {/* Interactive 4-Column Movable Board (To do · Doing · Scheduled · Completed) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[14.5px] font-semibold text-[var(--fabric-text)]">
              Studio board
            </h2>
            <p className="text-[12px] text-[var(--fabric-text-dim)]">
              Drag cards between columns — or right-click any card to move it.
            </p>
          </div>
          <Link href="/hq/projects">
            <Button type="button" variant="ghost" size="sm">
              <Plus className="h-3.5 w-3.5" />
              New project
            </Button>
          </Link>
        </div>

        <ContextMenu
          label="Move card"
          selector="[data-card-id]"
          items={cardContextItems}
          onSelect={(item, target) => {
            const match = findCardByElement(target);
            if (!match) return;
            if (item.id === "open") {
              router.push(match.card.href);
              return;
            }
            if (item.id.startsWith("move:")) {
              const dest = item.id.slice("move:".length) as ColumnKey;
              moveCard(match.card.id, match.col, dest);
            }
          }}
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {COLUMN_META.map((col) => {
              const cards = columns[col.key];
              const isOver = dropTarget === col.key;
              return (
                <section
                  key={col.key}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dropTarget !== col.key) setDropTarget(col.key);
                  }}
                  onDragLeave={() => {
                    if (dropTarget === col.key) setDropTarget(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDropTarget(null);
                    if (dragged) {
                      moveCard(dragged.cardId, dragged.from, col.key);
                      setDragged(null);
                    }
                  }}
                  className={`flex min-h-[260px] flex-col rounded-[15px] border p-3 transition-colors ${
                    isOver
                      ? "border-[var(--fabric-text)] bg-[var(--fabric-raised)]"
                      : "border-[var(--fabric-line)] bg-[var(--fabric-panel)]"
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between px-1">
                    <span className="text-[13px] font-semibold text-[var(--fabric-text)]">
                      {col.title}
                    </span>
                    <Badge variant="default">{cards.length}</Badge>
                  </div>

                  <div className="flex-1 space-y-2.5">
                    {cards.map((card) => (
                      <div
                        key={card.id}
                        draggable
                        data-card-id={card.id}
                        data-card-col={col.key}
                        onDragStart={() => setDragged({ cardId: card.id, from: col.key })}
                        onDragEnd={() => {
                          setDragged(null);
                          setDropTarget(null);
                        }}
                        className="group cursor-grab rounded-[12px] border border-[var(--fabric-line)] bg-[var(--fabric-surface)] transition hover:border-[var(--fabric-line-hi)] active:cursor-grabbing"
                      >
                        <div className="p-3.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-start gap-2">
                              <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--fabric-text-dim)] opacity-50 group-hover:opacity-100" />
                              <Link
                                href={card.href}
                                className="line-clamp-2 text-[13px] font-medium leading-snug text-[var(--fabric-text)] hover:underline"
                              >
                                {card.title}
                              </Link>
                            </div>
                            <Avatar name={card.assigneeInitial} size="xs" decorative />
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2 text-[11.5px]">
                            <span className="flex min-w-0 items-center gap-1.5 text-[var(--fabric-text-mid)]">
                              {card.isMeet ? (
                                <GoogleMeetLogo className="h-3.5 w-3.5 shrink-0" />
                              ) : card.clientSeed === "__calendar__" ? (
                                <GoogleCalendarLogo className="h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <ClientBrandMark seed={card.clientSeed} size="sm" />
                              )}
                              <span className="truncate">{card.clientLabel}</span>
                            </span>

                            <span
                              className={`inline-flex shrink-0 items-center gap-1 font-medium tabular-nums ${
                                card.dueTone === "overdue"
                                  ? "text-[var(--fabric-danger)]"
                                  : card.dueTone === "today"
                                    ? "text-amber-600"
                                    : "text-[var(--fabric-text-dim)]"
                              }`}
                            >
                              <Calendar className="h-3 w-3" />
                              {card.dueLabel}
                            </span>
                          </div>
                        </div>

                        <div className="border-t border-[var(--fabric-hairline)] px-3.5 py-2 text-[11px] text-[var(--fabric-text-dim)]">
                          {card.createdLabel}
                        </div>
                      </div>
                    ))}

                    {cards.length === 0 ? (
                      <div className="rounded-[12px] border border-dashed border-[var(--fabric-line)] px-4 py-8 text-center text-[12px] text-[var(--fabric-text-dim)]">
                        {col.emptyText}
                      </div>
                    ) : null}
                  </div>
                </section>
              );
            })}
          </div>
        </ContextMenu>
      </div>
    </div>
  );
}

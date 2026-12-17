"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BarChart3,
  Bell,
  Calendar,
  FolderKanban,
  Home,
  Inbox,
  Mail,
  Menu,
  Plus,
  Search,
  X,
} from "lucide-react";
import { ClientBrandMark, StudioMark } from "@/components/brand-logos";
import { Avatar } from "@/components/fabricui/avatar";
import { Badge } from "@/components/fabricui/badge";
import { Button } from "@/components/fabricui/button";
import { CommandMenu, type CommandGroup } from "@/components/fabricui/command";
import { DropdownMenu, type DropdownMenuItem } from "@/components/fabricui/dropdown";
import { Progress } from "@/components/fabricui/progress";
import { PullCord } from "@/components/fabricui/pull-cord";
import { Toaster, toast } from "@/components/fabricui/toast";
import { TooltipProvider } from "@/components/fabricui/tooltip";
import { STATUS_META, type ProjectStatus } from "@/lib/domain";
import { cn } from "@/lib/utils";

export interface RailClientItem {
  id: string;
  name: string;
  company: string | null;
  status: string;
}

interface HqShellProps {
  brandName: string;
  user: {
    name: string;
    email: string;
  };
  railClients: RailClientItem[];
  counts: {
    projects: number;
    pendingProposals: number;
    emails: number;
    setupCompleted: number;
    setupTotal: number;
  };
  children: React.ReactNode;
}

function getPageTitle(pathname: string): { title: string; badge?: string } {
  if (pathname === "/hq") return { title: "Home" };
  if (pathname.startsWith("/hq/search")) return { title: "New session" };
  if (pathname.startsWith("/hq/calendar")) return { title: "Calendar" };
  if (pathname.startsWith("/hq/comms")) return { title: "Inbox" };
  if (pathname.startsWith("/hq/analytics")) return { title: "Analytics" };
  if (pathname === "/hq/projects") return { title: "Projects" };
  if (pathname.startsWith("/hq/projects/")) return { title: "Project workspace", badge: "Active" };
  if (pathname.startsWith("/hq/leads")) return { title: "Leads & proposals" };
  if (pathname.startsWith("/hq/outbox")) return { title: "Outbox" };
  return { title: "HQ" };
}

export function HqShell({
  brandName,
  user,
  railClients,
  counts,
  children,
}: HqShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const logoutFormRef = useRef<HTMLFormElement>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("hq_theme");
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
    }
  }, []);

  const applyTheme = (next: "light" | "dark") => {
    setTheme(next);
    window.localStorage.setItem("hq_theme", next);
    toast.info(next === "dark" ? "Switched to Obsidian dark mode" : "Switched to crisp light mode", {
      duration: 2200,
    });
  };

  const pageMeta = getPageTitle(pathname);

  const navItems = useMemo(
    () => [
      { id: "home", label: "Home", icon: Home, href: "/hq", exact: true },
      { id: "search", label: "New session", icon: Search, href: "/hq/search" },
      { id: "calendar", label: "Calendar", icon: Calendar, href: "/hq/calendar" },
      { id: "comms", label: "Inbox", icon: Mail, href: "/hq/comms" },
      { id: "projects", label: "Projects", icon: FolderKanban, href: "/hq/projects", count: counts.projects },
      {
        id: "leads",
        label: "Leads & proposals",
        icon: Inbox,
        href: "/hq/leads",
        count: counts.pendingProposals > 0 ? counts.pendingProposals : undefined,
      },
      { id: "outbox", label: "Outbox", icon: Bell, href: "/hq/outbox", count: counts.emails },
      { id: "analytics", label: "Analytics", icon: BarChart3, href: "/hq/analytics" },
    ],
    [counts.emails, counts.pendingProposals, counts.projects],
  );

  const commandGroups = useMemo<CommandGroup[]>(() => {
    const groups: CommandGroup[] = [
      {
        name: "Workspace",
        items: [
          { id: "nav-home", label: "Home overview", href: "/hq", keys: ["G", "H"], words: "dashboard today board" },
          { id: "nav-search", label: "Start new session & connect tools", href: "/hq/search", keys: ["G", "S"], words: "prompt search github figma" },
          { id: "nav-projects", label: "All projects", href: "/hq/projects", keys: ["G", "P"], words: "clients builds" },
          { id: "nav-calendar", label: "Calendar & schedule", href: "/hq/calendar", keys: ["G", "C"], words: "meetings google" },
          { id: "nav-comms", label: "Client inbox", href: "/hq/comms", keys: ["G", "I"], words: "gmail email" },
          { id: "nav-leads", label: "Leads & proposals", href: "/hq/leads", keys: ["G", "L"], words: "pipeline quotes" },
          { id: "nav-analytics", label: "Studio analytics", href: "/hq/analytics", keys: ["G", "A"], words: "metrics revenue globe" },
          { id: "nav-outbox", label: "Email outbox", href: "/hq/outbox", words: "notifications resend" },
        ],
      },
    ];

    if (railClients.length > 0) {
      groups.push({
        name: "Projects",
        items: railClients.map((project) => ({
          id: `project-${project.id}`,
          label: project.name,
          href: `/hq/projects/${project.id}`,
          words: `${project.company || ""} ${project.status}`,
        })),
      });
    }

    groups.push({
      name: "Quick actions",
      items: [
        {
          id: "toggle-theme",
          label: theme === "light" ? "Switch to dark mode" : "Switch to light mode",
          words: "theme pull cord appearance",
        },
        { id: "open-showroom", label: "Open public showroom", href: "/", words: "landing portfolio" },
        { id: "open-inquire", label: "Open client inquiry form", href: "/inquire", words: "lead capture" },
      ],
    });

    return groups;
  }, [railClients, theme]);

  const accountMenuItems = useMemo<DropdownMenuItem[]>(
    () => [
      { id: "showroom", text: "Public showroom", kbd: "↗" },
      {
        id: "theme",
        text: theme === "light" ? "Switch to dark mode" : "Switch to light mode",
      },
      { id: "outbox", text: `Email outbox (${counts.emails})` },
      { sep: true },
      { id: "logout", text: "Sign out", danger: true },
    ],
    [counts.emails, theme],
  );

  const setupPct = Math.round(
    (counts.setupCompleted / Math.max(1, counts.setupTotal)) * 100,
  );

  const renderSidebarBody = () => (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-5">
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between border-b border-[var(--fabric-line)] px-4">
          <Link href="/hq" className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--fabric-line)] bg-[var(--fabric-surface)] text-[var(--fabric-text)]">
              <StudioMark className="h-4 w-4" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[13.5px] font-semibold tracking-[-0.01em] text-[var(--fabric-text)]">
                {brandName}
              </p>
              <p className="text-[11px] text-[var(--fabric-text-dim)]">Agency OS</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-lg p-1 text-[var(--fabric-text-mid)] hover:text-[var(--fabric-text)] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Primary Navigation */}
        <nav className="space-y-0.5 px-3" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-[10px] px-2.5 py-2 text-[13px] font-medium transition-colors",
                  isActive
                    ? "bg-[var(--fabric-raised)] text-[var(--fabric-text)]"
                    : "text-[var(--fabric-text-mid)] hover:bg-[var(--fabric-tint)] hover:text-[var(--fabric-text)]",
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0 opacity-80" strokeWidth={1.7} />
                  <span>{item.label}</span>
                </span>
                {item.count !== undefined ? (
                  <span className="tabular-nums text-[11.5px] text-[var(--fabric-text-dim)]">
                    {item.count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Compact Logo-Only PROJECTS Dock with Fabric Kit Hover Tooltips */}
        <div className="px-4 pt-1">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--fabric-text-dim)]">
              Projects
            </span>
            <Link
              href="/hq/projects"
              className="text-[11px] text-[var(--fabric-text-mid)] hover:text-[var(--fabric-text)]"
            >
              All
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {railClients.map((project) => {
              const isActive = pathname === `/hq/projects/${project.id}`;
              const statusLabel =
                STATUS_META[project.status as ProjectStatus]?.label ?? project.status;
              const tipText = `${project.name}${project.company ? ` · ${project.company}` : ""} (${statusLabel})`;
              return (
                <Link
                  key={project.id}
                  href={`/hq/projects/${project.id}`}
                  onClick={() => setMobileNavOpen(false)}
                  aria-label={tipText}
                  data-tip={tipText}
                  data-side="right"
                  className={cn(
                    "inline-flex h-8 w-8 items-center justify-center rounded-[10px] border transition-transform hover:scale-105",
                    isActive
                      ? "border-[var(--fabric-text)] bg-[var(--fabric-raised)]"
                      : "border-[var(--fabric-line)] bg-[var(--fabric-surface)] hover:border-[var(--fabric-line-hi)]",
                  )}
                >
                  <ClientBrandMark seed={project.company || project.name} size="md" />
                </Link>
              );
            })}
            <Link
              href="/hq/projects"
              aria-label="Create or browse projects"
              data-tip="New project"
              data-side="right"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-dashed border-[var(--fabric-line)] text-[var(--fabric-text-dim)] transition hover:border-[var(--fabric-line-hi)] hover:text-[var(--fabric-text)]"
            >
              <Plus className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Sidebar Footer: Public Showroom link + Fabric Kit Progress */}
      <div className="space-y-3 border-t border-[var(--fabric-line)] p-3.5">
        <Link
          href="/"
          className="flex items-center justify-between rounded-[10px] px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--fabric-text-mid)] transition hover:bg-[var(--fabric-tint)] hover:text-[var(--fabric-text)]"
        >
          <span>Public showroom</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>

        <div className="rounded-[12px] border border-[var(--fabric-line)] bg-[var(--fabric-surface)] p-3">
          <div className="mb-2 flex items-center justify-between text-[11.5px] font-medium text-[var(--fabric-text)]">
            <span>Workspace setup</span>
            <span className="tabular-nums text-[var(--fabric-text-dim)]">
              {counts.setupCompleted}/{counts.setupTotal}
            </span>
          </div>
          <Progress
            value={setupPct}
            size="sm"
            state={setupPct >= 100 ? "done" : undefined}
            aria-label="Workspace setup progress"
          />
        </div>
      </div>
    </div>
  );

  return (
    <TooltipProvider
      data-hq-theme={theme}
      data-theme={theme}
      className={cn(
        "hq-theme fui relative flex h-dvh w-full overflow-hidden bg-[var(--fabric-page)] font-sans text-[var(--fabric-text)]",
        theme === "dark" && "dark",
      )}
    >
      <form ref={logoutFormRef} action="/api/auth/logout" method="post" className="hidden" />

      {/* Fabric Kit Pull Cord — pull down to click between Light and Dark mode */}
      <div
        className="fixed top-0 right-4 z-50"
        data-tip={theme === "light" ? "Pull for dark mode" : "Pull for light mode"}
        data-side="left"
      >
        <PullCord
          checked={theme === "dark"}
          onCheckedChange={(dark) => applyTheme(dark ? "dark" : "light")}
          length={54}
          label="Pull cord for dark and light mode"
          sound
        />
      </div>

      <Toaster max={3} duration={3600} />

      {/* Desktop Pure Fabric Kit Sidebar */}
      <aside className="hidden w-[236px] shrink-0 border-r border-[var(--fabric-line)] bg-[var(--fabric-panel)] lg:block">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-[256px] border-r border-[var(--fabric-line)] bg-[var(--fabric-panel)]">
            {renderSidebarBody()}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area — Generous Margin & Padding (Fixes Screenshot 2) */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--fabric-page)]">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--fabric-line)] bg-[var(--fabric-page)] px-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <h1 className="truncate text-[14.5px] font-semibold tracking-[-0.01em] text-[var(--fabric-text)]">
              {pageMeta.title}
            </h1>
            {pageMeta.badge ? <Badge variant="success">{pageMeta.badge}</Badge> : null}
          </div>

          <div className="flex items-center gap-2 pr-10">
            <CommandMenu
              groups={commandGroups}
              triggerLabel="Search…"
              placeholder="Jump to a project, page, or action…"
              onRun={(item) => {
                if (item.id === "toggle-theme") {
                  applyTheme(theme === "light" ? "dark" : "light");
                  return;
                }
                if (item.href) {
                  router.push(item.href);
                }
              }}
            />

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => router.push("/hq/outbox")}
              aria-label="Open outbox"
              data-tip="Email outbox"
              data-side="bottom"
            >
              <Bell className="h-3.5 w-3.5" />
            </Button>

            <DropdownMenu
              label="Account menu"
              items={accountMenuItems}
              onSelect={(item) => {
                if (item.id === "showroom") router.push("/");
                else if (item.id === "theme") applyTheme(theme === "light" ? "dark" : "light");
                else if (item.id === "outbox") router.push("/hq/outbox");
                else if (item.id === "logout") logoutFormRef.current?.requestSubmit();
              }}
              trigger={
                <span className="inline-flex items-center gap-2">
                  <Avatar name={user.name} size="xs" weave status="online" decorative />
                  <span className="hidden max-w-[110px] truncate text-[12.5px] font-medium sm:inline">
                    {user.name}
                  </span>
                </span>
              }
            />
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto px-6 py-7 sm:px-10">
          <div className="mx-auto w-full max-w-[1160px] pb-14">{children}</div>
        </main>
      </div>
    </TooltipProvider>
  );
}

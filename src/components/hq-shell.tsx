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
  Search,
} from "lucide-react";
import {
  DashboardButton,
  DashboardShell,
  type DashboardShellNavItem,
  type DashboardShellNavSection,
} from "@/components/block/dashboard-shell";
import { ClientBrandMark, StudioMark } from "@/components/brand-logos";
import { Avatar } from "@/components/fabricui/avatar";
import { CommandMenu, type CommandGroup } from "@/components/fabricui/command";
import { DropdownMenu, type DropdownMenuItem } from "@/components/fabricui/dropdown";
import { Progress } from "@/components/fabricui/progress";
import { PullCord } from "@/components/fabricui/pull-cord";
import { Toaster, toast } from "@/components/fabricui/toast";
import { TooltipProvider } from "@/components/fabricui/tooltip";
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

function getPageMeta(pathname: string): { title: string; activeId: string; status?: string } {
  if (pathname === "/hq") return { title: "Home", activeId: "home" };
  if (pathname.startsWith("/hq/search")) return { title: "New session", activeId: "search" };
  if (pathname.startsWith("/hq/calendar")) return { title: "Calendar", activeId: "calendar" };
  if (pathname.startsWith("/hq/comms")) return { title: "Inbox", activeId: "comms" };
  if (pathname.startsWith("/hq/analytics")) return { title: "Analytics", activeId: "analytics" };
  if (pathname === "/hq/projects") return { title: "Projects", activeId: "projects" };
  if (pathname.startsWith("/hq/projects/")) {
    const projectId = pathname.slice("/hq/projects/".length).split("/")[0];
    return { title: "Project workspace", activeId: `client-${projectId}`, status: "Active" };
  }
  if (pathname.startsWith("/hq/leads")) return { title: "Leads & proposals", activeId: "leads" };
  if (pathname.startsWith("/hq/outbox")) return { title: "Outbox", activeId: "outbox" };
  return { title: "HQ", activeId: "home" };
}

function makeClientIcon(seed: string) {
  return function ClientIcon() {
    return <ClientBrandMark seed={seed} size="sm" />;
  };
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

  const pageMeta = getPageMeta(pathname);

  const navigation = useMemo<DashboardShellNavSection[]>(() => {
    const primary: DashboardShellNavItem[] = [
      { id: "home", label: "Home", icon: Home, href: "/hq" },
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
    ];

    const sections: DashboardShellNavSection[] = [{ id: "workspace", items: primary }];

    if (railClients.length > 0) {
      sections.push({
        id: "clients",
        title: "Clients",
        items: railClients.map((client) => ({
          id: `client-${client.id}`,
          label: client.name,
          href: `/hq/projects/${client.id}`,
          icon: makeClientIcon(client.company || client.name),
        })),
      });
    }

    return sections;
  }, [counts.emails, counts.pendingProposals, counts.projects, railClients]);

  const secondaryNavigation = useMemo<DashboardShellNavItem[]>(
    () => [
      {
        id: "showroom",
        label: "Public showroom",
        icon: ArrowUpRight,
        href: "/",
      },
    ],
    [],
  );

  const commandGroups = useMemo<CommandGroup[]>(() => {
    const groups: CommandGroup[] = [
      {
        name: "Workspace",
        items: [
          { id: "nav-home", label: "Home overview", href: "/hq", keys: ["G", "H"], words: "dashboard today" },
          { id: "nav-search", label: "Start new session", href: "/hq/search", keys: ["G", "S"], words: "prompt search" },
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
        name: "Client workspaces",
        items: railClients.map((client) => ({
          id: `client-${client.id}`,
          label: client.name,
          href: `/hq/projects/${client.id}`,
          words: `${client.company || ""} ${client.status}`,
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

  const sidebarFooter = (
    <div className="rounded-lg border border-(--obsidian-dashboard-shell-border) bg-(--obsidian-dashboard-shell-panel) p-2.5">
      <div className="mb-2 flex items-center justify-between text-[11.5px] font-medium text-(--obsidian-dashboard-shell-foreground)">
        <span>Workspace setup</span>
        <span className="tabular-nums text-(--obsidian-dashboard-shell-text-subtle)">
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
  );

  const headerActions = (
    <div className="flex items-center gap-2 pr-10">
      <CommandMenu
        groups={commandGroups}
        triggerLabel="Search…"
        placeholder="Jump to a client, page, or action…"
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

      <DashboardButton
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => router.push("/hq/outbox")}
        aria-label="Open outbox"
        data-tip="Email outbox"
        data-side="bottom"
      >
        <Bell className="h-3.5 w-3.5" />
      </DashboardButton>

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
  );

  return (
    <TooltipProvider
      data-hq-theme={theme}
      data-theme={theme}
      className={cn("hq-theme relative h-dvh w-full font-sans", theme === "dark" && "dark")}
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

      <DashboardShell
        brand={{
          name: brandName,
          description: "Agency OS",
          logo: (
            <span className="flex h-6 w-6 items-center justify-center rounded-md border border-(--obsidian-dashboard-shell-border) bg-(--obsidian-dashboard-shell-panel) text-(--obsidian-dashboard-shell-foreground)">
              <StudioMark className="h-3.5 w-3.5" />
            </span>
          ),
        }}
        navigation={navigation}
        secondaryNavigation={secondaryNavigation}
        sidebarFooter={sidebarFooter}
        activeItemId={pageMeta.activeId}
        title={pageMeta.title}
        status={pageMeta.status}
        statusTone="success"
        headerActions={headerActions}
        linkComponent={Link}
        defaultSidebarWidth={232}
        minSidebarWidth={196}
        maxSidebarWidth={320}
      >
        <div className="mx-auto w-full max-w-[1160px] pb-12">{children}</div>
      </DashboardShell>
    </TooltipProvider>
  );
}

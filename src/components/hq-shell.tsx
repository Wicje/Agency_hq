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
  LogOut,
  Mail,
  Moon,
  Search,
  Sun,
} from "lucide-react";
import {
  DashboardButton,
  DashboardMenu,
  DashboardMenuContent,
  DashboardMenuItem,
  DashboardMenuLabel,
  DashboardMenuSeparator,
  DashboardMenuTrigger,
  DashboardShell,
  type DashboardShellNavItem,
  type DashboardShellNavSection,
} from "@/components/block/dashboard-shell";
import { ClientBrandMark, StudioMark } from "@/components/brand-logos";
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        router.push("/hq/search");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    window.localStorage.setItem("hq_theme", next);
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

  const setupPct = Math.round(
    (counts.setupCompleted / Math.max(1, counts.setupTotal)) * 100,
  );

  const sidebarFooter = (
    <div className="rounded-lg border border-(--obsidian-dashboard-shell-border) bg-(--obsidian-dashboard-shell-panel) p-2.5">
      <div className="flex items-center justify-between text-[11.5px] font-medium text-(--obsidian-dashboard-shell-foreground)">
        <span>Workspace setup</span>
        <span className="tabular-nums text-(--obsidian-dashboard-shell-text-subtle)">
          {counts.setupCompleted}/{counts.setupTotal}
        </span>
      </div>
      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-(--obsidian-dashboard-shell-muted)">
        <div
          className="h-full rounded-full bg-(--obsidian-dashboard-shell-foreground) transition-all duration-300"
          style={{ width: `${setupPct}%` }}
        />
      </div>
    </div>
  );

  const headerActions = (
    <div className="flex items-center gap-1.5">
      <DashboardButton
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => router.push("/hq/search")}
        aria-label="Search workspace"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Search</span>
        <kbd className="hidden rounded border border-(--obsidian-dashboard-shell-border) px-1 text-[10px] text-(--obsidian-dashboard-shell-text-subtle) sm:inline">
          ⌘K
        </kbd>
      </DashboardButton>

      <DashboardButton
        type="button"
        variant="ghost"
        size="icon"
        onClick={toggleTheme}
        aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
        title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
      >
        {theme === "light" ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
      </DashboardButton>

      <DashboardButton
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => router.push("/hq/outbox")}
        aria-label="Open outbox"
        title="Email outbox"
      >
        <Bell className="h-3.5 w-3.5" />
      </DashboardButton>

      <DashboardMenu>
        <DashboardMenuTrigger asChild>
          <DashboardButton
            type="button"
            variant="secondary"
            size="sm"
            aria-label="Account menu"
          >
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-(--obsidian-dashboard-shell-foreground) text-[10px] font-semibold text-(--obsidian-dashboard-shell-background)">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="hidden max-w-[120px] truncate sm:inline">{user.name}</span>
          </DashboardButton>
        </DashboardMenuTrigger>
        <DashboardMenuContent align="end" className="min-w-48">
          <DashboardMenuLabel>{user.email}</DashboardMenuLabel>
          <DashboardMenuSeparator />
          <DashboardMenuItem onSelect={() => router.push("/")}>
            <ArrowUpRight className="h-3.5 w-3.5" />
            Public showroom
          </DashboardMenuItem>
          <DashboardMenuItem onSelect={toggleTheme}>
            {theme === "light" ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            {theme === "light" ? "Dark mode" : "Light mode"}
          </DashboardMenuItem>
          <DashboardMenuSeparator />
          <DashboardMenuItem
            className="text-(--obsidian-dashboard-shell-danger)"
            onSelect={() => {
              logoutFormRef.current?.requestSubmit();
            }}
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </DashboardMenuItem>
        </DashboardMenuContent>
      </DashboardMenu>
    </div>
  );

  return (
    <div
      data-hq-theme={theme}
      data-theme={theme}
      className={cn("hq-theme h-dvh w-full font-sans", theme === "dark" && "dark")}
    >
      <form ref={logoutFormRef} action="/api/auth/logout" method="post" className="hidden" />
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
    </div>
  );
}

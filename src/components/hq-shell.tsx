"use client";

import { useEffect, useState } from "react";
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
  Plus,
  Search,
  Sparkles,
  Sun,
} from "lucide-react";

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

const RAIL_COLORS = [
  "bg-emerald-600 text-white",
  "bg-blue-600 text-white",
  "bg-violet-600 text-white",
  "bg-orange-600 text-white",
  "bg-rose-600 text-white",
  "bg-teal-600 text-white",
];

function getInitials(label: string): string {
  const parts = label.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase().slice(0, 2);
}

function getBreadcrumb(pathname: string): { parent?: string; current: string } {
  if (pathname === "/hq") return { current: "Home" };
  if (pathname.startsWith("/hq/search")) return { parent: "Home", current: "Search & Session" };
  if (pathname.startsWith("/hq/calendar")) return { current: "Calendar" };
  if (pathname.startsWith("/hq/comms")) return { current: "Client Comms" };
  if (pathname.startsWith("/hq/analytics")) return { current: "Analytics" };
  if (pathname === "/hq/projects") return { current: "Projects" };
  if (pathname.startsWith("/hq/projects/")) return { parent: "Projects", current: "Workspace" };
  if (pathname.startsWith("/hq/leads")) return { current: "Leads & Proposals" };
  if (pathname.startsWith("/hq/outbox")) return { current: "Email Outbox" };
  return { current: "HQ" };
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
  const [theme, setTheme] = useState<"dark" | "light">("dark");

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
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    window.localStorage.setItem("hq_theme", next);
  };

  const breadcrumb = getBreadcrumb(pathname);

  const navItems = [
    { href: "/hq", label: "Home", icon: Home, exact: true },
    { href: "/hq/search", label: "New Session", icon: Sparkles, shortcut: "⌘K" },
    { href: "/hq/calendar", label: "Calendar", icon: Calendar },
    { href: "/hq/comms", label: "Client Comms", icon: Mail },
    { href: "/hq/projects", label: "Projects", icon: FolderKanban, count: counts.projects },
    {
      href: "/hq/leads",
      label: "Leads & Proposals",
      icon: Inbox,
      count: counts.pendingProposals > 0 ? counts.pendingProposals : undefined,
      highlightCount: counts.pendingProposals > 0,
    },
    { href: "/hq/outbox", label: "Email Outbox", icon: Bell, count: counts.emails },
    { href: "/hq/analytics", label: "Analytics", icon: BarChart3 },
  ];

  return (
    <div
      data-hq-theme={theme}
      className="hq-theme flex min-h-screen bg-[var(--hq-canvas)] text-[var(--hq-text)] transition-colors duration-150"
    >
      {/* Far-Left Ultra-Slim Client Switcher Rail (48px — @leobenzoni signature) */}
      <aside className="hidden w-12 shrink-0 flex-col items-center justify-between border-r border-[var(--hq-border)] bg-[var(--hq-rail)] py-2.5 lg:flex">
        <div className="flex flex-col items-center gap-2">
          <Link
            href="/hq"
            title="HQ Home"
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
              pathname === "/hq"
                ? "bg-[var(--hq-cta-bg)] text-[var(--hq-cta-text)]"
                : "text-[var(--hq-text-secondary)] hover:bg-[var(--hq-pill-active)] hover:text-[var(--hq-text)]"
            }`}
          >
            <Home className="h-4 w-4" strokeWidth={1.75} />
          </Link>

          <div className="my-1 h-px w-5 bg-[var(--hq-border)]" />

          {railClients.map((client, idx) => {
            const label = client.company || client.name;
            const isActive = pathname === `/hq/projects/${client.id}`;
            return (
              <Link
                key={client.id}
                href={`/hq/projects/${client.id}`}
                title={`${client.name} (${client.status})`}
                className={`flex h-7 w-7 items-center justify-center rounded-lg font-mono text-[11px] font-semibold transition ${
                  RAIL_COLORS[idx % RAIL_COLORS.length]
                } ${isActive ? "ring-2 ring-[var(--hq-text)] ring-offset-2 ring-offset-[var(--hq-rail)]" : "opacity-85 hover:opacity-100"}`}
              >
                {getInitials(label)}
              </Link>
            );
          })}

          <Link
            href="/hq/projects"
            title="All projects / New client"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-dashed border-[var(--hq-border)] text-[var(--hq-text-muted)] transition hover:border-[var(--hq-text-secondary)] hover:text-[var(--hq-text)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "dark" ? "Switch to crisp light mode" : "Switch to obsidian dark mode"}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--hq-text-secondary)] transition hover:bg-[var(--hq-pill-active)] hover:text-[var(--hq-text)]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <form action="/api/auth/logout" method="post">
            <button
              type="submit"
              title={`Signed in as ${user.email} — click to sign out`}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--hq-border)] bg-[var(--hq-surface)] font-mono text-[11px] font-semibold text-[var(--hq-text)] transition hover:border-[var(--hq-text-secondary)]"
            >
              {getInitials(user.name)}
            </button>
          </form>
        </div>
      </aside>

      {/* Secondary Studio Workspace Sidebar (220px — @leobenzoni signature) */}
      <aside className="hidden w-[220px] shrink-0 flex-col justify-between border-r border-[var(--hq-border)] bg-[var(--hq-sidebar)] lg:flex">
        <div>
          {/* Top Studio Header (44px) */}
          <div className="flex h-11 items-center justify-between border-b border-[var(--hq-border)] px-3.5">
            <Link href="/hq" className="flex min-w-0 items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border border-[var(--hq-border)] bg-[var(--hq-surface)] font-mono text-[10px] font-bold text-[var(--hq-text)]">
                {getInitials(brandName).slice(0, 1)}
              </span>
              <span className="truncate text-[13px] font-semibold tracking-tight text-[var(--hq-text)]">
                {brandName}
              </span>
            </Link>
            <div className="flex items-center gap-1">
              <Link
                href="/hq/outbox"
                title="Email Outbox"
                className="relative flex h-6 w-6 items-center justify-center rounded-md text-[var(--hq-text-muted)] transition hover:bg-[var(--hq-pill-active)] hover:text-[var(--hq-text)]"
              >
                <Bell className="h-3.5 w-3.5" strokeWidth={1.6} />
                {counts.pendingProposals > 0 ? (
                  <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-amber-500" />
                ) : null}
              </Link>
              <Link
                href="/hq/search"
                title="Search & Start Session (⌘K)"
                className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--hq-text-muted)] transition hover:bg-[var(--hq-pill-active)] hover:text-[var(--hq-text)]"
              >
                <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Link>
            </div>
          </div>

          {/* Primary Nav */}
          <nav className="space-y-0.5 p-2.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition ${
                    isActive
                      ? "bg-[var(--hq-pill-active)] text-[var(--hq-text)]"
                      : "text-[var(--hq-text-secondary)] hover:bg-[var(--hq-pill-active)]/60 hover:text-[var(--hq-text)]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-3.5 w-3.5 opacity-80" strokeWidth={1.65} />
                    {item.label}
                  </span>
                  {item.shortcut ? (
                    <span className="font-mono text-[10px] text-[var(--hq-text-muted)]">
                      {item.shortcut}
                    </span>
                  ) : item.count !== undefined ? (
                    <span
                      className={`font-mono text-[11px] ${
                        item.highlightCount
                          ? "rounded-full bg-amber-500/20 px-1.5 py-0.2 text-amber-400"
                          : "text-[var(--hq-text-muted)]"
                      }`}
                    >
                      {item.count}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Pinned Setup Pill & Showroom Link */}
        <div className="space-y-2 p-2.5">
          <Link
            href="/"
            className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-[var(--hq-text-muted)] transition hover:bg-[var(--hq-pill-active)] hover:text-[var(--hq-text)]"
          >
            <span>Public Showroom</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>

          <Link
            href="/hq/search"
            className="flex items-center justify-between rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] px-3 py-2 text-xs transition hover:border-[var(--hq-text-muted)]"
          >
            <span className="flex items-center gap-2 font-medium text-[var(--hq-text)]">
              <span className="h-2.5 w-2.5 rounded-full border border-[var(--hq-text-muted)]" />
              Getting started
            </span>
            <span className="font-mono text-[11px] text-[var(--hq-text-muted)]">
              {counts.setupCompleted} of {counts.setupTotal}
            </span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Exact 44px Sticky Top Bar */}
        <header className="sticky top-0 z-30 flex h-11 items-center justify-between border-b border-[var(--hq-border)] bg-[var(--hq-canvas)]/95 px-5 backdrop-blur-xs">
          <div className="flex items-center gap-2 text-[13px]">
            {breadcrumb.parent ? (
              <>
                <span className="text-[var(--hq-text-muted)]">{breadcrumb.parent}</span>
                <span className="text-[var(--hq-text-muted)]">/</span>
              </>
            ) : null}
            <span className="font-medium text-[var(--hq-text)]">{breadcrumb.current}</span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/hq/search"
              className="hidden items-center gap-2 rounded-lg border border-[var(--hq-border)] bg-[var(--hq-surface)] px-2.5 py-1 text-xs text-[var(--hq-text-muted)] transition hover:text-[var(--hq-text)] sm:inline-flex"
            >
              <Search className="h-3 w-3" />
              <span>Search or start session...</span>
              <kbd className="rounded border border-[var(--hq-border)] px-1 font-mono text-[10px]">
                ⌘K
              </kbd>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--hq-border)] text-[var(--hq-text-secondary)] lg:hidden"
              title="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <form action="/api/auth/logout" method="post" className="lg:hidden">
              <button
                type="submit"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--hq-border)] text-[var(--hq-text-secondary)]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </header>

        {/* Mobile Nav Strip */}
        <nav className="flex items-center gap-2 overflow-x-auto border-b border-[var(--hq-border)] bg-[var(--hq-sidebar)] px-4 py-2 text-xs lg:hidden">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-md px-2.5 py-1 font-medium text-[var(--hq-text-secondary)] hover:bg-[var(--hq-pill-active)] hover:text-[var(--hq-text)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-7 md:px-10">{children}</main>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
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
import { ClientBrandMark, StudioMark } from "@/components/brand-logos";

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

function getBreadcrumb(pathname: string): { parent?: string; current: string } {
  if (pathname === "/hq") return { current: "Home" };
  if (pathname.startsWith("/hq/search")) return { parent: "Home", current: "New session" };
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

  const breadcrumb = getBreadcrumb(pathname);

  const navItems = [
    { href: "/hq", label: "Home", icon: Home, exact: true },
    { href: "/hq/search", label: "New session", icon: Sparkles, shortcut: "⌘K" },
    { href: "/hq/calendar", label: "Calendar", icon: Calendar },
    { href: "/hq/comms", label: "Inbox", icon: Mail },
    { href: "/hq/projects", label: "Projects", icon: FolderKanban, count: counts.projects },
    {
      href: "/hq/leads",
      label: "Leads & Proposals",
      icon: Inbox,
      count: counts.pendingProposals > 0 ? counts.pendingProposals : undefined,
      highlightCount: counts.pendingProposals > 0,
    },
    { href: "/hq/outbox", label: "Outbox", icon: Bell, count: counts.emails },
    { href: "/hq/analytics", label: "Analytics", icon: BarChart3 },
  ];

  return (
    <div
      data-hq-theme={theme}
      className="hq-theme flex min-h-screen bg-[var(--hq-canvas)] text-[var(--hq-text)] transition-colors duration-200"
    >
      {/* Far-Left Ultra-Slim Client Switcher Rail (48px — @leobenzoni Post 2) */}
      <aside className="hidden w-12 shrink-0 flex-col items-center justify-between border-r border-[var(--hq-border)] bg-[var(--hq-rail)] py-2.5 lg:flex">
        <div className="flex flex-col items-center gap-2">
          <Link
            href="/hq"
            title="HQ Home"
            className={`flex h-7 w-7 items-center justify-center rounded-[7px] transition ${
              pathname === "/hq"
                ? "bg-[var(--hq-cta-bg)] text-[var(--hq-cta-text)] shadow-2xs"
                : "text-[var(--hq-text-secondary)] hover:bg-[var(--hq-pill-active)] hover:text-[var(--hq-text)]"
            }`}
          >
            <Home className="h-3.5 w-3.5" strokeWidth={1.85} />
          </Link>

          <div className="my-0.5 h-px w-5 bg-[var(--hq-border)]" />

          {railClients.map((client) => {
            const isActive = pathname === `/hq/projects/${client.id}`;
            return (
              <motion.div
                key={client.id}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: "spring", stiffness: 450, damping: 28 }}
              >
                <Link
                  href={`/hq/projects/${client.id}`}
                  title={`${client.name} (${client.status})`}
                  className={`block rounded-[7px] ${
                    isActive
                      ? "ring-2 ring-[var(--hq-text)] ring-offset-2 ring-offset-[var(--hq-rail)]"
                      : "opacity-90 hover:opacity-100"
                  }`}
                >
                  <ClientBrandMark seed={client.company || client.name} size="md" />
                </Link>
              </motion.div>
            );
          })}

          <Link
            href="/hq/projects"
            title="New client project"
            className="flex h-7 w-7 items-center justify-center rounded-[7px] border border-dashed border-[var(--hq-border)] text-[var(--hq-text-muted)] transition hover:border-[var(--hq-text-secondary)] hover:text-[var(--hq-text)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "light" ? "Switch to obsidian dark mode" : "Switch to crisp light mode"}
            className="flex h-7 w-7 items-center justify-center rounded-[7px] text-[var(--hq-text-secondary)] transition hover:bg-[var(--hq-pill-active)] hover:text-[var(--hq-text)]"
          >
            {theme === "light" ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          </button>

          <form action="/api/auth/logout" method="post">
            <button
              type="submit"
              title={`Signed in as ${user.email} — click to sign out`}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-500/15 font-mono text-[11px] font-semibold text-teal-700 transition hover:bg-teal-500/25"
            >
              {user.name.slice(0, 1).toUpperCase()}
            </button>
          </form>
        </div>
      </aside>

      {/* Secondary Studio Workspace Sidebar (218px — @leobenzoni Post 2) */}
      <aside className="hidden w-[218px] shrink-0 flex-col justify-between border-r border-[var(--hq-border)] bg-[var(--hq-sidebar)] lg:flex">
        <div>
          <div className="flex h-11 items-center justify-between border-b border-[var(--hq-border)] px-3.5">
            <Link href="/hq" className="flex min-w-0 items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border border-[var(--hq-border)] bg-[var(--hq-surface)] text-[var(--hq-text)]">
                <StudioMark className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-[13px] font-semibold tracking-[-0.01em] text-[var(--hq-text)]">
                {brandName}
              </span>
            </Link>
            <div className="flex items-center gap-0.5">
              <Link
                href="/hq/outbox"
                title="Notifications & Outbox"
                className="relative flex h-6 w-6 items-center justify-center rounded-md text-[var(--hq-text-muted)] transition hover:bg-[var(--hq-pill-active)] hover:text-[var(--hq-text)]"
              >
                <Bell className="h-3.5 w-3.5" strokeWidth={1.6} />
                {counts.pendingProposals > 0 ? (
                  <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-amber-500" />
                ) : null}
              </Link>
              <Link
                href="/hq/search"
                title="Search & New Session (⌘K)"
                className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--hq-text-muted)] transition hover:bg-[var(--hq-pill-active)] hover:text-[var(--hq-text)]"
              >
                <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Link>
            </div>
          </div>

          <nav className="space-y-0.5 p-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition ${
                    isActive
                      ? "text-[var(--hq-text)]"
                      : "text-[var(--hq-text-secondary)] hover:text-[var(--hq-text)]"
                  }`}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="hq-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-[var(--hq-pill-active)]"
                    />
                  ) : null}
                  <span className="relative z-10 flex items-center gap-2.5">
                    <Icon className="h-3.5 w-3.5 opacity-80" strokeWidth={1.65} />
                    {item.label}
                  </span>
                  {item.shortcut ? (
                    <span className="relative z-10 font-mono text-[10px] text-[var(--hq-text-muted)]">
                      {item.shortcut}
                    </span>
                  ) : item.count !== undefined ? (
                    <span
                      className={`relative z-10 font-mono text-[11px] ${
                        item.highlightCount
                          ? "rounded-full bg-amber-500/15 px-1.5 text-amber-600"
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

        <div className="space-y-1.5 p-2.5">
          <Link
            href="/"
            className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-[var(--hq-text-muted)] transition hover:bg-[var(--hq-pill-active)] hover:text-[var(--hq-text)]"
          >
            <span>Public Showroom</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>

          <Link
            href="/hq/search"
            className="flex items-center justify-between rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] px-3 py-2 text-xs shadow-2xs transition hover:border-[var(--hq-text-muted)]"
          >
            <span className="flex items-center gap-2 font-medium text-[var(--hq-text)]">
              <span className="h-2.5 w-2.5 rounded-full border-[1.5px] border-[var(--hq-text-muted)]" />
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
              className="hidden items-center gap-2 rounded-lg border border-[var(--hq-border)] bg-[var(--hq-surface)] px-2.5 py-1 text-xs text-[var(--hq-text-muted)] shadow-2xs transition hover:border-[var(--hq-text-muted)] hover:text-[var(--hq-text)] sm:inline-flex"
            >
              <Search className="h-3 w-3" />
              <span>Search or start a session...</span>
              <kbd className="rounded border border-[var(--hq-border)] bg-[var(--hq-well)] px-1 font-mono text-[10px]">
                ⌘K
              </kbd>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--hq-border)] text-[var(--hq-text-secondary)] lg:hidden"
              title="Toggle theme"
            >
              {theme === "light" ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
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

        <nav className="flex items-center gap-1.5 overflow-x-auto border-b border-[var(--hq-border)] bg-[var(--hq-sidebar)] px-4 py-2 text-xs lg:hidden">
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

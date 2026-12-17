import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { siteConfig } from "@/lib/site-config";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#03111c]">
      {/* Dark Top Announcement Bar (DesignMe Signature) */}
      <div className="bg-[#0f0f0f] px-4 py-2.5 text-center text-xs text-[#f5f5f5]">
        <Link
          href="/inquire"
          className="inline-flex items-center gap-2.5 transition hover:opacity-85"
        >
          <span className="rounded-[2px] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#0f0f0f]">
            NEW
          </span>
          <span className="text-[#f5f5f5]/90">
            Every build includes a live Build-in-the-Loop Client Portal
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#f5f5f5]/70" />
        </Link>
      </div>

      {/* Crisp Sticky Swiss Header */}
      <header className="sticky top-0 z-40 border-b border-[rgb(3_17_28_/_0.10)] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#03111c] font-mono text-xs font-bold text-white">
              HQ
            </span>
            <span className="text-sm font-bold tracking-[-0.02em] uppercase">
              {siteConfig.brandName}
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[rgb(3_17_28_/_0.75)] md:flex">
            <Link href="/#services" className="transition hover:text-[#03111c]">
              Services
            </Link>
            <Link href="/#work" className="transition hover:text-[#03111c]">
              Our work
            </Link>
            <Link href="/#process" className="transition hover:text-[#03111c]">
              Process
            </Link>
            <Link href="/#people" className="transition hover:text-[#03111c]">
              Team
            </Link>
            <Link
              href={user?.globalRole === "admin" ? "/hq" : "/login?mode=client"}
              className="transition hover:text-[#03111c]"
            >
              {user?.globalRole === "admin" ? "Open HQ" : "Client Portal"}
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {user?.globalRole !== "admin" ? (
              <Link
                href="/login?next=/hq"
                className="hidden rounded-[4px] border border-[rgb(3_17_28_/_0.14)] bg-[#f5f5f5] px-3 py-2 font-mono text-xs font-medium text-[#03111c] transition hover:border-[#03111c] sm:inline-flex"
              >
                HQ
              </Link>
            ) : null}
            <Link
              href="/inquire"
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#0561ff] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#004ee0]"
            >
              Start a project
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* Dark Architectural Footer */}
      <footer className="border-t border-[rgb(245_245_245_/_0.12)] bg-[#0f0f0f] text-[#f5f5f5]">
        <div className="mx-auto max-w-[1200px] px-6 py-14">
          <div className="grid gap-10 border-b border-[rgb(245_245_245_/_0.12)] pb-12 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-white font-mono text-xs font-bold text-[#0f0f0f]">
                  HQ
                </span>
                <span className="text-sm font-bold tracking-[-0.02em] uppercase">
                  {siteConfig.brandName}
                </span>
              </div>
              <p className="mt-4 max-w-sm text-lg font-semibold leading-snug tracking-[-0.02em] text-white">
                Design, build, and ship with one focused studio operating in the open.
              </p>
              <p className="mt-3 text-xs text-[rgb(245_245_245_/_0.62)]">
                {siteConfig.tagline}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 text-xs sm:grid-cols-3 md:col-span-7">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-[rgb(245_245_245_/_0.45)]">
                  Studio
                </p>
                <ul className="mt-3 space-y-2.5 text-[rgb(245_245_245_/_0.78)]">
                  <li>
                    <Link href="/#services" className="hover:text-white">
                      Services
                    </Link>
                  </li>
                  <li>
                    <Link href="/#work" className="hover:text-white">
                      Case studies
                    </Link>
                  </li>
                  <li>
                    <Link href="/#people" className="hover:text-white">
                      Team
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-[rgb(245_245_245_/_0.45)]">
                  Access
                </p>
                <ul className="mt-3 space-y-2.5 text-[rgb(245_245_245_/_0.78)]">
                  <li>
                    <Link href="/inquire" className="hover:text-white">
                      Submit a brief
                    </Link>
                  </li>
                  <li>
                    <Link href="/login?mode=client" className="hover:text-white">
                      Client Portal
                    </Link>
                  </li>
                  <li>
                    <Link href="/login?next=/hq" className="hover:text-white">
                      Founder HQ
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-[rgb(245_245_245_/_0.45)]">
                  Daily Stack
                </p>
                <ul className="mt-3 space-y-2.5 font-mono text-[11px] text-[rgb(245_245_245_/_0.62)]">
                  <li>GitHub + Vercel</li>
                  <li>Figma + Notion</li>
                  <li>Next.js + Postgres</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-3 pt-6 text-xs text-[rgb(245_245_245_/_0.48)] sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} {siteConfig.brandName}. Built for momentum.</p>
            <p className="font-mono text-[11px]">Powered by Agency HQ OS</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

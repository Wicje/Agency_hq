import Link from "next/link";
import { siteConfig } from "@/lib/site-config";

export const metadata = {
  title: `Terms of Service — ${siteConfig.brandName}`,
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 font-sans text-[#03111c]">
      <Link href="/" className="text-xs font-medium text-[#0561ff] hover:underline">
        ← Back to {siteConfig.brandName}
      </Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">Terms of Service</h1>
      <p className="mt-2 text-sm text-[rgb(3_17_28_/_0.6)]">
        Last updated: December 2026
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-[rgb(3_17_28_/_0.8)]">
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-[#03111c]">1. Use of Studio HQ</h2>
          <p>
            {siteConfig.brandName} provides project management, client portals, proposals, and
            optional integrations with GitHub, Vercel, Figma, Notion, and Google Workspace for
            authorized studio team members and invited clients.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-[#03111c]">2. Connected Accounts</h2>
          <p>
            When you connect a third-party account such as Google or GitHub, you authorize{" "}
            {siteConfig.brandName} to perform actions you initiate within the workspace, such as
            syncing commits, displaying project-matched threads, and creating calendar events.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-[#03111c]">3. Client Portals &amp; Proposals</h2>
          <p>
            Electronic proposal acceptance and checkpoint sign-offs recorded through magic-link
            client portals serve as project delivery confirmations between the studio and client.
          </p>
        </section>
      </div>
    </main>
  );
}

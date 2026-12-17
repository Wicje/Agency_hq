import Link from "next/link";
import { siteConfig } from "@/lib/site-config";

export const metadata = {
  title: `Privacy Policy — ${siteConfig.brandName}`,
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 font-sans text-[#03111c]">
      <Link href="/" className="text-xs font-medium text-[#0561ff] hover:underline">
        ← Back to {siteConfig.brandName}
      </Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">Privacy Policy</h1>
      <p className="mt-2 text-sm text-[rgb(3_17_28_/_0.6)]">
        Last updated: December 2026
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-[rgb(3_17_28_/_0.8)]">
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-[#03111c]">1. Information We Access</h2>
          <p>
            {siteConfig.brandName} connects to Google Workspace APIs (Gmail and Google Calendar)
            only when you explicitly sign in with Google. We access only the email threads and
            calendar events needed to display your studio schedule, match client communications to
            active projects, and send replies or schedule events at your direction.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-[#03111c]">2. How We Use &amp; Protect Data</h2>
          <p>
            OAuth access and refresh tokens are encrypted at rest using AES-256-GCM before storage
            in our isolated PostgreSQL database. We never sell, rent, or share Google user data with
            third-party advertisers or data brokers, and we do not use Google Workspace data to
            train generalized AI models.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-[#03111c]">3. Revoking Access &amp; Deletion</h2>
          <p>
            You may disconnect your Google account at any time from your Studio HQ workspace or via
            your Google Account security settings. Disconnecting immediately deletes stored OAuth
            tokens from our database.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-[#03111c]">4. Contact</h2>
          <p>
            For privacy questions or data deletion requests, contact us through our{" "}
            <Link href="/inquire" className="text-[#0561ff] underline">
              inquiry page
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}

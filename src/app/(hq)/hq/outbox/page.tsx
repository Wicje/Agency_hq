import { desc } from "drizzle-orm";
import { ExternalLink, MailCheck } from "lucide-react";
import { getDb } from "@/db";
import { emailLogs } from "@/db/schema";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HqOutboxPage() {
  const db = await getDb();
  const logs = await db
    .select()
    .from(emailLogs)
    .orderBy(desc(emailLogs.createdAt))
    .limit(50);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--hq-text-muted)]">
          Transactional Email Audit & Dev Inspector
        </p>
        <h1 className="mt-1 text-2xl font-medium tracking-tight text-[var(--hq-text)]">
          Email Outbox
        </h1>
        <p className="mt-1 text-xs text-[var(--hq-text-secondary)]">
          Every magic link, lead alert, and proposal email is logged here. When{" "}
          <code>RESEND_API_KEY</code> is unset locally, click captured magic links directly to test
          the Client Portal flow.
        </p>
      </div>

      <div className="space-y-3.5">
        {logs.map((log) => (
          <div
            key={log.id}
            className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[var(--hq-cta-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--hq-cta-text)]">
                    {log.category.replace("_", " ")}
                  </span>
                  <span className="rounded border border-[var(--hq-border)] bg-[var(--hq-well)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
                    {log.provider}
                  </span>
                  <span className="font-mono text-xs text-[var(--hq-text-muted)]">
                    To: <strong className="text-[var(--hq-text)]">{log.toEmail}</strong>
                  </span>
                </div>
                <h2 className="mt-2 text-sm font-semibold text-[var(--hq-text)]">{log.subject}</h2>
              </div>
              <span className="font-mono text-xs text-[var(--hq-text-muted)]">
                {formatDate(log.createdAt)}
              </span>
            </div>

            <pre className="mt-3 whitespace-pre-wrap rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] p-3.5 font-sans text-xs leading-relaxed text-[var(--hq-text-secondary)]">
              {log.textBody}
            </pre>

            {log.actionUrl ? (
              <div className="mt-3 flex items-center gap-2">
                <a
                  href={log.actionUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--hq-cta-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--hq-cta-text)] transition hover:opacity-90"
                >
                  Open Action Link
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : null}
          </div>
        ))}

        {logs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--hq-border)] bg-[var(--hq-surface)] p-12 text-center">
            <MailCheck className="mx-auto h-7 w-7 text-[var(--hq-text-muted)]" />
            <p className="mt-3 text-sm font-medium text-[var(--hq-text)]">Outbox is quiet</p>
            <p className="mt-1 text-xs text-[var(--hq-text-muted)]">
              Emails appear here automatically when a lead submits a brief or you send a proposal.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

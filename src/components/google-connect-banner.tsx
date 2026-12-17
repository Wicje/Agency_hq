import { AlertTriangle, CheckCircle2, Plug, RefreshCw } from "lucide-react";

export function GoogleConnectBanner({
  connection,
}: {
  connection: {
    configured: boolean;
    connected: boolean;
    status: "disconnected" | "active" | "reconnect_required";
    accountEmail: string | null;
  };
}) {
  if (connection.status === "reconnect_required") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5 text-amber-400">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Google OAuth token expired (normal every 7 days for personal Gmail in Testing mode).
            Reconnect in 1 click to resume live Calendar & Gmail sync.
          </span>
        </div>
        <a
          href="/api/oauth/google/start"
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-zinc-950 hover:bg-amber-400"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reconnect Google
        </a>
      </div>
    );
  }

  if (connection.connected) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs">
        <div className="flex items-center gap-2 text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Live two-way sync active with Google Calendar & Gmail
            {connection.accountEmail ? ` (${connection.accountEmail})` : ""}.
          </span>
        </div>
        <form action="/api/oauth/google/disconnect" method="post">
          <button
            type="submit"
            className="rounded-lg border border-emerald-500/30 px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20"
          >
            Disconnect
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] px-4 py-3 text-xs">
      <div className="flex items-center gap-2.5 text-[var(--hq-text-secondary)]">
        <Plug className="h-4 w-4 shrink-0 text-[var(--hq-text-muted)]" />
        <span>
          {connection.configured
            ? "Connect your Google account for live two-way Calendar CRUD and Focused Client Gmail."
            : "Running in local HQ mode — add GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in .env to enable live Google Calendar & Gmail sync."}
        </span>
      </div>
      {connection.configured ? (
        <a
          href="/api/oauth/google/start"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--hq-cta-bg)] px-3 py-1.5 font-semibold text-[var(--hq-cta-text)] hover:opacity-90"
        >
          Connect Google
        </a>
      ) : null}
    </div>
  );
}

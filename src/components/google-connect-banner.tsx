import { AlertTriangle, Plug, RefreshCw } from "lucide-react";
import { Button } from "@/components/fabricui/button";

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
  // Once connected, hide the onboarding banner completely (manage disconnect via Connect Tools).
  if (connection.connected) {
    return null;
  }

  if (connection.status === "reconnect_required") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-[12.5px]">
        <div className="flex items-center gap-2.5 text-amber-600">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Google connection expired. Reconnect in one click to resume live Calendar &amp; Gmail
            sync.
          </span>
        </div>
        <a href="/api/oauth/google/start">
          <Button type="button" variant="primary" size="sm">
            <RefreshCw className="h-3.5 w-3.5" />
            Reconnect Google
          </Button>
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--fabric-line)] bg-[var(--fabric-surface)] px-4 py-3 text-[12.5px]">
      <div className="flex items-center gap-2.5 text-[var(--fabric-text-mid)]">
        <Plug className="h-4 w-4 shrink-0 text-[var(--fabric-text-dim)]" />
        <span>
          {connection.configured
            ? "Sign in with Google for live two-way Calendar and Focused Client Gmail."
            : "Google OAuth is not configured yet in your deployment environment."}
        </span>
      </div>
      {connection.configured ? (
        <a href="/api/oauth/google/start">
          <Button type="button" variant="primary" size="sm">
            Sign in with Google
          </Button>
        </a>
      ) : null}
    </div>
  );
}

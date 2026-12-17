import { CommsWorkspace } from "@/components/comms-workspace";
import { GoogleConnectBanner } from "@/components/google-connect-banner";
import { requireAdmin } from "@/lib/auth";
import { listFocusedGmailThreads } from "@/lib/integrations/gmail";
import { getGoogleConnectionStatus } from "@/lib/integrations/google";

export const dynamic = "force-dynamic";

export default async function HqCommsPage() {
  const admin = await requireAdmin();

  const [connection, threads] = await Promise.all([
    getGoogleConnectionStatus(admin.id),
    listFocusedGmailThreads({ userId: admin.id }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--hq-text-muted)]">
          Focused Client Inbox
        </p>
        <h1 className="mt-1 text-2xl font-medium tracking-tight text-[var(--hq-text)]">
          Client Comms (Gmail)
        </h1>
        <p className="mt-1 text-xs text-[var(--hq-text-secondary)]">
          Only threads matching active clients and priority messages — reply inline without drowning
          in a full inbox clone.
        </p>
      </div>

      <GoogleConnectBanner connection={connection} />

      <CommsWorkspace threads={threads} />
    </div>
  );
}

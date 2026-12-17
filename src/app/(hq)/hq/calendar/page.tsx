import { desc } from "drizzle-orm";
import { CalendarWorkspace } from "@/components/calendar-workspace";
import { GoogleConnectBanner } from "@/components/google-connect-banner";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { listCalendarEvents } from "@/lib/integrations/calendar";
import { getGoogleConnectionStatus } from "@/lib/integrations/google";

export const dynamic = "force-dynamic";

export default async function HqCalendarPage() {
  const admin = await requireAdmin();
  const db = await getDb();

  const [connection, events, allProjects] = await Promise.all([
    getGoogleConnectionStatus(admin.id),
    listCalendarEvents(admin.id, 14),
    db
      .select({ id: projects.id, name: projects.name, clientEmail: projects.clientEmail })
      .from(projects)
      .orderBy(desc(projects.updatedAt)),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--hq-text-muted)]">
          Daily Command Center
        </p>
        <h1 className="mt-1 text-2xl font-medium tracking-tight text-[var(--hq-text)]">
          Two-Way Calendar
        </h1>
        <p className="mt-1 text-xs text-[var(--hq-text-secondary)]">
          Schedule, reschedule, and track client calls alongside your deep-work blocks. Attendees
          automatically link to active HQ projects.
        </p>
      </div>

      <GoogleConnectBanner connection={connection} />

      <CalendarWorkspace events={events} projectOptions={allProjects} />
    </div>
  );
}

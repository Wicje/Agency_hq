import { and, asc, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { calendarEvents, projectIntegrations, projects } from "@/db/schema";
import { newId } from "@/lib/crypto";
import { getValidGoogleAccessToken } from "@/lib/integrations/google";

export interface UnifiedCalendarEvent {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  startAt: string;
  endAt: string;
  attendees: string[];
  matchedProject: { id: string; name: string } | null;
  source: "google_calendar" | "local_hq";
  htmlLink?: string;
}

async function buildEmailToProjectMap(): Promise<Map<string, { id: string; name: string }>> {
  const db = await getDb();
  const [allProjects, allBindings] = await Promise.all([
    db.select({ id: projects.id, name: projects.name, clientEmail: projects.clientEmail }).from(projects),
    db.select().from(projectIntegrations),
  ]);

  const projectById = new Map(allProjects.map((p) => [p.id, { id: p.id, name: p.name }]));
  const map = new Map<string, { id: string; name: string }>();

  for (const p of allProjects) {
    if (p.clientEmail) {
      map.set(p.clientEmail.toLowerCase(), { id: p.id, name: p.name });
    }
  }
  for (const b of allBindings) {
    const proj = projectById.get(b.projectId);
    if (!proj) continue;
    for (const addr of b.gmailFilterAddressesJson ?? []) {
      map.set(addr.toLowerCase(), proj);
    }
  }
  return map;
}

export async function listCalendarEvents(
  userId: string,
  daysAhead = 14,
): Promise<UnifiedCalendarEvent[]> {
  const emailMap = await buildEmailToProjectMap();
  const accessToken = await getValidGoogleAccessToken(userId);
  const now = new Date();
  const timeMin = new Date(now.getTime() - 6 * 60 * 60 * 1000);
  const timeMax = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);

  if (accessToken) {
    try {
      const qs = new URLSearchParams({
        singleEvents: "true",
        orderBy: "startTime",
        timeMin: timeMin.toISOString(),
        timeMax: timeMax.toISOString(),
        maxResults: "40",
      });

      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?${qs.toString()}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: "no-store",
        },
      );

      if (res.ok) {
        const data = (await res.json()) as {
          items?: Array<{
            id: string;
            summary?: string;
            description?: string;
            location?: string;
            htmlLink?: string;
            start?: { dateTime?: string; date?: string };
            end?: { dateTime?: string; date?: string };
            attendees?: Array<{ email?: string }>;
          }>;
        };

        return (data.items ?? []).map((item) => {
          const attendees = (item.attendees ?? [])
            .map((a) => a.email?.toLowerCase())
            .filter((e): e is string => Boolean(e));
          const matchedProject =
            attendees.map((e) => emailMap.get(e)).find(Boolean) ?? null;

          return {
            id: item.id,
            title: item.summary || "Untitled event",
            description: item.description ?? null,
            location: item.location ?? null,
            startAt: item.start?.dateTime || item.start?.date || now.toISOString(),
            endAt: item.end?.dateTime || item.end?.date || now.toISOString(),
            attendees,
            matchedProject,
            source: "google_calendar",
            htmlLink: item.htmlLink,
          };
        });
      }
    } catch (err) {
      console.warn("[calendar] Google Calendar fetch failed, using local store:", err);
    }
  }

  const db = await getDb();
  const [rows, allProjects] = await Promise.all([
    db
      .select()
      .from(calendarEvents)
      .where(and(eq(calendarEvents.userId, userId), gte(calendarEvents.endAt, timeMin)))
      .orderBy(asc(calendarEvents.startAt)),
    db.select({ id: projects.id, name: projects.name }).from(projects),
  ]);

  const projectById = new Map(allProjects.map((p) => [p.id, p]));

  return rows.map((row) => {
    const attendees = row.attendeesJson ?? [];
    const matchedProject =
      (row.projectId ? projectById.get(row.projectId) ?? null : null) ||
      attendees.map((e) => emailMap.get(e.toLowerCase())).find(Boolean) ||
      null;

    return {
      id: row.id,
      title: row.title,
      description: row.description,
      location: row.location,
      startAt: row.startAt.toISOString(),
      endAt: row.endAt.toISOString(),
      attendees,
      matchedProject,
      source: "local_hq",
    };
  });
}

export const CreateCalendarEventSchema = z.object({
  title: z.string().trim().min(2, "Event title is required.").max(160),
  startAt: z.string().min(1),
  endAt: z.string().min(1),
  description: z.string().trim().max(1500).optional().default(""),
  location: z.string().trim().max(240).optional().default(""),
  attendees: z.array(z.string().trim().email()).default([]),
  projectId: z.string().optional().nullable(),
});

export async function createCalendarEvent(
  userId: string,
  rawInput: z.infer<typeof CreateCalendarEventSchema>,
): Promise<{ id: string; source: "google_calendar" | "local_hq" }> {
  const input = CreateCalendarEventSchema.parse(rawInput);
  const startDate = new Date(input.startAt);
  const endDate = new Date(input.endAt);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
    throw new Error("End time must be after start time.");
  }

  const accessToken = await getValidGoogleAccessToken(userId);
  if (accessToken) {
    const res = await fetch(
      "https://www.googleapis.com/calendar/v3/calendars/primary/events",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          summary: input.title,
          description: input.description || undefined,
          location: input.location || undefined,
          start: { dateTime: startDate.toISOString() },
          end: { dateTime: endDate.toISOString() },
          attendees: input.attendees.map((email) => ({ email })),
        }),
      },
    );

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Google Calendar create failed (${res.status}): ${text.slice(0, 160)}`);
    }

    const created = (await res.json()) as { id: string };
    return { id: created.id, source: "google_calendar" };
  }

  const db = await getDb();
  const id = newId("cal");
  await db.insert(calendarEvents).values({
    id,
    userId,
    projectId: input.projectId || null,
    title: input.title,
    description: input.description || null,
    location: input.location || null,
    startAt: startDate,
    endAt: endDate,
    attendeesJson: input.attendees.map((a) => a.toLowerCase()),
  });

  return { id, source: "local_hq" };
}

export async function rescheduleCalendarEvent(params: {
  userId: string;
  eventId: string;
  startAt: string;
  endAt: string;
}): Promise<void> {
  const startDate = new Date(params.startAt);
  const endDate = new Date(params.endAt);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
    throw new Error("Invalid reschedule time range.");
  }

  const accessToken = await getValidGoogleAccessToken(params.userId);
  if (accessToken && !params.eventId.startsWith("cal_")) {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(params.eventId)}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          start: { dateTime: startDate.toISOString() },
          end: { dateTime: endDate.toISOString() },
        }),
      },
    );
    if (!res.ok) {
      throw new Error(`Google Calendar reschedule failed (${res.status})`);
    }
    return;
  }

  const db = await getDb();
  await db
    .update(calendarEvents)
    .set({ startAt: startDate, endAt: endDate, updatedAt: new Date() })
    .where(and(eq(calendarEvents.id, params.eventId), eq(calendarEvents.userId, params.userId)));
}

export async function deleteCalendarEvent(userId: string, eventId: string): Promise<void> {
  const accessToken = await getValidGoogleAccessToken(userId);
  if (accessToken && !eventId.startsWith("cal_")) {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    if (!res.ok && res.status !== 404) {
      throw new Error(`Google Calendar delete failed (${res.status})`);
    }
    return;
  }

  const db = await getDb();
  await db
    .delete(calendarEvents)
    .where(and(eq(calendarEvents.id, eventId), eq(calendarEvents.userId, userId)));
}

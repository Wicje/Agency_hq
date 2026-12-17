"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { CalendarPlus, Clock, ExternalLink, MapPin, Trash2 } from "lucide-react";
import { GoogleCalendarLogo, GoogleMeetLogo } from "@/components/brand-logos";
import {
  createCalendarEventAction,
  deleteCalendarEventAction,
  rescheduleCalendarEventAction,
  type ActionFeedback,
} from "@/app/(hq)/hq/actions";
import type { UnifiedCalendarEvent } from "@/lib/integrations/calendar";

const initialState: ActionFeedback = {};

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatTimeRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const fmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

function formatDayHeading(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date(iso));
}

export function CalendarWorkspace({
  events,
  projectOptions,
}: {
  events: UnifiedCalendarEvent[];
  projectOptions: Array<{ id: string; name: string; clientEmail: string | null }>;
}) {
  const defaultStart = new Date(Date.now() + 60 * 60 * 1000);
  defaultStart.setMinutes(0, 0, 0);
  const defaultEnd = new Date(defaultStart.getTime() + 45 * 60 * 1000);

  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [attendees, setAttendees] = useState("");
  const [state, createAction, isCreating] = useActionState(
    createCalendarEventAction,
    initialState,
  );

  const handleProjectChange = (pid: string) => {
    setSelectedProjectId(pid);
    const match = projectOptions.find((p) => p.id === pid);
    if (match?.clientEmail && !attendees.includes(match.clientEmail)) {
      setAttendees((prev) => (prev ? `${prev}, ${match.clientEmail}` : match.clientEmail!));
    }
  };

  // Group events by calendar day
  const grouped = new Map<string, UnifiedCalendarEvent[]>();
  for (const evt of events) {
    const dayKey = formatDayHeading(evt.startAt);
    const list = grouped.get(dayKey) ?? [];
    list.push(evt);
    grouped.set(dayKey, list);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left 7 cols: Agenda */}
      <div className="space-y-5 lg:col-span-7">
        {Array.from(grouped.entries()).map(([day, dayEvents]) => (
          <section key={day} className="space-y-2.5">
            <h2 className="font-mono text-[11px] font-medium uppercase tracking-widest text-[var(--hq-text-muted)]">
              {day}
            </h2>
            <div className="space-y-2.5">
              {dayEvents.map((evt) => {
                const startMs = new Date(evt.startAt).getTime();
                const endMs = new Date(evt.endAt).getTime();
                const plusOneHourStart = new Date(startMs + 60 * 60 * 1000).toISOString();
                const plusOneHourEnd = new Date(endMs + 60 * 60 * 1000).toISOString();
                const plusOneDayStart = new Date(startMs + 24 * 60 * 60 * 1000).toISOString();
                const plusOneDayEnd = new Date(endMs + 24 * 60 * 60 * 1000).toISOString();

                return (
                  <div
                    key={evt.id}
                    className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-[var(--hq-text)]">
                            {evt.title}
                          </h3>
                          {evt.matchedProject ? (
                            <Link
                              href={`/hq/projects/${evt.matchedProject.id}`}
                              className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-400 hover:bg-emerald-500/20"
                            >
                              {evt.matchedProject.name}
                            </Link>
                          ) : null}
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[var(--hq-text-secondary)]">
                          <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                            <Clock className="h-3 w-3 text-[var(--hq-text-muted)]" />
                            {formatTimeRange(evt.startAt, evt.endAt)}
                          </span>
                          {evt.location ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px]">
                              {evt.location.toLowerCase().includes("meet") ? (
                                <GoogleMeetLogo className="h-3.5 w-3.5" />
                              ) : (
                                <MapPin className="h-3 w-3 text-[var(--hq-text-muted)]" />
                              )}
                              {evt.location}
                            </span>
                          ) : null}
                        </div>

                        {evt.description ? (
                          <p className="mt-2 text-xs text-[var(--hq-text-muted)]">
                            {evt.description}
                          </p>
                        ) : null}

                        {evt.attendees.length > 0 ? (
                          <p className="mt-2 font-mono text-[10px] text-[var(--hq-text-muted)]">
                            Attendees: {evt.attendees.join(", ")}
                          </p>
                        ) : null}
                      </div>

                      {evt.htmlLink ? (
                        <a
                          href={evt.htmlLink}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[var(--hq-text-muted)] hover:text-[var(--hq-text)]"
                          title="Open in Google Calendar"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : null}
                    </div>

                    {/* Quick Reschedule & Delete Bar */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hq-border-subtle)] pt-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <form action={rescheduleCalendarEventAction}>
                          <input type="hidden" name="eventId" value={evt.id} />
                          <input type="hidden" name="startAt" value={plusOneHourStart} />
                          <input type="hidden" name="endAt" value={plusOneHourEnd} />
                          <button
                            type="submit"
                            className="rounded-md border border-[var(--hq-border)] bg-[var(--hq-well)] px-2 py-1 font-mono text-[10px] text-[var(--hq-text-secondary)] hover:text-[var(--hq-text)]"
                          >
                            +1h
                          </button>
                        </form>
                        <form action={rescheduleCalendarEventAction}>
                          <input type="hidden" name="eventId" value={evt.id} />
                          <input type="hidden" name="startAt" value={plusOneDayStart} />
                          <input type="hidden" name="endAt" value={plusOneDayEnd} />
                          <button
                            type="submit"
                            className="rounded-md border border-[var(--hq-border)] bg-[var(--hq-well)] px-2 py-1 font-mono text-[10px] text-[var(--hq-text-secondary)] hover:text-[var(--hq-text)]"
                          >
                            Move +1 day
                          </button>
                        </form>
                      </div>

                      <form action={deleteCalendarEventAction}>
                        <input type="hidden" name="eventId" value={evt.id} />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[var(--hq-text-muted)] hover:bg-rose-500/10 hover:text-rose-400"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </form>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        {events.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--hq-border)] bg-[var(--hq-surface)] p-10 text-center text-xs text-[var(--hq-text-muted)]">
            Your calendar is clear for the next 14 days. Schedule a client walkthrough or deep-work
            block on the right.
          </div>
        ) : null}
      </div>

      {/* Right 5 cols: Create Event Form */}
      <div className="lg:col-span-5">
        <form
          action={createAction}
          className="sticky top-16 space-y-4 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5"
        >
          <div className="flex items-center gap-2 border-b border-[var(--hq-border-subtle)] pb-3">
            <GoogleCalendarLogo className="h-4 w-4" />
            <h2 className="text-sm font-semibold text-[var(--hq-text)]">Schedule Event</h2>
            <CalendarPlus className="ml-auto h-3.5 w-3.5 text-[var(--hq-text-muted)]" />
          </div>

          {state.error ? (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
              {state.error}
            </p>
          ) : null}
          {state.ok && state.message ? (
            <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
              {state.message}
            </p>
          ) : null}

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
              Title *
            </label>
            <input
              name="title"
              required
              placeholder="Client Checkpoint Walkthrough"
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
              Link Project (auto-adds client email)
            </label>
            <select
              name="projectId"
              value={selectedProjectId}
              onChange={(e) => handleProjectChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
            >
              <option value="">None / Personal block</option>
              {projectOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
                Start *
              </label>
              <input
                name="startAt"
                type="datetime-local"
                required
                defaultValue={toLocalDateTimeInput(defaultStart)}
                className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-2.5 py-2 font-mono text-[11px] text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
                End *
              </label>
              <input
                name="endAt"
                type="datetime-local"
                required
                defaultValue={toLocalDateTimeInput(defaultEnd)}
                className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-2.5 py-2 font-mono text-[11px] text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
              Attendees (comma-separated emails)
            </label>
            <input
              name="attendees"
              value={attendees}
              onChange={(e) => setAttendees(e.target.value)}
              placeholder="client@company.com"
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
              Location / Meet Link
            </label>
            <input
              name="location"
              placeholder="Google Meet"
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
              Notes
            </label>
            <textarea
              name="description"
              rows={2}
              placeholder="Agenda points..."
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
            />
          </div>

          <button
            type="submit"
            disabled={isCreating}
            className="w-full rounded-lg bg-[var(--hq-cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--hq-cta-text)] transition hover:opacity-90 disabled:opacity-50"
          >
            {isCreating ? "Scheduling..." : "Create Calendar Event"}
          </button>
        </form>
      </div>
    </div>
  );
}

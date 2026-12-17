"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CalendarPlus, Clock, ExternalLink, MapPin } from "lucide-react";
import {
  createCalendarEventAction,
  deleteCalendarEventAction,
  rescheduleCalendarEventAction,
  type ActionFeedback,
} from "@/app/(hq)/hq/actions";
import { GoogleCalendarLogo, GoogleMeetLogo } from "@/components/brand-logos";
import { Button } from "@/components/fabricui/button";
import { Calendar, type DateRange } from "@/components/fabricui/calendar";
import { Combobox, avatarLead, type ComboboxOption } from "@/components/fabricui/combobox";
import { DatePicker } from "@/components/fabricui/date-picker";
import { HoldButton } from "@/components/fabricui/hold-to-delete";
import { Field, FieldLabel, Input } from "@/components/fabricui/input";
import { Textarea } from "@/components/fabricui/textarea";
import { toast } from "@/components/fabricui/toast";
import type { UnifiedCalendarEvent } from "@/lib/integrations/calendar";

const initialState: ActionFeedback = {};

function toIsoOnDate(date: Date, timeHHMM: string): string {
  const [h, m] = timeHHMM.split(":").map((n) => Number(n) || 0);
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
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

function DeleteEventHoldButton({ eventId, title }: { eventId: string; title: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form ref={formRef} action={deleteCalendarEventAction}>
      <input type="hidden" name="eventId" value={eventId} />
      <HoldButton
        label="Hold to delete"
        doneLabel="Deleted"
        onConfirm={() => {
          toast.info(`Removing "${title}"…`);
          formRef.current?.requestSubmit();
        }}
      />
    </form>
  );
}

export function CalendarWorkspace({
  events,
  projectOptions,
}: {
  events: UnifiedCalendarEvent[];
  projectOptions: Array<{ id: string; name: string; clientEmail: string | null }>;
}) {
  const [filterRange, setFilterRange] = useState<DateRange | null>(null);
  const [pickedDate, setPickedDate] = useState<Date>(() => new Date());
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("10:45");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [attendees, setAttendees] = useState("");
  const [state, createAction, isCreating] = useActionState(
    createCalendarEventAction,
    initialState,
  );

  useEffect(() => {
    if (state.ok && state.message) toast.success(state.message);
    if (state.error) toast.error(state.error);
  }, [state]);

  const comboboxOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "__none__", label: "None / Personal block", meta: "Internal" },
      ...projectOptions.map((p) => ({
        value: p.id,
        label: p.name,
        meta: p.clientEmail || "Studio",
        lead: avatarLead(p.name, { weave: true }),
      })),
    ],
    [projectOptions],
  );

  const handleProjectChange = (pid: string) => {
    if (pid === "__none__") {
      setSelectedProjectId(null);
      return;
    }
    setSelectedProjectId(pid);
    const match = projectOptions.find((p) => p.id === pid);
    if (match?.clientEmail && !attendees.includes(match.clientEmail)) {
      setAttendees((prev) => (prev ? `${prev}, ${match.clientEmail}` : match.clientEmail!));
    }
  };

  const visibleEvents = useMemo(() => {
    if (!filterRange) return events;
    const startMs = new Date(
      filterRange.start.getFullYear(),
      filterRange.start.getMonth(),
      filterRange.start.getDate(),
      0,
      0,
      0,
    ).getTime();
    const endMs = new Date(
      filterRange.end.getFullYear(),
      filterRange.end.getMonth(),
      filterRange.end.getDate(),
      23,
      59,
      59,
    ).getTime();
    return events.filter((evt) => {
      const t = new Date(evt.startAt).getTime();
      return t >= startMs && t <= endMs;
    });
  }, [events, filterRange]);

  const grouped = new Map<string, UnifiedCalendarEvent[]>();
  for (const evt of visibleEvents) {
    const dayKey = formatDayHeading(evt.startAt);
    const list = grouped.get(dayKey) ?? [];
    list.push(evt);
    grouped.set(dayKey, list);
  }

  return (
    <div className="grid gap-6 font-sans lg:grid-cols-12">
      {/* Left 7 cols: Range Calendar Filter + Agenda */}
      <div className="space-y-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-4">
          <div className="flex items-center gap-2.5">
            <GoogleCalendarLogo className="h-4 w-4 shrink-0" />
            <span className="text-[13px] font-medium text-[var(--hq-text)]">
              Filter schedule range
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar
              mode="range"
              value={filterRange ?? undefined}
              onValueChange={(range) => setFilterRange(range)}
              panelLabel="Filter calendar range"
            />
            {filterRange ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => setFilterRange(null)}>
                Clear
              </Button>
            ) : null}
          </div>
        </div>

        {Array.from(grouped.entries()).map(([day, dayEvents]) => (
          <section key={day} className="space-y-2.5">
            <h2 className="text-[12px] font-medium text-[var(--hq-text-muted)]">{day}</h2>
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
                          <h3 className="text-[13.5px] font-semibold text-[var(--hq-text)]">
                            {evt.title}
                          </h3>
                          {evt.matchedProject ? (
                            <Link
                              href={`/hq/projects/${evt.matchedProject.id}`}
                              className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-500/20"
                            >
                              {evt.matchedProject.name}
                            </Link>
                          ) : null}
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[12px] text-[var(--hq-text-secondary)]">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="h-3.5 w-3.5 text-[var(--hq-text-muted)]" />
                            {formatTimeRange(evt.startAt, evt.endAt)}
                          </span>
                          {evt.location ? (
                            <span className="inline-flex items-center gap-1.5">
                              {evt.location.toLowerCase().includes("meet") ? (
                                <GoogleMeetLogo className="h-3.5 w-3.5" />
                              ) : (
                                <MapPin className="h-3.5 w-3.5 text-[var(--hq-text-muted)]" />
                              )}
                              {evt.location}
                            </span>
                          ) : null}
                        </div>

                        {evt.description ? (
                          <p className="mt-2 text-[12.5px] text-[var(--hq-text-muted)]">
                            {evt.description}
                          </p>
                        ) : null}

                        {evt.attendees.length > 0 ? (
                          <p className="mt-2 text-[11.5px] text-[var(--hq-text-muted)]">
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
                          data-tip="Open in Google Calendar"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : null}
                    </div>

                    {/* Quick Reschedule & Hold-to-Delete Bar */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hq-border-subtle)] pt-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <form action={rescheduleCalendarEventAction}>
                          <input type="hidden" name="eventId" value={evt.id} />
                          <input type="hidden" name="startAt" value={plusOneHourStart} />
                          <input type="hidden" name="endAt" value={plusOneHourEnd} />
                          <Button type="submit" variant="soft" size="sm">
                            +1h
                          </Button>
                        </form>
                        <form action={rescheduleCalendarEventAction}>
                          <input type="hidden" name="eventId" value={evt.id} />
                          <input type="hidden" name="startAt" value={plusOneDayStart} />
                          <input type="hidden" name="endAt" value={plusOneDayEnd} />
                          <Button type="submit" variant="soft" size="sm">
                            Move +1 day
                          </Button>
                        </form>
                      </div>

                      <DeleteEventHoldButton eventId={evt.id} title={evt.title} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        {visibleEvents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--hq-border)] bg-[var(--hq-surface)] p-10 text-center text-[13px] text-[var(--hq-text-muted)]">
            {filterRange
              ? "No events in this date range. Clear the range filter to see your full agenda."
              : "Your calendar is clear for the next 14 days. Schedule a client walkthrough or deep-work block on the right."}
          </div>
        ) : null}
      </div>

      {/* Right 5 cols: Create Event Form with Fabric Kit DatePicker + Combobox */}
      <div className="lg:col-span-5">
        <form
          action={createAction}
          className="sticky top-6 space-y-4 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5"
        >
          <input type="hidden" name="projectId" value={selectedProjectId ?? ""} />
          <input type="hidden" name="startAt" value={toIsoOnDate(pickedDate, startTime)} />
          <input type="hidden" name="endAt" value={toIsoOnDate(pickedDate, endTime)} />

          <div className="flex items-center gap-2 border-b border-[var(--hq-border-subtle)] pb-3">
            <GoogleCalendarLogo className="h-4 w-4 shrink-0" />
            <h2 className="text-[14px] font-semibold text-[var(--hq-text)]">Schedule event</h2>
            <CalendarPlus className="ml-auto h-3.5 w-3.5 text-[var(--hq-text-muted)]" />
          </div>

          <Field className="w-full">
            <FieldLabel>Title</FieldLabel>
            <Input
              name="title"
              required
              placeholder="Client checkpoint walkthrough"
              className="w-full"
            />
          </Field>

          <div className="space-y-1.5">
            <span className="block text-[12.5px] font-medium text-[var(--hq-text-secondary)]">
              Link project (auto-adds client email)
            </span>
            <Combobox
              label="Link project"
              placeholder="Search client projects…"
              options={comboboxOptions}
              value={selectedProjectId ?? "__none__"}
              onValueChange={handleProjectChange}
              className="w-full"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-[12.5px] font-medium text-[var(--hq-text-secondary)]">
              Date
            </span>
            <DatePicker
              value={pickedDate}
              onValueChange={(d) => setPickedDate(d)}
              placeholder="Pick a date"
              className="w-full"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field className="w-full">
              <FieldLabel>Start time</FieldLabel>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full"
              />
            </Field>
            <Field className="w-full">
              <FieldLabel>End time</FieldLabel>
              <Input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="w-full"
              />
            </Field>
          </div>

          <Field className="w-full">
            <FieldLabel>Attendees (comma-separated emails)</FieldLabel>
            <Input
              name="attendees"
              value={attendees}
              onChange={(e) => setAttendees(e.target.value)}
              placeholder="client@company.com"
              className="w-full"
            />
          </Field>

          <Field className="w-full">
            <FieldLabel>Location or Meet link</FieldLabel>
            <Input name="location" placeholder="Google Meet" className="w-full" />
          </Field>

          <Field className="w-full">
            <FieldLabel>Notes</FieldLabel>
            <Textarea
              name="description"
              rows={2}
              placeholder="Agenda points..."
              className="w-full"
            />
          </Field>

          <Button type="submit" variant="primary" size="md" disabled={isCreating} className="w-full">
            {isCreating ? "Scheduling..." : "Create calendar event"}
          </Button>
        </form>
      </div>
    </div>
  );
}

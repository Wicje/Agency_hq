"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { ExternalLink, Send } from "lucide-react";
import {
  draftCheckpointAction,
  publishCheckpointAction,
  type ActionFeedback,
} from "@/app/(hq)/hq/actions";
import { Button } from "@/components/fabricui/button";
import { Checkbox } from "@/components/fabricui/checkbox";
import { Field, FieldLabel, Input } from "@/components/fabricui/input";
import { Textarea } from "@/components/fabricui/textarea";
import { toast } from "@/components/fabricui/toast";
import type { ActivityEvent } from "@/db/schema";

const initialFeedback: ActionFeedback = {};

export function CheckpointComposer({
  projectId,
  unannouncedEvents,
  defaultPreviewUrl,
  defaultFigmaUrl,
}: {
  projectId: string;
  unannouncedEvents: ActivityEvent[];
  defaultPreviewUrl: string;
  defaultFigmaUrl: string;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    unannouncedEvents.map((e) => e.id),
  );
  const [title, setTitle] = useState("");
  const [summaryMd, setSummaryMd] = useState("");
  const [previewUrl, setPreviewUrl] = useState(defaultPreviewUrl);
  const [figmaEmbedUrl, setFigmaEmbedUrl] = useState(defaultFigmaUrl);
  const [draftHint, setDraftHint] = useState<string | null>(null);
  const [isDrafting, startDrafting] = useTransition();

  const [state, action, isPublishing] = useActionState(
    publishCheckpointAction,
    initialFeedback,
  );

  useEffect(() => {
    if (state.ok && state.message) toast.success(state.message);
    if (state.error) toast.error(state.error);
  }, [state]);

  const toggleEvent = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleAiDraft = () => {
    setDraftHint(null);
    startDrafting(async () => {
      try {
        const draft = await draftCheckpointAction({
          projectId,
          selectedEventIds: selectedIds,
        });
        setTitle(draft.title);
        setSummaryMd(draft.summaryMd);
        if (draft.previewUrl) setPreviewUrl(draft.previewUrl);
        setDraftHint(
          draft.aiGenerated
            ? "Drafted from recent activity — review and edit before publishing."
            : "Structured draft generated from recent activity — edit freely before publishing.",
        );
      } catch (err) {
        setDraftHint(err instanceof Error ? err.message : "Could not draft checkpoint.");
      }
    });
  };

  return (
    <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hq-border-subtle)] pb-4">
        <div>
          <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--hq-text)]">
            Curated checkpoint composer
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[var(--hq-text-muted)]">
            Turn recent GitHub PRs and Vercel previews into a clear client update with one-click
            approval.
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleAiDraft}
          disabled={isDrafting}
        >
          {isDrafting ? "Drafting..." : "Draft from activity"}
        </Button>
      </div>

      {unannouncedEvents.length > 0 ? (
        <div className="mt-4">
          <p className="text-[12px] font-medium text-[var(--hq-text-muted)]">
            Unannounced build events ({selectedIds.length} of {unannouncedEvents.length} selected)
          </p>
          <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto pr-1">
            {unannouncedEvents.map((evt) => {
              const checked = selectedIds.includes(evt.id);
              return (
                <label
                  key={evt.id}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] px-3 py-2 text-left text-[12.5px] transition hover:border-[var(--hq-border)]"
                >
                  <Checkbox
                    size="sm"
                    checked={checked}
                    onCheckedChange={() => toggleEvent(evt.id)}
                  />
                  <span className="rounded-md border border-[var(--hq-border)] bg-[var(--hq-surface)] px-1.5 py-0.5 text-[11px] font-medium capitalize text-[var(--hq-text-secondary)]">
                    {evt.source}
                  </span>
                  <span className="truncate text-[var(--hq-text)]">{evt.title}</span>
                </label>
              );
            })}
          </div>
        </div>
      ) : null}

      {draftHint ? (
        <p className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[12.5px] text-amber-700">
          {draftHint}
        </p>
      ) : null}

      {state.error ? (
        <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-600">
          {state.error}
        </p>
      ) : null}

      {state.ok && state.message ? (
        <div className="mt-3 space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-[12.5px] text-emerald-700">
          <p className="font-medium">{state.message}</p>
          {state.magicUrl ? (
            <a
              href={state.magicUrl}
              className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-4"
            >
              Open client portal link
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </div>
      ) : null}

      <form action={action} className="mt-4 space-y-4">
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="includedEventIds" value={JSON.stringify(selectedIds)} />

        <Field className="w-full">
          <FieldLabel>Checkpoint title</FieldLabel>
          <Input
            name="title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Checkpoint 02 — Clinician triage queue & staging preview"
            className="w-full"
          />
        </Field>

        <Field className="w-full">
          <FieldLabel>Client summary</FieldLabel>
          <Textarea
            name="summaryMd"
            required
            rows={5}
            value={summaryMd}
            onChange={(e) => setSummaryMd(e.target.value)}
            placeholder="- Shipped interactive triage filters&#10;- Connected live Vercel preview&#10;- Ready for your sign-off before next sprint"
            className="w-full"
          />
        </Field>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field className="w-full">
            <FieldLabel>Vercel preview URL</FieldLabel>
            <Input
              name="previewUrl"
              value={previewUrl}
              onChange={(e) => setPreviewUrl(e.target.value)}
              placeholder="https://project-preview.vercel.app"
              className="w-full"
            />
          </Field>

          <Field className="w-full">
            <FieldLabel>Figma frame or file URL (optional)</FieldLabel>
            <Input
              name="figmaEmbedUrl"
              value={figmaEmbedUrl}
              onChange={(e) => setFigmaEmbedUrl(e.target.value)}
              placeholder="https://www.figma.com/design/..."
              className="w-full"
            />
          </Field>
        </div>

        <div className="flex justify-end pt-1">
          <Button type="submit" variant="primary" size="md" disabled={isPublishing}>
            <Send className="h-3.5 w-3.5" />
            {isPublishing ? "Publishing..." : "Publish checkpoint & email client"}
          </Button>
        </div>
      </form>
    </section>
  );
}

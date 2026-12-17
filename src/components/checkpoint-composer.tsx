"use client";

import { useActionState, useState, useTransition } from "react";
import {
  CheckSquare,
  ExternalLink,
  Send,
  Sparkles,
  Square,
} from "lucide-react";
import {
  draftCheckpointAction,
  publishCheckpointAction,
  type ActionFeedback,
} from "@/app/(hq)/hq/actions";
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
            ? "Drafted via AI Gateway — review and tweak before publishing."
            : "Structured draft generated from recent activity — edit freely before publishing.",
        );
      } catch (err) {
        setDraftHint(err instanceof Error ? err.message : "Could not draft checkpoint.");
      }
    });
  };

  return (
    <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hq-border-subtle)] pb-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--hq-text)]">
            Curated Checkpoint Composer
          </h2>
          <p className="mt-0.5 text-xs text-[var(--hq-text-muted)]">
            Turn recent GitHub PRs and Vercel previews into a calm client update with 1-click
            Approve / Request Changes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAiDraft}
          disabled={isDrafting}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--hq-border)] bg-[var(--hq-well)] px-3 py-1.5 text-xs font-medium text-[var(--hq-text)] transition hover:border-[var(--hq-text-muted)] disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          {isDrafting ? "Drafting..." : "AI Draft from Activity"}
        </button>
      </div>

      {/* Unannounced activity picker */}
      {unannouncedEvents.length > 0 ? (
        <div className="mt-4">
          <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--hq-text-muted)]">
            Unannounced Build Events ({selectedIds.length}/{unannouncedEvents.length} selected)
          </p>
          <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto pr-1">
            {unannouncedEvents.map((evt) => {
              const checked = selectedIds.includes(evt.id);
              return (
                <button
                  key={evt.id}
                  type="button"
                  onClick={() => toggleEvent(evt.id)}
                  className="flex w-full items-center gap-2.5 rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] px-3 py-2 text-left text-xs transition hover:border-[var(--hq-border)]"
                >
                  {checked ? (
                    <CheckSquare className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  ) : (
                    <Square className="h-3.5 w-3.5 shrink-0 text-[var(--hq-text-muted)]" />
                  )}
                  <span className="rounded border border-[var(--hq-border)] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[var(--hq-text-muted)]">
                    {evt.source}
                  </span>
                  <span className="truncate text-[var(--hq-text)]">{evt.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {draftHint ? (
        <p className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-500">
          {draftHint}
        </p>
      ) : null}

      {state.error ? (
        <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
          {state.error}
        </p>
      ) : null}

      {state.ok && state.message ? (
        <div className="mt-3 space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-400">
          <p className="font-medium">{state.message}</p>
          {state.magicUrl ? (
            <a
              href={state.magicUrl}
              className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-4"
            >
              Open Client Magic Link to test Approve / Request Changes
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </div>
      ) : null}

      <form action={action} className="mt-4 space-y-3.5">
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="includedEventIds" value={JSON.stringify(selectedIds)} />

        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
            Checkpoint Title *
          </label>
          <input
            name="title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Checkpoint 02 — Clinician Triage Queue & Staging Preview"
            className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] placeholder:text-[var(--hq-text-muted)] outline-none focus:border-[var(--hq-text-secondary)]"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
            Client Summary (Markdown) *
          </label>
          <textarea
            name="summaryMd"
            required
            rows={5}
            value={summaryMd}
            onChange={(e) => setSummaryMd(e.target.value)}
            placeholder="- Shipped interactive triage filters&#10;- Connected live Vercel preview&#10;- Ready for your sign-off before next sprint"
            className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs leading-relaxed text-[var(--hq-text)] placeholder:text-[var(--hq-text-muted)] outline-none focus:border-[var(--hq-text-secondary)]"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
              Vercel Preview URL
            </label>
            <input
              name="previewUrl"
              value={previewUrl}
              onChange={(e) => setPreviewUrl(e.target.value)}
              placeholder="https://project-preview.vercel.app"
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs text-[var(--hq-text)] placeholder:text-[var(--hq-text-muted)] outline-none focus:border-[var(--hq-text-secondary)]"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
              Figma Frame / File URL (optional embed)
            </label>
            <input
              name="figmaEmbedUrl"
              value={figmaEmbedUrl}
              onChange={(e) => setFigmaEmbedUrl(e.target.value)}
              placeholder="https://www.figma.com/design/..."
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs text-[var(--hq-text)] placeholder:text-[var(--hq-text-muted)] outline-none focus:border-[var(--hq-text-secondary)]"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={isPublishing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--hq-cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--hq-cta-text)] transition hover:opacity-90 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {isPublishing ? "Publishing..." : "Publish Checkpoint & Email Client"}
          </button>
        </div>
      </form>
    </section>
  );
}

"use client";

import { useActionState, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  MessageSquarePlus,
  PenTool,
  Send,
} from "lucide-react";
import {
  reviewCheckpointPortalAction,
  type PortalActionState,
} from "@/app/(portal)/portal/[slug]/actions";
import { MarkdownLite } from "@/components/ui";
import type { Checkpoint } from "@/db/schema";
import { toFigmaEmbedUrl } from "@/lib/figma";
import { formatDate } from "@/lib/utils";

const initialState: PortalActionState = {};

export interface PortalFeedbackItem {
  id: string;
  body: string;
  status: "open" | "resolved";
  createdAt: Date;
}

export function PortalCheckpointCard({
  checkpoint,
  projectSlug,
  feedback,
}: {
  checkpoint: Checkpoint;
  projectSlug: string;
  feedback: PortalFeedbackItem[];
}) {
  const [showChangesBox, setShowChangesBox] = useState(false);
  const [showFigma, setShowFigma] = useState(true);
  const [feedbackText, setFeedbackText] = useState("");
  const [state, action, isPending] = useActionState(reviewCheckpointPortalAction, initialState);

  const figmaEmbed = toFigmaEmbedUrl(checkpoint.figmaEmbedUrl);

  const badgeStyle =
    checkpoint.status === "approved"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : checkpoint.status === "changes_requested"
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-sky-200 bg-sky-50 text-sky-800";

  return (
    <article
      id={`checkpoint-${checkpoint.id}`}
      className="rounded-2xl border border-zinc-200 bg-[#fafaf9] p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-zinc-950">{checkpoint.title}</h3>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-zinc-500">
            {formatDate(checkpoint.publishedAt)}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] capitalize ${badgeStyle}`}
          >
            {checkpoint.status.replace("_", " ")}
          </span>
        </div>
      </div>

      <MarkdownLite content={checkpoint.summaryMd} className="mt-3" />

      {/* Action Links Row */}
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {checkpoint.previewUrl ? (
          <a
            href={checkpoint.previewUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-800"
          >
            Open Live Preview
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : null}

        {figmaEmbed ? (
          <button
            type="button"
            onClick={() => setShowFigma((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition hover:border-zinc-500"
          >
            <PenTool className="h-3.5 w-3.5" />
            {showFigma ? "Hide Figma Frame" : "Show Figma Frame"}
          </button>
        ) : null}
      </div>

      {/* Embedded Figma Frame */}
      {figmaEmbed && showFigma ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <iframe
            src={figmaEmbed}
            title={`Figma embed for ${checkpoint.title}`}
            className="h-[360px] w-full border-0"
            allowFullScreen
          />
        </div>
      ) : null}

      {/* Review Controls (Approve / Request Changes) */}
      <div className="mt-5 border-t border-zinc-200/80 pt-4">
        {state.error ? (
          <p className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
            {state.error}
          </p>
        ) : null}
        {state.ok && state.message ? (
          <p className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
            {state.message}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2.5">
          {checkpoint.status !== "approved" ? (
            <form action={action}>
              <input type="hidden" name="checkpointId" value={checkpoint.id} />
              <input type="hidden" name="projectSlug" value={projectSlug} />
              <input type="hidden" name="decision" value="approved" />
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isPending ? "Saving..." : "Approve Checkpoint"}
              </button>
            </form>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Approved {checkpoint.decidedAt ? `on ${formatDate(checkpoint.decidedAt)}` : ""}
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowChangesBox((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-900 transition hover:border-zinc-500"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            {showChangesBox ? "Close Feedback Box" : "Request Changes / Leave Note"}
          </button>
        </div>

        {showChangesBox ? (
          <form action={action} className="mt-3.5 space-y-2.5 rounded-2xl border border-zinc-200 bg-white p-4">
            <input type="hidden" name="checkpointId" value={checkpoint.id} />
            <input type="hidden" name="projectSlug" value={projectSlug} />
            <input type="hidden" name="decision" value="changes_requested" />
            <label className="block text-xs font-medium text-zinc-700">
              What should we adjust or refine?
            </label>
            <textarea
              name="feedbackBody"
              required
              rows={3}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Be as specific as you like — e.g. 'On mobile, can we move the export button above the filter bar?'"
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs leading-relaxed text-zinc-950 outline-none focus:border-zinc-950"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {isPending ? "Sending..." : "Submit Requested Changes"}
              </button>
            </div>
          </form>
        ) : null}

        {/* Existing Feedback Thread */}
        {feedback.length > 0 ? (
          <div className="mt-4 space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
              Your Feedback ({feedback.length})
            </p>
            {feedback.map((fb) => (
              <div
                key={fb.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs"
              >
                <p className="text-zinc-700">{fb.body}</p>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                    fb.status === "resolved"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {fb.status}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}

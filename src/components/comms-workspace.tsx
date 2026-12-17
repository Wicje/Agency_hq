"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Mail, Send } from "lucide-react";
import { replyGmailThreadAction, type ActionFeedback } from "@/app/(hq)/hq/actions";
import type { FocusedGmailThread } from "@/lib/integrations/gmail";
import { formatDate } from "@/lib/utils";

const initialState: ActionFeedback = {};

export function CommsWorkspace({
  threads,
  scopedProjectId,
}: {
  threads: FocusedGmailThread[];
  scopedProjectId?: string;
}) {
  const [activeThreadId, setActiveThreadId] = useState<string>(threads[0]?.threadId || "");
  const [replyText, setReplyText] = useState("");
  const [state, action, isSending] = useActionState(replyGmailThreadAction, initialState);

  const activeThread = threads.find((t) => t.threadId === activeThreadId) || threads[0] || null;
  const lastMsg = activeThread?.messages[activeThread.messages.length - 1];

  if (threads.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--hq-border)] bg-[var(--hq-surface)] p-10 text-center">
        <Mail className="mx-auto h-6 w-6 text-[var(--hq-text-muted)]" />
        <p className="mt-3 text-sm font-medium text-[var(--hq-text)]">
          No client email threads matched yet
        </p>
        <p className="mt-1 text-xs text-[var(--hq-text-muted)]">
          Connect Google OAuth to sync client-linked & priority Gmail threads automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Thread List */}
      <div className="space-y-2 lg:col-span-5">
        {threads.map((thread) => {
          const isSelected = activeThread?.threadId === thread.threadId;
          return (
            <button
              key={thread.threadId}
              type="button"
              onClick={() => setActiveThreadId(thread.threadId)}
              className={`w-full rounded-xl border p-3.5 text-left transition ${
                isSelected
                  ? "border-[var(--hq-text-muted)] bg-[var(--hq-surface)]"
                  : "border-[var(--hq-border)] bg-[var(--hq-well)] hover:border-[var(--hq-text-muted)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 truncate text-xs font-semibold text-[var(--hq-text)]">
                  {thread.isUnread ? (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                  ) : null}
                  {thread.counterpartyName}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-[var(--hq-text-muted)]">
                  {formatDate(thread.latestAt)}
                </span>
              </div>
              <p className="mt-1 truncate text-xs font-medium text-[var(--hq-text)]">
                {thread.subject}
              </p>
              <p className="mt-1 line-clamp-2 text-[11px] text-[var(--hq-text-muted)]">
                {thread.snippet}
              </p>
              {thread.matchedProject && !scopedProjectId ? (
                <span className="mt-2 inline-block rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-400">
                  {thread.matchedProject.name}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Active Thread + Inline Reply */}
      {activeThread ? (
        <div className="flex flex-col justify-between rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--hq-border-subtle)] pb-3.5">
              <div>
                <h2 className="text-sm font-semibold text-[var(--hq-text)]">
                  {activeThread.subject}
                </h2>
                <p className="mt-0.5 font-mono text-[11px] text-[var(--hq-text-muted)]">
                  {activeThread.counterpartyName} &lt;{activeThread.counterpartyEmail}&gt;
                </p>
              </div>
              {activeThread.matchedProject && !scopedProjectId ? (
                <Link
                  href={`/hq/projects/${activeThread.matchedProject.id}`}
                  className="rounded-md border border-[var(--hq-border)] bg-[var(--hq-well)] px-2.5 py-1 text-[11px] font-medium text-[var(--hq-text)] hover:border-[var(--hq-text-muted)]"
                >
                  Open {activeThread.matchedProject.name} →
                </Link>
              ) : null}
            </div>

            <div className="mt-4 space-y-3">
              {activeThread.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-lg border p-3.5 text-xs ${
                    msg.direction === "outbound"
                      ? "ml-6 border-[var(--hq-border)] bg-[var(--hq-canvas)]"
                      : "mr-6 border-[var(--hq-border-subtle)] bg-[var(--hq-well)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--hq-text-muted)]">
                    <span>
                      <strong className="text-[var(--hq-text)]">{msg.fromName}</strong> (
                      {msg.direction})
                    </span>
                    <span>{formatDate(msg.sentAt)}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[var(--hq-text-secondary)]">
                    {msg.bodyText}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <form
            action={action}
            onSubmit={() => {
              setTimeout(() => setReplyText(""), 100);
            }}
            className="mt-5 space-y-3 border-t border-[var(--hq-border-subtle)] pt-4"
          >
            <input type="hidden" name="threadId" value={activeThread.threadId} />
            <input type="hidden" name="toEmail" value={activeThread.counterpartyEmail} />
            <input type="hidden" name="subject" value={activeThread.subject} />
            <input
              type="hidden"
              name="projectId"
              value={scopedProjectId || activeThread.matchedProject?.id || ""}
            />
            <input type="hidden" name="inReplyTo" value={lastMsg?.messageIdHeader || ""} />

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

            <textarea
              name="bodyText"
              required
              rows={3}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Reply to ${activeThread.counterpartyName}...`}
              className="w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] placeholder:text-[var(--hq-text-muted)] outline-none focus:border-[var(--hq-text-secondary)]"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSending}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--hq-cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--hq-cta-text)] transition hover:opacity-90 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {isSending ? "Sending..." : "Send Reply"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Plus,
  Save,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  approveAndSendProposalAction,
  saveProposalAction,
  type ActionFeedback,
} from "@/app/(hq)/hq/actions";
import { ProposalStatusBadge } from "@/components/ui";
import type { Proposal } from "@/db/schema";
import type { ProposalMilestone } from "@/lib/domain";
import { formatDate } from "@/lib/utils";

const initialFeedback: ActionFeedback = {};

export function ProposalStudio({
  proposal,
  projectId,
  clientEmail,
}: {
  proposal: Proposal;
  projectId: string;
  clientEmail: string | null;
}) {
  const [title, setTitle] = useState(proposal.title);
  const [priceDisplay, setPriceDisplay] = useState(proposal.priceDisplay);
  const [timelineDisplay, setTimelineDisplay] = useState(proposal.timelineDisplay);
  const [externalInvoiceUrl, setExternalInvoiceUrl] = useState(proposal.externalInvoiceUrl || "");
  const [scopeMd, setScopeMd] = useState(proposal.scopeMd);
  const [milestones, setMilestones] = useState<ProposalMilestone[]>(
    proposal.milestonesJson.length > 0
      ? proposal.milestonesJson
      : [{ title: "Milestone 1", deliverable: "Core build", duration: "Week 1" }],
  );

  const [saveState, saveAction, savePending] = useActionState(saveProposalAction, initialFeedback);
  const [sendState, sendAction, sendPending] = useActionState(
    approveAndSendProposalAction,
    initialFeedback,
  );

  const isLocked = proposal.status === "accepted";

  const updateMilestone = (index: number, field: keyof ProposalMilestone, value: string) => {
    setMilestones((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: value } : m)),
    );
  };

  const addMilestone = () => {
    setMilestones((prev) => [
      ...prev,
      {
        title: `Milestone ${prev.length + 1}`,
        deliverable: "",
        duration: "1 week",
      },
    ]);
  };

  const removeMilestone = (index: number) => {
    setMilestones((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-semibold text-zinc-950">
              Proposal Studio · v{proposal.version}
            </h2>
            <ProposalStatusBadge status={proposal.status} />
            {proposal.aiGenerated ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                <Sparkles className="h-3 w-3" />
                AI Drafted
              </span>
            ) : null}
          </div>
          <p className="text-xs text-zinc-500">
            {proposal.status === "internal_review"
              ? "Drafted from the client's inquiry. Review and refine before emailing the client."
              : proposal.status === "sent"
                ? `Sent to ${clientEmail} on ${formatDate(proposal.sentAt)}. Awaiting 1-click acceptance in Client Portal.`
                : proposal.status === "accepted"
                  ? `Accepted by ${proposal.acceptedByName || "Client"} on ${formatDate(proposal.acceptedAt)}.`
                  : "Proposal draft"}
          </p>
        </div>

        {proposal.status === "accepted" ? (
          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            Signed & Locked
          </div>
        ) : null}
      </div>

      {saveState.error || sendState.error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {sendState.error || saveState.error}
        </div>
      ) : null}

      {saveState.ok && saveState.message ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {saveState.message}
        </div>
      ) : null}

      {sendState.ok && sendState.message ? (
        <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-medium">{sendState.message}</p>
          {sendState.magicUrl ? (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={sendState.magicUrl}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
              >
                Test Client Magic Link Now
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <code className="max-w-full truncate rounded bg-white/80 px-2 py-1 font-mono text-[11px] text-emerald-950">
                {sendState.magicUrl}
              </code>
            </div>
          ) : null}
        </div>
      ) : null}

      <form action={saveAction} className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6">
        <input type="hidden" name="proposalId" value={proposal.id} />
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="milestonesJson" value={JSON.stringify(milestones)} />

        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
              Proposal Title
            </label>
            <input
              name="title"
              value={title}
              disabled={isLocked}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-950 outline-none focus:border-zinc-950 disabled:bg-zinc-50"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
              Investment / Price Display
            </label>
            <input
              name="priceDisplay"
              value={priceDisplay}
              disabled={isLocked}
              onChange={(e) => setPriceDisplay(e.target.value)}
              placeholder="$15,000 fixed (50% kickoff / 50% launch)"
              className="mt-1.5 w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-950 outline-none focus:border-zinc-950 disabled:bg-zinc-50"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
              Timeline Display
            </label>
            <input
              name="timelineDisplay"
              value={timelineDisplay}
              disabled={isLocked}
              onChange={(e) => setTimelineDisplay(e.target.value)}
              placeholder="4–6 weeks"
              className="mt-1.5 w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-950 outline-none focus:border-zinc-950 disabled:bg-zinc-50"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
              External Invoice / Deposit Link (Stripe, Wise, etc. — optional)
            </label>
            <input
              name="externalInvoiceUrl"
              value={externalInvoiceUrl}
              disabled={isLocked}
              onChange={(e) => setExternalInvoiceUrl(e.target.value)}
              placeholder="https://buy.stripe.com/..."
              className="mt-1.5 w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 font-mono text-xs text-zinc-950 outline-none focus:border-zinc-950 disabled:bg-zinc-50"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
            Scope & Approach (Markdown)
          </label>
          <textarea
            name="scopeMd"
            rows={9}
            value={scopeMd}
            disabled={isLocked}
            onChange={(e) => setScopeMd(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-zinc-300 px-3.5 py-3 font-mono text-xs leading-relaxed text-zinc-950 outline-none focus:border-zinc-950 disabled:bg-zinc-50"
          />
        </div>

        {/* Milestones editor */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Milestones & Checkpoints
            </span>
            {!isLocked ? (
              <button
                type="button"
                onClick={addMilestone}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-400"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Milestone
              </button>
            ) : null}
          </div>

          <div className="space-y-3">
            {milestones.map((m, index) => (
              <div
                key={index}
                className="grid gap-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 sm:grid-cols-12"
              >
                <div className="sm:col-span-5">
                  <label className="text-[11px] font-medium text-zinc-500">Title</label>
                  <input
                    value={m.title}
                    disabled={isLocked}
                    onChange={(e) => updateMilestone(index, "title", e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-zinc-950"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="text-[11px] font-medium text-zinc-500">Deliverable</label>
                  <input
                    value={m.deliverable}
                    disabled={isLocked}
                    onChange={(e) => updateMilestone(index, "deliverable", e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-zinc-950"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-medium text-zinc-500">Duration</label>
                  <input
                    value={m.duration}
                    disabled={isLocked}
                    onChange={(e) => updateMilestone(index, "duration", e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-zinc-950"
                  />
                </div>
                <div className="flex items-end justify-end sm:col-span-1">
                  {!isLocked && milestones.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => removeMilestone(index)}
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>

        {!isLocked ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-5">
            <button
              type="submit"
              disabled={savePending || sendPending}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-medium text-zinc-900 transition hover:border-zinc-500 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {savePending ? "Saving..." : "Save Draft"}
            </button>

            <button
              type="submit"
              formAction={sendAction}
              disabled={savePending || sendPending || !clientEmail}
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {sendPending
                ? "Sending to Client..."
                : proposal.status === "sent"
                  ? "Re-send Proposal & Fresh Magic Link"
                  : "Approve & Email to Client"}
            </button>
          </div>
        ) : null}
      </form>
    </div>
  );
}

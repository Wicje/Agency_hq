"use client";

import { useActionState, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Plus,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import {
  approveAndSendProposalAction,
  saveProposalAction,
  type ActionFeedback,
} from "@/app/(hq)/hq/actions";
import { Button } from "@/components/fabricui/button";
import { Field, FieldLabel, Input } from "@/components/fabricui/input";
import { SortableList } from "@/components/fabricui/sortable";
import { Textarea } from "@/components/fabricui/textarea";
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
    <div className="space-y-5 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--hq-text)]">
              Proposal studio · v{proposal.version}
            </h2>
            <ProposalStatusBadge status={proposal.status} />
            {proposal.aiGenerated ? (
              <span className="rounded-md border border-[var(--hq-border)] bg-[var(--hq-well)] px-2 py-0.5 text-[11px] font-medium text-[var(--hq-text-secondary)]">
                AI drafted
              </span>
            ) : null}
          </div>
          <p className="text-[12.5px] text-[var(--hq-text-muted)]">
            {proposal.status === "internal_review"
              ? "Drafted from the client's inquiry. Review and refine before emailing the client."
              : proposal.status === "sent"
                ? `Sent to ${clientEmail} on ${formatDate(proposal.sentAt)}. Awaiting acceptance in the client portal.`
                : proposal.status === "accepted"
                  ? `Accepted by ${proposal.acceptedByName || "Client"} on ${formatDate(proposal.acceptedAt)}.`
                  : "Proposal draft"}
          </p>
        </div>

        {proposal.status === "accepted" ? (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[12px] font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Signed & locked
          </div>
        ) : null}
      </div>

      {saveState.error || sendState.error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-[13px] text-rose-600">
          {sendState.error || saveState.error}
        </div>
      ) : null}

      {saveState.ok && saveState.message ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-[13px] text-emerald-700">
          {saveState.message}
        </div>
      ) : null}

      {sendState.ok && sendState.message ? (
        <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-[13px] text-emerald-800">
          <p className="font-medium">{sendState.message}</p>
          {sendState.magicUrl ? (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={sendState.magicUrl}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-emerald-800"
              >
                Open client magic link
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <span className="max-w-full truncate rounded-md bg-[var(--hq-surface)] px-2.5 py-1 text-[11.5px] text-[var(--hq-text-secondary)]">
                {sendState.magicUrl}
              </span>
            </div>
          ) : null}
        </div>
      ) : null}

      <form
        action={saveAction}
        className="space-y-5 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5"
      >
        <input type="hidden" name="proposalId" value={proposal.id} />
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="milestonesJson" value={JSON.stringify(milestones)} />

        <div className="grid gap-4 md:grid-cols-2">
          <Field className="w-full md:col-span-2">
            <FieldLabel>Proposal title</FieldLabel>
            <Input
              name="title"
              value={title}
              disabled={isLocked}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full"
            />
          </Field>

          <Field className="w-full">
            <FieldLabel>Investment / price display</FieldLabel>
            <Input
              name="priceDisplay"
              value={priceDisplay}
              disabled={isLocked}
              onChange={(e) => setPriceDisplay(e.target.value)}
              placeholder="$15,000 fixed (50% kickoff / 50% launch)"
              className="w-full"
            />
          </Field>

          <Field className="w-full">
            <FieldLabel>Timeline display</FieldLabel>
            <Input
              name="timelineDisplay"
              value={timelineDisplay}
              disabled={isLocked}
              onChange={(e) => setTimelineDisplay(e.target.value)}
              placeholder="4–6 weeks"
              className="w-full"
            />
          </Field>

          <Field className="w-full md:col-span-2">
            <FieldLabel>External invoice or deposit link (optional)</FieldLabel>
            <Input
              name="externalInvoiceUrl"
              value={externalInvoiceUrl}
              disabled={isLocked}
              onChange={(e) => setExternalInvoiceUrl(e.target.value)}
              placeholder="https://buy.stripe.com/..."
              className="w-full"
            />
          </Field>
        </div>

        <Field className="w-full">
          <FieldLabel>Scope & approach</FieldLabel>
          <Textarea
            name="scopeMd"
            rows={8}
            value={scopeMd}
            disabled={isLocked}
            onChange={(e) => setScopeMd(e.target.value)}
            className="w-full"
          />
        </Field>

        {/* Milestones editor */}
        <div className="space-y-3 border-t border-[var(--hq-border-subtle)] pt-4">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-[var(--hq-text-secondary)]">
              Milestones & checkpoints
            </span>
            {!isLocked ? (
              <Button type="button" variant="ghost" size="sm" onClick={addMilestone}>
                <Plus className="h-3.5 w-3.5" />
                Add milestone
              </Button>
            ) : null}
          </div>

          {!isLocked && milestones.length > 1 ? (
            <div className="space-y-1.5">
              <p className="text-[11.5px] text-[var(--hq-text-muted)]">
                Drag milestones to reorder delivery sequence:
              </p>
              <SortableList
                key={milestones.map((m) => m.title).join("|")}
                items={milestones.map((m) => ({
                  title: m.title || "Untitled milestone",
                  meta: m.duration,
                }))}
                onOrderChange={(nextOrder) => {
                  setMilestones((prev) => {
                    const reordered: ProposalMilestone[] = [];
                    const remaining = [...prev];
                    for (const item of nextOrder) {
                      const idx = remaining.findIndex(
                        (m) => (m.title || "Untitled milestone") === item.title,
                      );
                      if (idx >= 0) {
                        reordered.push(remaining.splice(idx, 1)[0]);
                      }
                    }
                    return [...reordered, ...remaining];
                  });
                }}
              />
            </div>
          ) : null}

          <div className="space-y-2.5">
            {milestones.map((m, index) => (
              <div
                key={index}
                className="grid gap-3 rounded-xl border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] p-3.5 sm:grid-cols-12"
              >
                <Field className="w-full sm:col-span-5">
                  <FieldLabel>Title</FieldLabel>
                  <Input
                    value={m.title}
                    disabled={isLocked}
                    onChange={(e) => updateMilestone(index, "title", e.target.value)}
                    className="w-full"
                  />
                </Field>
                <Field className="w-full sm:col-span-4">
                  <FieldLabel>Deliverable</FieldLabel>
                  <Input
                    value={m.deliverable}
                    disabled={isLocked}
                    onChange={(e) => updateMilestone(index, "deliverable", e.target.value)}
                    className="w-full"
                  />
                </Field>
                <Field className="w-full sm:col-span-2">
                  <FieldLabel>Duration</FieldLabel>
                  <Input
                    value={m.duration}
                    disabled={isLocked}
                    onChange={(e) => updateMilestone(index, "duration", e.target.value)}
                    className="w-full"
                  />
                </Field>
                <div className="flex items-end justify-end sm:col-span-1">
                  {!isLocked && milestones.length > 1 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeMilestone(index)}
                      aria-label="Remove milestone"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>

        {!isLocked ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hq-border-subtle)] pt-4">
            <Button type="submit" variant="ghost" size="md" disabled={savePending || sendPending}>
              <Save className="h-3.5 w-3.5" />
              {savePending ? "Saving..." : "Save draft"}
            </Button>

            <Button
              type="submit"
              formAction={sendAction}
              variant="primary"
              size="md"
              disabled={savePending || sendPending || !clientEmail}
            >
              <Send className="h-3.5 w-3.5" />
              {sendPending
                ? "Sending..."
                : proposal.status === "sent"
                  ? "Resend proposal & fresh link"
                  : "Approve & email to client"}
            </Button>
          </div>
        ) : null}
      </form>
    </div>
  );
}

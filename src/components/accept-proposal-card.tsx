"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, ExternalLink, FileCheck2 } from "lucide-react";
import {
  acceptProposalPortalAction,
  type PortalActionState,
} from "@/app/(portal)/portal/[slug]/actions";
import { MarkdownLite, ProposalStatusBadge } from "@/components/ui";
import type { Proposal } from "@/db/schema";
import { formatDate } from "@/lib/utils";

const initialState: PortalActionState = {};

export function AcceptProposalCard({
  proposal,
  projectSlug,
  defaultSignerName,
}: {
  proposal: Proposal;
  projectSlug: string;
  defaultSignerName: string;
}) {
  const [signerName, setSignerName] = useState(defaultSignerName);
  const [state, action, isPending] = useActionState(acceptProposalPortalAction, initialState);

  const isAccepted = proposal.status === "accepted" || state.ok;

  return (
    <section className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-xs">
      <div className="border-b border-zinc-100 bg-zinc-50/70 px-6 py-5 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileCheck2 className="h-5 w-5 text-zinc-900" />
            <h2 className="text-lg font-semibold tracking-tight text-zinc-950">
              {proposal.title}
            </h2>
          </div>
          <ProposalStatusBadge status={isAccepted ? "accepted" : proposal.status} />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Investment
            </p>
            <p className="mt-1 text-base font-semibold text-zinc-950">{proposal.priceDisplay}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Estimated Timeline
            </p>
            <p className="mt-1 text-base font-semibold text-zinc-950">
              {proposal.timelineDisplay}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6 px-6 py-6 md:px-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-zinc-400">
            Scope & Approach
          </p>
          <MarkdownLite content={proposal.scopeMd} className="mt-2" />
        </div>

        {proposal.milestonesJson.length > 0 ? (
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-zinc-400">
              Milestone Roadmap
            </p>
            <div className="mt-3 space-y-2.5">
              {proposal.milestonesJson.map((m, idx) => (
                <div
                  key={idx}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-zinc-200 bg-[#fafaf9] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold text-zinc-950">{m.title}</p>
                    <p className="mt-0.5 text-xs text-zinc-600">{m.deliverable}</p>
                  </div>
                  <span className="shrink-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700">
                    {m.duration}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {proposal.externalInvoiceUrl ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 px-5 py-4">
            <div>
              <p className="text-xs font-semibold text-zinc-950">External Billing / Deposit Link</p>
              <p className="text-xs text-zinc-600">
                Complete your kickoff invoice through our external billing link.
              </p>
            </div>
            <a
              href={proposal.externalInvoiceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-950 transition hover:border-zinc-500"
            >
              Open Invoice
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ) : null}

        {isAccepted ? (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-semibold">Proposal Accepted — Onboarding Active</p>
              <p className="mt-0.5 text-xs text-emerald-800">
                Signed by {proposal.acceptedByName || signerName}
                {proposal.acceptedAt ? ` on ${formatDate(proposal.acceptedAt)}` : ""}. Your
                kickoff checklist is live below.
              </p>
            </div>
          </div>
        ) : proposal.status === "sent" ? (
          <form
            action={action}
            className="space-y-4 rounded-2xl border border-zinc-900/15 bg-zinc-950 p-6 text-white"
          >
            <input type="hidden" name="proposalId" value={proposal.id} />
            <input type="hidden" name="projectSlug" value={projectSlug} />

            <div>
              <h3 className="text-base font-semibold">Ready to kick off?</h3>
              <p className="mt-1 text-xs text-zinc-400">
                Type your full name below to accept this proposal. Acceptance immediately moves the
                project into Onboarding and unlocks your kickoff checklist.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                name="signerName"
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                required
                placeholder="Type your full name to sign"
                className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-white"
              />
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {isPending ? "Confirming..." : "Accept Proposal & Start Onboarding"}
              </button>
            </div>

            {state.error ? <p className="text-xs text-rose-300">{state.error}</p> : null}
          </form>
        ) : null}
      </div>
    </section>
  );
}

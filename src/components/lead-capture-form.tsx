"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import {
  submitLeadInquiryAction,
  type LeadFormState,
} from "@/app/(public)/inquire/actions";
import { BUDGET_OPTIONS, TIMELINE_OPTIONS } from "@/lib/domain";

const initialState: LeadFormState = {};

export function LeadCaptureForm() {
  const [state, action, isPending] = useActionState(submitLeadInquiryAction, initialState);
  const [budget, setBudget] = useState<string>(BUDGET_OPTIONS[1]);
  const [timeline, setTimeline] = useState<string>(TIMELINE_OPTIONS[1]);

  if (state.ok) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm md:p-10">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="mt-5 text-2xl font-semibold tracking-tight text-zinc-950">
          Inquiry received for {state.projectName}
        </h2>
        <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-zinc-600">
          Thanks, {state.leadName}. Your project brief has landed directly in HQ and an initial
          proposal draft has been queued for founder review. Once reviewed, we will email you a
          private 1-click portal link with concrete milestones, timeline, and pricing.
        </p>

        <div className="mt-6 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-600">
          <p className="font-medium text-zinc-900">What happens next</p>
          <ol className="mt-2 list-decimal space-y-1 pl-4">
            <li>Founder reviews your brief and refines the scope & milestones in HQ.</li>
            <li>You receive a magic link to inspect and accept the proposal in your private portal.</li>
            <li>Acceptance automatically opens your onboarding checklist and weekly checkpoint stream.</li>
          </ol>
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800"
          >
            Back to Showroom
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      action={action}
      className="space-y-6 rounded-3xl border border-zinc-200 bg-white p-8 shadow-xs md:p-10"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="lead-name" className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
            Your Name *
          </label>
          <input
            id="lead-name"
            name="name"
            type="text"
            required
            placeholder="Alex Rivera"
            className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
          />
        </div>
        <div>
          <label htmlFor="lead-email" className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
            Work Email *
          </label>
          <input
            id="lead-email"
            name="email"
            type="email"
            required
            placeholder="alex@acme.io"
            className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="lead-company" className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
            Company / Team
          </label>
          <input
            id="lead-company"
            name="company"
            type="text"
            placeholder="Acme Labs"
            className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
          />
        </div>
        <div>
          <label htmlFor="lead-project" className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
            Project Working Title *
          </label>
          <input
            id="lead-project"
            name="projectName"
            type="text"
            required
            placeholder="Customer Portal v2"
            className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
          />
        </div>
      </div>

      <div>
        <span className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
          Estimated Budget *
        </span>
        <input type="hidden" name="budgetRange" value={budget} />
        <div className="mt-2 flex flex-wrap gap-2">
          {BUDGET_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setBudget(option)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                budget === option
                  ? "border-zinc-950 bg-zinc-950 text-white"
                  : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-400"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
          Target Timeline *
        </span>
        <input type="hidden" name="timeline" value={timeline} />
        <div className="mt-2 flex flex-wrap gap-2">
          {TIMELINE_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setTimeline(option)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                timeline === option
                  ? "border-zinc-950 bg-zinc-950 text-white"
                  : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-400"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="lead-brief" className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
          What are you intending to build? *
        </label>
        <textarea
          id="lead-brief"
          name="brief"
          required
          rows={5}
          placeholder="Describe your product goals, key user workflows, any existing designs/repos, and what a successful launch looks like..."
          className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-3 text-sm leading-relaxed text-zinc-950 outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
        />
      </div>

      {state.error ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {state.error}
        </p>
      ) : null}

      <div className="flex flex-col items-start justify-between gap-4 border-t border-zinc-100 pt-5 sm:flex-row sm:items-center">
        <p className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
          <Sparkles className="h-3.5 w-3.5 text-zinc-700" />
          Human-reviewed proposal — never auto-quoted blindly.
        </p>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-6 py-3 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50"
        >
          {isPending ? "Drafting brief in HQ..." : "Submit Project Inquiry"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}

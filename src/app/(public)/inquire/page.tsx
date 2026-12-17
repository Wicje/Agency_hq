import { CheckCircle2, Clock, Shield } from "lucide-react";
import { LeadCaptureForm } from "@/components/lead-capture-form";

export const metadata = {
  title: "Start a Project",
};

export default function InquirePage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500">
            Project Inquiry
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-950">
            Tell us what you want to build.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-zinc-600">
            Share the core problem, rough scope, and target timeline. Your submission goes straight
            into our operating system and prepares a milestone proposal for founder review.
          </p>

          <div className="mt-8 space-y-4">
            <div className="flex gap-3 rounded-2xl border border-zinc-200 bg-white p-4">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-zinc-900" />
              <div>
                <p className="text-sm font-medium text-zinc-950">24-hour proposal turnaround</p>
                <p className="mt-0.5 text-xs text-zinc-600">
                  Clear milestones, realistic schedule, and transparent scope before kickoff.
                </p>
              </div>
            </div>
            <div className="flex gap-3 rounded-2xl border border-zinc-200 bg-white p-4">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-zinc-900" />
              <div>
                <p className="text-sm font-medium text-zinc-950">Private Client Portal included</p>
                <p className="mt-0.5 text-xs text-zinc-600">
                  No passwords—review proposals, staging previews, and approvals via magic link.
                </p>
              </div>
            </div>
            <div className="flex gap-3 rounded-2xl border border-zinc-200 bg-white p-4">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-zinc-900" />
              <div>
                <p className="text-sm font-medium text-zinc-950">Full IP & repository ownership</p>
                <p className="mt-0.5 text-xs text-zinc-600">
                  Clean GitHub handover, Vercel deployment setup, and Notion docs at offboarding.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <LeadCaptureForm />
        </div>
      </div>
    </div>
  );
}

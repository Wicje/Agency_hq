"use client";

import { useActionState, useState } from "react";
import { Plus, X } from "lucide-react";
import { createProjectAction, type ActionFeedback } from "@/app/(hq)/hq/actions";
import { PROJECT_STATUSES, STATUS_META } from "@/lib/domain";

const initialFeedback: ActionFeedback = {};

export function NewProjectButton() {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"client" | "internal">("client");
  const [state, action, isPending] = useActionState(createProjectAction, initialFeedback);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-800"
      >
        <Plus className="h-3.5 w-3.5" />
        New Project
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-zinc-950">Create Project</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={action} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 rounded-xl bg-zinc-100 p-1">
                <button
                  type="button"
                  onClick={() => setType("client")}
                  className={`rounded-lg py-1.5 text-xs font-medium transition ${
                    type === "client" ? "bg-white text-zinc-950 shadow-2xs" : "text-zinc-600"
                  }`}
                >
                  Client Project
                </button>
                <button
                  type="button"
                  onClick={() => setType("internal")}
                  className={`rounded-lg py-1.5 text-xs font-medium transition ${
                    type === "internal" ? "bg-white text-zinc-950 shadow-2xs" : "text-zinc-600"
                  }`}
                >
                  Internal / Personal Lab
                </button>
              </div>
              <input type="hidden" name="type" value={type} />

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-600">Project Name *</label>
                  <input
                    name="name"
                    required
                    placeholder={type === "internal" ? "CLI Toolkit" : "Acme Mobile App"}
                    className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600">Initial Stage</label>
                  <select
                    name="status"
                    defaultValue={type === "internal" ? "active" : "onboarding"}
                    className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-950"
                  >
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_META[s].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {type === "client" ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600">Client Name</label>
                    <input
                      name="clientName"
                      placeholder="Jordan Kim"
                      className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600">Client Email</label>
                    <input
                      name="clientEmail"
                      type="email"
                      placeholder="jordan@co.com"
                      className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600">Company</label>
                    <input
                      name="clientCompany"
                      placeholder="Acme Inc."
                      className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
                    />
                  </div>
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-medium text-zinc-600">Summary</label>
                <textarea
                  name="summary"
                  rows={2}
                  placeholder="One-line goal and deliverable focus..."
                  className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-600">
                    GitHub Repo (optional)
                  </label>
                  <input
                    name="githubRepoFullName"
                    placeholder="owner/repo"
                    className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2 font-mono text-xs outline-none focus:border-zinc-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600">
                    Figma URL (optional)
                  </label>
                  <input
                    name="figmaUrl"
                    placeholder="https://figma.com/file/..."
                    className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2 font-mono text-xs outline-none focus:border-zinc-950"
                  />
                </div>
              </div>

              {state.error ? (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {state.error}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  {isPending ? "Creating..." : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}

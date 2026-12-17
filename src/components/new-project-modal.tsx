"use client";

import { useActionState, useState } from "react";
import { Plus, X } from "lucide-react";
import { createProjectAction, type ActionFeedback } from "@/app/(hq)/hq/actions";
import { Button } from "@/components/fabricui/button";
import { Field, FieldLabel, Input } from "@/components/fabricui/input";
import { Textarea } from "@/components/fabricui/textarea";
import { PROJECT_STATUSES, STATUS_META } from "@/lib/domain";

const initialFeedback: ActionFeedback = {};

export function NewProjectButton() {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"client" | "internal">("client");
  const [state, action, isPending] = useActionState(createProjectAction, initialFeedback);

  return (
    <>
      <Button type="button" variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-3.5 w-3.5" />
        New project
      </Button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-6 font-sans shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--hq-text)]">
                Create project
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-[var(--hq-text-muted)] transition hover:bg-[var(--hq-well)] hover:text-[var(--hq-text)]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={action} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 rounded-xl bg-[var(--hq-well)] p-1">
                <button
                  type="button"
                  onClick={() => setType("client")}
                  className={`rounded-lg py-1.5 text-[12.5px] font-medium transition ${
                    type === "client"
                      ? "bg-[var(--hq-surface)] text-[var(--hq-text)] shadow-2xs"
                      : "text-[var(--hq-text-muted)]"
                  }`}
                >
                  Client project
                </button>
                <button
                  type="button"
                  onClick={() => setType("internal")}
                  className={`rounded-lg py-1.5 text-[12.5px] font-medium transition ${
                    type === "internal"
                      ? "bg-[var(--hq-surface)] text-[var(--hq-text)] shadow-2xs"
                      : "text-[var(--hq-text-muted)]"
                  }`}
                >
                  Internal / personal lab
                </button>
              </div>
              <input type="hidden" name="type" value={type} />

              <div className="grid gap-3.5 sm:grid-cols-2">
                <Field className="w-full">
                  <FieldLabel>Project name</FieldLabel>
                  <Input
                    name="name"
                    required
                    placeholder={type === "internal" ? "CLI Toolkit" : "Acme Mobile App"}
                    className="w-full"
                  />
                </Field>

                <Field as="div" className="w-full">
                  <FieldLabel htmlFor="new-project-stage">Initial stage</FieldLabel>
                  <select
                    id="new-project-stage"
                    name="status"
                    defaultValue={type === "internal" ? "active" : "onboarding"}
                    className="h-9 w-full rounded-[14px] border border-[var(--hq-border)] bg-[var(--hq-surface)] px-3 text-[13.5px] text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
                  >
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_META[s].label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              {type === "client" ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field className="w-full">
                    <FieldLabel>Client name</FieldLabel>
                    <Input name="clientName" placeholder="Jordan Kim" className="w-full" />
                  </Field>
                  <Field className="w-full">
                    <FieldLabel>Client email</FieldLabel>
                    <Input
                      name="clientEmail"
                      type="email"
                      placeholder="jordan@co.com"
                      className="w-full"
                    />
                  </Field>
                  <Field className="w-full">
                    <FieldLabel>Company</FieldLabel>
                    <Input name="clientCompany" placeholder="Acme Inc." className="w-full" />
                  </Field>
                </div>
              ) : null}

              <Field className="w-full">
                <FieldLabel>Summary</FieldLabel>
                <Textarea
                  name="summary"
                  rows={2}
                  placeholder="One-line goal and deliverable focus..."
                  className="w-full"
                />
              </Field>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <Field className="w-full">
                  <FieldLabel>GitHub repo (optional)</FieldLabel>
                  <Input name="githubRepoFullName" placeholder="owner/repo" className="w-full" />
                </Field>
                <Field className="w-full">
                  <FieldLabel>Figma URL (optional)</FieldLabel>
                  <Input
                    name="figmaUrl"
                    placeholder="https://figma.com/file/..."
                    className="w-full"
                  />
                </Field>
              </div>

              {state.error ? (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-600">
                  {state.error}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={isPending}>
                  {isPending ? "Creating..." : "Create project"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}

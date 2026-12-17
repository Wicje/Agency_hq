"use client";

import { useActionState, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { createProjectAction, type ActionFeedback } from "@/app/(hq)/hq/actions";
import { Button } from "@/components/fabricui/button";
import { GooSlider } from "@/components/fabricui/goo-slider";
import { Field, FieldHint, FieldLabel, Input } from "@/components/fabricui/input";
import { RadioGroup } from "@/components/fabricui/radio";
import { Select } from "@/components/fabricui/select";
import { Sheet } from "@/components/fabricui/sheet";
import { Switch } from "@/components/fabricui/switch";
import { Textarea } from "@/components/fabricui/textarea";
import { toast } from "@/components/fabricui/toast";
import { PROJECT_STATUSES, STATUS_META, type ProjectStatus } from "@/lib/domain";

const initialFeedback: ActionFeedback = {};

export function NewProjectButton() {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"client" | "internal">("client");
  const [status, setStatus] = useState<ProjectStatus>("onboarding");
  const [sprintWeeks, setSprintWeeks] = useState(4);
  const [autoPortal, setAutoPortal] = useState(true);
  const [state, action, isPending] = useActionState(createProjectAction, initialFeedback);

  useEffect(() => {
    if (state.ok) {
      toast.success("Project created in HQ");
      setOpen(false);
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  const stageOptions = PROJECT_STATUSES.map((s) => ({
    value: s,
    label: STATUS_META[s].label,
  }));

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title="Create project"
      description="Spin up a client workspace or personal lab with Fabric Kit controls."
      trigger={
        <Button type="button" variant="primary" size="sm">
          <Plus className="h-3.5 w-3.5" />
          New project
        </Button>
      }
      onSave={(formData) => {
        action(formData);
      }}
      footer={
        <>
          <Button type="button" variant="ghost" size="sm" data-close="cancel">
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={isPending}>
            {isPending ? "Creating..." : "Create project"}
          </Button>
        </>
      }
    >
      <div className="space-y-4 font-sans">
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="status" value={status} />

        <div className="space-y-1.5">
          <span className="block text-[12.5px] font-medium text-[var(--hq-text-secondary)]">
            Workspace type
          </span>
          <RadioGroup
            variant="cards"
            name="workspace_type_radio"
            value={type}
            onValueChange={(v) => {
              const next = v as "client" | "internal";
              setType(next);
              setStatus(next === "internal" ? "active" : "onboarding");
            }}
            options={[
              {
                value: "client",
                label: "Client project",
                hint: "Includes magic-link client portal & checkpoints",
              },
              {
                value: "internal",
                label: "Internal / personal lab",
                hint: "Private studio build without client portal",
              },
            ]}
          />
        </div>

        <Field className="w-full">
          <FieldLabel>Project name</FieldLabel>
          <Input
            name="name"
            required
            placeholder={type === "internal" ? "CLI Toolkit" : "Acme Mobile App"}
            className="w-full"
          />
        </Field>

        <div className="space-y-1.5">
          <span className="block text-[12.5px] font-medium text-[var(--hq-text-secondary)]">
            Initial stage
          </span>
          <Select
            label="Initial stage"
            options={stageOptions}
            value={status}
            onValueChange={(v) => setStatus(v as ProjectStatus)}
            className="w-full"
          />
        </div>

        {type === "client" ? (
          <div className="grid gap-3 sm:grid-cols-2">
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
            <Field className="w-full sm:col-span-2">
              <FieldLabel>Company</FieldLabel>
              <Input name="clientCompany" placeholder="Acme Inc." className="w-full" />
            </Field>
          </div>
        ) : null}

        <div className="space-y-2 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-well)] p-3.5">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="font-medium text-[var(--hq-text)]">Estimated sprint window</span>
            <span className="tabular-nums text-[var(--hq-text-muted)]">
              {sprintWeeks} {sprintWeeks === 1 ? "week" : "weeks"}
            </span>
          </div>
          <GooSlider
            min={1}
            max={16}
            value={sprintWeeks}
            onValueChange={setSprintWeeks}
            label="Estimated sprint weeks"
          />
        </div>

        {type === "client" ? (
          <div className="flex items-center justify-between rounded-xl border border-[var(--hq-border)] bg-[var(--hq-well)] px-3.5 py-2.5">
            <div>
              <p className="text-[12.5px] font-medium text-[var(--hq-text)]">
                Provision client portal
              </p>
              <p className="text-[11.5px] text-[var(--hq-text-muted)]">
                Generate passwordless magic link for checkpoints
              </p>
            </div>
            <Switch
              checked={autoPortal}
              onCheckedChange={setAutoPortal}
              aria-label="Provision client portal"
            />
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
          <FieldHint>Shown on the HQ project board and client workspace header.</FieldHint>
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field className="w-full">
            <FieldLabel>GitHub repo (optional)</FieldLabel>
            <Input name="githubRepoFullName" placeholder="owner/repo" className="w-full" />
          </Field>
          <Field className="w-full">
            <FieldLabel>Figma URL (optional)</FieldLabel>
            <Input name="figmaUrl" placeholder="https://figma.com/file/..." className="w-full" />
          </Field>
        </div>

        {state.error ? (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-600">
            {state.error}
          </p>
        ) : null}
      </div>
    </Sheet>
  );
}

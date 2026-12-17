"use client";

import { useActionState, useState } from "react";
import { ExternalLink, Plus, Save, Trash2, Zap } from "lucide-react";
import {
  saveIntegrationsAction,
  simulateBuildActivityAction,
  type ActionFeedback,
} from "@/app/(hq)/hq/actions";
import {
  FigmaLogo,
  GitHubLogo,
  GmailLogo,
  NotionLogo,
  VercelLogo,
} from "@/components/brand-logos";
import { Button } from "@/components/fabricui/button";
import { Field, FieldLabel, Input } from "@/components/fabricui/input";
import { SecretReveal } from "@/components/fabricui/secret-reveal";
import { toFigmaEmbedUrl } from "@/lib/figma";

const initialState: ActionFeedback = {};

export function IntegrationsEditor({
  projectId,
  initial,
}: {
  projectId: string;
  initial: {
    githubRepoFullName: string;
    vercelProjectId: string;
    vercelTeamId: string;
    figmaUrl: string;
    notionPageLinks: Array<{ title: string; url: string }>;
    gmailFilterAddresses: string[];
  };
}) {
  const [githubRepo, setGithubRepo] = useState(initial.githubRepoFullName);
  const [vercelProjectId, setVercelProjectId] = useState(initial.vercelProjectId);
  const [vercelTeamId, setVercelTeamId] = useState(initial.vercelTeamId);
  const [figmaUrl, setFigmaUrl] = useState(initial.figmaUrl);
  const [notionLinks, setNotionLinks] = useState(
    initial.notionPageLinks.length > 0 ? initial.notionPageLinks : [],
  );
  const [gmailAddresses, setGmailAddresses] = useState(initial.gmailFilterAddresses.join(", "));

  const [state, action, isPending] = useActionState(saveIntegrationsAction, initialState);
  const figmaEmbed = toFigmaEmbedUrl(figmaUrl);

  const addNotionLink = () => {
    setNotionLinks((prev) => [...prev, { title: "", url: "" }]);
  };

  const updateNotionLink = (idx: number, field: "title" | "url", value: string) => {
    setNotionLinks((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    );
  };

  const removeNotionLink = (idx: number) => {
    setNotionLinks((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-6 font-sans">
      <form
        action={action}
        className="space-y-5 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5"
      >
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="notionLinksJson" value={JSON.stringify(notionLinks)} />

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hq-border-subtle)] pb-4">
          <div>
            <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--hq-text)]">
              Stack bindings
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[var(--hq-text-muted)]">
              Connect this project to GitHub, Vercel, Figma, Notion, and client email threads.
            </p>
          </div>
          <Button type="submit" variant="primary" size="sm" disabled={isPending}>
            <Save className="h-3.5 w-3.5" />
            {isPending ? "Saving..." : "Save bindings"}
          </Button>
        </div>

        {state.error ? (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-600">
            {state.error}
          </p>
        ) : null}
        {state.ok && state.message ? (
          <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[12.5px] text-emerald-700">
            {state.message}
          </p>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field className="w-full">
            <FieldLabel className="inline-flex items-center gap-1.5">
              <GitHubLogo className="h-3.5 w-3.5" />
              GitHub repository
            </FieldLabel>
            <Input
              name="githubRepoFullName"
              value={githubRepo}
              onChange={(e) => setGithubRepo(e.target.value)}
              placeholder="studio-hq/client-app"
              className="w-full"
            />
          </Field>

          <Field className="w-full">
            <FieldLabel className="inline-flex items-center gap-1.5">
              <VercelLogo className="h-3.5 w-3.5" />
              Vercel project ID
            </FieldLabel>
            <Input
              name="vercelProjectId"
              value={vercelProjectId}
              onChange={(e) => setVercelProjectId(e.target.value)}
              placeholder="prj_xxxxxxxxxxxx"
              className="w-full"
            />
          </Field>

          <Field className="w-full">
            <FieldLabel className="inline-flex items-center gap-1.5">
              <VercelLogo className="h-3.5 w-3.5" />
              Vercel team ID (optional)
            </FieldLabel>
            <Input
              name="vercelTeamId"
              value={vercelTeamId}
              onChange={(e) => setVercelTeamId(e.target.value)}
              placeholder="team_xxxxxxxxxxxx"
              className="w-full"
            />
          </Field>

          <Field className="w-full">
            <FieldLabel className="inline-flex items-center gap-1.5">
              <FigmaLogo className="h-3.5 w-3.5" />
              Figma design or prototype URL
            </FieldLabel>
            <Input
              name="figmaUrl"
              value={figmaUrl}
              onChange={(e) => setFigmaUrl(e.target.value)}
              placeholder="https://www.figma.com/design/..."
              className="w-full"
            />
          </Field>

          <Field className="w-full sm:col-span-2">
            <FieldLabel className="inline-flex items-center gap-1.5">
              <GmailLogo className="h-3.5 w-3.5" />
              Client Gmail addresses (comma-separated)
            </FieldLabel>
            <Input
              name="gmailFilterAddresses"
              value={gmailAddresses}
              onChange={(e) => setGmailAddresses(e.target.value)}
              placeholder="client@company.com, sponsor@company.com"
              className="w-full"
            />
          </Field>
        </div>

        {/* Linked Notion Pages */}
        <div className="space-y-3 border-t border-[var(--hq-border-subtle)] pt-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--hq-text-secondary)]">
              <NotionLogo className="h-3.5 w-3.5" />
              Linked Notion specs & docs
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={addNotionLink}>
              <Plus className="h-3.5 w-3.5" />
              Add Notion page
            </Button>
          </div>

          {notionLinks.map((item, idx) => (
            <div key={idx} className="grid gap-2 sm:grid-cols-12">
              <Input
                value={item.title}
                onChange={(e) => updateNotionLink(idx, "title", e.target.value)}
                placeholder="Page title (e.g. Architecture spec)"
                className="w-full sm:col-span-4"
              />
              <Input
                value={item.url}
                onChange={(e) => updateNotionLink(idx, "url", e.target.value)}
                placeholder="https://www.notion.so/..."
                className="w-full sm:col-span-7"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removeNotionLink(idx)}
                className="sm:col-span-1"
                aria-label="Remove Notion page"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      </form>

      {/* Figma Live Embed Preview */}
      {figmaEmbed ? (
        <div className="overflow-hidden rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)]">
          <div className="flex items-center justify-between border-b border-[var(--hq-border-subtle)] px-5 py-3">
            <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--hq-text)]">
              <FigmaLogo className="h-4 w-4" />
              Figma live embed
            </span>
            <a
              href={figmaUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[12px] text-[var(--hq-text-secondary)] hover:text-[var(--hq-text)]"
            >
              Open in Figma
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <iframe
            src={figmaEmbed}
            title="Figma embed"
            className="h-[420px] w-full bg-white"
            allowFullScreen
          />
        </div>
      ) : null}

      {/* Webhook Endpoint Secret Reveal (Fabric Kit Veil) */}
      <div className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
        <h3 className="text-[13.5px] font-semibold text-[var(--hq-text)]">
          Webhook endpoints &amp; secret
        </h3>
        <p className="mt-0.5 text-[12.5px] text-[var(--hq-text-muted)]">
          Drag or click the knit veil to reveal your project&apos;s HMAC webhook target paths.
        </p>
        <div className="mt-3">
          <SecretReveal label="Reveal webhook endpoints">
            <div className="space-y-2 rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] p-3.5 text-[12.5px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[var(--hq-text-muted)]">GitHub webhook</span>
                <span data-veil-cell className="font-medium text-[var(--hq-text)]">
                  /api/webhooks/github?project={projectId}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[var(--hq-text-muted)]">Vercel webhook</span>
                <span data-veil-cell className="font-medium text-[var(--hq-text)]">
                  /api/webhooks/vercel?project={projectId}
                </span>
              </div>
            </div>
          </SecretReveal>
        </div>
      </div>

      {/* Webhook Simulator */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
        <div>
          <h3 className="text-[13.5px] font-semibold text-[var(--hq-text)]">
            Simulate build activity
          </h3>
          <p className="mt-0.5 text-[12.5px] text-[var(--hq-text-muted)]">
            Inject a sample GitHub PR merge and Vercel preview event to test checkpoint drafting.
          </p>
        </div>
        <form action={simulateBuildActivityAction}>
          <input type="hidden" name="projectId" value={projectId} />
          <Button type="submit" variant="ghost" size="sm">
            <Zap className="h-3.5 w-3.5" />
            Simulate PR & preview
          </Button>
        </form>
      </div>
    </div>
  );
}

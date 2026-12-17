"use client";

import { useActionState, useState } from "react";
import { BookOpen, ExternalLink, Plus, Save, Trash2, Zap } from "lucide-react";
import {
  saveIntegrationsAction,
  simulateBuildActivityAction,
  type ActionFeedback,
} from "@/app/(hq)/hq/actions";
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
    <div className="space-y-6">
      <form
        action={action}
        className="space-y-5 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-6"
      >
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="notionLinksJson" value={JSON.stringify(notionLinks)} />

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hq-border-subtle)] pb-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--hq-text)]">
              Stack Bindings (GitHub · Vercel · Figma · Notion)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--hq-text-muted)]">
              Connect this project to the tools you build in daily.
            </p>
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--hq-cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--hq-cta-text)] transition hover:opacity-90 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {isPending ? "Saving..." : "Save Bindings"}
          </button>
        </div>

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

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
              GitHub Repo (owner/repo)
            </label>
            <input
              name="githubRepoFullName"
              value={githubRepo}
              onChange={(e) => setGithubRepo(e.target.value)}
              placeholder="studio-hq/client-app"
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
              Vercel Project ID
            </label>
            <input
              name="vercelProjectId"
              value={vercelProjectId}
              onChange={(e) => setVercelProjectId(e.target.value)}
              placeholder="prj_xxxxxxxxxxxx"
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
              Vercel Team ID (optional)
            </label>
            <input
              name="vercelTeamId"
              value={vercelTeamId}
              onChange={(e) => setVercelTeamId(e.target.value)}
              placeholder="team_xxxxxxxxxxxx"
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
              Figma Design / Prototype URL
            </label>
            <input
              name="figmaUrl"
              value={figmaUrl}
              onChange={(e) => setFigmaUrl(e.target.value)}
              placeholder="https://www.figma.com/design/..."
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
              Client Gmail Addresses (comma-separated for M3 Comms sync)
            </label>
            <input
              name="gmailFilterAddresses"
              value={gmailAddresses}
              onChange={(e) => setGmailAddresses(e.target.value)}
              placeholder="client@company.com, sponsor@company.com"
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
            />
          </div>
        </div>

        {/* Notion SOP & Doc Links */}
        <div className="space-y-2.5 border-t border-[var(--hq-border-subtle)] pt-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
              <BookOpen className="h-3.5 w-3.5" />
              Linked Notion SOPs & Specs
            </span>
            <button
              type="button"
              onClick={addNotionLink}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--hq-border)] px-2 py-1 text-[11px] font-medium text-[var(--hq-text)] hover:border-[var(--hq-text-muted)]"
            >
              <Plus className="h-3 w-3" />
              Add Notion Page
            </button>
          </div>

          {notionLinks.map((item, idx) => (
            <div key={idx} className="grid gap-2 sm:grid-cols-12">
              <input
                value={item.title}
                onChange={(e) => updateNotionLink(idx, "title", e.target.value)}
                placeholder="Page title (e.g. Architecture Spec)"
                className="rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-1.5 text-xs text-[var(--hq-text)] sm:col-span-4"
              />
              <input
                value={item.url}
                onChange={(e) => updateNotionLink(idx, "url", e.target.value)}
                placeholder="https://www.notion.so/..."
                className="rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-1.5 font-mono text-xs text-[var(--hq-text)] sm:col-span-7"
              />
              <button
                type="button"
                onClick={() => removeNotionLink(idx)}
                className="flex items-center justify-center rounded-lg border border-[var(--hq-border)] text-[var(--hq-text-muted)] hover:text-rose-400 sm:col-span-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </form>

      {/* Live Figma Embed Preview */}
      {figmaEmbed ? (
        <section className="overflow-hidden rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)]">
          <div className="flex items-center justify-between border-b border-[var(--hq-border-subtle)] px-5 py-3">
            <span className="text-xs font-semibold text-[var(--hq-text)]">
              Live Figma Embed
            </span>
            <a
              href={figmaUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-[var(--hq-text-secondary)] hover:text-[var(--hq-text)]"
            >
              Open in Figma
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <iframe
            src={figmaEmbed}
            title="Figma Design Embed"
            className="h-[400px] w-full border-0 bg-[var(--hq-well)]"
            allowFullScreen
          />
        </section>
      ) : null}

      {/* Webhook Endpoints + Dev Simulator */}
      <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xs font-semibold text-[var(--hq-text)]">
              Webhook Endpoints & Local Simulator
            </h3>
            <p className="mt-1 font-mono text-[11px] text-[var(--hq-text-muted)]">
              GitHub: <code>POST /api/webhooks/github</code> · Vercel:{" "}
              <code>POST /api/webhooks/vercel</code>
            </p>
          </div>
          <form action={simulateBuildActivityAction}>
            <input type="hidden" name="projectId" value={projectId} />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--hq-border)] bg-[var(--hq-well)] px-3.5 py-2 text-xs font-medium text-[var(--hq-text)] transition hover:border-[var(--hq-text-muted)]"
            >
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              Simulate GitHub PR + Vercel Preview
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

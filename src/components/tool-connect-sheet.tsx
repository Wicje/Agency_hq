"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, RefreshCw } from "lucide-react";
import {
  FigmaLogo,
  GitHubLogo,
  GmailLogo,
  GoogleCalendarLogo,
  GoogleMeetLogo,
  NotionLogo,
  SupabaseLogo,
  VercelLogo,
} from "@/components/brand-logos";
import { Badge } from "@/components/fabricui/badge";
import { Button } from "@/components/fabricui/button";
import { Field, FieldHint, FieldLabel, Input } from "@/components/fabricui/input";
import { SecretReveal } from "@/components/fabricui/secret-reveal";
import { Select } from "@/components/fabricui/select";
import { Sheet } from "@/components/fabricui/sheet";
import { toast } from "@/components/fabricui/toast";

export type StudioToolKey =
  | "github"
  | "vercel"
  | "figma"
  | "notion"
  | "supabase"
  | "gmail"
  | "calendar"
  | "meet";

const TOOL_CONFIG: Record<
  StudioToolKey,
  {
    name: string;
    description: string;
    placeholder: string;
    fieldLabel: string;
    hint: string;
    isGoogle?: boolean;
  }
> = {
  github: {
    name: "GitHub",
    description:
      "Connect a repository so HQ alerts you whenever you or your co-founder push commits or open pull requests.",
    fieldLabel: "Repository (owner/repo or GitHub URL)",
    placeholder: "Wicje/Agency_hq",
    hint: "Public repos sync immediately. For private repos, set GITHUB_TOKEN once in Vercel.",
  },
  vercel: {
    name: "Vercel",
    description:
      "Link a Vercel project ID to track live preview URLs, production deployments, and 1-click redeploys.",
    fieldLabel: "Vercel project ID",
    placeholder: "prj_xxxxxxxxxxxx",
    hint: "Found in Vercel Project Settings → General.",
  },
  figma: {
    name: "Figma",
    description:
      "Connect a Figma design or prototype URL to embed live frames inside project workspaces and client checkpoints.",
    fieldLabel: "Figma file or prototype URL",
    placeholder: "https://www.figma.com/design/...",
    hint: "Anyone with view access sees the live interactive embed.",
  },
  notion: {
    name: "Notion",
    description:
      "Link a Notion spec, roadmap, or SOP page directly to your project workspace.",
    fieldLabel: "Notion page URL",
    placeholder: "https://www.notion.so/...",
    hint: "Added to the project's linked specs & docs list.",
  },
  supabase: {
    name: "Supabase",
    description:
      "Attach your Supabase project dashboard URL for instant access to tables, auth, and edge logs.",
    fieldLabel: "Supabase project URL",
    placeholder: "https://supabase.com/dashboard/project/...",
    hint: "Saved right alongside your project's live stack links.",
  },
  gmail: {
    name: "Gmail",
    description:
      "Sign in with your Google account to sync focused client email threads and reply inline from HQ.",
    fieldLabel: "",
    placeholder: "",
    hint: "",
    isGoogle: true,
  },
  calendar: {
    name: "Google Calendar",
    description:
      "Sign in with your Google account for two-way calendar sync, client meeting matching, and instant rescheduling.",
    fieldLabel: "",
    placeholder: "",
    hint: "",
    isGoogle: true,
  },
  meet: {
    name: "Google Meet",
    description:
      "Google Meet links are created automatically when you schedule client walkthroughs through your connected Google account.",
    fieldLabel: "",
    placeholder: "",
    hint: "",
    isGoogle: true,
  },
};

export function renderToolIcon(tool: StudioToolKey, className = "h-4 w-4") {
  switch (tool) {
    case "github":
      return <GitHubLogo className={className} />;
    case "vercel":
      return <VercelLogo className={className} />;
    case "figma":
      return <FigmaLogo className={className} />;
    case "notion":
      return <NotionLogo className={className} />;
    case "supabase":
      return <SupabaseLogo className={className} />;
    case "gmail":
      return <GmailLogo className={className} />;
    case "calendar":
      return <GoogleCalendarLogo className={className} />;
    case "meet":
      return <GoogleMeetLogo className={className} />;
  }
}

export function ToolConnectSheet({
  activeTool,
  onClose,
  projectOptions,
  googleStatus,
  connectedSummary,
}: {
  activeTool: StudioToolKey | null;
  onClose: () => void;
  projectOptions: Array<{ id: string; name: string }>;
  googleStatus: {
    connected: boolean;
    oauthConfigured: boolean;
    accountEmail?: string | null;
  };
  connectedSummary?: Partial<Record<StudioToolKey, boolean>>;
}) {
  const router = useRouter();
  const [selectedProjectId, setSelectedProjectId] = useState(projectOptions[0]?.id ?? "");
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [notionQuery, setNotionQuery] = useState("");
  const [notionResults, setNotionResults] = useState<Array<{ id: string; title: string; url: string }>>([]);
  const [searchingNotion, setSearchingNotion] = useState(false);

  const toolKey = activeTool ?? "github";
  const cfg = TOOL_CONFIG[toolKey];
  const isToolConnected = Boolean(connectedSummary?.[toolKey]);

  const handleNotionSearch = async () => {
    setSearchingNotion(true);
    try {
      const res = await fetch("/api/integrations/notion/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: notionQuery }),
      });
      const data = (await res.json()) as {
        configured?: boolean;
        results?: Array<{ id: string; title: string; url: string }>;
        message?: string;
        error?: string;
      };
      if (data.error) toast.error(data.error);
      else if (data.message && !data.configured) toast.info(data.message);
      setNotionResults(data.results ?? []);
    } catch {
      toast.error("Could not search Notion right now.");
    } finally {
      setSearchingNotion(false);
    }
  };

  const handleConnect = async () => {
    if (!selectedProjectId || !value.trim()) {
      toast.error("Choose a project and enter a value first.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/integrations/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: selectedProjectId,
          tool: toolKey,
          value: value.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || `Could not connect ${cfg.name}`);
        return;
      }

      if (toolKey === "github") {
        setSyncing(true);
        const syncRes = await fetch("/api/integrations/github/sync", { method: "POST" });
        const syncData = (await syncRes.json()) as { message?: string };
        setSyncing(false);
        toast.success(syncData.message || "GitHub connected & synced");
      } else {
        toast.success(`${cfg.name} connected to project`);
      }

      setValue("");
      router.refresh();
      onClose();
    } catch {
      toast.error("Network error while saving connection");
    } finally {
      setSaving(false);
      setSyncing(false);
    }
  };

  return (
    <Sheet
      open={Boolean(activeTool)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={
        <span className="inline-flex items-center gap-2">
          {renderToolIcon(toolKey, "h-4 w-4")}
          Connect {cfg.name}
          {isToolConnected ? <Badge variant="success">Connected</Badge> : null}
        </span>
      }
      description={cfg.description}
      trigger={<span className="hidden" />}
      footer={
        cfg.isGoogle ? (
          <Button type="button" variant="ghost" size="sm" data-close="cancel">
            Close
          </Button>
        ) : (
          <>
            <Button type="button" variant="ghost" size="sm" data-close="cancel">
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={saving || syncing}
              onClick={handleConnect}
            >
              {syncing ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Syncing commits…
                </>
              ) : saving ? (
                "Connecting…"
              ) : toolKey === "github" ? (
                "Connect & sync commits"
              ) : (
                `Connect ${cfg.name}`
              )}
            </Button>
          </>
        )
      }
    >
      <div className="space-y-4 font-sans">
        {cfg.isGoogle ? (
          <div className="space-y-4">
            <div className="rounded-[12px] border border-[var(--fabric-line)] bg-[var(--fabric-panel)] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[var(--fabric-text)]">
                  Google Workspace (Gmail · Calendar · Meet)
                </span>
                <Badge variant={googleStatus.connected ? "success" : "default"}>
                  {googleStatus.connected ? "Connected" : "Not connected"}
                </Badge>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--fabric-text-mid)]">
                {googleStatus.connected
                  ? `Signed in as ${googleStatus.accountEmail || "your Google account"}. Your Gmail, Calendar, and Google Meet are live.`
                  : "One Google sign-in connects Gmail, Google Calendar, and Google Meet automatically for your user account."}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {googleStatus.connected ? (
                  <form action="/api/oauth/google/disconnect" method="post">
                    <Button type="submit" variant="ghost" size="sm">
                      Disconnect Google
                    </Button>
                  </form>
                ) : (
                  <a href="/api/oauth/google/start">
                    <Button type="button" variant="primary" size="sm">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Sign in with Google
                    </Button>
                  </a>
                )}
              </div>
            </div>

            <div className="rounded-[12px] border border-[var(--fabric-line)] bg-[var(--fabric-surface)] p-4 text-[12px] leading-relaxed text-[var(--fabric-text-mid)]">
              <p className="font-medium text-[var(--fabric-text)]">
                How this works for you &amp; your co-founder
              </p>
              <p className="mt-1">
                Your co-founder <strong>never</strong> needs their own Google Client ID or Secret.
                Because you are self-hosting your own Studio HQ app, you register{" "}
                <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code>{" "}
                <strong>once</strong> in your Vercel project settings — after that, you, your
                co-founder, and every teammate just click <strong>Sign in with Google</strong>.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <span className="block text-[12.5px] font-medium text-[var(--fabric-text-mid)]">
                Target project
              </span>
              <Select
                label="Target project"
                value={selectedProjectId}
                onValueChange={setSelectedProjectId}
                options={projectOptions.map((p) => ({
                  value: p.id,
                  label: p.name,
                }))}
                className="w-full"
              />
            </div>

            <Field className="w-full">
              <FieldLabel>{cfg.fieldLabel}</FieldLabel>
              <Input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={cfg.placeholder}
                className="w-full"
              />
              <FieldHint>{cfg.hint}</FieldHint>
            </Field>

            {toolKey === "notion" ? (
              <div className="space-y-2.5 rounded-[12px] border border-[var(--fabric-line)] bg-[var(--fabric-panel)] p-3.5">
                <p className="text-[12px] font-medium text-[var(--fabric-text)]">
                  Search Notion pages (via NOTION_TOKEN)
                </p>
                <div className="flex gap-2">
                  <Input
                    value={notionQuery}
                    onChange={(e) => setNotionQuery(e.target.value)}
                    placeholder="Search your Notion pages…"
                    className="w-full"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={searchingNotion}
                    onClick={handleNotionSearch}
                  >
                    {searchingNotion ? "Searching…" : "Search"}
                  </Button>
                </div>
                {notionResults.length > 0 ? (
                  <div className="space-y-1">
                    {notionResults.map((page) => (
                      <button
                        key={page.id}
                        type="button"
                        onClick={() => {
                          setValue(page.url);
                          toast.info(`Selected "${page.title}"`);
                        }}
                        className="flex w-full items-center justify-between rounded-lg border border-[var(--fabric-line)] bg-[var(--fabric-surface)] px-3 py-1.5 text-left text-[12px] hover:border-[var(--fabric-line-hi)]"
                      >
                        <span className="truncate font-medium text-[var(--fabric-text)]">
                          {page.title}
                        </span>
                        <span className="text-[11px] text-[var(--fabric-text-dim)]">Use</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            {toolKey === "github" ? (
              <div className="space-y-2 rounded-[12px] border border-[var(--fabric-line)] bg-[var(--fabric-panel)] p-3.5">
                <p className="text-[12px] font-medium text-[var(--fabric-text)]">
                  Real-time co-founder push alerts (optional webhook)
                </p>
                <p className="text-[11.5px] text-[var(--fabric-text-dim)]">
                  Add this webhook in GitHub Repo → Settings → Webhooks so HQ alerts you the second
                  your co-founder pushes code:
                </p>
                <SecretReveal label="Reveal webhook URL">
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--fabric-line)] bg-[var(--fabric-surface)] px-3 py-2 text-[11.5px]">
                    <span data-veil-cell className="truncate font-medium text-[var(--fabric-text)]">
                      {typeof window !== "undefined" ? window.location.origin : "https://agency-hq-xi.vercel.app"}
                      /api/webhooks/github
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--fabric-text-dim)]" />
                  </div>
                </SecretReveal>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </Sheet>
  );
}

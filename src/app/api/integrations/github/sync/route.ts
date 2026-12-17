import { NextResponse } from "next/server";
import { eq, isNotNull } from "drizzle-orm";
import { getDb } from "@/db";
import { activityEvents, projectIntegrations, projects } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface GitHubCommitResponse {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author: {
      name: string;
      date: string;
    };
  };
  author?: {
    login?: string;
  } | null;
}

export async function POST() {
  const user = await getCurrentUser();
  if (!user || !["admin", "collaborator"].includes(user.globalRole)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await getDb();
  const connected = await db
    .select({
      projectId: projectIntegrations.projectId,
      repo: projectIntegrations.githubRepoFullName,
      projectName: projects.name,
    })
    .from(projectIntegrations)
    .innerJoin(projects, eq(projectIntegrations.projectId, projects.id))
    .where(isNotNull(projectIntegrations.githubRepoFullName));

  const validRepos = connected.filter((row) => row.repo && row.repo.includes("/"));
  if (validRepos.length === 0) {
    return NextResponse.json({
      synced: 0,
      reposChecked: 0,
      message: "No GitHub repositories linked yet. Connect a repo in Tools or Project Integrations.",
    });
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Agency-HQ",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  let inserted = 0;
  const errors: string[] = [];

  for (const item of validRepos) {
    const repo = item.repo!.trim();
    try {
      const res = await fetch(`https://api.github.com/repos/${repo}/commits?per_page=5`, {
        headers,
        cache: "no-store",
      });
      if (!res.ok) {
        errors.push(`${repo}: HTTP ${res.status}`);
        continue;
      }
      const commits = (await res.json()) as GitHubCommitResponse[];
      for (const c of commits) {
        const firstLine = (c.commit.message || "Commit").split("\n")[0].slice(0, 140);
        const author = c.author?.login || c.commit.author?.name || "teammate";
        const extId = `gh-commit-${c.sha.slice(0, 12)}`;

        const existing = await db
          .select({ id: activityEvents.id })
          .from(activityEvents)
          .where(eq(activityEvents.id, extId))
          .limit(1);

        if (existing.length === 0) {
          await db.insert(activityEvents).values({
            id: extId,
            projectId: item.projectId,
            source: "github",
            eventType: "push",
            title: `${author} pushed: ${firstLine}`,
            url: c.html_url,
            metadataJson: {
              repo,
              sha: c.sha.slice(0, 7),
              author,
              projectName: item.projectName,
            },
            occurredAt: c.commit.author?.date ? new Date(c.commit.author.date) : new Date(),
          });
          inserted += 1;
        }
      }
    } catch (err) {
      errors.push(`${repo}: ${err instanceof Error ? err.message : "Network error"}`);
    }
  }

  return NextResponse.json({
    synced: inserted,
    reposChecked: validRepos.length,
    errors,
    message:
      inserted > 0
        ? `Synced ${inserted} new GitHub commit${inserted === 1 ? "" : "s"} across ${validRepos.length} repo${validRepos.length === 1 ? "" : "s"}.`
        : `Checked ${validRepos.length} connected repo${validRepos.length === 1 ? "" : "s"} — everything is up to date.`,
  });
}

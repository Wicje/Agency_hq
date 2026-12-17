import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { projectIntegrations } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const connectSchema = z.object({
  projectId: z.string().min(1),
  tool: z.enum(["github", "vercel", "figma", "notion", "supabase"]),
  value: z.string().trim().min(1, "Please enter a repository, project ID, or URL."),
  label: z.string().trim().optional(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !["admin", "collaborator"].includes(user.globalRole)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = connectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 },
    );
  }

  const { projectId, tool, value, label } = parsed.data;
  const db = await getDb();

  const existing = await db
    .select()
    .from(projectIntegrations)
    .where(eq(projectIntegrations.projectId, projectId))
    .limit(1);

  const current = existing[0];
  const notionPages = Array.isArray(current?.notionPageLinksJson)
    ? [...current.notionPageLinksJson]
    : [];

  const patch: Partial<typeof projectIntegrations.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (tool === "github") {
    const cleaned = value
      .replace(/^https?:\/\/github\.com\//i, "")
      .replace(/\.git$/i, "")
      .replace(/\/$/, "");
    patch.githubRepoFullName = cleaned;
  } else if (tool === "vercel") {
    patch.vercelProjectId = value;
  } else if (tool === "figma") {
    patch.figmaUrl = value;
  } else if (tool === "notion") {
    notionPages.push({ title: label || "Notion Workspace", url: value });
    patch.notionPageLinksJson = notionPages;
  } else if (tool === "supabase") {
    notionPages.push({ title: label || "Supabase Dashboard", url: value });
    patch.notionPageLinksJson = notionPages;
  }

  if (current) {
    await db
      .update(projectIntegrations)
      .set(patch)
      .where(eq(projectIntegrations.id, current.id));
  } else {
    await db.insert(projectIntegrations).values({
      id: crypto.randomUUID(),
      projectId,
      githubRepoFullName: patch.githubRepoFullName ?? null,
      vercelProjectId: patch.vercelProjectId ?? null,
      figmaUrl: patch.figmaUrl ?? null,
      notionPageLinksJson: patch.notionPageLinksJson ?? [],
      gmailFilterAddressesJson: [],
    });
  }

  return NextResponse.json({ ok: true, tool, projectId });
}

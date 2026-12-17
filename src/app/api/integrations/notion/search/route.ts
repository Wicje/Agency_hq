import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface NotionPageResult {
  id: string;
  url: string;
  properties?: Record<
    string,
    {
      type?: string;
      title?: Array<{ plain_text?: string }>;
    }
  >;
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !["admin", "collaborator"].includes(user.globalRole)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = process.env.NOTION_TOKEN;
  if (!token) {
    return NextResponse.json({
      configured: false,
      results: [],
      message: "Set NOTION_TOKEN in Vercel to search Notion pages live, or paste any Notion URL below.",
    });
  }

  const body = (await req.json().catch(() => ({}))) as { query?: string };
  const query = typeof body.query === "string" ? body.query.trim() : "";

  try {
    const res = await fetch("https://api.notion.com/v1/search", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: query || undefined,
        filter: { value: "page", property: "object" },
        page_size: 8,
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { configured: true, results: [], error: `Notion API returned HTTP ${res.status}` },
        { status: 502 },
      );
    }

    const data = (await res.json()) as { results?: NotionPageResult[] };
    const results = (data.results ?? []).map((page) => {
      let title = "Untitled Notion page";
      if (page.properties) {
        for (const prop of Object.values(page.properties)) {
          if (prop.type === "title" && Array.isArray(prop.title) && prop.title.length > 0) {
            title = prop.title.map((t) => t.plain_text || "").join("") || title;
            break;
          }
        }
      }
      return { id: page.id, title, url: page.url };
    });

    return NextResponse.json({ configured: true, results });
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        results: [],
        error: err instanceof Error ? err.message : "Notion search failed",
      },
      { status: 502 },
    );
  }
}

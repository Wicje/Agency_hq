import { NextRequest, NextResponse } from "next/server";
import {
  ingestGitHubWebhookEvent,
  verifyGitHubSignature,
} from "@/lib/integrations/github";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const secret = process.env.GITHUB_WEBHOOK_SECRET?.trim();

  if (secret) {
    const signature = request.headers.get("x-hub-signature-256");
    if (!verifyGitHubSignature(rawBody, signature, secret)) {
      return NextResponse.json({ error: "Invalid GitHub webhook signature" }, { status: 401 });
    }
  }

  const eventName = request.headers.get("x-github-event") || "";
  if (eventName === "ping") {
    return NextResponse.json({ ok: true, pong: true });
  }

  try {
    const payload = JSON.parse(rawBody);
    const result = await ingestGitHubWebhookEvent(eventName, payload);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[webhook/github] Failed to ingest:", err);
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }
}

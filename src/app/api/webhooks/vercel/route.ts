import { NextRequest, NextResponse } from "next/server";
import {
  ingestVercelWebhookEvent,
  verifyVercelSignature,
} from "@/lib/integrations/vercel";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const secret = process.env.VERCEL_WEBHOOK_SECRET?.trim();

  if (secret) {
    const signature = request.headers.get("x-vercel-signature");
    if (!verifyVercelSignature(rawBody, signature, secret)) {
      return NextResponse.json({ error: "Invalid Vercel webhook signature" }, { status: 401 });
    }
  }

  try {
    const payload = JSON.parse(rawBody);
    const result = await ingestVercelWebhookEvent(payload);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[webhook/vercel] Failed to ingest:", err);
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }
}

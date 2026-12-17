import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { commsMessages, projectIntegrations, projects } from "@/db/schema";
import { newId } from "@/lib/crypto";
import { sendEmail } from "@/lib/email";
import { getValidGoogleAccessToken } from "@/lib/integrations/google";
import { siteConfig } from "@/lib/site-config";

export interface FocusedGmailMessage {
  id: string;
  fromEmail: string;
  fromName: string;
  toEmail: string;
  subject: string;
  bodyText: string;
  direction: "inbound" | "outbound";
  sentAt: string;
  messageIdHeader?: string;
}

export interface FocusedGmailThread {
  threadId: string;
  subject: string;
  snippet: string;
  counterpartyEmail: string;
  counterpartyName: string;
  isUnread: boolean;
  matchedProject: { id: string; name: string } | null;
  latestAt: string;
  source: "gmail_api" | "local_hq";
  messages: FocusedGmailMessage[];
}

function parseEmailAddress(raw: string): { name: string; email: string } {
  const match = raw.match(/^(.*?)\s*<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].replace(/^"|"$/g, "").trim() || match[2].trim(),
      email: match[2].trim().toLowerCase(),
    };
  }
  const clean = raw.trim().toLowerCase();
  return { name: clean.split("@")[0] || clean, email: clean };
}

function decodeBase64Url(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(normalized, "base64").toString("utf8");
}

function extractPlainBody(payload?: {
  body?: { data?: string };
  parts?: Array<{ mimeType?: string; body?: { data?: string } }>;
}): string {
  if (!payload) return "";
  if (payload.body?.data) return decodeBase64Url(payload.body.data);
  const plainPart = payload.parts?.find((p) => p.mimeType === "text/plain" && p.body?.data);
  if (plainPart?.body?.data) return decodeBase64Url(plainPart.body.data);
  return "";
}

export async function listFocusedGmailThreads(params: {
  userId: string;
  projectId?: string;
  filterEmails?: string[];
}): Promise<FocusedGmailThread[]> {
  const db = await getDb();
  const [allProjects, allBindings] = await Promise.all([
    db.select({ id: projects.id, name: projects.name, clientEmail: projects.clientEmail }).from(projects),
    db.select().from(projectIntegrations),
  ]);

  const projectById = new Map(allProjects.map((p) => [p.id, { id: p.id, name: p.name }]));
  const emailToProject = new Map<string, { id: string; name: string }>();

  for (const p of allProjects) {
    if (p.clientEmail) {
      emailToProject.set(p.clientEmail.toLowerCase(), { id: p.id, name: p.name });
    }
  }
  for (const b of allBindings) {
    const proj = projectById.get(b.projectId);
    if (!proj) continue;
    for (const addr of b.gmailFilterAddressesJson ?? []) {
      emailToProject.set(addr.toLowerCase(), proj);
    }
  }

  const targetEmails =
    params.filterEmails && params.filterEmails.length > 0
      ? params.filterEmails.map((e) => e.toLowerCase())
      : Array.from(emailToProject.keys());

  const accessToken = await getValidGoogleAccessToken(params.userId);

  if (accessToken) {
    try {
      const emailTerms = targetEmails
        .slice(0, 10)
        .map((e) => `from:${e} OR to:${e}`)
        .join(" OR ");
      const query = params.filterEmails?.length
        ? `(${emailTerms})`
        : emailTerms
          ? `(${emailTerms} OR is:starred OR is:unread)`
          : "is:starred OR is:unread";

      const listRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/threads?q=${encodeURIComponent(query)}&maxResults=12`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: "no-store",
        },
      );

      if (listRes.ok) {
        const listData = (await listRes.json()) as {
          threads?: Array<{ id: string; snippet?: string }>;
        };
        const threads: FocusedGmailThread[] = [];

        for (const t of (listData.threads ?? []).slice(0, 10)) {
          const detailRes = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/threads/${encodeURIComponent(t.id)}?format=full`,
            {
              headers: { Authorization: `Bearer ${accessToken}` },
              cache: "no-store",
            },
          );
          if (!detailRes.ok) continue;

          const detail = (await detailRes.json()) as {
            id: string;
            messages?: Array<{
              id: string;
              labelIds?: string[];
              internalDate?: string;
              snippet?: string;
              payload?: {
                headers?: Array<{ name: string; value: string }>;
                body?: { data?: string };
                parts?: Array<{ mimeType?: string; body?: { data?: string } }>;
              };
            }>;
          };

          const msgs = detail.messages ?? [];
          if (msgs.length === 0) continue;

          const parsedMessages: FocusedGmailMessage[] = msgs.map((m) => {
            const getHdr = (name: string) =>
              m.payload?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ||
              "";
            const from = parseEmailAddress(getHdr("From"));
            const to = parseEmailAddress(getHdr("To"));
            const isOutbound = Boolean(m.labelIds?.includes("SENT"));
            const bodyText = extractPlainBody(m.payload) || m.snippet || "";

            return {
              id: m.id,
              fromEmail: from.email,
              fromName: from.name,
              toEmail: to.email,
              subject: getHdr("Subject") || "(No subject)",
              bodyText: bodyText.trim(),
              direction: isOutbound ? "outbound" : "inbound",
              sentAt: m.internalDate
                ? new Date(Number(m.internalDate)).toISOString()
                : new Date().toISOString(),
              messageIdHeader: getHdr("Message-ID") || undefined,
            };
          });

          const latest = parsedMessages[parsedMessages.length - 1];
          const firstInbound = parsedMessages.find((m) => m.direction === "inbound") || parsedMessages[0];
          const matchedProject =
            emailToProject.get(firstInbound.fromEmail) ||
            emailToProject.get(firstInbound.toEmail) ||
            null;

          threads.push({
            threadId: detail.id,
            subject: parsedMessages[0].subject,
            snippet: latest.bodyText.slice(0, 140),
            counterpartyEmail:
              firstInbound.direction === "inbound" ? firstInbound.fromEmail : firstInbound.toEmail,
            counterpartyName:
              firstInbound.direction === "inbound" ? firstInbound.fromName : firstInbound.toEmail,
            isUnread: msgs.some((m) => m.labelIds?.includes("UNREAD")),
            matchedProject,
            latestAt: latest.sentAt,
            source: "gmail_api",
            messages: parsedMessages,
          });
        }

        return threads;
      }
    } catch (err) {
      console.warn("[gmail] Gmail API fetch failed, falling back to local comms store:", err);
    }
  }

  // Local Postgres fallback store
  const rows = params.projectId
    ? await db
        .select()
        .from(commsMessages)
        .where(eq(commsMessages.projectId, params.projectId))
        .orderBy(desc(commsMessages.sentAt))
    : await db.select().from(commsMessages).orderBy(desc(commsMessages.sentAt)).limit(60);

  const grouped = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = grouped.get(row.threadId) ?? [];
    list.push(row);
    grouped.set(row.threadId, list);
  }

  const threads: FocusedGmailThread[] = [];
  for (const [threadId, msgs] of grouped.entries()) {
    const ordered = [...msgs].sort((a, b) => a.sentAt.getTime() - b.sentAt.getTime());
    const latest = ordered[ordered.length - 1];
    const firstInbound = ordered.find((m) => m.direction === "inbound") || ordered[0];
    const matchedProject =
      (latest.projectId ? projectById.get(latest.projectId) ?? null : null) ||
      emailToProject.get(firstInbound.fromEmail.toLowerCase()) ||
      null;

    threads.push({
      threadId,
      subject: ordered[0].subject,
      snippet: latest.bodyText.slice(0, 140),
      counterpartyEmail:
        firstInbound.direction === "inbound" ? firstInbound.fromEmail : firstInbound.toEmail,
      counterpartyName:
        firstInbound.direction === "inbound" ? firstInbound.fromName : firstInbound.toEmail,
      isUnread: ordered.some((m) => m.isUnread),
      matchedProject,
      latestAt: latest.sentAt.toISOString(),
      source: "local_hq",
      messages: ordered.map((m) => ({
        id: m.id,
        fromEmail: m.fromEmail,
        fromName: m.fromName,
        toEmail: m.toEmail,
        subject: m.subject,
        bodyText: m.bodyText,
        direction: m.direction,
        sentAt: m.sentAt.toISOString(),
      })),
    });
  }

  return threads.sort((a, b) => new Date(b.latestAt).getTime() - new Date(a.latestAt).getTime());
}

export async function replyToGmailThread(params: {
  userId: string;
  senderName: string;
  senderEmail: string;
  threadId: string;
  toEmail: string;
  subject: string;
  bodyText: string;
  projectId?: string | null;
  inReplyTo?: string;
}): Promise<{ id: string; mode: "gmail_api" | "local_hq" }> {
  const cleanBody = params.bodyText.trim();
  if (cleanBody.length < 2) {
    throw new Error("Reply message cannot be empty.");
  }

  const replySubject = params.subject.toLowerCase().startsWith("re:")
    ? params.subject
    : `Re: ${params.subject}`;

  const accessToken = await getValidGoogleAccessToken(params.userId);
  if (accessToken && !params.threadId.startsWith("thr_")) {
    const rfcLines = [
      `To: ${params.toEmail}`,
      `Subject: ${replySubject}`,
      "Content-Type: text/plain; charset=UTF-8",
      ...(params.inReplyTo
        ? [`In-Reply-To: ${params.inReplyTo}`, `References: ${params.inReplyTo}`]
        : []),
      "",
      cleanBody,
    ];
    const rawEncoded = Buffer.from(rfcLines.join("\r\n"), "utf8")
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        threadId: params.threadId,
        raw: rawEncoded,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Gmail reply failed (${res.status}): ${text.slice(0, 160)}`);
    }

    const data = (await res.json()) as { id: string };
    return { id: data.id, mode: "gmail_api" };
  }

  // Local Postgres store + Outbox log
  const db = await getDb();
  const id = newId("msg");

  await db
    .update(commsMessages)
    .set({ isUnread: false })
    .where(eq(commsMessages.threadId, params.threadId));

  await db.insert(commsMessages).values({
    id,
    threadId: params.threadId,
    projectId: params.projectId || null,
    fromEmail: params.senderEmail || siteConfig.adminEmail,
    fromName: params.senderName || siteConfig.adminName,
    toEmail: params.toEmail.toLowerCase(),
    subject: replySubject,
    bodyText: cleanBody,
    direction: "outbound",
    isUnread: false,
    isStarred: false,
  });

  await sendEmail({
    to: params.toEmail,
    subject: replySubject,
    text: cleanBody,
    html: `<p>${cleanBody.replace(/\n/g, "<br/>")}</p>`,
    category: "checkpoint",
  });

  return { id, mode: "local_hq" };
}

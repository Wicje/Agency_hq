import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { getDb, resetDbForTests } from "@/db";
import { projects, users } from "@/db/schema";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import {
  createCalendarEvent,
  deleteCalendarEvent,
  listCalendarEvents,
  rescheduleCalendarEvent,
} from "@/lib/integrations/calendar";
import { listFocusedGmailThreads, replyToGmailThread } from "@/lib/integrations/gmail";
import {
  disconnectGoogle,
  getGoogleConnectionStatus,
  getValidGoogleAccessToken,
  saveGoogleTokens,
} from "@/lib/integrations/google";

describe("Agency HQ — Milestone 3 Daily Command Center (Calendar & Focused Gmail)", () => {
  beforeAll(async () => {
    process.env.HQ_DB_MEMORY = "1";
    delete process.env.DATABASE_URL;
    delete process.env.RESEND_API_KEY;
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    await resetDbForTests();
    await getDb();
  });

  it("encrypts/decrypts OAuth tokens with AES-256-GCM and manages Google connection state", async () => {
    const encrypted = encryptSecret("ya29.test-access-token");
    expect(encrypted).not.toContain("ya29.test-access-token");
    expect(decryptSecret(encrypted)).toBe("ya29.test-access-token");
    expect(() => decryptSecret("v1:tampered:data:payload")).toThrow();

    const db = await getDb();
    const [admin] = await db.select().from(users).where(eq(users.globalRole, "admin")).limit(1);

    await saveGoogleTokens({
      userId: admin.id,
      accountEmail: "founder@studiohq.dev",
      accessToken: "ya29.live-token",
      refreshToken: "1//refresh-token",
      expiresInSeconds: 3600,
    });

    const status = await getGoogleConnectionStatus(admin.id);
    expect(status.connected).toBe(true);
    expect(status.accountEmail).toBe("founder@studiohq.dev");

    const validToken = await getValidGoogleAccessToken(admin.id);
    expect(validToken).toBe("ya29.live-token");

    await disconnectGoogle(admin.id);
    const afterDisconnect = await getGoogleConnectionStatus(admin.id);
    expect(afterDisconnect.connected).toBe(false);
  });

  it("supports Two-Way Calendar CRUD with client auto-matching and Focused Gmail replies", async () => {
    const db = await getDb();
    const [admin] = await db.select().from(users).where(eq(users.globalRole, "admin")).limit(1);
    const [meridian] = await db
      .select()
      .from(projects)
      .where(eq(projects.slug, "meridian-patient-portal"))
      .limit(1);

    // 1. Create calendar event with client attendee -> auto-matches Meridian Care Portal
    const start = new Date(Date.now() + 5 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 60 * 60 * 1000);

    const created = await createCalendarEvent(admin.id, {
      title: "Launch Readiness Sync",
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      description: "Confirm DNS cutover window",
      location: "Google Meet",
      attendees: ["hannah@meridiancare.example"],
      projectId: null,
    });
    expect(created.source).toBe("local_hq");

    const events = await listCalendarEvents(admin.id, 14);
    const found = events.find((e) => e.id === created.id);
    expect(found).toBeDefined();
    expect(found?.matchedProject?.id).toBe(meridian.id);

    // 2. Reschedule +2 hours
    const newStart = new Date(start.getTime() + 2 * 60 * 60 * 1000).toISOString();
    const newEnd = new Date(end.getTime() + 2 * 60 * 60 * 1000).toISOString();
    await rescheduleCalendarEvent({
      userId: admin.id,
      eventId: created.id,
      startAt: newStart,
      endAt: newEnd,
    });

    const afterReschedule = await listCalendarEvents(admin.id, 14);
    expect(afterReschedule.find((e) => e.id === created.id)?.startAt).toBe(newStart);

    // 3. Delete event
    await deleteCalendarEvent(admin.id, created.id);
    const afterDelete = await listCalendarEvents(admin.id, 14);
    expect(afterDelete.find((e) => e.id === created.id)).toBeUndefined();

    // 4. Focused Client Gmail thread listing & threaded reply
    const threads = await listFocusedGmailThreads({
      userId: admin.id,
      projectId: meridian.id,
    });
    expect(threads.length).toBeGreaterThanOrEqual(1);
    const targetThread = threads[0];
    expect(targetThread.matchedProject?.id).toBe(meridian.id);

    const reply = await replyToGmailThread({
      userId: admin.id,
      senderName: admin.name,
      senderEmail: admin.email,
      threadId: targetThread.threadId,
      toEmail: targetThread.counterpartyEmail,
      subject: targetThread.subject,
      bodyText: "Yes — tablet filtering for urgent intake forms is live in the latest preview!",
      projectId: meridian.id,
    });
    expect(reply.mode).toBe("local_hq");

    const updatedThreads = await listFocusedGmailThreads({
      userId: admin.id,
      projectId: meridian.id,
    });
    const updatedTarget = updatedThreads.find((t) => t.threadId === targetThread.threadId);
    expect(updatedTarget?.isUnread).toBe(false);
    expect(updatedTarget?.messages.length).toBe(targetThread.messages.length + 1);
  });
});

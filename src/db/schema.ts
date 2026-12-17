import {
  boolean,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type {
  CaseStudyData,
  MemberRole,
  ProjectStatus,
  ProjectType,
  ProposalMilestone,
  ProposalStatus,
  Specialty,
  UserSocials,
} from "@/lib/domain";

export const hqSchema = pgSchema("agency_hq");

export const users = hqSchema.table("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash"),
  avatarUrl: text("avatar_url"),
  globalRole: text("global_role").$type<"admin" | "member">().notNull().default("member"),
  bio: text("bio"),
  specialty: text("specialty").$type<Specialty>().default("fullstack"),
  socialsJson: jsonb("socials_json").$type<UserSocials>(),
  showOnPublicSite: boolean("show_on_public_site").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = hqSchema.table("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const magicLinkTokens = hqSchema.table("magic_link_tokens", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  redirectTo: text("redirect_to").notNull(),
  projectId: text("project_id").references(() => projects.id, { onDelete: "set null" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  consumedAt: timestamp("consumed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projects = hqSchema.table("projects", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  summary: text("summary"),
  type: text("type").$type<ProjectType>().notNull().default("client"),
  status: text("status").$type<ProjectStatus>().notNull().default("lead"),
  clientName: text("client_name"),
  clientEmail: text("client_email"),
  clientCompany: text("client_company"),
  targetLaunchDate: timestamp("target_launch_date", { withTimezone: true }),
  lastCheckpointAt: timestamp("last_checkpoint_at", { withTimezone: true }),
  staleAfterDays: integer("stale_after_days").notNull().default(4),
  isPublicCaseStudy: boolean("is_public_case_study").notNull().default(false),
  caseStudyJson: jsonb("case_study_json").$type<CaseStudyData>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectMembers = hqSchema.table(
  "project_members",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").$type<MemberRole>().notNull().default("collaborator"),
    specialtyLabel: text("specialty_label"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("project_members_project_user_idx").on(table.projectId, table.userId)],
);

export const leads = hqSchema.table("leads", {
  id: text("id").primaryKey(),
  projectId: text("project_id").references(() => projects.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  company: text("company"),
  budgetRange: text("budget_range").notNull(),
  timeline: text("timeline").notNull(),
  brief: text("brief").notNull(),
  source: text("source").notNull().default("public_showroom"),
  status: text("status")
    .$type<"new" | "proposal_drafted" | "proposal_sent" | "converted" | "archived">()
    .notNull()
    .default("new"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const proposals = hqSchema.table("proposals", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  version: integer("version").notNull().default(1),
  title: text("title").notNull(),
  status: text("status").$type<ProposalStatus>().notNull().default("internal_review"),
  scopeMd: text("scope_md").notNull(),
  milestonesJson: jsonb("milestones_json").$type<ProposalMilestone[]>().notNull().default([]),
  priceDisplay: text("price_display").notNull(),
  timelineDisplay: text("timeline_display").notNull(),
  externalInvoiceUrl: text("external_invoice_url"),
  aiGenerated: boolean("ai_generated").notNull().default(false),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  acceptedByName: text("accepted_by_name"),
  acceptedByIp: text("accepted_by_ip"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectIntegrations = hqSchema.table("project_integrations", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .unique()
    .references(() => projects.id, { onDelete: "cascade" }),
  githubRepoFullName: text("github_repo_full_name"),
  vercelProjectId: text("vercel_project_id"),
  vercelTeamId: text("vercel_team_id"),
  figmaUrl: text("figma_url"),
  notionPageLinksJson: jsonb("notion_page_links_json")
    .$type<Array<{ title: string; url: string }>>()
    .notNull()
    .default([]),
  gmailFilterAddressesJson: jsonb("gmail_filter_addresses_json")
    .$type<string[]>()
    .notNull()
    .default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const checkpoints = hqSchema.table("checkpoints", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  summaryMd: text("summary_md").notNull(),
  previewUrl: text("preview_url"),
  figmaEmbedUrl: text("figma_embed_url"),
  status: text("status")
    .$type<"draft" | "published" | "approved" | "changes_requested">()
    .notNull()
    .default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const activityEvents = hqSchema.table("activity_events", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  source: text("source").$type<"github" | "vercel" | "figma" | "hq">().notNull(),
  eventType: text("event_type").notNull(),
  title: text("title").notNull(),
  url: text("url"),
  metadataJson: jsonb("metadata_json").$type<Record<string, unknown>>(),
  includedInCheckpointId: text("included_in_checkpoint_id").references(() => checkpoints.id, {
    onDelete: "set null",
  }),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
});

export const feedbackItems = hqSchema.table("feedback_items", {
  id: text("id").primaryKey(),
  checkpointId: text("checkpoint_id")
    .notNull()
    .references(() => checkpoints.id, { onDelete: "cascade" }),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  authorUserId: text("author_user_id").references(() => users.id, { onDelete: "set null" }),
  body: text("body").notNull(),
  status: text("status").$type<"open" | "resolved">().notNull().default("open"),
  githubIssueUrl: text("github_issue_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const checklists = hqSchema.table("checklists", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  phase: text("phase").$type<"onboarding" | "offboarding">().notNull(),
  title: text("title").notNull(),
  ownerSide: text("owner_side").$type<"agency" | "client">().notNull().default("agency"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const assets = hqSchema.table("assets", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  checkpointId: text("checkpoint_id").references(() => checkpoints.id, {
    onDelete: "set null",
  }),
  name: text("name").notNull(),
  url: text("url").notNull(),
  mimeType: text("mime_type"),
  sizeBytes: integer("size_bytes"),
  visibility: text("visibility").$type<"internal" | "client">().notNull().default("client"),
  uploadedBy: text("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const emailLogs = hqSchema.table("email_logs", {
  id: text("id").primaryKey(),
  toEmail: text("to_email").notNull(),
  subject: text("subject").notNull(),
  textBody: text("text_body").notNull(),
  htmlBody: text("html_body").notNull(),
  actionUrl: text("action_url"),
  category: text("category")
    .$type<
      | "magic_link"
      | "lead_alert"
      | "proposal_review"
      | "proposal_sent"
      | "proposal_accepted"
      | "checkpoint"
    >()
    .notNull(),
  provider: text("provider").$type<"resend" | "dev_outbox">().notNull().default("dev_outbox"),
  providerMessageId: text("provider_message_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const oauthTokens = hqSchema.table(
  "oauth_tokens",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").$type<"google">().notNull(),
    accountEmail: text("account_email"),
    accessTokenEnc: text("access_token_enc").notNull(),
    refreshTokenEnc: text("refresh_token_enc"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    scopes: text("scopes").notNull().default(""),
    status: text("status")
      .$type<"active" | "reconnect_required">()
      .notNull()
      .default("active"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("oauth_tokens_user_provider_idx").on(table.userId, table.provider)],
);

export const calendarEvents = hqSchema.table("calendar_events", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  projectId: text("project_id").references(() => projects.id, { onDelete: "set null" }),
  externalEventId: text("external_event_id"),
  title: text("title").notNull(),
  description: text("description"),
  location: text("location"),
  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  endAt: timestamp("end_at", { withTimezone: true }).notNull(),
  attendeesJson: jsonb("attendees_json").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const commsMessages = hqSchema.table("comms_messages", {
  id: text("id").primaryKey(),
  threadId: text("thread_id").notNull(),
  projectId: text("project_id").references(() => projects.id, { onDelete: "set null" }),
  fromEmail: text("from_email").notNull(),
  fromName: text("from_name").notNull(),
  toEmail: text("to_email").notNull(),
  subject: text("subject").notNull(),
  bodyText: text("body_text").notNull(),
  direction: text("direction").$type<"inbound" | "outbound">().notNull().default("inbound"),
  isUnread: boolean("is_unread").notNull().default(false),
  isStarred: boolean("is_starred").notNull().default(false),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type Proposal = typeof proposals.$inferSelect;
export type Checkpoint = typeof checkpoints.$inferSelect;
export type ChecklistItem = typeof checklists.$inferSelect;
export type ActivityEvent = typeof activityEvents.$inferSelect;
export type EmailLog = typeof emailLogs.$inferSelect;
export type OAuthToken = typeof oauthTokens.$inferSelect;
export type CalendarEventRow = typeof calendarEvents.$inferSelect;
export type CommsMessageRow = typeof commsMessages.$inferSelect;

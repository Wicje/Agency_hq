export const BOOTSTRAP_SQL = `
CREATE SCHEMA IF NOT EXISTS agency_hq;

CREATE TABLE IF NOT EXISTS agency_hq.users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT,
  avatar_url TEXT,
  global_role TEXT NOT NULL DEFAULT 'member',
  bio TEXT,
  specialty TEXT DEFAULT 'fullstack',
  socials_json JSONB,
  show_on_public_site BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES agency_hq.users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.projects (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  summary TEXT,
  type TEXT NOT NULL DEFAULT 'client',
  status TEXT NOT NULL DEFAULT 'lead',
  client_name TEXT,
  client_email TEXT,
  client_company TEXT,
  target_launch_date TIMESTAMPTZ,
  last_checkpoint_at TIMESTAMPTZ,
  stale_after_days INTEGER NOT NULL DEFAULT 4,
  is_public_case_study BOOLEAN NOT NULL DEFAULT FALSE,
  case_study_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.magic_link_tokens (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  redirect_to TEXT NOT NULL,
  project_id TEXT REFERENCES agency_hq.projects(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.project_members (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES agency_hq.projects(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES agency_hq.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'collaborator',
  specialty_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS project_members_project_user_idx
  ON agency_hq.project_members (project_id, user_id);

CREATE TABLE IF NOT EXISTS agency_hq.leads (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES agency_hq.projects(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  budget_range TEXT NOT NULL,
  timeline TEXT NOT NULL,
  brief TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'public_showroom',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.proposals (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES agency_hq.projects(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'internal_review',
  scope_md TEXT NOT NULL,
  milestones_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  price_display TEXT NOT NULL,
  timeline_display TEXT NOT NULL,
  external_invoice_url TEXT,
  ai_generated BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  accepted_by_name TEXT,
  accepted_by_ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.project_integrations (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL UNIQUE REFERENCES agency_hq.projects(id) ON DELETE CASCADE,
  github_repo_full_name TEXT,
  vercel_project_id TEXT,
  vercel_team_id TEXT,
  figma_url TEXT,
  notion_page_links_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  gmail_filter_addresses_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.checkpoints (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES agency_hq.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary_md TEXT NOT NULL,
  preview_url TEXT,
  figma_embed_url TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.activity_events (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES agency_hq.projects(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  event_type TEXT NOT NULL,
  title TEXT NOT NULL,
  url TEXT,
  metadata_json JSONB,
  included_in_checkpoint_id TEXT REFERENCES agency_hq.checkpoints(id) ON DELETE SET NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.feedback_items (
  id TEXT PRIMARY KEY,
  checkpoint_id TEXT NOT NULL REFERENCES agency_hq.checkpoints(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES agency_hq.projects(id) ON DELETE CASCADE,
  author_user_id TEXT REFERENCES agency_hq.users(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  github_issue_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.checklists (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES agency_hq.projects(id) ON DELETE CASCADE,
  phase TEXT NOT NULL,
  title TEXT NOT NULL,
  owner_side TEXT NOT NULL DEFAULT 'agency',
  completed_at TIMESTAMPTZ,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.assets (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES agency_hq.projects(id) ON DELETE CASCADE,
  checkpoint_id TEXT REFERENCES agency_hq.checkpoints(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  mime_type TEXT,
  size_bytes INTEGER,
  visibility TEXT NOT NULL DEFAULT 'client',
  uploaded_by TEXT REFERENCES agency_hq.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.email_logs (
  id TEXT PRIMARY KEY,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  text_body TEXT NOT NULL,
  html_body TEXT NOT NULL,
  action_url TEXT,
  category TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'dev_outbox',
  provider_message_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.oauth_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES agency_hq.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  account_email TEXT,
  access_token_enc TEXT NOT NULL,
  refresh_token_enc TEXT,
  expires_at TIMESTAMPTZ,
  scopes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS oauth_tokens_user_provider_idx
  ON agency_hq.oauth_tokens (user_id, provider);

CREATE TABLE IF NOT EXISTS agency_hq.calendar_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES agency_hq.users(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES agency_hq.projects(id) ON DELETE SET NULL,
  external_event_id TEXT,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  attendees_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_hq.comms_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL,
  project_id TEXT REFERENCES agency_hq.projects(id) ON DELETE SET NULL,
  from_email TEXT NOT NULL,
  from_name TEXT NOT NULL,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_text TEXT NOT NULL,
  direction TEXT NOT NULL DEFAULT 'inbound',
  is_unread BOOLEAN NOT NULL DEFAULT FALSE,
  is_starred BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

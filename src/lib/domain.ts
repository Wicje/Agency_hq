export const PROJECT_TYPES = ["client", "internal"] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export const PROJECT_STATUSES = [
  "lead",
  "proposal",
  "onboarding",
  "active",
  "delivery",
  "offboarding",
  "completed",
  "archived",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROPOSAL_STATUSES = [
  "draft",
  "internal_review",
  "sent",
  "accepted",
  "declined",
] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const MEMBER_ROLES = ["owner", "collaborator", "client"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export const SPECIALTIES = [
  "founder",
  "fullstack",
  "frontend",
  "backend",
  "designer",
] as const;
export type Specialty = (typeof SPECIALTIES)[number];

export const STATUS_META: Record<
  ProjectStatus,
  { label: string; description: string; badgeClass: string; dotClass: string }
> = {
  lead: {
    label: "Lead",
    description: "New inquiry awaiting scope review",
    badgeClass: "bg-amber-500/10 text-amber-700 border-amber-500/25",
    dotClass: "bg-amber-500",
  },
  proposal: {
    label: "Proposal",
    description: "Proposal drafted or awaiting client sign-off",
    badgeClass: "bg-violet-500/10 text-violet-700 border-violet-500/25",
    dotClass: "bg-violet-500",
  },
  onboarding: {
    label: "Onboarding",
    description: "Proposal accepted — collecting access & kickoff assets",
    badgeClass: "bg-sky-500/10 text-sky-700 border-sky-500/25",
    dotClass: "bg-sky-500",
  },
  active: {
    label: "Active",
    description: "In active build-in-the-loop delivery",
    badgeClass: "bg-emerald-500/10 text-emerald-700 border-emerald-500/25",
    dotClass: "bg-emerald-500",
  },
  delivery: {
    label: "Delivery",
    description: "Final staging sign-off and production launch",
    badgeClass: "bg-indigo-500/10 text-indigo-700 border-indigo-500/25",
    dotClass: "bg-indigo-500",
  },
  offboarding: {
    label: "Offboarding",
    description: "Repo transfer, docs handover, and testimonial",
    badgeClass: "bg-orange-500/10 text-orange-700 border-orange-500/25",
    dotClass: "bg-orange-500",
  },
  completed: {
    label: "Completed",
    description: "Shipped and handed over cleanly",
    badgeClass: "bg-zinc-900 text-white border-zinc-900",
    dotClass: "bg-zinc-900",
  },
  archived: {
    label: "Archived",
    description: "Paused or closed",
    badgeClass: "bg-zinc-100 text-zinc-500 border-zinc-200",
    dotClass: "bg-zinc-400",
  },
};

export const PROPOSAL_STATUS_META: Record<
  ProposalStatus,
  { label: string; badgeClass: string }
> = {
  draft: {
    label: "Draft",
    badgeClass: "bg-zinc-100 text-zinc-700 border-zinc-200",
  },
  internal_review: {
    label: "Needs Your Approval",
    badgeClass: "bg-amber-500/10 text-amber-700 border-amber-500/25",
  },
  sent: {
    label: "Sent to Client",
    badgeClass: "bg-sky-500/10 text-sky-700 border-sky-500/25",
  },
  accepted: {
    label: "Accepted",
    badgeClass: "bg-emerald-500/10 text-emerald-700 border-emerald-500/25",
  },
  declined: {
    label: "Declined",
    badgeClass: "bg-rose-500/10 text-rose-700 border-rose-500/25",
  },
};

export const BUDGET_OPTIONS = [
  "$5k – $10k",
  "$10k – $25k",
  "$25k – $50k",
  "$50k+",
  "Not sure yet",
] as const;

export const TIMELINE_OPTIONS = [
  "ASAP (2–4 weeks)",
  "1–2 months",
  "2–3 months",
  "Flexible / Exploring",
] as const;

export interface ProposalMilestone {
  title: string;
  deliverable: string;
  duration: string;
}

export interface CaseStudyData {
  tagline: string;
  challenge: string;
  solution: string;
  outcome: string;
  techStack: string[];
  liveUrl?: string;
  metrics?: string;
  year?: string;
}

export interface UserSocials {
  github?: string;
  x?: string;
  linkedin?: string;
  website?: string;
}

export const DEFAULT_ONBOARDING_CHECKLIST: Array<{
  title: string;
  ownerSide: "agency" | "client";
}> = [
  { title: "Review kickoff timeline & confirm weekly checkpoint day", ownerSide: "client" },
  { title: "Share brand assets, Figma files, or existing repo access", ownerSide: "client" },
  { title: "Settle kickoff invoice via external billing link", ownerSide: "client" },
  { title: "Provision GitHub repository & Vercel preview environment", ownerSide: "agency" },
  { title: "Link Notion project hub & publish first architecture checkpoint", ownerSide: "agency" },
];

export const DEFAULT_OFFBOARDING_CHECKLIST: Array<{
  title: string;
  ownerSide: "agency" | "client";
}> = [
  { title: "Verify production deployment & custom domain DNS", ownerSide: "agency" },
  { title: "Transfer repository ownership & environment variable docs", ownerSide: "agency" },
  { title: "Archive final assets & Loom walkthrough inside portal", ownerSide: "agency" },
  { title: "Confirm final sign-off & share optional testimonial", ownerSide: "client" },
];

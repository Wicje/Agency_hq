import React from "react";
import {
  PROPOSAL_STATUS_META,
  STATUS_META,
  type ProjectStatus,
  type ProposalStatus,
} from "@/lib/domain";
import { cn } from "@/lib/utils";

export function ProjectStatusBadge({
  status,
  className,
}: {
  status: ProjectStatus;
  className?: string;
}) {
  const meta = STATUS_META[status] ?? STATUS_META.lead;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        meta.badgeClass,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotClass)} />
      {meta.label}
    </span>
  );
}

export function ProposalStatusBadge({
  status,
  className,
}: {
  status: ProposalStatus;
  className?: string;
}) {
  const meta = PROPOSAL_STATUS_META[status] ?? PROPOSAL_STATUS_META.draft;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        meta.badgeClass,
        className,
      )}
    >
      {meta.label}
    </span>
  );
}

export function ProjectTypePill({ type }: { type: "client" | "internal" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider",
        type === "internal"
          ? "border-indigo-200 bg-indigo-50 text-indigo-700"
          : "border-zinc-200 bg-zinc-50 text-zinc-600",
      )}
    >
      {type === "internal" ? "Internal Lab" : "Client"}
    </span>
  );
}

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-zinc-950">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function MarkdownLite({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const lines = content.split("\n");
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyPrefix}`} className="my-3 space-y-1.5 pl-5 list-disc text-zinc-700">
        {listItems.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderInlineBold(item)}
          </li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(index);
      return;
    }
    if (line.startsWith("### ")) {
      flushList(index);
      blocks.push(
        <h4 key={`h4-${index}`} className="mt-5 mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-900">
          {line.slice(4)}
        </h4>,
      );
      return;
    }
    if (line.startsWith("## ")) {
      flushList(index);
      blocks.push(
        <h3 key={`h3-${index}`} className="mt-5 mb-2 text-base font-semibold text-zinc-950">
          {line.slice(3)}
        </h3>,
      );
      return;
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      listItems.push(line.slice(2));
      return;
    }
    flushList(index);
    blocks.push(
      <p key={`p-${index}`} className="my-2.5 leading-relaxed text-zinc-700">
        {renderInlineBold(line)}
      </p>,
    );
  });

  flushList(lines.length);

  return <div className={cn("text-sm", className)}>{blocks}</div>;
}

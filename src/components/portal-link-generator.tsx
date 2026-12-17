"use client";

import { useActionState } from "react";
import { ExternalLink, Mail } from "lucide-react";
import {
  generateClientPortalLinkAction,
  type ActionFeedback,
} from "@/app/(hq)/hq/actions";

const initialState: ActionFeedback = {};

export function PortalLinkGenerator({
  projectId,
  clientEmail,
}: {
  projectId: string;
  clientEmail: string | null;
}) {
  const [state, action, isPending] = useActionState(generateClientPortalLinkAction, initialState);

  if (!clientEmail) return null;

  return (
    <div className="flex flex-col items-end gap-2">
      <form action={action}>
        <input type="hidden" name="projectId" value={projectId} />
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-900 transition hover:border-zinc-500 disabled:opacity-50"
        >
          <Mail className="h-3.5 w-3.5" />
          {isPending ? "Generating..." : "Send Client Portal Link"}
        </button>
      </form>

      {state.ok && state.magicUrl ? (
        <a
          href={state.magicUrl}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 underline underline-offset-2"
        >
          Open fresh magic link
          <ExternalLink className="h-3 w-3" />
        </a>
      ) : null}

      {state.error ? <p className="text-xs text-rose-600">{state.error}</p> : null}
    </div>
  );
}

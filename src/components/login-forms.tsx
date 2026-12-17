"use client";

import { useActionState, useState } from "react";
import { ArrowRight, KeyRound, Mail, ShieldCheck } from "lucide-react";
import {
  loginAdminAction,
  requestMagicLinkAction,
  type LoginActionState,
} from "@/app/login/actions";

const initialState: LoginActionState = {};

export function LoginForms({
  defaultTab = "founder",
  nextPath = "/hq",
  defaultEmail,
  isLocalDev,
}: {
  defaultTab?: "founder" | "client";
  nextPath?: string;
  defaultEmail: string;
  isLocalDev: boolean;
}) {
  const [tab, setTab] = useState<"founder" | "client">(defaultTab);
  const [adminState, adminAction, adminPending] = useActionState(loginAdminAction, initialState);
  const [magicState, magicAction, magicPending] = useActionState(
    requestMagicLinkAction,
    initialState,
  );

  return (
    <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
      <div className="mb-6 grid grid-cols-2 rounded-xl bg-zinc-100 p-1">
        <button
          type="button"
          onClick={() => setTab("founder")}
          className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
            tab === "founder"
              ? "bg-white text-zinc-950 shadow-xs"
              : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          Founder / Team
        </button>
        <button
          type="button"
          onClick={() => setTab("client")}
          className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
            tab === "client"
              ? "bg-white text-zinc-950 shadow-xs"
              : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          <Mail className="h-4 w-4" />
          Client Portal
        </button>
      </div>

      {tab === "founder" ? (
        <form action={adminAction} className="space-y-4">
          <input type="hidden" name="next" value={nextPath} />
          <div>
            <label htmlFor="founder-email" className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
              Email
            </label>
            <input
              id="founder-email"
              name="email"
              type="email"
              required
              defaultValue={isLocalDev ? defaultEmail : ""}
              placeholder="founder@studiohq.dev"
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>
          <div>
            <label htmlFor="founder-password" className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
              Password
            </label>
            <input
              id="founder-password"
              name="password"
              type="password"
              required
              placeholder="••••••••••••"
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>

          {adminState.error ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {adminState.error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={adminPending}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50"
          >
            <KeyRound className="h-4 w-4" />
            {adminPending ? "Signing in..." : "Enter HQ"}
          </button>

          {isLocalDev ? (
            <p className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 font-mono text-xs text-zinc-600">
              Local seed admin: <span className="text-zinc-950">{defaultEmail}</span> /{" "}
              <span className="text-zinc-950">hq-admin-dev</span> (override via{" "}
              <code>HQ_ADMIN_PASSWORD</code>)
            </p>
          ) : null}
        </form>
      ) : (
        <form action={magicAction} className="space-y-4">
          <input type="hidden" name="next" value={nextPath.startsWith("/portal") ? nextPath : ""} />
          <p className="text-sm text-zinc-600">
            No passwords to remember. Enter the email associated with your project and we will send
            a 1-click magic link straight to your Client Portal.
          </p>
          <div>
            <label htmlFor="client-email" className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
              Work Email
            </label>
            <input
              id="client-email"
              name="email"
              type="email"
              required
              placeholder="you@company.com"
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>

          {magicState.error ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {magicState.error}
            </p>
          ) : null}

          {magicState.success ? (
            <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
              <p>{magicState.success}</p>
              {magicState.devMagicUrl ? (
                <a
                  href={magicState.devMagicUrl}
                  className="inline-flex items-center gap-1.5 font-medium text-emerald-950 underline underline-offset-4"
                >
                  Open Dev Magic Link directly
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              ) : null}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={magicPending}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50"
          >
            {magicPending ? "Sending link..." : "Email Me a Magic Link"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
}

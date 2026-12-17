import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LoginForms } from "@/components/login-forms";
import { siteConfig } from "@/lib/site-config";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; mode?: string; error?: string }>;
}) {
  const params = await searchParams;
  const nextPath = params.next || "/hq";
  const defaultTab =
    params.mode === "client" || nextPath.startsWith("/portal") ? "client" : "founder";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#fafaf9] px-6 py-12">
      <div className="mb-8 w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition hover:text-zinc-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {siteConfig.brandName}
        </Link>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-950">
          Sign in to {siteConfig.brandName}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Access your private back office or jump into a client project portal.
        </p>
        {params.error ? (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {params.error === "unauthorized"
              ? "Your account does not have back-office permissions."
              : params.error === "missing_token"
                ? "That magic link is incomplete. Request a fresh link below."
                : params.error}
          </div>
        ) : null}
      </div>

      <LoginForms
        defaultTab={defaultTab}
        nextPath={nextPath}
        defaultEmail={siteConfig.adminEmail}
        isLocalDev={process.env.NODE_ENV !== "production"}
      />
    </div>
  );
}

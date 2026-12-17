import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { getDb } from "@/db";
import { projects } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await getDb();

  const [study] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.slug, slug), eq(projects.isPublicCaseStudy, true)))
    .limit(1);

  if (!study) {
    notFound();
  }

  const cs = study.caseStudyJson;

  return (
    <article className="mx-auto max-w-4xl px-6 py-16 md:py-24">
      <Link
        href="/#work"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition hover:text-zinc-950"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Selected Work
      </Link>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <span className="font-mono text-xs uppercase tracking-widest text-zinc-500">
          {study.clientCompany || "Client Project"} {cs?.year ? `· ${cs.year}` : ""}
        </span>
        {cs?.metrics ? (
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 font-mono text-xs font-medium text-emerald-800">
            {cs.metrics}
          </span>
        ) : null}
      </div>

      <h1 className="mt-4 text-4xl font-semibold tracking-tight text-zinc-950 md:text-5xl">
        {study.name}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-zinc-600">
        {cs?.tagline || study.summary}
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {(cs?.techStack ?? []).map((tech) => (
          <span
            key={tech}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1 font-mono text-xs text-zinc-700"
          >
            {tech}
          </span>
        ))}
        {cs?.liveUrl ? (
          <a
            href={cs.liveUrl}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-zinc-950 underline underline-offset-4"
          >
            Visit Live Site
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : null}
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6">
          <p className="font-mono text-xs uppercase tracking-wider text-zinc-400">01 · Challenge</p>
          <p className="mt-3 text-sm leading-relaxed text-zinc-700">
            {cs?.challenge || study.summary}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-6">
          <p className="font-mono text-xs uppercase tracking-wider text-zinc-400">02 · Solution</p>
          <p className="mt-3 text-sm leading-relaxed text-zinc-700">
            {cs?.solution || "Engineered through transparent weekly checkpoints."}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-6">
          <p className="font-mono text-xs uppercase tracking-wider text-zinc-400">03 · Outcome</p>
          <p className="mt-3 text-sm leading-relaxed text-zinc-700">
            {cs?.outcome || "Delivered cleanly on timeline with full handover."}
          </p>
        </div>
      </div>

      <div className="mt-14 flex flex-col items-start justify-between gap-4 rounded-2xl border border-zinc-200 bg-zinc-950 p-8 text-white sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold">Planning a build like {study.name}?</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Send a brief and get a concrete milestone proposal within 24 hours.
          </p>
        </div>
        <Link
          href="/inquire"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-medium text-zinc-950 transition hover:bg-zinc-200"
        >
          Start a Project
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

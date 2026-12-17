import { asc, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { ServicesAccordion } from "@/components/services-accordion";
import { getDb } from "@/db";
import { projects, users } from "@/db/schema";
import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

const STACK_STRIP = ["Next.js", "GitHub", "Vercel", "Figma", "Notion"] as const;

export default async function PublicShowroomPage() {
  const db = await getDb();

  const [caseStudies, publicPeople] = await Promise.all([
    db
      .select()
      .from(projects)
      .where(eq(projects.isPublicCaseStudy, true))
      .orderBy(desc(projects.updatedAt)),
    db
      .select({
        id: users.id,
        name: users.name,
        bio: users.bio,
        specialty: users.specialty,
        globalRole: users.globalRole,
        socialsJson: users.socialsJson,
      })
      .from(users)
      .where(eq(users.showOnPublicSite, true))
      .orderBy(asc(users.createdAt)),
  ]);

  const featuredStudy = caseStudies[0] ?? null;

  return (
    <div>
      {/* Hero — DesignMe 2-Column Editorial Split */}
      <section className="mx-auto max-w-[1200px] px-6 pt-16 pb-14 md:pt-24 md:pb-20">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[rgb(3_17_28_/_0.58)]">
              DESIGN & ENGINEERING FOR AMBITIOUS TEAMS
            </p>
            <h1 className="mt-5 text-4xl font-semibold tracking-[-0.03em] text-[#03111c] sm:text-5xl md:text-[62px] md:leading-[1.03]">
              {siteConfig.heroHeadline}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-[rgb(3_17_28_/_0.72)] md:text-lg">
              {siteConfig.heroSubheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/inquire"
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#0561ff] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#004ee0]"
              >
                Start a project
              </Link>
              <Link
                href="/#work"
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#f5f5f5] px-5 py-3 text-sm font-semibold text-[#03111c] transition hover:bg-[#ebebeb]"
              >
                See our work
              </Link>
            </div>

            {/* Inline Proof Strip */}
            <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-2 text-xs text-[rgb(3_17_28_/_0.65)]">
              <span>
                <strong className="font-semibold text-[#03111c]">24h</strong> proposal turnaround
              </span>
              <span>
                <strong className="font-semibold text-[#03111c]">Weekly</strong> Vercel preview checkpoints
              </span>
              <span>
                <strong className="font-semibold text-[#03111c]">100%</strong> repo & IP handover
              </span>
            </div>
          </div>

          {/* Right: 16:9 Dark Showcase Card */}
          <div className="lg:col-span-5">
            <div className="relative flex aspect-16/10 flex-col items-center justify-center overflow-hidden bg-[#0f0f0f] p-8 text-white">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(5,97,255,0.22),transparent_65%)]" />
              <div className="relative z-10 flex flex-col items-center text-center">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 backdrop-blur-xs">
                  <Play className="h-4 w-4 fill-white text-white" />
                </span>
                <p className="mt-4 font-mono text-lg font-bold tracking-[0.14em] uppercase">
                  {featuredStudy?.clientCompany || "STUDIO HQ"}
                </p>
                <p className="mt-1 text-xs text-white/60">
                  {featuredStudy?.caseStudyJson?.metrics || "Build-in-the-loop delivery"}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[rgb(3_17_28_/_0.58)]">
                  <span className="font-mono text-[10px] uppercase tracking-wider">
                    NOW SHOWCASING
                  </span>{" "}
                  <strong className="ml-1.5 font-semibold text-[#03111c]">
                    {featuredStudy?.name || "Selected Work"}
                  </strong>
                </p>
                <p className="mt-1 text-xs text-[rgb(3_17_28_/_0.58)]">
                  {(featuredStudy?.caseStudyJson?.techStack ?? ["Product", "Next.js", "Vercel"]).join(
                    ", ",
                  )}
                </p>
              </div>
              {featuredStudy ? (
                <Link
                  href={`/work/${featuredStudy.slug}`}
                  className="shrink-0 border-b border-[#03111c] pb-0.5 text-xs font-semibold text-[#03111c] transition hover:border-[#0561ff] hover:text-[#0561ff]"
                >
                  View case study →
                </Link>
              ) : null}
            </div>

            {/* 3-segment progress bar */}
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <div className="h-[2px] bg-[#03111c]" />
              <div className="h-[2px] bg-[rgb(3_17_28_/_0.15)]" />
              <div className="h-[2px] bg-[rgb(3_17_28_/_0.15)]" />
            </div>
          </div>
        </div>
      </section>

      {/* 5-Column Hairline Stack Grid */}
      <section className="border-y border-[rgb(3_17_28_/_0.10)]">
        <div className="mx-auto grid max-w-[1200px] grid-cols-2 divide-x divide-y divide-[rgb(3_17_28_/_0.10)] sm:grid-cols-5 sm:divide-y-0">
          {STACK_STRIP.map((tool) => (
            <div
              key={tool}
              className="flex h-20 items-center justify-center px-6 font-mono text-sm font-semibold tracking-tight text-[rgb(3_17_28_/_0.78)]"
            >
              {tool}
            </div>
          ))}
        </div>
      </section>

      {/* Services Accordion ("How we help") */}
      <section id="services" className="mx-auto max-w-[1200px] px-6 py-20 md:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[rgb(3_17_28_/_0.58)]">
            HOW WE HELP
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-[#03111c] sm:text-4xl md:text-[46px] md:leading-[1.08]">
            Launch faster. Stay in the loop on every commit.
          </h2>
          <p className="mt-4 text-base text-[rgb(3_17_28_/_0.68)]">
            Senior design and full-stack engineering wired directly into a live Client Portal so
            nothing ever disappears into a black box.
          </p>
        </div>

        <div className="mt-14">
          <ServicesAccordion />
        </div>
      </section>

      {/* Selected Work — Alternating 50/50 Sharp-Cornered Split Cards */}
      <section id="work" className="border-t border-[rgb(3_17_28_/_0.10)] bg-white py-20 md:py-28">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[rgb(3_17_28_/_0.58)]">
              SELECTED WORK
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-[#03111c] sm:text-4xl md:text-[48px]">
              Case studies
            </h2>
          </div>

          <div className="mt-14 space-y-10">
            {caseStudies.map((study, idx) => {
              const cs = study.caseStudyJson;
              const isReversed = idx % 2 === 1;
              return (
                <div
                  key={study.id}
                  className="grid border border-[rgb(3_17_28_/_0.10)] bg-white lg:grid-cols-2"
                >
                  {/* Text Panel */}
                  <div
                    className={`flex flex-col justify-between p-8 md:p-11 ${
                      isReversed ? "lg:order-2" : ""
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#03111c]">
                            {study.clientCompany || study.name}
                          </span>
                          {cs?.metrics ? (
                            <span className="rounded-[2px] bg-[#fff5e3] px-2 py-0.5 text-[11px] font-medium text-[#a14a12]">
                              {cs.metrics}
                            </span>
                          ) : null}
                          {(cs?.techStack ?? []).slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-[2px] bg-[rgb(3_17_28_/_0.05)] px-2 py-0.5 text-[11px] font-medium text-[rgb(3_17_28_/_0.62)]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <span className="font-mono text-[11px] text-[rgb(3_17_28_/_0.48)]">
                          {cs?.year || "2026"}
                        </span>
                      </div>

                      <h3 className="mt-6 text-2xl font-semibold leading-snug tracking-[-0.02em] text-[#03111c] md:text-[28px]">
                        {cs?.tagline || study.name}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-[rgb(3_17_28_/_0.72)]">
                        {cs?.challenge || study.summary}
                      </p>

                      <div className="mt-6">
                        <Link
                          href={`/work/${study.slug}`}
                          className="inline-flex items-center gap-1.5 border-b-2 border-[#03111c] pb-0.5 text-sm font-semibold text-[#03111c] transition hover:border-[#0561ff] hover:text-[#0561ff]"
                        >
                          Read the case study
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>

                    {/* Inset Quote / Outcome Box */}
                    <div className="mt-8 border border-[rgb(3_17_28_/_0.08)] bg-[#fafafa] p-4">
                      <p className="text-xs leading-relaxed text-[rgb(3_17_28_/_0.75)]">
                        &ldquo;{cs?.outcome || "Shipped cleanly across weekly checkpoints."}&rdquo;
                      </p>
                      <p className="mt-2.5 font-mono text-[11px] text-[rgb(3_17_28_/_0.52)]">
                        {study.clientName || "Client Partner"} · {study.clientCompany || "Client"}
                      </p>
                    </div>
                  </div>

                  {/* Visual Panel */}
                  <div
                    className={`flex min-h-[300px] flex-col justify-between p-8 md:p-11 ${
                      idx % 2 === 0
                        ? "bg-[#0f0f0f] text-white"
                        : "bg-[#f5f5f5] text-[#03111c]"
                    } ${isReversed ? "lg:order-1" : ""}`}
                  >
                    <div className="flex items-center justify-between font-mono text-[11px] opacity-60">
                      <span>{study.slug}</span>
                      <span>SHIPPED</span>
                    </div>
                    <div className="my-10">
                      <p className="text-3xl font-semibold tracking-[-0.03em] md:text-4xl">
                        {study.name}
                      </p>
                      <div className="mt-5 flex flex-wrap gap-2">
                        {(cs?.techStack ?? []).map((tech) => (
                          <span
                            key={tech}
                            className={`rounded-[2px] border px-2.5 py-1 font-mono text-[11px] ${
                              idx % 2 === 0
                                ? "border-white/15 bg-white/5 text-white/80"
                                : "border-[rgb(3_17_28_/_0.12)] bg-white text-[#03111c]"
                            }`}
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="h-[2px] w-full bg-current opacity-15" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Process + People */}
      <section
        id="process"
        className="border-t border-[rgb(3_17_28_/_0.10)] bg-[#fafafa] py-20 md:py-24"
      >
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[rgb(3_17_28_/_0.58)]">
              PROCESS
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-[#03111c] md:text-4xl">
              From first brief to production handover without friction.
            </h2>
          </div>

          <div className="mt-10 grid border border-[rgb(3_17_28_/_0.10)] bg-white md:grid-cols-3 md:divide-x md:divide-[rgb(3_17_28_/_0.10)]">
            {siteConfig.processSteps.map((step) => (
              <div key={step.step} className="p-7">
                <span className="font-mono text-xs font-semibold text-[#0561ff]">
                  STEP {step.step}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-[#03111c]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[rgb(3_17_28_/_0.70)]">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* People & Collaborators */}
      <section id="people" className="border-t border-[rgb(3_17_28_/_0.10)] bg-white py-20 md:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[rgb(3_17_28_/_0.58)]">
              PEOPLE
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-[#03111c] md:text-4xl">
              Meet the builders behind {siteConfig.brandName}
            </h2>
          </div>

          <div className="mt-12 grid border border-[rgb(3_17_28_/_0.10)] md:grid-cols-3 md:divide-x md:divide-[rgb(3_17_28_/_0.10)]">
            {publicPeople.map((person) => (
              <div key={person.id} className="flex flex-col justify-between bg-white p-7">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-[4px] bg-[#03111c] font-mono text-sm font-semibold text-white">
                      {person.name
                        .split(" ")
                        .map((p) => p[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <span className="rounded-[2px] bg-[rgb(3_17_28_/_0.05)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[rgb(3_17_28_/_0.62)]">
                      {person.specialty || "builder"}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-[#03111c]">{person.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[rgb(3_17_28_/_0.70)]">
                    {person.bio || "Design & engineering collaborator."}
                  </p>
                </div>

                {person.socialsJson ? (
                  <div className="mt-6 flex flex-wrap gap-4 border-t border-[rgb(3_17_28_/_0.08)] pt-4 text-xs font-medium text-[rgb(3_17_28_/_0.65)]">
                    {Object.entries(person.socialsJson).map(([label, url]) =>
                      url ? (
                        <a
                          key={label}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="capitalize transition hover:text-[#0561ff]"
                        >
                          {label} ↗
                        </a>
                      ) : null,
                    )}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dark Pre-Footer CTA with Electric Blue Glow (DesignMe Signature) */}
      <section className="dm-tide-glow px-6 py-24 text-center text-white md:py-32">
        <div className="mx-auto max-w-2xl">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-white/60">
            YOU&apos;VE REACHED THE END, SO NOW…
          </p>
          <h2 className="mt-4 text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
            Tell us what you&apos;re building.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/70 md:text-base">
            Submit your project brief and receive a concrete milestone proposal reviewed directly by
            the founder — with your private Client Portal ready from day one.
          </p>
          <div className="mt-8">
            <Link
              href="/inquire"
              className="inline-flex items-center gap-2 rounded-[4px] bg-[#0561ff] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#004ee0]"
            >
              Start a project brief
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

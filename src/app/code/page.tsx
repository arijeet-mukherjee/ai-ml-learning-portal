import type { Metadata } from "next";
import Link from "next/link";
import { Code2, Download } from "lucide-react";
import Reveal from "@/components/Reveal";
import { NOTEBOOKS, totalNotebookLoc } from "@/content/notebooks";
import { modules } from "@/content/modules";
import { asset } from "@/lib/basePath";

export const metadata: Metadata = {
  title: "Lecture code",
  description:
    "Every notebook taught in the course, rendered in full with its real outputs.",
};

export default function CodeIndexPage() {
  return (
    <div className="px-4 pt-8 pb-24 sm:px-6 lg:px-10">
      <header className="max-w-[var(--measure)]">
        <p
          className="font-mono text-[11.5px] uppercase tracking-[0.18em]"
          style={{ color: "var(--accent)" }}
        >
          One portal for everything
        </p>
        <h1 className="mt-2 text-[clamp(27px,5vw,42px)] leading-[1.1] font-semibold tracking-[-0.03em]">
          Lecture code
        </h1>
        <p className="mt-3 text-[17px]" style={{ color: "var(--muted)" }}>
          All {NOTEBOOKS.length} notebooks from the course —{" "}
          {totalNotebookLoc.toLocaleString()} lines of code — rendered cell by
          cell with the outputs they actually produced, and downloadable as
          clean runnable copies.
        </p>
      </header>

      <div className="mt-9 space-y-8">
        {modules
          .filter((m) => NOTEBOOKS.some((n) => n.moduleId === m.id))
          .map((m) => (
            <section key={m.id}>
              <h2
                className="mb-3 font-mono text-[11.5px] uppercase tracking-[0.16em]"
                style={{ color: "var(--accent-2)" }}
              >
                M{m.number} · {m.title}
              </h2>
              <ul className="space-y-3">
                {NOTEBOOKS.filter((n) => n.moduleId === m.id).map((n, i) => (
                  <Reveal key={n.slug} delay={i * 0.03}>
                    <li className="panel p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <Link
                          href={`/code/${n.slug}`}
                          className="text-[17px] font-semibold hover:underline"
                        >
                          {n.title}
                        </Link>
                        <span
                          className="font-mono text-[11.5px]"
                          style={{ color: "var(--muted-2)" }}
                        >
                          {n.date}
                        </span>
                      </div>
                      <p
                        className="mt-1.5 text-[14.5px]"
                        style={{ color: "var(--muted)" }}
                      >
                        {n.blurb}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <span
                          className="flex items-center gap-1.5 font-mono text-[11.5px]"
                          style={{ color: "var(--muted-2)" }}
                        >
                          <Code2 size={12} aria-hidden /> {n.codeCells} code
                          cells · {n.loc} lines
                        </span>
                        <Link
                          href={`/code/${n.slug}`}
                          className="rounded-md border px-2.5 py-1 text-[12.5px] font-medium"
                          style={{
                            borderColor: "var(--accent)",
                            background: "var(--accent-soft)",
                          }}
                        >
                          Read it
                        </Link>
                        <a
                          href={asset(`/notebooks/${n.slug}.ipynb`)}
                          download
                          className="flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12.5px]"
                          style={{
                            borderColor: "var(--line-strong)",
                            color: "var(--muted)",
                          }}
                        >
                          <Download size={12} aria-hidden /> .ipynb
                        </a>
                      </div>
                    </li>
                  </Reveal>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { Code2, ExternalLink } from "lucide-react";
import { notebookBySlug } from "@/content/notebooks";

/**
 * The bridge between a chapter and the lecture notebook it came from. Every
 * chapter that has code behind it carries one of these, so reading and running
 * are one click apart — the point of keeping the code in the portal at all.
 */
export default function NotebookRef({
  slug,
  cells,
  note,
}: {
  slug: string;
  cells?: string;
  note?: string;
}) {
  const nb = notebookBySlug(slug);
  if (!nb) return null;

  return (
    <aside
      className="my-6 rounded-[var(--radius)] border px-4 py-3.5"
      style={{
        borderColor: "var(--line)",
        background: "var(--accent-2-soft)",
        borderLeft: "3px solid var(--accent-2)",
      }}
    >
      <span
        className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em]"
        style={{ color: "var(--accent-2)" }}
      >
        <Code2 size={12} aria-hidden /> Lecture code
      </span>
      <Link
        href={`/code/${slug}`}
        className="group flex items-baseline gap-1.5 text-[15.5px] font-medium hover:underline"
      >
        {nb.title}
        <ExternalLink
          size={13}
          aria-hidden
          style={{ color: "var(--muted-2)" }}
        />
      </Link>
      <p className="mt-1 text-[14px]" style={{ color: "var(--muted)" }}>
        {cells ? <span className="font-mono text-[13px]">{cells}</span> : null}
        {cells && note ? " — " : null}
        {note}
      </p>
      <p
        className="mt-1.5 font-mono text-[11.5px]"
        style={{ color: "var(--muted-2)" }}
      >
        {nb.codeCells} code cells · {nb.loc} lines · {nb.date}
      </p>
    </aside>
  );
}

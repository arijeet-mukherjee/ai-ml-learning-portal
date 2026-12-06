"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Code2, ExternalLink } from "lucide-react";
import CodeBlock from "./CodeBlock";
import NotebookOutput from "./NotebookOutput";
import {
  codeCellsOf,
  loadNotebook,
  type NotebookCell,
} from "@/lib/notebookData";
import { notebookBySlug } from "@/content/notebooks";

/**
 * The lecture's own cells, inline in the chapter.
 *
 * This is the primary way code reaches the reader: you should be able to read
 * the concept and the code that implements it without leaving the page. The
 * cells are pulled from the generated notebook JSON rather than retyped, so
 * they cannot drift from the notebook the professor actually ran — and they
 * arrive with the output that cell really produced.
 *
 * `cells` are 1-based code-cell numbers, matching the "In [n]" labels at
 * /code/<slug>.
 */
export default function NotebookCells({
  slug,
  cells,
  note,
}: {
  slug: string;
  cells: number[];
  note?: string;
}) {
  const meta = notebookBySlug(slug);
  const [picked, setPicked] = useState<
    { n: number; cell: NotebookCell }[] | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    loadNotebook(slug)
      .then((doc) => {
        if (!live) return;
        const code = codeCellsOf(doc);
        setPicked(
          cells
            .filter((n) => n >= 1 && n <= code.length)
            .map((n) => ({ n, cell: code[n - 1] })),
        );
      })
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
    // `cells` is a literal in content and never changes identity meaningfully.
  }, [slug, cells]);

  if (!meta) return null;

  return (
    <section
      className="my-7 overflow-hidden rounded-[var(--radius)] border"
      style={{ borderColor: "var(--line)", background: "var(--panel)" }}
      aria-label={`Lecture code from ${meta.title}`}
    >
      <header
        className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b px-4 py-2.5"
        style={{ borderColor: "var(--line)", background: "var(--panel-2)" }}
      >
        <span
          className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em]"
          style={{ color: "var(--accent-2)" }}
        >
          <Code2 size={12} aria-hidden /> From the lecture notebook
        </span>
        <Link
          href={`/code/${slug}`}
          className="flex items-center gap-1 text-[12.5px] hover:underline"
          style={{ color: "var(--accent)" }}
        >
          {meta.title}
          <ExternalLink size={11} aria-hidden />
        </Link>
      </header>

      {note ? (
        <p
          className="px-4 pt-3 text-[14.5px]"
          style={{ color: "var(--muted)" }}
        >
          {note}
        </p>
      ) : null}

      <div className="px-4 pt-1 pb-4">
        {error ? (
          <p className="py-3 text-[14px]" style={{ color: "var(--danger)" }}>
            {error}
          </p>
        ) : !picked ? (
          <p className="py-3 text-[13.5px]" style={{ color: "var(--muted-2)" }}>
            Loading the cells…
          </p>
        ) : (
          picked.map(({ n, cell }) => (
            <div key={n} className="mt-3 first:mt-1">
              <Link
                href={`/code/${slug}#cell-${n}`}
                className="mb-1 inline-block font-mono text-[11px] hover:underline"
                style={{ color: "var(--muted-2)" }}
              >
                In [{n}]
              </Link>
              <CodeBlock
                spec={{
                  language: "python",
                  code: cell.source,
                  title: `cell ${n}`,
                }}
              />
              {cell.outputs?.length ? (
                <div className="mt-2 space-y-2">
                  {cell.outputs.map((o, i) => (
                    <NotebookOutput key={i} output={o} />
                  ))}
                </div>
              ) : null}
            </div>
          ))
        )}
      </div>
    </section>
  );
}

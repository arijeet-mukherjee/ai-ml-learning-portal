"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Code2, Download } from "lucide-react";
import CodeBlock from "./CodeBlock";
import NotebookOutput from "./NotebookOutput";
import { asset } from "@/lib/basePath";
import { renderMarkdown } from "@/lib/markdown";
import {
  codeCellsOf,
  loadNotebook,
  type NotebookCell,
  type NotebookDoc,
} from "@/lib/notebookData";
import { notebookBySlug } from "@/content/notebooks";
import { modules } from "@/content/modules";

export default function NotebookViewer({ slug }: { slug: string }) {
  const meta = notebookBySlug(slug);
  const [doc, setDoc] = useState<NotebookDoc | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    loadNotebook(slug)
      .then((j: NotebookDoc) => live && setDoc(j))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [slug]);

  const mod = modules.find((m) => m.id === meta?.moduleId);
  const codeCells = useMemo(() => (doc ? codeCellsOf(doc) : []), [doc]);

  if (!meta) return null;

  return (
    <div className="px-4 pt-8 pb-24 sm:px-6 lg:px-10">
      <header className="max-w-[72ch]">
        <Link
          href="/code"
          className="font-mono text-[11.5px] uppercase tracking-[0.16em]"
          style={{ color: "var(--accent)" }}
        >
          ← Lecture code
        </Link>
        <h1 className="mt-2 text-[clamp(25px,4.4vw,38px)] leading-[1.12] font-semibold tracking-[-0.025em]">
          {meta.title}
        </h1>
        <p className="mt-3 text-[16.5px]" style={{ color: "var(--muted)" }}>
          {meta.blurb}
        </p>
        <div
          className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px]"
          style={{ color: "var(--muted-2)" }}
        >
          {mod ? (
            <Link
              href={`/modules/${mod.id}`}
              style={{ color: "var(--accent)" }}
            >
              M{mod.number} · {mod.title}
            </Link>
          ) : null}
          <span>{meta.date}</span>
          <span className="flex items-center gap-1.5">
            <Code2 size={13} aria-hidden /> {meta.codeCells} code cells ·{" "}
            {meta.loc} lines
          </span>
          {/* A long path has no break opportunities, so allow it to wrap. */}
          <code className="text-[11.5px] break-all">{meta.source}</code>
        </div>

        <a
          href={asset(`/notebooks/${slug}.ipynb`)}
          download
          className="mt-5 inline-flex items-center gap-2 rounded-md border px-3 py-2 text-[13.5px] font-medium"
          style={{
            borderColor: "var(--accent)",
            background: "var(--accent-soft)",
          }}
        >
          <Download size={14} aria-hidden /> Download .ipynb
        </a>
        <p className="mt-2 text-[12.5px]" style={{ color: "var(--muted-2)" }}>
          The download is a clean, runnable copy — code and prose with the
          outputs stripped. The outputs are on this page.
        </p>
      </header>

      {error ? (
        <p className="mt-8 text-[15px]" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      ) : !doc ? (
        <p className="mt-8 text-[15px]" style={{ color: "var(--muted-2)" }}>
          Loading the notebook…
        </p>
      ) : (
        <div className="mt-10 max-w-[80ch]">
          {doc.cells.map((cell, i) =>
            cell.type === "markdown" ? (
              <MarkdownCell key={i} cell={cell} />
            ) : (
              <CodeCell
                key={i}
                cell={cell}
                index={codeCells.indexOf(cell) + 1}
              />
            ),
          )}
        </div>
      )}
    </div>
  );
}

function MarkdownCell({ cell }: { cell: NotebookCell }) {
  const html = useMemo(
    () =>
      renderMarkdown(cell.source, (src) => {
        const fromAttachment =
          cell.attachments?.[src.replace(/^attachment:/, "")];
        if (fromAttachment) return asset(`/${fromAttachment}`);
        if (/^https?:/.test(src)) return src;
        return asset(`/${src.replace(/^\//, "")}`);
      }),
    [cell],
  );
  return (
    <div className="nb-markdown" dangerouslySetInnerHTML={{ __html: html }} />
  );
}

function CodeCell({ cell, index }: { cell: NotebookCell; index: number }) {
  return (
    // The id matches the href the search index generates: /code/<slug>#cell-N
    <section id={`cell-${index}`} className="my-6 scroll-mt-24">
      <div className="mb-1.5 flex items-center gap-2">
        <span
          className="font-mono text-[11px]"
          style={{ color: "var(--muted-2)" }}
        >
          In [{index}]
        </span>
      </div>
      <CodeBlock
        spec={{ language: "python", code: cell.source, title: `cell ${index}` }}
      />
      {cell.outputs?.length ? (
        <div className="mt-2 space-y-2">
          {cell.outputs.map((o, i) => (
            <NotebookOutput key={i} output={o} />
          ))}
        </div>
      ) : null}
    </section>
  );
}

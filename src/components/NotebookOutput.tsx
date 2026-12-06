"use client";

import { useState } from "react";
import { ChevronDown, FileText, Image as ImageIcon } from "lucide-react";
import { asset } from "@/lib/basePath";
import type { NotebookOutput as Output } from "@/lib/notebookData";

/** Outputs longer than this collapse behind a "show all" toggle. */
const LONG_OUTPUT_LINES = 14;

/** One cell output: a figure, a stream of text, or an error. */
export default function NotebookOutput({ output }: { output: Output }) {
  const [expanded, setExpanded] = useState(false);

  if (output.kind === "image" && output.src) {
    return (
      <figure
        className="overflow-hidden rounded-[var(--radius-sm)] border p-3"
        style={{ borderColor: "var(--line)", background: "#ffffff" }}
      >
        {/* matplotlib PNGs on white. next/image is unusable in a static export. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset(`/${output.src}`)}
          alt="Notebook output figure"
          loading="lazy"
          className="mx-auto block h-auto max-w-full"
        />
        <figcaption
          className="mt-2 flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em]"
          style={{ color: "#6c7490" }}
        >
          <ImageIcon size={11} aria-hidden /> figure
        </figcaption>
      </figure>
    );
  }

  const text = output.text ?? "";
  const lines = text.split("\n");
  const long = lines.length > LONG_OUTPUT_LINES;
  const shown =
    long && !expanded ? lines.slice(0, LONG_OUTPUT_LINES).join("\n") : text;
  const isError = output.kind === "error";

  return (
    <div
      className="overflow-hidden rounded-[var(--radius-sm)] border"
      style={{
        borderColor: isError ? "var(--danger)" : "var(--line)",
        background: isError ? "var(--danger-soft)" : "var(--ink-2)",
      }}
    >
      <div
        className="flex items-center gap-1.5 border-b px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em]"
        style={{
          borderColor: "var(--line)",
          color: isError ? "var(--danger)" : "var(--muted-2)",
        }}
      >
        <FileText size={11} aria-hidden /> {isError ? "error" : "output"}
      </div>
      <pre
        className="overflow-x-auto px-3 py-2.5 font-mono text-[12.5px] leading-[1.6] whitespace-pre"
        style={{ color: isError ? "var(--danger)" : "var(--muted)" }}
      >
        {shown}
      </pre>
      {long ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center justify-center gap-1.5 border-t py-1.5 text-[12px]"
          style={{ borderColor: "var(--line)", color: "var(--accent)" }}
        >
          <ChevronDown
            size={12}
            aria-hidden
            style={{ transform: expanded ? "rotate(180deg)" : "none" }}
          />
          {expanded ? "Show less" : `Show all ${lines.length} lines`}
        </button>
      ) : null}
    </div>
  );
}

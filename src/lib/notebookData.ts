"use client";

import { asset } from "./basePath";

export interface NotebookOutput {
  kind: "text" | "image" | "error";
  text?: string;
  src?: string;
}

export interface NotebookCell {
  type: "markdown" | "code";
  source: string;
  outputs?: NotebookOutput[];
  attachments?: Record<string, string>;
}

export interface NotebookDoc {
  slug: string;
  title: string;
  language: string;
  cells: NotebookCell[];
}

/**
 * One fetch per notebook per page load, shared between the full viewer at
 * /code/<slug> and every inline cell embed inside a chapter — a chapter that
 * quotes four cells from the same notebook must not fetch it four times.
 */
const cache = new Map<string, Promise<NotebookDoc>>();

export function loadNotebook(slug: string): Promise<NotebookDoc> {
  const existing = cache.get(slug);
  if (existing) return existing;
  const p = fetch(asset(`/notebooks/${slug}.json`))
    .then((r) => {
      if (!r.ok) throw new Error(`Could not load the notebook (${r.status})`);
      return r.json() as Promise<NotebookDoc>;
    })
    .catch((e: Error) => {
      // Let a later mount retry rather than caching the failure forever.
      cache.delete(slug);
      throw e;
    });
  cache.set(slug, p);
  return p;
}

/**
 * The code cells, in order, so a 1-based index matches the "In [n]" label the
 * viewer prints and the `cells` numbers a chapter references.
 */
export const codeCellsOf = (doc: NotebookDoc): NotebookCell[] =>
  doc.cells.filter((c) => c.type === "code");

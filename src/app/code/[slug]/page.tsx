import { notFound } from "next/navigation";
import type { Metadata } from "next";
import NotebookViewer from "@/components/NotebookViewer";
import { NOTEBOOKS, notebookBySlug } from "@/content/notebooks";

export function generateStaticParams() {
  return NOTEBOOKS.map((n) => ({ slug: n.slug }));
}

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const nb = notebookBySlug(slug);
  if (!nb) return { title: "Not found" };
  return { title: nb.title, description: nb.blurb };
}

export default async function NotebookPage({ params }: Props) {
  const { slug } = await params;
  if (!notebookBySlug(slug)) notFound();
  return <NotebookViewer slug={slug} />;
}

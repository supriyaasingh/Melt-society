import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LEGAL } from "@/content/legal";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ page: string }> }): Promise<Metadata> {
  const doc = LEGAL[(await params).page];
  return { title: doc?.title ?? "Not found" };
}

export default async function LegalPage({ params }: { params: Promise<{ page: string }> }) {
  const doc = LEGAL[(await params).page];
  if (!doc) notFound();
  const s = await getSettings();
  const contact = s.businessEmail || "[business email — TO BE ADDED]";
  return (
    <div className="container-melt max-w-3xl py-14">
      <div className="mb-8 rounded-2xl border-2 border-dashed border-caramel bg-caramel/10 p-4 text-sm">
        <strong>Draft policy.</strong> This document is a starting template and has not yet been reviewed by a qualified legal professional. It will be finalised before The Melt Society begins selling.
      </div>
      <h1 className="text-5xl font-semibold">{doc.title}</h1>
      <p className="mt-2 text-sm text-cocoa/60">Last updated: {doc.updated}</p>
      <article className="prose-melt mt-8 text-cocoa/85">{doc.body(contact)}</article>
    </div>
  );
}

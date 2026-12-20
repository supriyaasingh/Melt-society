import Link from "next/link";
import { ChocoArt } from "@/components/art/ChocoArt";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-cream p-8 text-center text-cocoa">
      <div>
        <ChocoArt variant="bar" className="mx-auto w-48" />
        <h1 className="mt-4 text-5xl font-semibold">This page melted away.</h1>
        <p className="mt-2 text-cocoa/70">We couldn&apos;t find what you were looking for.</p>
        <Link href="/" className="btn-cocoa mt-6">Back home</Link>
      </div>
    </div>
  );
}

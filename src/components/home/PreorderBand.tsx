import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { ChocoArt } from "@/components/art/ChocoArt";

export function PreorderBand({ open, launch }: { open: boolean; launch: string }) {
  return (
    <section className="container-melt py-20">
      <Reveal className="relative overflow-hidden rounded-[40px] bg-berry px-6 py-14 text-center sm:px-16">
        <ChocoArt variant="bomb" accent="#FFF3E5" className="absolute -left-10 -top-10 w-44 rotate-12 opacity-90 sm:w-56" />
        <ChocoArt variant="coffee" className="absolute -bottom-12 -right-8 w-44 -rotate-12 opacity-90 sm:w-56" />
        <div className="relative">
          <p className="eyebrow text-cocoa/70">Launching {launch || "soon"}</p>
          <h2 className="mx-auto mt-3 max-w-2xl text-4xl font-semibold sm:text-5xl">Be first in line for the first melt.</h2>
          <p className="mx-auto mt-4 max-w-lg text-cocoa/80">
            {open
              ? "Join the waitlist, tell us which chocolates you're craving, and we'll message you the moment pre-orders go live. No payment needed today."
              : "Pre-order registrations are paused right now — follow along and we'll announce the next drop soon."}
          </p>
          <Link href="/preorder" className="btn-cocoa mt-8 !px-8 !py-4">
            {open ? "Join the waitlist ♡" : "See pre-order status"}
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

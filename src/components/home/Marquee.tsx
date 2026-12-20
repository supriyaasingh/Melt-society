const WORDS = ["Hot chocolate bombs", "Coffee bombs", "Dark chocolate", "Made to melt", "Gift it, sip it", "Launching 2027"];

export function Marquee() {
  const row = [...WORDS, ...WORDS];
  return (
    <div className="relative -rotate-1 overflow-hidden bg-berry py-3 text-cocoa" aria-hidden="true">
      <div className="flex w-max animate-marquee gap-8 whitespace-nowrap font-display text-xl font-semibold italic sm:text-2xl">
        {row.map((w, i) => (
          <span key={i} className="flex items-center gap-8">
            {w} <span className="not-italic text-cocoa/60">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

import Link from "next/link";

export function Logo({ light = false, className = "" }: { light?: boolean; className?: string }) {
  const ink = light ? "#FFF3E5" : "#351A16";
  return (
    <Link href="/" aria-label="The Melt Society — home" className={`group inline-flex items-center ${className}`}>
      <svg viewBox="0 0 180 64" className="h-11 w-auto sm:h-12" aria-hidden="true">
        <text x="2" y="26" fontFamily="var(--font-display)" fontStyle="italic" fontSize="17" fill={ink}>
          The
        </text>
        <text x="37" y="28" fontFamily="var(--font-display)" fontWeight="700" fontSize="27" fill={ink} letterSpacing="-1">
          Melt
        </text>
        <text x="8" y="54" fontFamily="var(--font-display)" fontWeight="700" fontSize="27" fill={ink} letterSpacing="-1">
          Society
        </text>
        <path d="M58 56c0 4 1 6 0 8M76 55c0 3 2 4 1 7" stroke={ink} strokeWidth="3" strokeLinecap="round" />
        <path
          d="M106 20c-2-5 4-8 7-4 3-4 9-1 7 4-1 3-7 7-7 7s-6-4-7-7z"
          fill="#F6A6B5"
          className="origin-center transition-transform duration-300 group-hover:scale-125"
        />
      </svg>
    </Link>
  );
}

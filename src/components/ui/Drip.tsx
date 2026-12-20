/** Wavy melted-chocolate edge used between sections. */
export function DripEdge({ color = "#351A16", flip = false, className = "" }: { color?: string; flip?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      className={`block h-[60px] w-full sm:h-[90px] ${flip ? "rotate-180" : ""} ${className}`}
      aria-hidden="true"
    >
      <path
        d="M0 0h1440v38c-40 6-52 52-78 52s-28-40-64-44-70 22-120 20-60-30-110-28-56 66-92 66-34-56-74-58-80 26-130 24-70-34-120-30-58 42-96 42-30-34-70-36-90 30-140 26-62-36-110-30-58 54-94 54S110 52 74 48 20 52 0 46z"
        fill={color}
      />
    </svg>
  );
}

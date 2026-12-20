/** Fun loading state: a chocolate drop melting into a puddle (CSS only). */
export function MeltLoader({ label = "Melting something good…" }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-4">
      <svg width="90" height="110" viewBox="0 0 90 110" aria-hidden="true">
        <style>{`
          .ml-drop{animation:mlDrop 1.6s cubic-bezier(.55,0,.6,1) infinite;transform-origin:45px 20px}
          .ml-pool{animation:mlPool 1.6s ease-out infinite;transform-origin:45px 98px}
          @keyframes mlDrop{0%{transform:translateY(0) scale(.6);opacity:0}20%{opacity:1}70%{transform:translateY(58px) scale(1)}100%{transform:translateY(64px) scale(.2,.1);opacity:0}}
          @keyframes mlPool{0%,60%{transform:scaleX(.3);opacity:.2}80%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1.15);opacity:0}}
        `}</style>
        <path className="ml-drop" d="M45 6c8 12 14 20 14 28a14 14 0 0 1-28 0c0-8 6-16 14-28z" fill="#75432E" />
        <ellipse className="ml-pool" cx="45" cy="98" rx="30" ry="7" fill="#351A16" />
      </svg>
      <p className="font-hand text-2xl text-cocoa/80">{label}</p>
    </div>
  );
}

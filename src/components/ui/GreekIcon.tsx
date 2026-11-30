/** Small ancient-Greek style line icons (laurel, scales, column, key border). Decorative only; stroke follows currentColor. */
export type GreekIconName = "laurel" | "scales" | "column" | "wreath";

const paths: Record<GreekIconName, React.ReactNode> = {
  // single laurel branch
  laurel: (
    <>
      <path d="M12 21V4" />
      <path d="M12 8c-3.5 0-5.5-2-6-4.5 3.5 0 5.8 1.6 6 4.5Z" />
      <path d="M12 8c3.5 0 5.5-2 6-4.5-3.5 0-5.8 1.6-6 4.5Z" />
      <path d="M12 13.5c-3.5 0-5.5-2-6-4.5 3.5 0 5.8 1.6 6 4.5Z" />
      <path d="M12 13.5c3.5 0 5.5-2 6-4.5-3.5 0-5.8 1.6-6 4.5Z" />
      <path d="M12 19c-3.5 0-5.5-2-6-4.5 3.5 0 5.8 1.6 6 4.5Z" />
      <path d="M12 19c3.5 0 5.5-2 6-4.5-3.5 0-5.8 1.6-6 4.5Z" />
    </>
  ),
  // balance scales (buy / sell)
  scales: (
    <>
      <path d="M12 3v17M8 20.5h8" />
      <path d="M4 7h16" />
      <path d="M4 7l-2.5 7h5L4 7Z" />
      <path d="M20 7l-2.5 7h5L20 7Z" />
      <path d="M1.5 14c0 1.8 1.1 2.8 2.5 2.8s2.5-1 2.5-2.8" />
      <path d="M17.5 14c0 1.8 1.1 2.8 2.5 2.8s2.5-1 2.5-2.8" />
    </>
  ),
  // ionic column (branches / stores)
  column: (
    <>
      <path d="M5 20.5h14M6.5 18h11" />
      <path d="M8.5 18V8.5M12 18V8.5M15.5 18V8.5" />
      <path d="M5.5 8.5h13" />
      <path d="M5.5 8.5c-1.7 0-2.3-2.2-1-3 1.2-.7 2.3.4 1.7 1.3M18.5 8.5c1.7 0 2.3-2.2 1-3-1.2-.7-2.3.4-1.7 1.3" />
      <path d="M6 4.5h12" />
    </>
  ),
  // closed laurel wreath (badge)
  wreath: (
    <>
      <path d="M12 21c-5 0-8.5-3.8-8.5-8.5" />
      <path d="M12 21c5 0 8.5-3.8 8.5-8.5" />
      <path d="M5 16.5c-2-.3-3-1.7-3.2-3.4 2 0 3.2.9 3.2 3.4ZM3.8 11c-1.7-.8-2.2-2.3-1.9-3.9 1.8.5 2.6 1.7 1.9 3.9ZM6.2 6.8C4.9 5.4 4.9 3.8 5.7 2.5c1.5 1 2 2.4 .5 4.3Z" />
      <path d="M19 16.5c2-.3 3-1.7 3.2-3.4-2 0-3.2.9-3.2 3.4ZM20.2 11c1.7-.8 2.2-2.3 1.9-3.9-1.8.5-2.6 1.7-1.9 3.9ZM17.8 6.8c1.3-1.4 1.3-3 .5-4.3-1.5 1-2 2.4-.5 4.3Z" />
    </>
  ),
};

export default function GreekIcon({ name, size = 20, className = "" }: { name: GreekIconName; size?: number; className?: string }) {
  return (
    <svg className={`greek-icon ${className}`.trim()} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
}

/** Thin Greek-key (meander) divider; purely decorative. */
export function GreekKey({ className = "" }: { className?: string }) {
  return <div className={`greek-key ${className}`.trim()} aria-hidden="true" />;
}

import Link from "next/link";

export function Brand({ compact = false, href = "/" }: { compact?: boolean; href?: string }) {
  return (
    <Link aria-label="ReplyMosaic home" className="inline-flex items-center gap-2.5" href={href}>
      <span className="grid size-9 place-items-center rounded-xl bg-ink text-primary">
        <svg aria-hidden="true" className="size-6" fill="none" viewBox="0 0 32 32">
          <path
            d="M6 7.5A3.5 3.5 0 0 1 9.5 4h13A3.5 3.5 0 0 1 26 7.5v10a3.5 3.5 0 0 1-3.5 3.5h-7.7L9 25v-4h-.5A3.5 3.5 0 0 1 5 17.5v-10Z"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
          />
          <path
            d="m17 7.5 1.18 2.4 2.65.39-1.92 1.87.45 2.64L17 13.55l-2.36 1.25.45-2.64-1.92-1.87 2.65-.39L17 7.5Z"
            fill="currentColor"
          />
        </svg>
      </span>
      {!compact && <span className="font-display text-xl font-semibold tracking-tight">ReplyMosaic</span>}
    </Link>
  );
}

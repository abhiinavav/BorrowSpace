// BorrowSpace mark: an "S" whose two end nodes are the lender and the borrower, passing an item through a shared space.
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="bsg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#bsg)" />
      <path
        d="M22 9.5h-7.5a4.5 4.5 0 0 0 0 9h3a4.5 4.5 0 0 1 0 9H10"
        fill="none"
        stroke="#fff"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="22" cy="9.5" r="2.3" fill="#fff" />
      <circle cx="10" cy="27.5" r="2.3" fill="#fff" />
    </svg>
  );
}
export default function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={28} />
      <span className="font-bold tracking-tight">BorrowSpace</span>
    </span>
  );
}

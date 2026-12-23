export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="9" fill="#c7ff4d" />

      <path
        d="M22 9.5h-7.5a4.5 4.5 0 0 0 0 9h3a4.5 4.5 0 0 1 0 9H10"
        fill="none"
        stroke="#090a08"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      <circle cx="22" cy="9.5" r="2.3" fill="#090a08" />
      <circle cx="10" cy="27.5" r="2.3" fill="#090a08" />
    </svg>
  );
}

export default function Logo() {
  return <LogoMark size={32} />;
}
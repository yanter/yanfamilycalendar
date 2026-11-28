export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="logo">
      <rect x="2" y="4" width="28" height="26" rx="9" fill="var(--accent)" />
      <rect x="2" y="4" width="28" height="9" rx="4.5" fill="var(--accent-deep)" />
      <circle cx="11" cy="21" r="2.6" fill="var(--on-accent)" />
      <circle cx="21" cy="21" r="2.6" fill="var(--on-accent)" opacity=".55" />
      <rect x="9" y="1.5" width="3" height="6" rx="1.5" fill="var(--accent-deep)" />
      <rect x="20" y="1.5" width="3" height="6" rx="1.5" fill="var(--accent-deep)" />
    </svg>
  );
}

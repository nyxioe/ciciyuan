export default function SnowflakeSVG({ className }: { className?: string }) {
  const arms = [0, 60, 120, 180, 240, 300];
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {arms.map((deg) => (
        <g key={deg} transform={`rotate(${deg} 12 12)`}>
          <path d="M12 12V3" />
          <path d="M12 6.5 9.8 4.3" />
          <path d="m12 6.5 2.2-2.2" />
          <path d="M12 9.5 10.2 7.7" />
          <path d="m12 9.5 1.8-1.8" />
        </g>
      ))}
      <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

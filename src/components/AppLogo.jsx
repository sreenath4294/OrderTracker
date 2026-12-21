// Snowflake mark used in the header, menu and login screen.
export default function AppLogo({ className = 'h-8 w-8' }) {
  const arm = (
    <>
      <line x1="0" y1="0" x2="0" y2="-22" />
      <line x1="0" y1="-12" x2="-6" y2="-18" />
      <line x1="0" y1="-12" x2="6" y2="-18" />
    </>
  );

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <g
        transform="translate(32 32)"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      >
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <g key={angle} transform={`rotate(${angle})`}>
            {arm}
          </g>
        ))}
      </g>
    </svg>
  );
}

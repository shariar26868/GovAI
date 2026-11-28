// Alpona (আলপনা) — the floor-painting motif drawn for Pohela Boishakh and Ekushey:
// a lotus of eight petals inside a dotted ring.
export default function Alpona({ className = '' }) {
  const petals = [0, 45, 90, 135, 180, 225, 270, 315]
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 100 100">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8">
        <circle cx="50" cy="50" r="10" />
        <circle cx="50" cy="50" fill="currentColor" r="4" stroke="none" />
        {petals.map((angle) => (
          <g key={angle} transform={`rotate(${angle} 50 50)`}>
            <path d="M50 38 C 44 30 44 20 50 12 C 56 20 56 30 50 38Z" />
            <path d="M50 33 C 48 28 48 22 50 18 C 52 22 52 28 50 33Z" opacity=".6" />
            <circle cx="50" cy="7" fill="currentColor" r="1.4" stroke="none" />
          </g>
        ))}
        <circle cx="50" cy="50" r="46" strokeDasharray="1.5 4.5" />
      </g>
    </svg>
  )
}

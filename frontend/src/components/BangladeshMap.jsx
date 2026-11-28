import { BD_OUTLINE_PATH, BD_OUTLINE_VIEWBOX, DIVISIONS } from '../data/bangladeshOutline'

const DHAKA = DIVISIONS.find((division) => division.capital)

// Bangladesh outline with the eight divisions linked to Dhaka. `onSelect` makes each
// division a button; without it the map is decorative.
export default function BangladeshMap({ className = '', onSelect, decorative = false }) {
  if (decorative) {
    return (
      <svg aria-hidden="true" className={className} viewBox={BD_OUTLINE_VIEWBOX}>
        <path className="map-outline" d={BD_OUTLINE_PATH} />
        {DIVISIONS.map((division, index) => (
          <g key={division.name}>
            <circle className="map-dot" cx={division.x} cy={division.y} r={division.capital ? 3.2 : 2.4} />
            <circle className="map-pulse" cx={division.x} cy={division.y} r="6" style={{ animationDelay: `${index * 0.4}s` }} />
          </g>
        ))}
      </svg>
    )
  }

  return (
    <svg aria-label="বাংলাদেশের মানচিত্রে আটটি বিভাগ" className={className} role="group" viewBox="-14 -14 330 420">
      <path className="map-land" d={BD_OUTLINE_PATH} />
      <path className="map-stitch" d={BD_OUTLINE_PATH} transform="translate(142.5 196) scale(.94) translate(-142.5 -196)" />
      {DIVISIONS.filter((division) => !division.capital).map((division, index) => {
        const midX = (DHAKA.x + division.x) / 2 + (division.y - DHAKA.y) * 0.15
        const midY = (DHAKA.y + division.y) / 2 - (division.x - DHAKA.x) * 0.15
        return (
          <path
            className="map-link"
            d={`M${DHAKA.x} ${DHAKA.y} Q ${midX} ${midY} ${division.x} ${division.y}`}
            key={division.name}
            pathLength="1"
            style={{ animationDelay: `${index * 0.15}s` }}
          />
        )
      })}
      {DIVISIONS.map((division) => {
        const [dx, dy] = division.label ?? [10, 4]
        return (
          <g
            aria-label={`${division.name} বিভাগ`}
            className={`map-city ${division.capital ? 'map-capital' : ''}`}
            key={division.name}
            onClick={() => onSelect?.(division.name)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onSelect?.(division.name)
              }
            }}
            role="button"
            tabIndex={0}
          >
            <circle className="map-halo" cx={division.x} cy={division.y} r={division.capital ? 9 : 8} />
            <circle className="map-core" cx={division.x} cy={division.y} r={division.capital ? 6 : 5} />
            <text x={division.x + dx} y={division.y + dy}>{division.name}</text>
          </g>
        )
      })}
    </svg>
  )
}

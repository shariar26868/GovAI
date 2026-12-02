import { BIG, CROWNS, DROPS, FRY, RINGS, START, shadowTransform } from './riverFish'

// The two layers of the river's fish; their movement is in riverFish.js (useRiverFish).

// Seen from above through the water: a slim body and a beating tail.
export function FishShadowLayer({ layerRef }) {
  return (
    <g fill="#1d4b52" ref={layerRef}>
      {START.map((s, i) => (
        <g data-shadow="" key={i} opacity=".2" transform={shadowTransform(s.x, s.y, s.heading)}>
          <path d="M12 0C8 -4.6 -3 -5 -10 -1.3L-10 1.3C-3 5 8 4.6 12 0Z" />
          <path d="M2 -3.6L-3 -6.4L-4 -3.2ZM2 3.6L-3 6.4L-4 3.2Z" opacity=".7" />
          <g transform="translate(-9.5 0)">
            <g data-tail="">
              <path d="M0 0L-7 -4.6Q-5 0 -7 4.6Z" />
            </g>
          </g>
        </g>
      ))}
    </g>
  )
}

// The leaping fish (side view, a silver carp), splash rings, drops and crowns, all pooled.
export function FishJumpLayer({ layerRef }) {
  return (
    <g ref={layerRef}>
      <defs>
        <linearGradient id="fish-body" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#3c5d61" />
          <stop offset=".45" stopColor="#97afa8" />
          <stop offset="1" stopColor="#f1f4ec" />
        </linearGradient>
        {Array.from({ length: BIG + FRY }, (_, i) => (
          <clipPath clipPathUnits="userSpaceOnUse" id={`fish-clip-${i}`} key={i}>
            <rect height="2400" width="4000" x="-2000" y="-2000" />
          </clipPath>
        ))}
      </defs>

      {Array.from({ length: RINGS }, (_, i) => (
        <ellipse data-ring="" fill="none" key={i} rx="1" ry="1" stroke="#ffffff" visibility="hidden" />
      ))}

      {Array.from({ length: BIG + FRY }, (_, i) => (
        <g clipPath={`url(#fish-clip-${i})`} data-clip={`fish-clip-${i}`} data-fish="" key={i} visibility="hidden">
          <g data-body="">
            <g transform="translate(-10 0)">
              <g data-fishtail="">
                <path d="M0 0L-7.5 -6.4Q-5.2 0 -7.5 6.4Z" fill="#587a78" />
                <path d="M-1 0L-6.4 -4.6M-1 0L-6.4 4.6" opacity=".35" stroke="#2c4446" strokeWidth=".5" />
              </g>
            </g>
            <path d="M2.5 -6L-2.6 -10L-6.4 -5.2Z" fill="#4d6e6d" />
            <path d="M14 0C10.5 -6.6 -1.5 -7.6 -10.4 -2.6L-10.4 2.6C-1.5 7.6 10.5 6.6 14 0Z" fill="url(#fish-body)" />
            <path d="M-1 5.6L-4 8.6L-5.4 4.8Z" fill="#7f9c96" />
            <path d="M8.5 -4.8C3.5 -6.4 -4 -5.9 -8.6 -3.2" fill="none" opacity=".55" stroke="#ffffff" strokeLinecap="round" strokeWidth=".8" />
            <path d="M6.4 -3.8Q4.8 0 6.4 3.8" fill="none" opacity=".4" stroke="#2c4446" strokeWidth=".6" />
            <path d="M3.5 1.2L-.5 3.6L.2 1Z" fill="#c7d3cd" />
            <circle cx="9.4" cy="-1.5" fill="#1b2626" r="1.15" />
            <circle cx="9.7" cy="-1.85" fill="#ffffff" r=".38" />
          </g>
        </g>
      ))}

      {Array.from({ length: CROWNS }, (_, i) => (
        <path
          d="M-8 0L-6.2 -4.4L-4.4 -1.2L-2.4 -6.6L-.6 -1.4L1.4 -7.4L3 -1.4L5 -5.6L6.4 -1L8 0Q0 2 -8 0Z"
          data-crown=""
          fill="#ffffff"
          key={i}
          visibility="hidden"
        />
      ))}

      {Array.from({ length: DROPS }, (_, i) => (
        <circle data-drop="" fill="#f6fbfb" key={i} r="1" visibility="hidden" />
      ))}
    </g>
  )
}

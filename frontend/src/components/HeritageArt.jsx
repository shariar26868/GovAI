import { LilyPad, Shapla } from './Shapla'

// Illustrations for the heritage band. Respectful, simplified front elevations of two national
// monuments — drawn plainly, never animated or decorated with anything but floral tributes —
// and the national flower.

function MinarFrame({ x, y, width, height, top = 0 }) {
  const bars = [0.2, 0.4, 0.6, 0.8]
  return (
    <g>
      {top > 0 && (
        <g>
          <path
            d={`M${x - 3} ${y} L ${x + width + 3} ${y} L ${x + width - 4} ${y - top} L ${x + 4} ${y - top} Z`}
            fill="#e4ddcf"
            stroke="#cfc6b4"
            strokeWidth="1"
          />
          {bars.map((t) => (
            <path d={`M${x + width * t} ${y - 3} L ${x + 5 + (width - 10) * t} ${y - top + 4}`} key={`t${t}`} opacity=".75" stroke="#2c2c2c" strokeWidth="1.2" />
          ))}
        </g>
      )}
      {bars.map((t) => (
        <path d={`M${x + width * t} ${y + 3} V ${y + height}`} key={t} opacity=".8" stroke="#2c2c2c" strokeWidth="1.3" />
      ))}
      {[0.3, 0.62].map((t) => (
        <path d={`M${x} ${y + height * t} H ${x + width}`} key={`h${t}`} opacity=".55" stroke="#2c2c2c" strokeWidth="1" />
      ))}
      <rect fill="none" height={height} stroke="#fbf9f4" strokeWidth="7" width={width} x={x} y={y} />
      <rect fill="none" height={height + 7} stroke="#d5ccbb" strokeWidth=".8" width={width + 7} x={x - 3.5} y={y - 3.5} />
    </g>
  )
}

export function ShaheedMinarArt() {
  return (
    <svg aria-hidden="true" preserveAspectRatio="xMidYMax slice" viewBox="0 0 320 200">
      <defs>
        <linearGradient id="minar-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fbf2e6" />
          <stop offset="1" stopColor="#f3e1cb" />
        </linearGradient>
      </defs>
      <rect fill="url(#minar-sky)" height="200" width="320" />
      <circle cx="160" cy="92" fill="#f42a41" r="56" />
      <rect fill="#8fb174" height="34" width="320" y="166" />
      <rect fill="#e6dccb" height="10" width="224" x="48" y="160" />
      <rect fill="#efe8da" height="9" width="196" x="62" y="152" />
      <rect fill="#f7f3ea" height="8" width="168" x="76" y="145" />
      <MinarFrame height={65} width={18} x={78} y={80} />
      <MinarFrame height={81} width={22} x={104} y={64} />
      <MinarFrame height={87} top={28} width={44} x={138} y={58} />
      <MinarFrame height={81} width={22} x={194} y={64} />
      <MinarFrame height={65} width={18} x={224} y={80} />
      <g>
        {[[118, '#f42a41'], [126, '#ffcf3f'], [134, '#ffffff'], [186, '#ffffff'], [194, '#ffcf3f'], [202, '#f42a41'], [150, '#f7931e'], [170, '#f7931e']].map(([cx, fill]) => (
          <circle cx={cx} cy="143" fill={fill} key={`${cx}`} r="3.4" stroke="#d6cbb6" strokeWidth=".5" />
        ))}
        <path d="M114 145 h 92" stroke="#5f8f43" strokeWidth="2" />
      </g>
    </svg>
  )
}

// জাতীয় স্মৃতিসৌধ, Savar (architect Syed Mainul Hossain). Seven pairs of triangular concrete
// walls on one axis: the outermost pair is the shortest and widest, each inner pair taller and
// narrower, the innermost forming the 46 m peak. From the front this reads as a needle-thin
// spire with stepped, concave flanks (checked against Wikimedia Commons photos, 2026-11-28).
// Drawn back (tallest) to front (shortest); the flag stands in front, the reflecting pool below.
export function SmritiSoudhoArt() {
  const cx = 160
  const base = 150
  const pairs = [
    { height: 128, half: 6 },
    { height: 112, half: 13 },
    { height: 96, half: 21 },
    { height: 80, half: 31 },
    { height: 64, half: 43 },
    { height: 49, half: 57 },
    { height: 35, half: 72 },
  ]
  // Alternate the tone of each pair slightly so the seven stepped walls read separately.
  const shade = (index, light) => {
    const lit = index % 2 ? [222, 216, 205] : [232, 227, 217]
    const dark = index % 2 ? [160, 152, 138] : [176, 168, 154]
    const [r, g, b] = light ? lit : dark
    return `rgb(${r} ${g} ${b})`
  }
  return (
    <svg aria-hidden="true" preserveAspectRatio="xMidYMax slice" viewBox="0 0 320 200">
      <defs>
        <linearGradient id="soudho-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#e9eff2" />
          <stop offset="1" stopColor="#f5eee2" />
        </linearGradient>
        <linearGradient id="soudho-pool" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#c9dde0" />
          <stop offset="1" stopColor="#a9c5ca" />
        </linearGradient>
        <clipPath id="soudho-pool-clip"><path d="M148.5 168 H 171.5 L 189 200 H 131Z" /></clipPath>
      </defs>
      <rect fill="url(#soudho-sky)" height="200" width="320" />
      <path d="M0 146 C 30 132 60 140 92 134 C 120 128 140 138 160 136 C 190 132 220 142 250 134 C 280 128 300 136 320 132 V 156 H 0Z" fill="#5f8c66" />
      <path d="M0 150 C 40 142 80 148 120 144 C 170 140 220 150 260 144 C 290 140 310 146 320 144 V 166 H 0Z" fill="#4d7a54" />

      {pairs.map(({ height, half }, index) => (
        <g key={height}>
          <path d={`M${cx} ${base - height} L ${cx - half} ${base} L ${cx} ${base}Z`} fill={shade(index, true)} />
          <path d={`M${cx} ${base - height} L ${cx} ${base} L ${cx + half} ${base}Z`} fill={shade(index, false)} />
          <path d={`M${cx - half} ${base} L ${cx} ${base - height} L ${cx + half} ${base}`} fill="none" stroke="#7f7667" strokeLinejoin="round" strokeWidth=".9" />
        </g>
      ))}
      <path d={`M${cx} ${base - 128} V ${base}`} opacity=".35" stroke="#8f8676" strokeWidth=".6" />

      {/* brick terraces */}
      <path d="M56 150 H 264 L 278 157 H 42Z" fill="#b65a3b" />
      <path d="M42 157 H 278 L 296 164 H 24Z" fill="#a14e33" />
      <path d="M36 153.5 H 284 M28 160.5 H 292" opacity=".3" stroke="#6e2f1c" strokeDasharray="5 3" strokeWidth=".8" />
      <rect fill="#c46446" height="36" width="320" y="164" />
      <path d="M0 172 L 118 168 L 104 200 H 0Z M320 172 L 202 168 L 216 200 H 320Z" fill="#7fa86a" />
      <path d="M0 172 L 118 168 L 104 200 M320 172 L 202 168 L 216 200" fill="none" stroke="#a14e33" strokeWidth="2" />

      {/* long reflecting pool leading to the memorial */}
      <path d="M146 166 H 174 L 194 200 H 126Z" fill="#9f4a30" />
      <path d="M148.5 168 H 171.5 L 189 200 H 131Z" fill="url(#soudho-pool)" />
      <g clipPath="url(#soudho-pool-clip)" opacity=".4">
        <path d={`M${cx - 10} 168 L ${cx + 10} 168 L ${cx} 198Z`} fill="#7e7667" />
      </g>
      {/* national flag in front of the memorial */}
      <path d="M151 166 V 58" stroke="#5e5e5e" strokeWidth="1.5" />
      <g transform="translate(151 58)">
        <path d="M0 0 C -7 -3 -16 3 -26 0 L -26 16 C -16 19 -7 13 0 16Z" fill="#006a4e" />
        <circle cx="-12" cy="8" fill="#f42a41" r="4.8" />
      </g>
    </svg>
  )
}

export function ShaplaPondArt() {
  return (
    <svg aria-hidden="true" preserveAspectRatio="xMidYMax slice" viewBox="0 0 320 200">
      <defs>
        <linearGradient id="pond-water" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#2f5f5a" />
          <stop offset="1" stopColor="#1e4440" />
        </linearGradient>
      </defs>
      <rect fill="url(#pond-water)" height="200" width="320" />
      <g fill="none" opacity=".18" stroke="#d8efe8" strokeWidth="1.2">
        <ellipse cx="160" cy="150" rx="120" ry="18" />
        <ellipse cx="160" cy="150" rx="80" ry="12" />
        <path d="M20 60 h 60 M240 40 h 50 M30 110 h 40" />
      </g>
      <LilyPad rx={44} ry={12} rotate={-6} x={70} y={168} />
      <LilyPad rx={38} ry={10} rotate={8} x={258} y={176} />
      <LilyPad rx={28} ry={8} rotate={-4} x={250} y={118} />
      <LilyPad rx={30} ry={8} x={52} y={112} />
      <LilyPad rx={46} ry={11} x={158} y={170} />
      <Shapla pad={false} scale={2.6} x={160} y={160} />
      <Shapla pad={false} scale={1.1} x={250} y={114} />
    </svg>
  )
}

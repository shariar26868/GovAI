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

// জাতীয় স্মৃতিসৌধ, Savar (architect Syed Mainul Hossain), as seen from the main approach.
// Drawn 2026-11-29 from a photo of that view and measured off it:
// - seven pairs of triangular concrete walls; from the front every wall edge stays visible,
//   fanning up from the base towards the tip as a pale lit line over a dark seam, with grey
//   bands between, the outer walls stopping lower;
// - the outline is concave: about 0.2 of the height across at half height, 0.5 at a quarter,
//   1.1 at the base;
// - the front wall is a broad, paler face (0.17 of the height wide at the base) running up into
//   the needle, with a ledge about 0.3 of the way up and a small brick structure at its foot;
// - everything sits in an ochre haze; the tree line reaches about a quarter of the height; the flagpole
//   stands in front, left of centre; a paved court, clipped hedges and red-brick walls in front.
// Back walls are drawn first. Check any change against photos, not memory.
// Repeatable pseudo-random numbers in [0, 1), so the tree line is irregular but never changes.
const noise = (i, seed) => {
  const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453
  return v - Math.floor(v)
}

// An irregular canopy: crowns of uneven width and height, now and then a taller tree.
function treeLine(x0, x1, y, seed, size = 1) {
  let d = `M${x0} ${y + 80} V ${y}`
  let level = 0
  for (let x = x0, i = 0; x < x1; i += 1) {
    const width = (3 + noise(i, seed) * 9) * size
    let rise = (1.2 + noise(i + 50, seed) * 4.5) * size
    if (noise(i + 100, seed) > 0.86) rise *= 1.9
    const next = Math.max(-3, Math.min(3, level + (noise(i + 150, seed) - 0.5) * 2.4))
    d += ` q ${(width / 2).toFixed(1)} ${(-rise * 2).toFixed(1)} ${width.toFixed(1)} ${(next - level).toFixed(1)}`
    level = next
    x += width
  }
  return `${d} V ${y + 80} Z`
}

export function SmritiSoudhoArt() {
  const cx = 160
  const base = 151
  const tall = 128
  const tip = base - tall
  // Seen from the front, every wall edge rises from the base and ends on the next edge in, so
  // each wall shows as a sliver tapering to a point and the outer edges together make the
  // concave outline. Feet are evenly spaced from the front wall (0.085 of the height out) to
  // 0.56; `reach` is the height each edge ends at, fitted to the photo's outline (within about
  // 1% of the height at every level). Fractions of the height throughout.
  const front = 0.085
  const reach = [0.9, 0.72, 0.56, 0.46, 0.35, 0.25, 0.18]
  const feet = [front, ...reach.map((_, index) => front + (index + 1) * ((0.56 - front) / 7))]
  const ends = [[0, 1]]
  const along = (k, h) => feet[k] + (ends[k][0] - feet[k]) * (h / ends[k][1])
  reach.forEach((h, index) => ends.push([along(index, h), h]))
  const pt = (w, h, side) => `${(cx + side * w * tall).toFixed(1)} ${(base - h * tall).toFixed(1)}`
  // Wall k (1-based): from its foot up its edge to where it meets edge k − 1, then down that edge.
  const band = (k, side) => `M${pt(feet[k], 0, side)} L ${pt(ends[k][0], ends[k][1], side)} L ${pt(feet[k - 1], 0, side)}Z`
  const edge = (k, side) => `M${pt(feet[k], 0, side)} L ${pt(ends[k][0], ends[k][1], side)}`
  const ledge = base - 0.3 * tall
  const ledgeHalf = front * tall * 0.7
  return (
    <svg aria-hidden="true" preserveAspectRatio="xMidYMax slice" viewBox="0 0 320 200">
      <defs>
        <linearGradient id="soudho-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#c99d70" />
          <stop offset=".6" stopColor="#d8b386" />
          <stop offset="1" stopColor="#ddbb92" />
        </linearGradient>
        <linearGradient id="soudho-face-l" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8f8e89" />
          <stop offset="1" stopColor="#7a7a76" />
        </linearGradient>
        <linearGradient id="soudho-face-r" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#999893" />
          <stop offset="1" stopColor="#858580" />
        </linearGradient>
        <linearGradient id="soudho-front" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#a4a39d" />
          <stop offset=".5" stopColor="#9b9a95" />
          <stop offset="1" stopColor="#8c8b86" />
        </linearGradient>
        <linearGradient id="soudho-haze" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#d8b386" stopOpacity="0" />
          <stop offset=".55" stopColor="#d8b386" stopOpacity=".08" />
          <stop offset=".78" stopColor="#d8b386" stopOpacity=".22" />
          <stop offset="1" stopColor="#d8b386" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="soudho-court" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#a87d64" />
          <stop offset="1" stopColor="#b98a6a" />
        </linearGradient>
        <filter height="100%" id="soudho-grain" width="100%" x="0" y="0">
          <feTurbulence baseFrequency=".85" numOctaves="2" seed="7" stitchTiles="stitch" type="fractalNoise" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA tableValues="0 .1" type="table" />
          </feComponentTransfer>
        </filter>
      </defs>

      <rect fill="url(#soudho-sky)" height="200" width="320" />
      <g fill="#3f3328">
        <path d="M54 26l3 1.2l3-1.2l-3 .5Z" />
        <path d="M118 46l2.4 1l2.4-1l-2.4.4Z" />
        <path d="M150 58l2 .8l2-.8l-2 .3Z" />
        <path d="M262 96l2.4 1l2.4-1l-2.4.4Z" />
      </g>

      {/* tree line behind: far and hazy, then nearer */}
      <path d={treeLine(-4, 330, 121, 3, 1.1)} fill="#6f7f5c" />
      <path d={treeLine(-4, 330, 126, 1, 1.2)} fill="#4f6845" />
      <path d={treeLine(-4, 330, 132, 5, 1)} fill="#41593b" />
      <path d={treeLine(-4, 330, 139, 9, 0.8)} fill="#384f34" />

      {/* the walls: grey slivers between the edges, each edge a pale lit line over a dark seam */}
      {reach.map((h, index) => (
        <g key={h}>
          <path d={band(index + 1, -1)} fill="url(#soudho-face-l)" />
          <path d={band(index + 1, 1)} fill="url(#soudho-face-r)" />
        </g>
      ))}
      {reach.map((h, index) => (
        <g fill="none" key={h}>
          <path d={edge(index + 1, -1)} opacity=".5" stroke="#5f5f5b" strokeWidth="2.2" />
          <path d={edge(index + 1, 1)} opacity=".45" stroke="#5f5f5b" strokeWidth="2.2" />
          <path d={edge(index + 1, -1)} stroke="#c2c0b9" strokeWidth=".9" />
          <path d={edge(index + 1, 1)} stroke="#b4b2ab" strokeWidth=".9" />
        </g>
      ))}

      {/* the front wall: a broad, paler face running up into the needle */}
      <path d={`M${pt(front, 0, -1)} L ${cx} ${tip} L ${pt(front, 0, 1)}Z`} fill="url(#soudho-front)" />
      <path d={`M${pt(front, 0, -1)} L ${cx} ${tip} L ${pt(front, 0, 1)}`} fill="none" stroke="#cfcec8" strokeLinejoin="round" strokeWidth=".9" />
      <path d={`M${cx} ${tip + 4} V ${base}`} opacity=".12" stroke="#3d3d3a" strokeWidth=".6" />
      <rect fill="#6f6f6b" height="1.8" width={ledgeHalf * 1.6} x={cx - ledgeHalf * 0.8} y={ledge} />
      <rect fill="#cfcec8" height=".7" width={ledgeHalf * 1.6} x={cx - ledgeHalf * 0.8} y={ledge - 0.7} />
      <path d={`M${cx - 9} ${base} V ${base - 4} L ${cx} ${base - 8} L ${cx + 9} ${base - 4} V ${base}Z`} fill="#7c3d2b" />

      {/* atmospheric haze over the lower monument and the trees */}
      <rect fill="url(#soudho-haze)" height="200" width="320" />

      {/* plinth, stone kerb, court */}
      <rect fill="#7e3c2a" height="3.5" width={0.56 * tall * 2 + 8} x={cx - 0.56 * tall - 4} y={base - 0.5} />
      <rect fill="#9d9a92" height="2" width="230" x="45" y={base + 3} />
      <rect fill="url(#soudho-court)" height="44" width="320" y={base + 5} />
      <g fill="#3e5a3a">
        {[6, 16, 26, 36, 46, 56, 66].map((x) => <ellipse cx={x} cy="161" key={x} rx="5.6" ry="3.6" />)}
        {[256, 266, 276].map((x) => <ellipse cx={x} cy="160.5" key={x} rx="5.6" ry="3.6" />)}
      </g>
      <g>
        <rect fill="#4f5c69" height="3" width="96" x="0" y="168" />
        <path d="M0 169.5H96" stroke="#c7ccd0" strokeDasharray="1.4 1.4" strokeWidth="1.4" />
        <rect fill="#4f5c69" height="2.4" width="66" x="118" y="165" />
        <path d="M118 166.2H184" stroke="#c7ccd0" strokeDasharray="1.2 1.2" strokeWidth="1.2" />
      </g>

      {/* walkway between the walls */}
      <path d="M104 200 L 148 166 H 172 L 210 200Z" fill="#bf916f" />
      <g opacity=".22" stroke="#6b3a24" strokeWidth=".5">
        <path d="M150 166 L 128 200 M160 166 V 200 M170 166 L 192 200 M140 176 H 182 M131 186 H 193 M120 195 H 201" />
      </g>

      {/* red-brick walls: front-facing on the left, angled then front-facing on the right */}
      <rect fill="#8c3f2a" height="24" width="56" x="0" y="176" />
      <rect fill="#97462f" height="26" width="44" x="56" y="174" />
      <rect fill="#a95a3f" height="2.2" width="100" x="0" y="172.5" />
      <path d="M100 174 L 106 170 V 196 L 100 200Z" fill="#7d3a26" />
      <path d="M208 166 L 222 174 V 200 L 208 188Z" fill="#8c3f2a" />
      <path d="M208 166 L 222 174" stroke="#bf6d4f" strokeWidth="2" />
      <rect fill="#8c3f2a" height="20" width="98" x="222" y="180" />
      <rect fill="#a95a3f" height="2.2" width="98" x="222" y="178.5" />
      <g opacity=".28" stroke="#4e2414" strokeWidth=".5">
        <path d="M0 181H100M0 186H100M0 191H100M0 196H100M224 184H320M224 189H320M224 194H320" />
        <path d="M14 175V200M28 175V200M42 175V200M70 175V200M86 175V200M240 181V200M262 181V200M284 181V200M306 181V200" />
      </g>
      <path d="M232 178 V 156" stroke="#2f4a3a" strokeWidth="1.3" />
      <rect fill="#2f4a3a" height="3" rx=".8" width="3.4" x="230.3" y="153.5" />

      {/* flagpole in front, left of centre, the flag hanging in still air */}
      <path d={`M127 166 V ${base - tall * 0.42}`} stroke="#4a4a48" strokeWidth="1" />
      <circle cx="127" cy={base - tall * 0.42 - 0.6} fill="#4a4a48" r=".9" />
      <path d={`M126.6 ${base - tall * 0.42 + 1} q -2.4 2 -1.6 6 q .8 4 -.8 8 l 2.4 .4 Z`} fill="#006a4e" />
      <circle cx="125.4" cy={base - tall * 0.42 + 8} fill="#f42a41" r="1.3" />

      {/* trees at the right edge: a palm and a broad tree */}
      <path d="M296 176 C 296 160 300 146 304 130" fill="none" stroke="#4a3b2c" strokeWidth="2" />
      <g fill="none" stroke="#3a5a3a" strokeLinecap="round" strokeWidth="2.2">
        <path d="M304 130 q -10 -2 -16 6 M304 130 q -6 -8 -14 -8 M304 130 q 4 -9 12 -10 M304 130 q 10 -2 16 6 M304 130 q 2 8 -2 14" />
      </g>
      <path d="M314 176 V 110" stroke="#4a3b2c" strokeWidth="2.4" />
      <g fill="#3a5636">
        <ellipse cx="316" cy="112" rx="12" ry="14" />
        <ellipse cx="306" cy="122" rx="9" ry="10" />
        <ellipse cx="322" cy="128" rx="10" ry="12" />
      </g>
      <g fill="#476746">
        <ellipse cx="312" cy="106" rx="6" ry="7" />
        <ellipse cx="304" cy="118" rx="4.5" ry="5" />
      </g>

      {/* photographic grain */}
      <rect filter="url(#soudho-grain)" height="200" width="320" />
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

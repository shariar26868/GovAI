// The paddy land of the hero scene (HeroScene.jsx): plots in perspective divided by aal
// (earthen bunds), farmers at work — transplanting seedlings in a flooded plot, ploughing with
// a pair of bullocks, carrying paddy on a bhar along a bund — and egrets that walk, stop, peck
// and turn round. Styles and keyframes are in HeroScene.css, except the egrets' timeline, which
// is generated here (buildEgretCss) so their steps, head pumps and pecks stay in sync.
//
// Every animated piece is an inner <g> inside a positioned outer <g>: a CSS animation's
// transform replaces the element's own transform attribute. Pieces that flip when they turn
// are drawn facing right around x = 0, and rotate about their local origin.

const VP_X = 600 // vanishing point of the bunds
const VP_Y = 150
const FIELD_TOP = 262
const FIELD_BOTTOM = 340
const ROWS = [262, 268, 277, 291, 312, 340] // horizontal bunds, wider apart near the viewer
const COLS = [-300, 60, 300, 520, 700, 900, 1140, 1500] // where each long bund meets the top edge

const atY = (topX, y) => VP_X + ((topX - VP_X) * (y - VP_Y)) / (FIELD_TOP - VP_Y)
const depthAt = (y) => (y - FIELD_TOP) / (FIELD_BOTTOM - FIELD_TOP) // 0 far … 1 near
const rand = (n) => {
  const v = Math.sin(n * 12.9898) * 43758.5453
  return v - Math.floor(v)
}
const f1 = (n) => n.toFixed(1)

// Aman season: green and ripening paddy, one plot being ploughed, two flooded for transplanting.
const PLOTS = [
  ['deep', 'gold', 'young', 'deep', 'young', 'gold', 'deep'],
  ['young', 'deep', 'gold', 'young', 'deep', 'young', 'gold'],
  ['gold', 'young', 'deep', 'gold', 'young', 'deep', 'young'],
  ['deep', 'gold', 'young', 'ploughed', 'young', 'deep', 'gold'],
  ['young', 'planted', 'water', 'deep', 'young', 'gold', 'deep'],
]
const PLOT_FILL = {
  deep: '#8ab75c',
  young: '#a9cd72',
  gold: '#d9c86e',
  ploughed: '#a98b5d',
  planted: '#c6dbd1',
  water: '#cddfd8',
}
const TUFT = { deep: '#6e9a45', young: '#86b254', gold: '#b9a34a' }
const PLANTED_UNTIL = { planted: 300, water: 382 } // top-edge x up to which seedlings stand

function cellPoints(row, col) {
  const top = ROWS[row]
  const bottom = ROWS[row + 1]
  return [
    [atY(COLS[col], top), top],
    [atY(COLS[col + 1], top), top],
    [atY(COLS[col + 1], bottom), bottom],
    [atY(COLS[col], bottom), bottom],
  ].map(([x, y]) => `${f1(x)},${y}`).join(' ')
}

// Paddy tufts in rows across a plot: small three-blade strokes, taller and wider apart nearby.
function tuftPath(row, col) {
  const top = ROWS[row]
  const bottom = ROWS[row + 1]
  const lines = row === 4 ? [0.22, 0.47, 0.72, 0.97] : row === 3 ? [0.3, 0.64, 0.97] : [0.5, 0.97]
  let d = ''
  lines.forEach((share, line) => {
    const y = top + (bottom - top) * share
    const depth = depthAt(y)
    const height = 1.2 + depth * 6
    const gap = 3 + depth * 7
    const from = Math.max(-10, atY(COLS[col], y) + 2)
    const to = Math.min(1210, atY(COLS[col + 1], y) - 2)
    for (let x = from + rand(row * 31 + col * 7 + line) * gap; x < to; x += gap * (0.8 + rand(x) * 0.4)) {
      const h = height * (0.8 + rand(x + y) * 0.4)
      d += `M${f1(x)} ${f1(y)}l${f1(-h * 0.28)} ${f1(-h * 0.9)}M${f1(x)} ${f1(y)}l0 ${f1(-h)}M${f1(x)} ${f1(y)}l${f1(h * 0.28)} ${f1(-h * 0.9)}`
    }
  })
  return d
}

// Freshly transplanted seedlings: straight lines running toward the vanishing point.
function seedlingPath(row, col, untilX) {
  const top = ROWS[row] + 2
  const bottom = ROWS[row + 1] - 1
  let d = ''
  for (let topX = COLS[col] + 5; topX < untilX; topX += 8) {
    for (let y = top; y < bottom; y += 2 + depthAt(y) * 4) {
      const x = atY(topX, y)
      if (x < -10 || x > 1210) continue
      const h = 1 + depthAt(y) * 4
      d += `M${f1(x)} ${f1(y)}l${f1(-h * 0.3)} ${f1(-h)}M${f1(x)} ${f1(y)}l${f1(h * 0.3)} ${f1(-h)}`
    }
  }
  return d
}

function furrowPath(row, col) {
  let d = ''
  for (let y = ROWS[row] + 2; y < ROWS[row + 1]; y += 2.6) {
    d += `M${f1(atY(COLS[col], y) + 3)} ${f1(y)}H${f1(atY(COLS[col + 1], y) - 3)}`
  }
  return d
}

export function PaddyField() {
  const cells = PLOTS.flatMap((cols, row) => cols.map((kind, col) => ({ kind, row, col })))
  return (
    <g>
      <defs>
        <linearGradient id="scene-wind-grad" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fffbe6" stopOpacity=".32" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="scene-field-clip"><rect height={FIELD_BOTTOM - FIELD_TOP} width="1200" y={FIELD_TOP} /></clipPath>
      </defs>

      {cells.map(({ kind, row, col }) => (
        <polygon fill={PLOT_FILL[kind]} key={`p${row}-${col}`} points={cellPoints(row, col)} />
      ))}

      {/* water: sky light on the flooded plots, furrows in the ploughed one */}
      {cells.filter(({ kind }) => kind === 'water' || kind === 'planted').map(({ row, col }) => (
        <g fill="none" key={`w${row}-${col}`} opacity=".7" stroke="#ffffff" strokeLinecap="round" strokeWidth="1.2">
          <path d={`M${f1(atY(COLS[col], 318) + 30)} 318 h 40 M${f1(atY(COLS[col], 327) + 120)} 327 h 56 M${f1(atY(COLS[col], 335) + 60)} 335 h 70`} />
        </g>
      ))}
      {cells.filter(({ kind }) => kind === 'ploughed').map(({ row, col }) => (
        <path d={furrowPath(row, col)} fill="none" key={`f${row}-${col}`} stroke="#8a6c44" strokeWidth=".9" />
      ))}

      {cells.filter(({ kind, row }) => TUFT[kind] && row >= 2).map(({ kind, row, col }) => (
        <path
          className={row >= 3 ? 'scene-paddy' : undefined}
          d={tuftPath(row, col)}
          fill="none"
          key={`t${row}-${col}`}
          stroke={TUFT[kind]}
          strokeLinecap="round"
          strokeWidth={row === 4 ? 1.1 : 0.8}
          style={row >= 3 ? { animationDelay: `${-((col * 0.7) % 5)}s` } : undefined}
        />
      ))}
      {cells.filter(({ kind }) => PLANTED_UNTIL[kind]).map(({ kind, row, col }) => (
        <path d={seedlingPath(row, col, PLANTED_UNTIL[kind])} fill="none" key={`s${row}-${col}`} stroke="#5f9a3c" strokeLinecap="round" strokeWidth=".9" />
      ))}

      {/* aal: the long bunds run to the vanishing point, the cross bunds widen toward us */}
      {COLS.slice(1, -1).map((topX) => {
        const bottomX = atY(topX, FIELD_BOTTOM)
        return (
          <polygon
            fill="#cbb689"
            key={`b${topX}`}
            points={`${f1(atY(topX, FIELD_TOP) - 0.3)},${FIELD_TOP} ${f1(atY(topX, FIELD_TOP) + 0.3)},${FIELD_TOP} ${f1(bottomX + 2.4)},${FIELD_BOTTOM} ${f1(bottomX - 2.4)},${FIELD_BOTTOM}`}
          />
        )
      })}
      {ROWS.slice(1, -1).map((y) => {
        const width = 0.7 + (y - FIELD_TOP) * 0.07
        return (
          <g key={`r${y}`}>
            <path d={`M-10 ${y} H1210`} stroke="#cbb689" strokeWidth={width} />
            <path d={`M-10 ${f1(y - width * 0.35)} H1210`} stroke="#e2d3a8" strokeWidth={width * 0.35} />
          </g>
        )
      })}
      <path d={`M-10 ${FIELD_BOTTOM - 1} H1210`} stroke="#b7a272" strokeWidth="2" />

      {/* a breeze running over the paddy */}
      <g clipPath="url(#scene-field-clip)">
        <rect className="scene-wind" fill="url(#scene-wind-grad)" height={FIELD_BOTTOM - FIELD_TOP} width="280" x="-300" y={FIELD_TOP} />
      </g>
    </g>
  )
}

const SKIN = '#8a5a3a'

function Leg({ d, phase, color = SKIN, width = 2.2 }) {
  return (
    <g className={`scene-step scene-step-${phase}`}>
      <path d={d} fill="none" stroke={color} strokeLinecap="round" strokeWidth={width} />
    </g>
  )
}

// A farmer bent over in the flooded plot, planting seedlings from the bundle in the other hand.
// Hips stay put; the upper body dips to the water and rises (scene-plant), and the water rings
// where the hand goes in (scene-splash, on the same 3.2 s beat).
export function Transplanter({ x, y, scale = 1, cloth = '#335c8a', top = '#ece5d2', woman = false, delay = 0 }) {
  const beat = { animationDelay: `${-delay}s` }
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="0" fill="none" opacity=".6" rx="8" ry="1.6" stroke="#ffffff" strokeWidth=".8" />
      <path d="M-3 0 L -3.4 -8 M3 0 L 2.6 -8" stroke={SKIN} strokeLinecap="round" strokeWidth="2.4" />
      {woman
        ? <path d="M-5.6 -4 L 5.6 -4 L 5.4 -16 L -4.8 -17 Z" fill={cloth} />
        : <path d="M-5 -7 L 5 -7 L 5.4 -16 L -4.6 -17 Z" fill={cloth} />}
      {woman && <path d="M-5.6 -5 H 5.6" stroke="#f2c94c" strokeWidth="1.1" />}
      <g transform="translate(0 -15)">
        <g className="scene-plant" style={beat}>
          <path d="M11 -5 L 9 3" stroke={SKIN} strokeLinecap="round" strokeWidth="2" />
          <path d="M8.5 3 l -2.5 -5 M8.5 3 l -0.6 -5.4 M8.5 3 l 1.6 -5" stroke="#6aa846" strokeLinecap="round" strokeWidth="1.1" />
          <path d="M-4 0 C -1 -8 7 -10 15 -8 L 15 -3 C 8 -4 2 -1 -1 3 Z" fill={woman ? cloth : top} />
          <circle cx="18.5" cy="-5" fill={SKIN} r="3.2" />
          {woman ? (
            <>
              <path d="M15 -5.5 C 14.6 -10.6 22 -11 22.6 -5.4 C 21 -3.6 16.4 -3.4 15 -5.5Z" fill={cloth} />
              <path d="M15.4 -6 C 10 -6.5 6 -6 2 -3" fill="none" stroke={cloth} strokeLinecap="round" strokeWidth="2.2" />
            </>
          ) : (
            <g transform="rotate(28 18.5 -6)">
              <ellipse cx="18.5" cy="-8.4" fill="#caa762" rx="8.6" ry="2.4" />
              <path d="M14.5 -8.8 Q 18.5 -14.2 22.5 -8.8 Z" fill="#b48f4a" />
            </g>
          )}
          <path d="M13 -5 L 15.5 3 L 18 13" fill="none" stroke={SKIN} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" />
          <path d="M18 13 l -1 -4 M18 13 l .6 -4.4 M18 13 l 1.8 -3.6" stroke="#5f9a3c" strokeLinecap="round" strokeWidth=".9" />
        </g>
      </g>
      <ellipse className="scene-splash" cx="19" cy="-0.4" fill="none" rx="3.4" ry="1" stroke="#ffffff" strokeWidth=".9" style={beat} />
    </g>
  )
}

function Bullock({ x, y = 0, color, shade }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Leg color={shade} d="M-8 -6 L -8.4 0" phase="a" width="1.8" />
      <Leg color={shade} d="M-6 -6 L -5.6 0" phase="b" width="1.8" />
      <Leg color={shade} d="M6 -6 L 5.6 0" phase="b" width="1.8" />
      <Leg color={shade} d="M8 -6 L 8.4 0" phase="a" width="1.8" />
      <path d="M-11 -10 C -13 -7 -12.5 -4 -13 -2" fill="none" stroke={shade} strokeLinecap="round" strokeWidth="1" />
      <path d="M-11 -9 C -11 -15 7 -16 10 -11 C 11 -6 -9 -4 -11 -9Z" fill={color} />
      <path d="M3 -14.2 C 4 -18 8 -17 8.5 -13.5Z" fill={color} />
      <path d="M-9 -7 C -3 -5 4 -5 9 -8" fill="none" stroke={shade} strokeWidth=".8" />
      <path d="M9 -13 C 12 -14 15 -12 16 -9 L 15 -7.5 C 13 -8 11 -9 9.5 -9.5Z" fill={color} />
      <path d="M11 -13.5 C 10.5 -16 12 -17 13 -17.5 M12.5 -13 C 13.5 -15 15 -15.5 15.5 -16" fill="none" stroke="#efe6d0" strokeLinecap="round" strokeWidth="1" />
    </g>
  )
}

// হালচাষ: a farmer behind a wooden plough drawn by two bullocks under one yoke, walking the
// length of the plot and turning round at each end (scene-plough).
export function PloughTeam({ x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="scene-plough">
        <ellipse cx="0" cy="0.6" fill="#5b4630" opacity=".12" rx="32" ry="2" />
        <g transform="translate(-7 0)">
          <Bullock color="#9b7653" shade="#6f5137" x={21} y={-2.4} />
          <Bullock color="#ece6d8" shade="#b8ae98" x={19} />
          <path d="M28.5 -18 L 30 -9" stroke="#6b4a2c" strokeLinecap="round" strokeWidth="1.8" />
          <path d="M29 -13 L 0 -2" stroke="#6b4a2c" strokeWidth="1.4" />
          <path d="M0 -2 L -5 0.6 L 1.4 0.6Z" fill="#4d3a28" />
          <path d="M0 -2 L -7 -14" stroke="#6b4a2c" strokeLinecap="round" strokeWidth="1.4" />
          {/* the ploughman: lungi, bare back, gamchha round the head, a switch in one hand */}
          <Leg d="M-14 -11 L -15 0" phase="a" />
          <Leg d="M-12.5 -11 L -11.5 0" phase="b" />
          <path d="M-17.5 -10.5 L -9.8 -10.5 L -10.3 -19 L -17 -19Z" fill="#2f5f8f" />
          <path d="M-17.2 -15 H -10.2 M-17.4 -12.5 H -10" stroke="#6d95bf" strokeWidth=".7" />
          <path d="M-17 -19 C -17.4 -25 -12.6 -28.4 -10 -26.4 L -10.2 -19Z" fill={SKIN} />
          <circle cx="-11.2" cy="-29.6" fill={SKIN} r="3" />
          <path d="M-14.2 -30.6 C -12.4 -33.6 -9.2 -33.2 -8.4 -30.4" fill="none" stroke="#c8473d" strokeWidth="2.2" />
          <path d="M-14 -30.2 l -2.4 2.2" stroke="#c8473d" strokeLinecap="round" strokeWidth="1.4" />
          <path d="M-11 -24 L -8.6 -18.4 L -7 -14" fill="none" stroke={SKIN} strokeLinecap="round" strokeWidth="1.8" />
          <g transform="translate(-12 -24)">
            <g className="scene-stick">
              <path d="M0 0 L -4 4" stroke={SKIN} strokeLinecap="round" strokeWidth="1.7" />
              <path d="M-4 4 L 6 -12" stroke="#7a5a36" strokeLinecap="round" strokeWidth=".9" />
            </g>
          </g>
        </g>
      </g>
    </g>
  )
}

// A farmer carrying sheaves of paddy on a bhar (bamboo shoulder pole) along a bund; the pole
// springs with each step (scene-bhar). Walks the bund and back (scene-walker, --walk-d).
export function BharCarrier({ x, y, scale = 1, distance = 1500 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="scene-walker" style={{ '--walk-d': `${distance}px` }}>
        <Leg d="M-1 -12 L -2 0" phase="a" />
        <Leg d="M1 -12 L 2 0" phase="b" />
        <path d="M-3.6 -11.5 L 3.6 -11.5 L 3.1 -19 L -3.1 -19Z" fill="#7a3b3b" />
        <path d="M-3.2 -19 L 3.2 -19 L 2.6 -27 L -2.6 -27Z" fill="#e8e2d0" />
        <circle cx="0.6" cy="-30" fill={SKIN} r="2.8" />
        <ellipse cx="0.6" cy="-32.2" fill="#caa762" rx="6" ry="1.7" />
        <path d="M-2.2 -32.4 Q 0.6 -36 3.4 -32.4Z" fill="#b48f4a" />
        <g className="scene-bhar">
          <path d="M-17 -26.4 L 17 -27.6" stroke="#a88a52" strokeLinecap="round" strokeWidth="1.4" />
          <path d="M-14.5 -26.5 L -14.5 -17 M14.5 -27.5 L 14.5 -17" stroke="#8a7346" strokeWidth=".6" />
          <path d="M-19 -17.5 H -10 L -11 -9 H -18Z M10 -17.5 H 19 L 18 -9 H 11Z" fill="#d8b54e" />
          <path d="M-18 -17.5 l -1.2 -4 M-14.5 -17.5 l 0 -5 M-11 -17.5 l 1.2 -4 M11 -17.5 l -1.2 -4 M14.5 -17.5 l 0 -5 M18 -17.5 l 1.2 -4" stroke="#c49d36" strokeLinecap="round" strokeWidth=".9" />
        </g>
        <path d="M1.8 -25 L 5 -27.6" stroke={SKIN} strokeLinecap="round" strokeWidth="1.6" />
      </g>
    </g>
  )
}

// বক: walks, stops to peck (body tips forward, neck strikes down), walks on, turns round.
// One timeline for all egrets; each has its own distance, length and offset.
export function Egret({ x, y, scale = 1, distance = 40, duration = 18, delay = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="scene-egret" style={{ '--egret-d': `${distance}px`, '--egret-dur': `${duration}s`, '--egret-delay': `${-delay}s` }}>
        <ellipse cx="0" cy="0.6" fill="#2e3a2a" opacity=".1" rx="8" ry="1.3" />
        <g transform="translate(-1.5 -10)"><g className="scene-egret-leg-a"><path d="M0 0 L 0 10" stroke="#3e3e32" strokeLinecap="round" strokeWidth="1.1" /></g></g>
        <g transform="translate(1.5 -10)"><g className="scene-egret-leg-b"><path d="M0 0 L 0 10" stroke="#3e3e32" strokeLinecap="round" strokeWidth="1.1" /></g></g>
        <g transform="translate(0 -10)">
          <g className="scene-egret-tilt">
            <path d="M-12 -1 C -10 -9 2 -11 8 -5 C 6 1 -4 2 -12 -1Z" fill="#fbfbf6" stroke="#d6d6c8" strokeWidth=".6" />
            <path d="M-12 -1 C -8 -3 -2 -3 3 -2" fill="none" stroke="#e4e4d8" strokeWidth=".8" />
            <g transform="translate(6 -6)">
              <g className="scene-egret-neck">
                <path d="M0 0 C 3 -5 -1 -9 2 -13" fill="none" stroke="#fbfbf6" strokeLinecap="round" strokeWidth="2.6" />
                <ellipse cx="2.6" cy="-13.6" fill="#fbfbf6" rx="2.4" ry="1.9" />
                <path d="M4.5 -13.8 L 11 -13" stroke="#e3b23c" strokeLinecap="round" strokeWidth="1.3" />
                <circle cx="3.1" cy="-14.2" fill="#2b2b2b" r=".45" />
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  )
}

// The egret timeline, in percent of one cycle: [kind, from, to, …]. Walk: x0 → x1 (shares of
// --egret-d) facing dir. Peck: stand at x and strike the ground n times. Turn: flip in place.
const EGRET_TIMELINE = [
  { kind: 'walk', from: 0, to: 22, x0: 0, x1: 0.65, dir: 1 },
  { kind: 'peck', from: 22, to: 38, x: 0.65, dir: 1, pecks: 2 },
  { kind: 'walk', from: 38, to: 47, x0: 0.65, x1: 1, dir: 1 },
  { kind: 'turn', from: 47, to: 50, x: 1, dir0: 1, dir1: -1 },
  { kind: 'walk', from: 50, to: 70, x0: 1, x1: 0.35, dir: -1 },
  { kind: 'peck', from: 70, to: 86, x: 0.35, dir: -1, pecks: 1 },
  { kind: 'walk', from: 86, to: 97, x0: 0.35, x1: 0, dir: -1 },
  { kind: 'turn', from: 97, to: 100, x: 0, dir0: -1, dir1: 1 },
]
const EGRET_SECONDS = 18 // the typical cycle, for the number of steps
const EGRET_STEP = 0.42 // seconds per step

function buildEgretCss() {
  const tracks = { walk: new Map(), legA: new Map(), legB: new Map(), neck: new Map(), tilt: new Map() }
  const at = (track, pct, value) => tracks[track].set(Number(pct.toFixed(2)), value)
  const rest = (pct, ...names) => names.forEach((name) => at(name, pct, 'rotate(0deg)'))
  const place = (x, dir) => `translateX(calc(var(--egret-d) * ${x})) scaleX(${dir})`

  for (const part of EGRET_TIMELINE) {
    const span = part.to - part.from
    if (part.kind === 'walk') {
      at('walk', part.from, place(part.x0, part.dir))
      at('walk', part.to, place(part.x1, part.dir))
      rest(part.from, 'tilt')
      rest(part.to, 'tilt')
      const steps = Math.max(2, Math.round(((span / 100) * EGRET_SECONDS) / EGRET_STEP))
      for (let k = 0; k <= steps; k += 1) {
        const pct = part.from + (span * k) / steps
        const swing = k === 0 || k === steps ? 0 : k % 2 ? 18 : -18
        at('legA', pct, `rotate(${swing}deg)`)
        at('legB', pct, `rotate(${-swing}deg)`)
        // The head pumps: back as the foot lands, forward mid-stride.
        at('neck', pct, `rotate(${k === 0 || k === steps ? 0 : -6}deg)`)
        if (k < steps) at('neck', pct + span / steps / 2, 'rotate(12deg)')
      }
    } else if (part.kind === 'peck') {
      at('walk', part.from, place(part.x, part.dir))
      at('walk', part.to, place(part.x, part.dir))
      rest(part.from, 'legA', 'legB', 'neck', 'tilt')
      rest(part.to, 'legA', 'legB', 'neck', 'tilt')
      const slot = span / (part.pecks * 2 + 1)
      for (let i = 0; i < part.pecks; i += 1) {
        const down = part.from + slot * (2 * i + 1)
        rest(down - slot * 0.2, 'neck', 'tilt') // still, then a quick strike
        at('neck', down, 'rotate(95deg)')
        at('tilt', down, 'rotate(24deg)')
        at('neck', down + slot * 0.5, 'rotate(95deg)')
        at('tilt', down + slot * 0.5, 'rotate(24deg)')
        rest(down + slot, 'neck', 'tilt')
      }
    } else {
      at('walk', part.from, place(part.x, part.dir0))
      at('walk', part.to, place(part.x, part.dir1))
      rest(part.from, 'legA', 'legB', 'neck', 'tilt')
      rest(part.to, 'legA', 'legB', 'neck', 'tilt')
    }
  }

  const keyframes = (name, track) => `@keyframes ${name}{${[...track.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([pct, value]) => `${pct}%{transform:${value}}`)
    .join('')}}`
  const timing = 'var(--egret-dur) linear var(--egret-delay) infinite'
  return [
    keyframes('lp-egret-walk', tracks.walk),
    keyframes('lp-egret-leg-a', tracks.legA),
    keyframes('lp-egret-leg-b', tracks.legB),
    keyframes('lp-egret-neck', tracks.neck),
    keyframes('lp-egret-tilt', tracks.tilt),
    `.scene-egret{animation:lp-egret-walk ${timing}}`,
    `.scene-egret-leg-a{animation:lp-egret-leg-a ${timing}}`,
    `.scene-egret-leg-b{animation:lp-egret-leg-b ${timing}}`,
    `.scene-egret-neck{animation:lp-egret-neck ${timing}}`,
    `.scene-egret-tilt{animation:lp-egret-tilt ${timing}}`,
  ].join('\n')
}

const EGRET_CSS = buildEgretCss()

// Rendered once inside the scene's <svg>.
export function EgretStyles() {
  return <style>{EGRET_CSS}</style>
}

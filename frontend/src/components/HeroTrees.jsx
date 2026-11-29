// Trees of a Bangladeshi village for the hero scene (HeroScene.jsx): a leaning coconut palm
// (নারকেল), a slim betel-nut palm (সুপারি) behind the huts, a date palm (খেজুর) with its sap
// pot, and mango trees (আম). Kept few and spaced out (client request, 2026-11-29).
// Every tree is different. Leaflets and the crowns' outlines are placed with a seeded random
// generator, so the drawing is irregular, as in nature, yet the same on every render. Paths
// are built once, when the module loads.
// Each tree is drawn with its base at (0, 0); the caller positions it. The palms sway; the
// broad trees don't. Swaying parts are an inner <g className="scene-sway"> (a CSS
// animation's transform replaces the transform attribute, so a positioned <g> must not animate).

function seeded(seed) {
  let value = seed >>> 0
  return () => {
    value = (value + 0x6d2b79f5) >>> 0
    let t = value
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n) => n.toFixed(1)
const DEG = Math.PI / 180

function quad(p0, p1, p2, t) {
  const u = 1 - t
  return [
    u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
  ]
}

function quadTangent(p0, p1, p2, t) {
  const x = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0])
  const y = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1])
  const length = Math.hypot(x, y) || 1
  return [x / length, y / length]
}

// A feather frond (pinnate leaf): an arching midrib with leaflets on both sides.
// `angle` is the direction it leaves the crown (0 = right, -90 = up), `droop` how far the tip
// falls, `gravity` how much the leaflets hang (coconut: a lot; date palm: stiff).
function featherFrond({ angle, length, droop, leaflet, gravity, spread = 0.75, random, from = 0.1 }) {
  const dx = Math.cos(angle * DEG)
  const dy = Math.sin(angle * DEG)
  const p0 = [0, 0]
  const p1 = [dx * length * 0.5, dy * length * 0.5 - length * 0.18]
  const p2 = [dx * length, dy * length + droop]
  const parts = []
  for (let t = from; t <= 0.97; t += 0.055) {
    const [bx, by] = quad(p0, p1, p2, t)
    const [tx, ty] = quadTangent(p0, p1, p2, t)
    for (const side of [-1, 1]) {
      let ux = tx * 0.55 - ty * side * spread
      let uy = ty * 0.55 + tx * side * spread + gravity
      const norm = Math.hypot(ux, uy) || 1
      ux /= norm
      uy /= norm
      const size = leaflet * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.15))) * (0.8 + random() * 0.4)
      const ex = ux * size
      const ey = uy * size
      parts.push(`M${f(bx)} ${f(by)} q ${f(ex * 0.5)} ${f(ey * 0.5 + size * gravity * 0.3)} ${f(ex)} ${f(ey)}`)
    }
  }
  return {
    rib: `M0 0 Q ${f(p1[0])} ${f(p1[1])} ${f(p2[0])} ${f(p2[1])}`,
    leaflets: parts.join(' '),
  }
}

// A tapered, gently curved trunk from (0, 0) up to (lean, -height).
function trunkPath(height, lean, base, top, bow = 0.3) {
  const cx = lean * bow
  return `M${-base} 0 Q ${f(cx - (base + top) / 2)} ${f(-height * 0.55)} ${f(lean - top)} ${f(-height)} L ${f(lean + top)} ${f(-height)} Q ${f(cx + (base + top) / 2)} ${f(-height * 0.55)} ${base} 0 Z`
}

/* ---------- নারকেল: coconut palm ---------- */

function buildCoconut({ height, lean, seed }) {
  const random = seeded(seed)
  const crown = [lean, -height]
  // Long fronds arching out and down; only the youngest stand up.
  const angles = [-178, -156, -134, -112, -86, -62, -38, -16, 6, 28, 206]
  const fronds = angles.map((angle, index) => {
    const upright = angle > -120 && angle < -60
    const length = (upright ? 30 : 46) + random() * 12
    const level = Math.abs(Math.cos(angle * DEG))
    return {
      back: index % 2 === 1,
      ...featherFrond({
        angle: angle + (random() - 0.5) * 10,
        length,
        droop: length * (0.22 + level * 0.62),
        leaflet: 14,
        gravity: 0.55,
        random,
      }),
    }
  })
  const rings = Array.from({ length: Math.floor(height / 7) }, (_, index) => {
    const t = (index + 1) / (height / 7 + 1)
    const [x, y] = quad([0, 0], [lean * 0.3, -height * 0.55], crown, t)
    return `M${f(x - 2.8)} ${f(y)} q 2.8 1.4 5.6 0`
  }).join(' ')
  // An old frond, dried brown, hanging down against the trunk.
  const dry = featherFrond({ angle: 96, length: 28, droop: 2, leaflet: 9, gravity: 0.9, spread: 0.5, random })
  return { crown, dry, fronds, rings, trunk: trunkPath(height, lean, 3.4, 2.2) }
}

function CoconutPalm({ shape }) {
  const { crown, dry, fronds, rings, trunk } = shape
  return (
    <g className="scene-sway">
      <path d={trunk} fill="#7d6a52" />
      <path d={rings} fill="none" opacity=".35" stroke="#4b3d2e" strokeWidth=".9" />
      <g transform={`translate(${f(crown[0])} ${f(crown[1])})`}>
        <path d={dry.leaflets} fill="none" stroke="#a7875a" strokeLinecap="round" strokeWidth="1.2" />
        <path d={dry.rib} fill="none" stroke="#8d7048" strokeWidth="1.3" />
        {fronds.filter((frond) => frond.back).map((frond) => (
          <g key={frond.rib}>
            <path d={frond.leaflets} fill="none" stroke="#3d6b3c" strokeLinecap="round" strokeWidth="1.5" />
            <path d={frond.rib} fill="none" stroke="#56743c" strokeWidth="1.3" />
          </g>
        ))}
        <g fill="#6f7b38" stroke="#4f5a26" strokeWidth=".6">
          <circle cx="-3" cy="4" r="3.4" /><circle cx="3.2" cy="4.6" r="3.4" /><circle cx="0" cy="7.6" r="3.2" />
        </g>
        {fronds.filter((frond) => !frond.back).map((frond) => (
          <g key={frond.rib}>
            <path d={frond.leaflets} fill="none" stroke="#5a9248" strokeLinecap="round" strokeWidth="1.5" />
            <path d={frond.rib} fill="none" stroke="#6d8a43" strokeWidth="1.4" />
          </g>
        ))}
      </g>
    </g>
  )
}

/* ---------- সুপারি: betel-nut (areca) palm ---------- */

function buildAreca({ height, lean, seed }) {
  const random = seeded(seed)
  const crown = [lean, -height]
  const fronds = [-160, -128, -96, -64, -30, 6].map((angle) =>
    featherFrond({ angle: angle + (random() - 0.5) * 12, length: 19 + random() * 6, droop: 7, leaflet: 8, gravity: 0.4, random }),
  )
  const rings = Array.from({ length: Math.floor(height / 6) }, (_, index) => {
    const t = (index + 1) / (height / 6 + 1)
    if (t > 0.86) return ''
    const [x, y] = quad([0, 0], [lean * 0.3, -height * 0.55], crown, t)
    return `M${f(x - 1.6)} ${f(y)} h 3.2`
  }).join(' ')
  return { crown, fronds, rings, trunk: trunkPath(height * 0.88, lean * 0.88, 1.9, 1.5) }
}

function ArecaPalm({ shape }) {
  const { crown, fronds, rings, trunk } = shape
  return (
    <g className="scene-sway">
      <path d={trunk} fill="#9a9584" />
      <path d={rings} fill="none" opacity=".6" stroke="#e6e1d2" strokeWidth=".8" />
      <g transform={`translate(${f(crown[0])} ${f(crown[1])})`}>
        {/* smooth green crownshaft and a bunch of ripening nuts */}
        <path d="M-1.8 13 C -2.4 7 -1.6 2 0 0 C 1.6 2 2.4 7 1.8 13 Z" fill="#6f9a4e" />
        <g fill="#d38a2d"><circle cx="-3.4" cy="12" r="1.7" /><circle cx="-1.6" cy="14" r="1.7" /><circle cx="-4.4" cy="14.6" r="1.5" /></g>
        {fronds.map((frond) => (
          <g key={frond.rib}>
            <path d={frond.leaflets} fill="none" stroke="#4f8a47" strokeLinecap="round" strokeWidth="1.2" />
            <path d={frond.rib} fill="none" stroke="#5d7f3c" strokeWidth="1" />
          </g>
        ))}
      </g>
    </g>
  )
}

/* ---------- খেজুর: date palm with its sap pot (রসের হাঁড়ি) ---------- */

function buildDate({ height, lean, seed }) {
  const random = seeded(seed)
  const crown = [lean, -height]
  const fronds = [-200, -168, -140, -114, -90, -66, -40, -12, 20].map((angle, index) => ({
    back: index % 2 === 0,
    ...featherFrond({
      angle: angle + (random() - 0.5) * 8,
      length: 30 + random() * 10,
      droop: 4 + Math.abs(Math.cos(angle * DEG)) * 10,
      leaflet: 9,
      gravity: 0.08,
      spread: 1,
      random,
      from: 0.16,
    }),
  }))
  // Old leaf bases leave a criss-cross pattern down the trunk.
  const hatch = []
  for (let y = -6; y > -height + 8; y -= 6) {
    const t = -y / height
    const x = lean * 0.3 * Math.sin(Math.PI * t * 0.9) + lean * t * 0.7
    hatch.push(`M${f(x - 4)} ${f(y)} l 8 -5 M${f(x + 4)} ${f(y)} l -8 -5`)
  }
  return { crown, fronds, hatch: hatch.join(' '), trunk: trunkPath(height, lean, 4.6, 3.6, 0.5) }
}

function DatePalm({ shape }) {
  const { crown, fronds, hatch, trunk } = shape
  return (
    <g>
      <path d={trunk} fill="#6b5538" />
      <path d={hatch} fill="none" opacity=".5" stroke="#3f3122" strokeWidth="1" />
      <g transform={`translate(${f(crown[0])} ${f(crown[1])})`}>
        <g className="scene-sway">
          {fronds.filter((frond) => frond.back).map((frond) => (
            <g key={frond.rib}>
              <path d={frond.leaflets} fill="none" stroke="#4e6e45" strokeLinecap="round" strokeWidth="1.3" />
              <path d={frond.rib} fill="none" stroke="#6b7d47" strokeWidth="1.4" />
            </g>
          ))}
          {fronds.filter((frond) => !frond.back).map((frond) => (
            <g key={frond.rib}>
              <path d={frond.leaflets} fill="none" stroke="#6d8e5a" strokeLinecap="round" strokeWidth="1.3" />
              <path d={frond.rib} fill="none" stroke="#83915a" strokeWidth="1.4" />
            </g>
          ))}
        </g>
      </g>
      {/* the tapped face, a bamboo spout and the clay pot tied under it */}
      <g transform={`translate(${f(crown[0])} ${f(crown[1] + 14)})`}>
        <path d="M-3.6 -3 L 3.6 -3 L 2.6 4 L -2.6 4 Z" fill="#d8c08c" />
        <path d="M0 3 L -5 6" stroke="#b9a36a" strokeLinecap="round" strokeWidth="1.4" />
        <path d="M-2 -1 C -7 0 -9 3 -9 6" fill="none" stroke="#5a4630" strokeWidth=".8" />
        <g transform="translate(-8 11) rotate(-12)">
          <path d="M-5.5 -4 C -8 -1 -7.5 5 -3.5 6.5 C -1 7.4 1 7.4 3.5 6.5 C 7.5 5 8 -1 5.5 -4 Z" fill="#b8643a" />
          <path d="M-5.5 -4 C -2 -2.6 2 -2.6 5.5 -4" fill="none" stroke="#8a4526" strokeWidth="1.2" />
          <path d="M-4.6 -0.6 C -3 3 -2 4.6 0 5.4" fill="none" opacity=".45" stroke="#e0a17a" strokeWidth="1.2" />
        </g>
      </g>
    </g>
  )
}

/* ---------- আম: a broad-leaved tree ---------- */

// A closed outline round (0, cy): radius follows an ellipse, wobbled by two slow waves and a
// little noise, and each segment bulges outwards so the edge is scalloped like massed leaves.
// The underside is flatter, as on real crowns.
function foliage(random, { cx = 0, cy, rx, ry, points = 26, bulge = 0.16, rough = 0.1 }) {
  const p1 = random() * Math.PI * 2
  const p2 = random() * Math.PI * 2
  const pts = Array.from({ length: points }, (_, index) => {
    const angle = (index / points) * Math.PI * 2
    const below = Math.sin(angle) > 0
    const wobble = 1 + 0.09 * Math.sin(2 * angle + p1) + 0.06 * Math.sin(3 * angle + p2) + (random() - 0.5) * rough
    return [cx + Math.cos(angle) * rx * wobble, cy + Math.sin(angle) * ry * wobble * (below ? 0.72 : 1)]
  })
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  pts.forEach((point, index) => {
    const next = pts[(index + 1) % pts.length]
    const mx = (point[0] + next[0]) / 2
    const my = (point[1] + next[1]) / 2
    const out = next[1] > cy && point[1] > cy ? bulge * 0.4 : bulge * (0.6 + random() * 0.8)
    d += ` Q ${f(cx + (mx - cx) * (1 + out))} ${f(cy + (my - cy) * (1 + out))} ${f(next[0])} ${f(next[1])}`
  })
  return `${d} Z`
}

// A tapered limb along a quadratic curve, `w0` wide at the start and `w2` at the end.
function limb(p0, p1, p2, w0, w2) {
  const normal = (a, b) => {
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const length = Math.hypot(dx, dy) || 1
    return [-dy / length, dx / length]
  }
  const n0 = normal(p0, p1)
  const n2 = normal(p1, p2)
  const n1 = [(n0[0] + n2[0]) / 2, (n0[1] + n2[1]) / 2]
  const w1 = (w0 + w2) / 2
  const side = (sign) => [
    [p0[0] + n0[0] * w0 * sign, p0[1] + n0[1] * w0 * sign],
    [p1[0] + n1[0] * w1 * sign, p1[1] + n1[1] * w1 * sign],
    [p2[0] + n2[0] * w2 * sign, p2[1] + n2[1] * w2 * sign],
  ]
  const [a0, a1, a2] = side(1)
  const [b0, b1, b2] = side(-1)
  return `M${f(a0[0])} ${f(a0[1])} Q ${f(a1[0])} ${f(a1[1])} ${f(a2[0])} ${f(a2[1])} L ${f(b2[0])} ${f(b2[1])} Q ${f(b1[0])} ${f(b1[1])} ${f(b0[0])} ${f(b0[1])} Z`
}

// A broad-leaved tree drawn the way it grows: the trunk forks into limbs, and each limb ends
// in its own clump of leaves — a shaded underside, a lit top towards the sun on the left and a
// small highlight. Limbs show between the clumps, and a deeper mass sits behind them.
function buildClusterTree({ seed, height, spread, trunk = 4 }) {
  const random = seeded(seed)
  const fork = [0, -height * 0.42]
  const layout = [[-0.74, 0.76, 0.4], [-0.4, 1.06, 0.46], [0.06, 1.2, 0.5], [0.48, 1.04, 0.46], [0.78, 0.74, 0.38]]
  const tips = layout.map(([sx, sy, size]) => ({
    x: sx * spread + (random() - 0.5) * spread * 0.12,
    y: -height * sy + (random() - 0.5) * height * 0.08,
    rx: spread * (size + random() * 0.08),
  }))
  const bark = [
    limb([0, 0], [-trunk * 0.3, fork[1] * 0.5], fork, trunk, trunk * 0.62),
    ...tips.map(({ x, y }) => {
      const end = [x * 0.88, y + height * 0.06]
      return limb(fork, [x * 0.3, fork[1] + (end[1] - fork[1]) * 0.6], end, trunk * 0.5, 0.9)
    }),
  ]
  const back = foliage(random, { cy: -height * 0.94, rx: spread * 0.92, ry: height * 0.42, points: 24 })
  // Clumps from the top down, so the lower, nearer ones overlap the ones behind them.
  const clumps = [...tips].sort((a, b) => a.y - b.y).map(({ x, y, rx }) => {
    const ry = rx * 0.74
    return {
      shade: foliage(random, { cx: x, cy: y, rx, ry, points: 18, bulge: 0.2 }),
      leaf: foliage(random, { cx: x - rx * 0.12, cy: y - ry * 0.2, rx: rx * 0.74, ry: ry * 0.66, points: 14, bulge: 0.22 }),
      lit: foliage(random, { cx: x - rx * 0.26, cy: y - ry * 0.36, rx: rx * 0.36, ry: ry * 0.32, points: 10, bulge: 0.24 }),
    }
  })
  return { back, bark, clumps, spread }
}

function ClusterTree({ shape, tones }) {
  return (
    <g>
      <ellipse cx="0" cy="1" fill={tones.back} opacity=".22" rx={f(shape.spread * 0.85)} ry="3" />
      <path d={shape.back} fill={tones.back} />
      <g fill={tones.bark}>{shape.bark.map((d) => <path d={d} key={d} />)}</g>
      {shape.clumps.map((clump) => (
        <g key={clump.shade}>
          <path d={clump.shade} fill={tones.shade} />
          <path d={clump.leaf} fill={tones.leaf} />
          <path d={clump.lit} fill={tones.lit} opacity=".9" />
        </g>
      ))}
    </g>
  )
}

// Mid-distance trees sit in the morning haze: soft greens, low contrast, like the scene.
const MANGO = { bark: '#5c4a39', back: '#3d6543', shade: '#4b784e', leaf: '#62905c', lit: '#80aa74' }
const MANGO_FAR = { bark: '#76695a', back: '#5f8462', shade: '#6a8f69', leaf: '#7a9f76', lit: '#8fb287' }

const shapes = {
  coconut: buildCoconut({ height: 108, lean: -12, seed: 11 }),
  areca: buildAreca({ height: 104, lean: -3, seed: 31 }),
  date: buildDate({ height: 96, lean: 5, seed: 41 }),
  mango: buildClusterTree({ seed: 67, height: 64, spread: 50, trunk: 4.6 }),
  mangoFar: buildClusterTree({ seed: 79, height: 32, spread: 24, trunk: 2.2 }),
}

const at = (x, y) => `translate(${x} ${y})`

// A few trees, spaced out: a betel-nut palm behind the huts, a far mango in the haze near the
// flag, and on the right a mango tree with a date palm in front of it.
export function BackTrees() {
  return (
    <>
      <g transform={at(326, 262)}><ArecaPalm shape={shapes.areca} /></g>
      <g transform={at(690, 268)}><ClusterTree shape={shapes.mangoFar} tones={MANGO_FAR} /></g>
      <g transform={at(1030, 262)}><ClusterTree shape={shapes.mango} tones={MANGO} /></g>
      <g transform={at(1120, 266)}><DatePalm shape={shapes.date} /></g>
    </>
  )
}

// The coconut palm stands on its own at the left, clear of the banana plant.
export function FrontTrees() {
  return <g transform={at(84, 266)}><CoconutPalm shape={shapes.coconut} /></g>
}

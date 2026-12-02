import { useEffect, useRef, useState } from 'react'

// The cycle-rickshaw on the hero's village road (HeroScene.jsx), drawn as a Bangladeshi rickshaw:
// a pleated folding hood on a chrome hinge with painted appliqué and a coloured fringe (ঝালর)
// along its front rib, a painted tin seat panel, chrome trim, spoked wheels with coloured beads.
//
// Driven by requestAnimationFrame, not CSS keyframes, so every moving part follows the distance
// actually travelled: the wheels roll without slipping, the rider's legs are solved from hip to
// pedal (knees forward), the upper body rocks with each stroke, the hood shakes on the dirt road,
// the fringe and the passenger sway with speed changes (damped springs).
//
// It tells a small story, in two alternating passes (seeded, so the same on every load):
// 1. Near lane, left to right: an empty rickshaw rings its bell; a villager waiting on the
//    roadside by the river raises a hand; the rider stops pedalling, coasts with the pedals level
//    and brakes to a stop beside them; the passenger steps up onto the seat; the rider stands on
//    the pedals to pull away, then sits and cruises off.
// 2. Far lane, right to left (smaller, slower): a rickshaw with a passenger rides through, rings
//    once and coasts for a moment.
// The stop is inside the phone crop (x 306–894), so phones see the whole pickup. It runs only
// while the hero is on screen. Motion off (prefers-reduced-motion or html.no-motion): a still
// frame, parked mid-road with a passenger.

const R = 15 // wheel radius, local units (ground at y 0, facing +x)
const REAR_AXLE = [0, -R]
const FRONT_AXLE = [80, -R]
const BB = [48, -24] // bottom bracket, the crank centre
const CRANK = 6
const THIGH = 16
const SHIN = 17
const HIP = [44, -50]
const GEAR = 0.9 // crank turns per wheel turn
const EXTENT = [-32, 96] // local x span, for entering and leaving off-scene
const STOP_X = 600 // where the pickup happens (rear axle, scene units)
const WAITER = { x: 592, y: 362, scale: 0.8 } // the villager, on the near roadside by the river

const LANES = {
  near: { y: 356, scale: 0.8, cruise: 50 },
  far: { y: 348, scale: 0.68, cruise: 40 },
}

const LOOKS = [
  { hood: '#1c2541', pleat: '#2b3a67', trim: ['#f2c14e', '#e63946', '#2ec4b6'], box: '#c1121f', panel: '#ffd166', seat: '#6d1420' },
  { hood: '#4a1426', pleat: '#6b1f38', trim: ['#ffd166', '#06a77d', '#4cc9f0'], box: '#1f7a5c', panel: '#f8f1d8', seat: '#13503b' },
  { hood: '#14342b', pleat: '#1f4d40', trim: ['#f4a261', '#e63946', '#ffd166'], box: '#264d8c', panel: '#ffe8a3', seat: '#1b2f57' },
]

const SKIN = '#7a4a2c'
const SKIN_FAR = '#5e3820'
const LUNGI = '#2f6b4f'
const LUNGI_FAR = '#22513b'
const PEOPLE = {
  woman: { cloth: '#d62839', lower: '#d62839', head: 'ghomta', trim: '#ffd166' },
  man: { cloth: '#f1efe6', lower: '#4a5d7a', head: 'tupi', trim: '#c9c3b0' },
}

function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function planFor(n) {
  const rnd = seeded(n * 7919 + 13)
  const pickup = n % 2 === 0
  const lane = pickup ? LANES.near : LANES.far
  return {
    pickup,
    dir: pickup ? 1 : -1,
    lane,
    look: LOOKS[n % LOOKS.length],
    passenger: pickup ? ['woman', 'man'][(n / 2) % 2] : ['man', 'woman', null][((n - 1) / 2) % 3],
    cruise: lane.cruise * (0.92 + rnd() * 0.16),
    coastAt: 420 + rnd() * 260, // through passes: where he eases off
    coastFor: 1.4 + rnd() * 1.2,
    bellAt: pickup ? STOP_X - 230 : 380 + rnd() * 420,
    gap: 2.5 + rnd() * 3,
  }
}

// Mirrored passes span [x - 96s, x + 32s]; the others [x - 32s, x + 96s].
function startX(plan) {
  const s = plan.lane.scale
  return plan.dir === 1 ? -EXTENT[1] * s - 4 : 1200 + EXTENT[1] * s + 4
}

function gone(plan, x) {
  const s = plan.lane.scale
  return plan.dir === 1 ? x + EXTENT[0] * s > 1200 : x - EXTENT[0] * s < 0
}

function crossed(plan, x, mark) {
  return plan.dir === 1 ? x >= mark : x <= mark
}

const f = (n) => Math.round(n * 100) / 100
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

// Hip-to-pedal leg: knee forward of the line, thigh and shin of fixed length.
function legPaths(hip, crank) {
  const px = BB[0] + CRANK * Math.cos(crank)
  const py = BB[1] + CRANK * Math.sin(crank)
  const dx = px - hip[0]
  const dy = py - hip[1]
  const d = Math.min(Math.hypot(dx, dy), THIGH + SHIN - 0.01)
  const base = Math.atan2(dy, dx)
  const bend = Math.acos((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d))
  const kx = hip[0] + THIGH * Math.cos(base - bend)
  const ky = hip[1] + THIGH * Math.sin(base - bend)
  return {
    thigh: `M${f(hip[0])} ${f(hip[1])}L${f(kx)} ${f(ky)}`,
    shin: `M${f(kx)} ${f(ky)}L${f(px)} ${f(py)}`,
    foot: `M${f(px - 1)} ${f(py)}l5 .6`,
    crank: `M${BB[0]} ${BB[1]}L${f(px)} ${f(py)}`,
    pedal: `M${f(px - 2.6)} ${f(py)}h5.2`,
  }
}

// stand: 0 seated, 1 standing on the pedals (hip up and forward).
function pose(crank, stand) {
  const hip = [HIP[0] + 3 * stand, HIP[1] - 5 * stand]
  return { near: legPaths(hip, crank), far: legPaths(hip, crank + Math.PI) }
}

// The hood: pleats fanning from a hinge on the side of the seat, like the real folding hood.
const PIVOT = [-4, -50]
const HOOD_RX = 28
const HOOD_RY = 44
const PLEATS = [185, 212, 239, 266, 293, 318]
const hoodPt = (deg, k = 1) => {
  const a = (deg * Math.PI) / 180
  return [f(PIVOT[0] + HOOD_RX * k * Math.cos(a)), f(PIVOT[1] + HOOD_RY * k * Math.sin(a))]
}
const pleatPath = (a0, a1) => {
  const p0 = hoodPt(a0)
  const p1 = hoodPt(a1)
  return `M${PIVOT[0]} ${PIVOT[1]}L${p0[0]} ${p0[1]}A${HOOD_RX} ${HOOD_RY} 0 0 1 ${p1[0]} ${p1[1]}Z`
}
const hoodArc = (k) => {
  const p0 = hoodPt(PLEATS[0], k)
  const p1 = hoodPt(PLEATS[PLEATS.length - 1], k)
  return `M${p0[0]} ${p0[1]}A${f(HOOD_RX * k)} ${f(HOOD_RY * k)} 0 0 1 ${p1[0]} ${p1[1]}`
}
const FRONT_TOP = hoodPt(PLEATS[PLEATS.length - 1])
// Fringe strands along the front rib, from its top towards the hinge.
const FRINGE = [0.06, 0.18, 0.3, 0.42, 0.54, 0.66].map((t, i) => ({
  x: f(FRONT_TOP[0] + (PIVOT[0] - FRONT_TOP[0]) * t),
  y: f(FRONT_TOP[1] + (PIVOT[1] - FRONT_TOP[1]) * t),
  len: i % 2 ? 6.5 : 8.5,
  i,
}))
const MOTIF_BIG = hoodPt(228, 0.6)
const MOTIF_SMALL = hoodPt(262, 0.74)

function Flower({ x, y, r, petal, centre }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <circle cx={f(r * Math.cos((a * Math.PI) / 180))} cy={f(r * Math.sin((a * Math.PI) / 180))} fill={petal} key={a} r={f(r * 0.62)} />
      ))}
      <circle fill={centre} r={f(r * 0.55)} />
    </g>
  )
}

function Wheel({ innerRef }) {
  return (
    <g ref={innerRef}>
      <circle fill="none" r="13.2" stroke="#a7a7a7" strokeWidth=".9" />
      <g stroke="#5b5b5b" strokeWidth=".5">
        {[0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5].map((a) => (
          <path d="M-13 0H13" key={a} transform={`rotate(${a})`} />
        ))}
      </g>
      <circle fill="#e63946" r="1.5" transform="rotate(20) translate(8 0)" />
      <circle fill="#ffd166" r="1.5" transform="rotate(140) translate(8 0)" />
      <circle fill="#2ec4b6" r="1.5" transform="rotate(260) translate(8 0)" />
      <circle fill="#d9d9d9" r="2.6" stroke="#7d7d7d" strokeWidth=".6" />
      <circle fill="none" r={R - 1.5} stroke="#232323" strokeWidth="3" />
    </g>
  )
}

function Passenger({ kind }) {
  const p = PEOPLE[kind]
  if (!p) return null
  return (
    <g strokeLinecap="round">
      <path d="M2 -48L13 -48L18 -37" fill="none" stroke={p.lower} strokeLinejoin="round" strokeWidth="5" />
      <path d="M18 -37l3.4 .4" stroke="#3a2a1e" strokeWidth="2" />
      <path d="M2 -47.5L4.5 -64" stroke={p.cloth} strokeWidth="8.5" />
      <path d="M4.5 -62L11 -53.5" stroke={SKIN} strokeWidth="2.4" />
      <circle cx="6.5" cy="-70" fill={SKIN} r="4.3" />
      {p.head === 'ghomta' ? (
        <>
          <path d="M1.8 -68.5C1 -76.5 9.5 -77.5 11 -71.5L8.6 -72.2C6.8 -74.6 3.6 -73 3.6 -64Z" fill={p.cloth} />
          <path d="M2.4 -66.5C3.6 -70 4.6 -74 9 -75" fill="none" opacity=".6" stroke={p.trim} strokeWidth=".8" />
        </>
      ) : (
        <>
          <path d="M2.3 -71.2C2.6 -75.6 10.4 -75.6 10.7 -71.2Z" fill="#f7f5ee" />
          <path d="M3.2 -66.5c1.2 2.6 5 2.8 6.4 .4" fill="none" stroke="#2a2a2a" strokeWidth="1.3" />
        </>
      )}
    </g>
  )
}

// The villager waiting by the road (local units, feet at 0). The hailing arm is its own group.
function Waiter({ kind, armRef }) {
  const p = PEOPLE[kind] ?? PEOPLE.woman
  const woman = p.head === 'ghomta'
  return (
    <g strokeLinecap="round">
      <ellipse cy=".4" fill="#3b2a12" opacity=".14" rx="7" ry="1.3" />
      {woman ? (
        <path d="M-4.6 0L-5 -16L-3.6 -26H3.6L5 -16L4.6 0Z" fill={p.lower} />
      ) : (
        <>
          <path d="M-3.4 0L-3.8 -14H3.8L3.4 0Z" fill={p.lower} />
          <path d="M-4.2 -12L-4.4 -27H4.4L4.2 -12Z" fill={p.cloth} />
        </>
      )}
      <path d="M-3.6 -26L-3.2 -33.5H3.2L3.6 -26Z" fill={p.cloth} />
      <rect fill="#c8a165" height="5" rx="1" width="4.2" x="2.6" y="-23.5" />
      <path d="M3 -32L4.2 -22.5" stroke={SKIN} strokeWidth="2" />
      <g transform="translate(-3 -32)">
        <g ref={armRef}>
          <path d="M0 0L-1.4 9.5" stroke={SKIN} strokeWidth="2" />
        </g>
      </g>
      <circle cy="-37.6" fill={SKIN} r="4" />
      {woman ? (
        <path d="M-4.4 -36C-5 -44 4 -44.6 4.6 -38.4L2.4 -39.4C1 -41.6 -2.4 -40.6 -2.6 -33Z" fill={p.cloth} />
      ) : (
        <path d="M-3.9 -38.6C-3.6 -42.8 3.6 -42.8 3.9 -38.6Z" fill="#f7f5ee" />
      )}
      <path d="M-3.2 0h2.4M.8 0h2.4" stroke="#2a1e14" strokeWidth="1.4" />
    </g>
  )
}

export default function HeroRickshaw({ paused }) {
  const [pass, setPass] = useState(0)
  const plan0 = planFor(pass)
  const look = plan0.look
  const root = useRef(null)
  const body = useRef(null)
  const hood = useRef(null)
  const upper = useRef(null)
  const rider = useRef(null)
  const rearWheel = useRef(null)
  const frontWheel = useRef(null)
  const seated = useRef(null)
  const bell = useRef(null)
  const waiter = useRef(null)
  const waiterArm = useRef(null)
  const waiterKind = plan0.pickup ? plan0.passenger : planFor(pass + 1).passenger

  useEffect(() => {
    const node = root.current
    if (!node) return undefined
    const set = (ref, name, value) => ref.current?.setAttribute(name, value)
    const legParts = [...node.querySelectorAll('[data-leg]')].map((el) => {
      const [side, part] = el.dataset.leg.split('-')
      return { el, side, part }
    })
    const strands = [...node.querySelectorAll('[data-fringe]')]
    const setLegs = (crank, stand) => {
      const p = pose(crank, stand)
      for (const { el, side, part } of legParts) el.setAttribute('d', p[side][part])
    }
    const place = (plan, x) => {
      const s = plan.lane.scale
      node.setAttribute('transform', `translate(${f(x)} ${plan.lane.y}) scale(${plan.dir * s} ${s})`)
    }

    if (paused) {
      // Still frame: parked mid-road with a passenger, pedals level, nothing moving.
      place(planFor(0), 690)
      node.setAttribute('visibility', 'visible')
      for (const ref of [body, hood, upper, rider]) set(ref, 'transform', 'translate(0 0)')
      set(seated, 'transform', 'rotate(0 3 -49)')
      set(seated, 'opacity', '1')
      set(rearWheel, 'transform', 'rotate(12)')
      set(frontWheel, 'transform', 'rotate(48)')
      set(bell, 'opacity', '0')
      set(waiter, 'visibility', 'hidden')
      for (const el of strands) el.setAttribute('transform', 'rotate(0)')
      setLegs(0, 0)
      return undefined
    }

    let n = 0
    let plan = planFor(0)
    const st = {
      x: 330, // the first pickup starts already in view (phones too), so the story begins at once
      v: plan.cruise,
      wheel: 0,
      crank: 0.6,
      dist: 0,
      phase: 'ride', // ride | coast | brake | stopped | gap
      t: 0, // time in the current phase
      coasted: false,
      rang: false,
      bellT: 9,
      stand: 0,
      standTarget: 0,
      boarded: false,
      arm: 0,
      sway: 0,
      swayV: 0,
      fringe: 0,
      fringeV: 0,
      time: 0,
      wait: 0,
    }

    const showWaiter = (on) => {
      set(waiter, 'visibility', on ? 'visible' : 'hidden')
      set(waiter, 'opacity', '1')
      set(waiter, 'transform', `translate(${WAITER.x} ${WAITER.y}) scale(${WAITER.scale})`)
    }
    const begin = (next) => {
      n = next
      plan = planFor(n)
      setPass(n)
      Object.assign(st, {
        x: startX(plan), v: plan.cruise, phase: 'ride', t: 0, coasted: false, rang: false, bellT: 9,
        stand: 0, standTarget: 0, boarded: !plan.pickup, arm: 0, sway: 0, swayV: 0, fringe: 0, fringeV: 0,
      })
      set(seated, 'opacity', plan.pickup ? '0' : '1')
      showWaiter(plan.pickup)
      node.setAttribute('visibility', 'visible')
    }
    set(seated, 'opacity', '0')
    showWaiter(true)
    node.setAttribute('visibility', 'visible')

    const step = (dt) => {
      st.time += dt
      st.t += dt
      if (st.phase === 'gap') {
        st.wait -= dt
        // The next villager is already waiting before the rickshaw comes into view.
        if (st.wait < 1.5 && planFor(n + 1).pickup) showWaiter(true)
        if (st.wait <= 0) begin(n + 1)
        return
      }

      const before = st.v
      const toStop = plan.pickup && !st.boarded ? (STOP_X - st.x) * plan.dir : Infinity

      if (st.phase === 'ride') {
        st.v = Math.min(plan.cruise, st.v + (st.stand > 0.5 ? 13 : 20) * dt)
        if (st.v > plan.cruise * 0.55) st.standTarget = 0
        if (plan.pickup && !st.boarded && toStop < 120) {
          st.phase = 'coast'
          st.t = 0
        }
        if (!plan.pickup && !st.coasted && crossed(plan, st.x, plan.coastAt)) {
          st.coasted = true
          st.phase = 'coast'
          st.t = 0
        }
      } else if (st.phase === 'coast') {
        if (plan.pickup && !st.boarded) {
          // Ease off so he reaches the villager at a walking pace, then brake.
          st.v = Math.max(14, st.v - ((st.v * st.v - 14 * 14) / (2 * Math.max(toStop - 12, 1))) * dt)
          if (toStop < 12) {
            st.phase = 'brake'
            st.t = 0
          }
        } else {
          st.v = Math.max(plan.cruise * 0.45, st.v - 6 * dt)
        }
        if (!plan.pickup && st.t > plan.coastFor) {
          st.phase = 'ride'
          st.t = 0
        }
      } else if (st.phase === 'brake') {
        // Brake to stop exactly beside the villager.
        const decel = (st.v * st.v) / (2 * Math.max(toStop, 0.4))
        st.v = Math.max(0, st.v - decel * dt)
        if (toStop <= 0.4 || st.v < 0.8) {
          st.v = 0
          st.x = STOP_X
          st.phase = 'stopped'
          st.t = 0
        }
      } else if (st.phase === 'stopped') {
        // Boarding: the villager steps up onto the seat (a short cross-fade).
        const k = clamp((st.t - 0.6) / 0.7, 0, 1)
        set(waiter, 'opacity', f(1 - k))
        set(waiter, 'transform', `translate(${f(WAITER.x + 7 * k)} ${f(WAITER.y - 4 * k)}) scale(${WAITER.scale})`)
        set(seated, 'opacity', f(clamp((st.t - 0.9) / 0.5, 0, 1)))
        if (st.t > 2.1) {
          st.boarded = true
          set(waiter, 'visibility', 'hidden')
          st.phase = 'ride'
          st.t = 0
          st.standTarget = 1 // pull away standing on the pedals
        }
      }

      const acc = (st.v - before) / dt
      const s = plan.lane.scale
      st.x += plan.dir * st.v * dt
      const roll = (st.v * dt) / (R * s)
      st.wheel += roll
      st.dist += roll * R

      if (st.phase === 'ride') {
        st.crank += roll * GEAR
      } else {
        // Not pedalling: finish the stroke, then hold the pedals level.
        const rem = st.crank % Math.PI
        if (rem > 1e-3 && Math.PI - rem > 1e-3) st.crank += Math.min(roll * GEAR, Math.PI - rem)
      }
      st.stand += (st.standTarget - st.stand) * Math.min(1, dt * 3.5)

      if (!st.rang && crossed(plan, st.x, plan.bellAt)) {
        st.rang = true
        st.bellT = 0
      }
      st.bellT += dt

      // The villager hails as the rickshaw comes near, and lowers the arm once it stops.
      const hail = plan.pickup && !st.boarded && st.phase !== 'stopped' && toStop < 330 ? 1 : 0
      st.arm += (hail - st.arm) * Math.min(1, dt * 5)

      // Springs: the fringe swings back on speeding up and forward on braking, with a road
      // wobble; the passenger leans back a little when it pulls away.
      const fringeTarget = acc * 0.9 + Math.sin(st.time * 7) * st.v * 0.05
      st.fringeV += (-30 * (st.fringe - fringeTarget) - 4 * st.fringeV) * dt
      st.fringe += st.fringeV * dt
      const swayTarget = clamp(-acc * 0.22, -6, 6)
      st.swayV += (-20 * (st.sway - swayTarget) - 5 * st.swayV) * dt
      st.sway += st.swayV * dt

      if (gone(plan, st.x)) {
        st.phase = 'gap'
        st.wait = plan.gap
        node.setAttribute('visibility', 'hidden')
      }
    }

    const draw = () => {
      if (st.phase === 'gap') return
      place(plan, st.x)
      const pedalling = st.phase === 'ride'
      const bob = pedalling ? Math.sin(st.crank * 2) * (0.55 + st.stand * 0.9) : 0
      const moving = Math.min(1, st.v / 25)
      const shake = (Math.sin(st.dist * 0.31) * 0.3 + Math.sin(st.dist * 0.117 + 1) * 0.22) * moving
      set(body, 'transform', `translate(0 ${f(shake)})`)
      set(hood, 'transform', `translate(0 ${f(shake * 0.9 + Math.sin(st.dist * 0.53) * 0.25 * moving)})`)
      set(rider, 'transform', `translate(${f(3 * st.stand)} ${f(-5 * st.stand)})`)
      set(upper, 'transform', `translate(${f(bob * 0.35)} ${f(bob)}) rotate(${f(st.stand * 6)} 44 -50)`)
      set(seated, 'transform', `rotate(${f(st.sway)} 3 -49)`)
      const deg = (st.wheel * 180) / Math.PI
      set(rearWheel, 'transform', `rotate(${f(deg % 360)})`)
      set(frontWheel, 'transform', `rotate(${f((deg + 40) % 360)})`)
      strands.forEach((el, i) => {
        const a = clamp(st.fringe + Math.sin(st.time * 5 + i * 0.9) * 2.5 * moving, -40, 40)
        el.setAttribute('transform', `rotate(${f(a)})`)
      })
      const t = st.bellT
      set(bell, 'opacity', t < 1 ? f(Math.max(0, Math.sin(t * 4 * Math.PI))) : '0')
      set(waiterArm, 'transform', `rotate(${f(150 * st.arm + Math.sin(st.time * 9) * 12 * st.arm)})`)
      setLegs(st.crank, st.stand)
    }

    let frame = 0
    let last = 0
    let onScreen = true
    const tick = (now) => {
      // Real time, in small steps, so a slow frame doesn't slow the story down.
      let elapsed = last ? Math.min(0.25, (now - last) / 1000) : 1 / 60
      last = now
      while (elapsed > 1e-4) {
        const dt = Math.min(1 / 30, elapsed)
        step(dt)
        elapsed -= dt
      }
      draw()
      frame = onScreen ? requestAnimationFrame(tick) : 0
    }
    const svg = node.ownerSVGElement
    const observer = svg
      ? new IntersectionObserver(([entry]) => {
          onScreen = entry.isIntersecting
          if (onScreen && !frame) {
            last = 0
            frame = requestAnimationFrame(tick)
          }
        })
      : null
    if (svg) observer.observe(svg)
    draw()
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
    }
  }, [paused])

  const p0 = pose(0, 0)

  return (
    <>
      <g ref={root} transform={`translate(690 ${LANES.near.y}) scale(${LANES.near.scale})`}>
        <ellipse cx="34" cy="0.5" fill="#3b2a12" opacity=".16" rx="62" ry="3.4" />

        <g transform={`translate(${REAR_AXLE[0]} ${REAR_AXLE[1]})`}><Wheel innerRef={rearWheel} /></g>
        <g transform={`translate(${FRONT_AXLE[0]} ${FRONT_AXLE[1]})`}><Wheel innerRef={frontWheel} /></g>

        <g ref={body}>
          {/* far leg and crank, behind the frame */}
          <g strokeLinecap="round">
            <path d={p0.far.thigh} data-leg="far-thigh" stroke={LUNGI_FAR} strokeWidth="5.6" />
            <path d={p0.far.shin} data-leg="far-shin" stroke={SKIN_FAR} strokeWidth="3.2" />
            <path d={p0.far.foot} data-leg="far-foot" stroke="#2a1e14" strokeWidth="2.3" />
            <path d={p0.far.crank} data-leg="far-crank" stroke="#3a3a3a" strokeWidth="1.5" />
            <path d={p0.far.pedal} data-leg="far-pedal" stroke="#1e1e1e" strokeWidth="1.8" />
          </g>

          {/* chassis: painted mudguards, axle struts, frame, chain */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-18 -15A18 18 0 0 1 14 -27" stroke={look.box} strokeWidth="3" />
            <path d="M-18 -15A18 18 0 0 1 14 -27" stroke={look.trim[0]} strokeDasharray="2 3" strokeWidth=".8" />
            <path d="M66 -27A16 16 0 0 1 93 -22" stroke={look.box} strokeWidth="2.4" />
            <path d="M0 -15L-8 -34M0 -15L10 -34" stroke="#3a3a3a" strokeWidth="2" />
            <path d="M20 -38L68 -49M24 -35L48 -24M48 -24L45 -47M69 -52L80 -15" stroke="#262626" strokeWidth="2.4" />
            <path d="M69 -50L70.5 -58Q69 -62.5 62 -61.5" stroke="#262626" strokeWidth="2" />
            <path d="M48 -27.5L0 -18.5M48 -20.5L0 -11.5" stroke="#6b6b6b" strokeWidth=".7" />
            <circle cx={BB[0]} cy={BB[1]} r="4.4" stroke="#444" strokeWidth="1.3" />
          </g>
          <rect fill="#2a1e14" height="3" rx="1.5" width="11" x="39.5" y="-50" />
          <circle cx="66" cy="-60.5" fill="#d9d9d9" r="1.7" stroke="#8a8a8a" strokeWidth=".4" />
          <path d="M62.5 -61.5l-1 6M64 -61.8l.2 5.4" stroke={look.trim[1]} strokeLinecap="round" strokeWidth=".9" />
          <path d="M15 -38.6H29" stroke="#4a3424" strokeLinecap="round" strokeWidth="2.2" />

          {/* painted tin seat panel with a chrome frame, cushion and backrest */}
          <rect fill={look.box} height="13" rx="2" width="37" x="-17" y="-47" />
          <rect fill={look.panel} height="8.4" rx="1.4" stroke="#d6d6d6" strokeWidth=".9" width="31" x="-14" y="-44.7" />
          <Flower centre={look.trim[0]} petal={look.trim[1]} r={2.1} x={1.5} y={-40.5} />
          <path d="M-11.5 -40.5q2.5 -3 5 0q2.5 3 5 0M8 -40.5q2.5 -3 5 0" fill="none" stroke={look.trim[2]} strokeWidth=".9" />
          <path d="M-17 -34.6H20" stroke="#d6d6d6" strokeWidth=".9" />
          <path d="M-15 -47L-17 -69Q-16 -71 -12 -70L-9 -47Z" fill={look.seat} />
          <rect fill={look.seat} height="5" rx="2.5" width="32" x="-13" y="-51.5" />

          {/* the folding hood: pleats on a hinge, painted appliqué, trim, the passenger, fringe */}
          <g ref={hood}>
            {PLEATS.slice(0, -1).map((a0, i) => (
              <path d={pleatPath(a0, PLEATS[i + 1])} fill={i % 2 ? look.pleat : look.hood} key={a0} />
            ))}
            <g stroke="#0d0d0d" strokeOpacity=".35" strokeWidth=".7">
              {PLEATS.slice(1, -1).map((a) => {
                const p = hoodPt(a)
                return <path d={`M${PIVOT[0]} ${PIVOT[1]}L${p[0]} ${p[1]}`} key={a} />
              })}
            </g>
            <path d={hoodArc(1)} fill="none" stroke={look.trim[0]} strokeWidth="2.4" />
            <path d={hoodArc(0.9)} fill="none" stroke={look.trim[1]} strokeDasharray="1.6 1.6" strokeWidth="1.1" />
            <Flower centre="#fff7e0" petal={look.trim[1]} r={3} x={MOTIF_BIG[0]} y={MOTIF_BIG[1]} />
            <Flower centre={look.trim[0]} petal={look.trim[2]} r={1.9} x={MOTIF_SMALL[0]} y={MOTIF_SMALL[1]} />
            <path d={`M${PIVOT[0]} ${PIVOT[1]}L${FRONT_TOP[0]} ${FRONT_TOP[1]}`} stroke="#cfcfcf" strokeLinecap="round" strokeWidth="1.4" />
            {/* the passenger sits under the hood, drawn over its side panel so they read clearly */}
            <g opacity="1" ref={seated}>
              <g transform="translate(0 -3)">
                <Passenger kind={plan0.passenger} />
              </g>
            </g>
            {FRINGE.map((s) => (
              <g key={s.i} transform={`translate(${s.x} ${s.y})`}>
                <g data-fringe="">
                  <path d={`M0 0v${s.len}`} stroke={look.trim[s.i % 3]} strokeWidth="1.1" />
                  <circle cy={s.len + 0.6} fill={look.trim[(s.i + 1) % 3]} r="1" />
                </g>
              </g>
            ))}
            <circle cx={PIVOT[0]} cy={PIVOT[1]} fill="#e0e0e0" r="2.6" stroke="#8a8a8a" strokeWidth=".7" />
          </g>

          {/* rider: torso, arm and head rock with each stroke; he stands to pull away */}
          <g ref={upper} strokeLinecap="round">
            <g ref={rider}>
              <path d="M44.5 -50L53 -69" stroke="#3d6fa5" strokeWidth="7.5" />
              <path d="M48.5 -58.5L52 -66" opacity=".35" stroke="#e8eef6" strokeWidth="1" />
              <path d="M53 -68L58.5 -63L62 -61.5" fill="none" stroke={SKIN} strokeLinejoin="round" strokeWidth="2.6" />
              <circle cx="56" cy="-76.5" fill={SKIN} r="4.6" />
              <path d="M51.6 -77.6C52 -82.6 60 -83 60.6 -77.8" fill="#1e1612" />
              <path d="M51.3 -78.2Q56 -82.4 60.8 -78.2" fill="none" stroke="#c62828" strokeWidth="2.1" />
              <path d="M51.8 -77.8l-3.4 2.4" stroke="#c62828" strokeWidth="1.5" />
            </g>
          </g>
          <g fill="none" opacity="0" ref={bell} stroke="#8a6d1f" strokeLinecap="round" strokeWidth=".9">
            <path d="M69 -65q2.4 2.4 0 4.8" />
            <path d="M71.6 -67.4q4.4 4.8 0 9.6" />
          </g>

          {/* near leg and crank, in front of everything */}
          <g strokeLinecap="round">
            <path d={p0.near.thigh} data-leg="near-thigh" stroke={LUNGI} strokeWidth="6" />
            <path d={p0.near.shin} data-leg="near-shin" stroke={SKIN} strokeWidth="3.4" />
            <path d={p0.near.foot} data-leg="near-foot" stroke="#2a1e14" strokeWidth="2.4" />
            <path d={p0.near.crank} data-leg="near-crank" stroke="#2a2a2a" strokeWidth="1.7" />
            <path d={p0.near.pedal} data-leg="near-pedal" stroke="#141414" strokeWidth="2" />
          </g>
        </g>
      </g>

      {/* the villager stands on the near roadside, in front of the rickshaw */}
      <g ref={waiter} transform={`translate(${WAITER.x} ${WAITER.y}) scale(${WAITER.scale})`} visibility="hidden">
        <Waiter armRef={waiterArm} kind={waiterKind} />
      </g>
    </>
  )
}

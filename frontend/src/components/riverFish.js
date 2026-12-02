import { useEffect, useRef } from 'react'

// Fish in the hero's river (HeroScene.jsx): the controller. The two layers it drives are in
// HeroFish.jsx:
// - FishShadowLayer, drawn just above the water and under the boat and lily pads: faint fish
//   seen through the surface, wandering slowly, tails beating in time with their speed, smaller
//   and fainter towards the far bank.
// - FishJumpLayer, drawn above the boat and shapla: the leaps and splashes.
// A leap starts from a shadow: the fish speeds up and darkens as it rises to the surface, a small
// bulge rings out, then a silver carp breaks out on a true gravity arc, nose following its path,
// tail flicking, shedding drops; the part still under the surface is clipped, so it emerges and
// re-enters cleanly. Re-entry throws a crown splash, drops and widening rings, and the shadow
// swims on from where it landed. Now and then a little school of fry skips across the surface.
// Leaps avoid the drifting boat (its live position is read when one is planned), the lily pads
// and the banks, and favour the middle and upper water, which is what phones see (x 306–894,
// above the example chips).
// Driven by requestAnimationFrame; pauses off screen. Motion off: the shadows stay still and
// nothing jumps.

const G = 520 // gravity, scene units / s²
const SHADOWS = 9
export const BIG = 2
export const FRY = 4
export const RINGS = 16
export const DROPS = 48
export const CROWNS = 3

// Lily pads and shapla [x, y, radius]: no leaps from or into them.
const OBSTACLES = [
  [120, 432, 44], [190, 420, 26], [262, 446, 22], [330, 452, 30], [1000, 414, 28], [1060, 436, 32], [930, 442, 22],
  [436, 385, 26], [700, 381, 24],
]

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const lerp = (a, b, t) => a + (b - a) * t
const f = (n) => Math.round(n * 100) / 100
const DEG = 180 / Math.PI

// Far bank (y ≈ 374) is small and faint, the near water (y ≈ 446) larger.
function depthScale(y) {
  return 0.55 + clamp((y - 374) / 72, 0, 1) * 0.5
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

// Starting places for the shadows, the same on every load (and the still frame).
export const START = (() => {
  const rnd = seeded(2026)
  return Array.from({ length: SHADOWS }, (_, i) => {
    const x = 90 + (i + 0.2 + rnd() * 0.6) * (1020 / SHADOWS)
    const y = 382 + rnd() * 60
    return { x, y, heading: rnd() < 0.5 ? rnd() * 0.5 - 0.25 : Math.PI + rnd() * 0.5 - 0.25 }
  })
})()

export function shadowTransform(x, y, heading) {
  const angle = Math.atan2(Math.sin(heading) * 0.35, Math.cos(heading)) * DEG
  return `translate(${f(x)} ${f(y)}) rotate(${f(angle)}) scale(${f(depthScale(y))})`
}

function spotOK(x, y, boatX) {
  if (y < 378 || y > 440 || x < 50 || x > 1150) return false
  // The boat's hull and boatman: x ±105 of its centre, down to y ≈ 424. A leap behind it would
  // be drawn in front of it, so those are out too.
  if (Math.abs(x - boatX) < 105 && y < 426) return false
  for (const [ox, oy, r] of OBSTACLES) {
    const dx = x - ox
    const dy = (y - oy) * 2.4
    if (dx * dx + dy * dy < (r + 16) * (r + 16)) return false
  }
  return true
}

export function useRiverFish(paused) {
  const shadowLayer = useRef(null)
  const jumpLayer = useRef(null)

  useEffect(() => {
    const sLayer = shadowLayer.current
    const jLayer = jumpLayer.current
    if (!sLayer || !jLayer) return undefined
    const svg = sLayer.ownerSVGElement
    const shadowEls = [...sLayer.querySelectorAll('[data-shadow]')]
    const fishEls = [...jLayer.querySelectorAll('[data-fish]')]
    const ringEls = [...jLayer.querySelectorAll('[data-ring]')]
    const dropEls = [...jLayer.querySelectorAll('[data-drop]')]
    const crownEls = [...jLayer.querySelectorAll('[data-crown]')]

    const hideAll = () => {
      for (const el of [...fishEls, ...ringEls, ...dropEls, ...crownEls]) el.setAttribute('visibility', 'hidden')
    }
    if (paused) {
      hideAll()
      shadowEls.forEach((el, i) => {
        el.setAttribute('transform', shadowTransform(START[i].x, START[i].y, START[i].heading))
        el.setAttribute('opacity', '.2')
      })
      return undefined
    }

    const boatX = () => {
      const boat = svg?.querySelector('.scene-boat')
      if (!boat) return -999
      try {
        return new DOMMatrixReadOnly(getComputedStyle(boat).transform).e || 560
      } catch {
        return 560
      }
    }

    const shadows = START.map((s, i) => ({
      ...s,
      el: shadowEls[i],
      tail: shadowEls[i]?.querySelector('[data-tail]'),
      base: 8 + Math.random() * 5,
      speed: 10,
      tailPhase: Math.random() * 6,
      opacity: 0.2,
      mode: 'swim', // swim | rise | hidden | surface
      t: 0,
      dir: 1,
    }))
    const fish = fishEls.map((el) => ({
      el,
      body: el.querySelector('[data-body]'),
      tail: el.querySelector('[data-fishtail]'),
      clip: jLayer.querySelector(`#${el.dataset.clip} rect`),
      active: false,
    }))
    const rings = ringEls.map((el) => ({ el, active: false }))
    const drops = dropEls.map((el) => ({ el, active: false }))
    const crowns = crownEls.map((el) => ({ el, active: false }))
    const take = (pool) => pool.find((p) => !p.active)

    const ring = (x, y, r1, delay = 0, dur = 1.4) => {
      const p = take(rings)
      if (p) Object.assign(p, { active: true, x, y, r1, t: -delay, dur })
    }
    const drop = (x, y, vx, vy, r) => {
      const p = take(drops)
      if (p) Object.assign(p, { active: true, x, y, vx, vy, r, floor: y + 1, t: 0 })
      return p
    }
    const splash = (x, y, s, size) => {
      // size: 0 a nervous bulge, 1 a fish leaving, 2 a fish landing
      if (size === 0) {
        ring(x, y, 8 * s, 0, 1)
        return
      }
      const big = size === 2
      ring(x, y, (big ? 22 : 14) * s, 0)
      ring(x, y, (big ? 15 : 9) * s, 0.16)
      if (big) ring(x, y, 30 * s, 0.38, 1.8)
      const n = big ? 9 : 5
      for (let i = 0; i < n; i++) {
        const side = (Math.random() - 0.5) * 2
        drop(x + side * 3 * s, y, side * (18 + Math.random() * 34) * s, -(70 + Math.random() * (big ? 95 : 60)) * Math.sqrt(s), (0.7 + Math.random() * 0.6) * s)
      }
      if (big) {
        const c = take(crowns)
        if (c) Object.assign(c, { active: true, x, y, s, t: 0 })
      }
    }

    const launch = (slot, opts) => {
      const { x0, y0, x1, y1, h, scale, shadow, hops = 0 } = opts
      Object.assign(slot, {
        active: true, x0, y0, x1, y1, h, scale, shadow, hops,
        T: 2 * Math.sqrt((2 * h) / G),
        t: 0,
        cx: undefined,
        dir: x1 >= x0 ? 1 : -1,
        sprayAt: 0,
        fry: !shadow,
      })
      slot.el.setAttribute('visibility', 'visible')
      splash(x0, y0, scale / (slot.fry ? 0.55 : 0.95), slot.fry ? 0 : 1)
    }

    // Plan a leap from a shadow that is in a clear spot, preferring the middle of the river.
    const planLeap = () => {
      const slot = fish.slice(0, BIG).find((p) => !p.active)
      if (!slot) return false
      const bx = boatX()
      const middleOnly = Math.random() < 0.6
      const options = shadows.filter((s) => {
        if (s.mode !== 'swim') return false
        // Phones see x 306–894, and the hero's example chips cover the lower water there.
        if (middleOnly && (s.x < 330 || s.x > 870 || s.y > 418)) return false
        // Room for the rise (about 20 units) and the longest leap ahead of it.
        const dir = Math.cos(s.heading) >= 0 ? 1 : -1
        const sc = depthScale(s.y)
        return spotOK(s.x + dir * 20 * sc, s.y, bx) && spotOK(s.x + dir * (82 * sc), s.y, bx)
      })
      if (!options.length) return false
      const s = options[Math.floor(Math.random() * options.length)]
      s.mode = 'rise'
      s.t = 0
      s.dir = Math.cos(s.heading) >= 0 ? 1 : -1
      s.slot = slot
      slot.active = true // reserved while the fish rises
      slot.reserved = true
      return true
    }

    const planFry = () => {
      const free = fish.slice(BIG).filter((p) => !p.active)
      if (free.length < 3) return false
      const bx = boatX()
      for (let tries = 0; tries < 8; tries++) {
        const x = 340 + Math.random() * 520
        const y = 382 + Math.random() * 36
        const dir = Math.random() < 0.5 ? 1 : -1
        const s = depthScale(y)
        if (!spotOK(x, y, bx) || !spotOK(x + dir * 60 * s, y, bx)) continue
        const count = 3 + Math.floor(Math.random() * 2)
        free.slice(0, count).forEach((slot, i) => {
          slot.reserved = true
          slot.active = true
          slot.wait = i * 0.13 + Math.random() * 0.05
          slot.pending = { x0: x - dir * i * 6 * s, y0: y + (Math.random() - 0.5) * 5, dir, s, hops: 1 + Math.floor(Math.random() * 2) }
        })
        return true
      }
      return false
    }

    const fryHop = (slot, x0, y0, dir, s, hops) => {
      const d = (12 + Math.random() * 8) * s
      launch(slot, { x0, y0, x1: x0 + dir * d, y1: y0 + (Math.random() - 0.5) * 2, h: (6 + Math.random() * 4) * s, scale: 0.3 * s, hops })
    }

    let nextLeap = 1.6
    let nextFry = 5 + Math.random() * 4
    let clock = 0

    const step = (dt) => {
      clock += dt
      if (clock > nextLeap) nextLeap = clock + (planLeap() ? 3 + Math.random() * 3.5 : 0.3)
      if (clock > nextFry) nextFry = clock + (planFry() ? 8 + Math.random() * 7 : 0.6)

      for (const s of shadows) {
        s.t += dt
        if (s.mode === 'swim' || s.mode === 'surface') {
          s.heading += (Math.random() - 0.5) * dt * 1.6
          // Steer back inside the river.
          const turn = (target) => {
            let diff = target - s.heading
            diff = Math.atan2(Math.sin(diff), Math.cos(diff))
            s.heading += clamp(diff, -1, 1) * dt * 1.4
          }
          if (s.x < 60) turn(0)
          else if (s.x > 1140) turn(Math.PI)
          if (s.y < 382) turn(Math.cos(s.heading) >= 0 ? 0.6 : Math.PI - 0.6)
          else if (s.y > 444) turn(Math.cos(s.heading) >= 0 ? -0.6 : Math.PI + 0.6)
          s.speed = lerp(s.speed, s.base, Math.min(1, dt * 0.8))
          if (s.mode === 'surface') {
            // Out of sight for a moment as it dives, then a fading shape swimming off.
            s.opacity = s.t < 0.25 ? 0 : lerp(0.38, 0.2, clamp((s.t - 0.25) / 1.2, 0, 1))
            if (s.t > 1.6) s.mode = 'swim'
          } else s.opacity = 0.2
        } else if (s.mode === 'rise') {
          // Speeding up towards the surface, darker as it nears it, levelling out to leap.
          const k = clamp(s.t / 0.7, 0, 1)
          const target = s.dir === 1 ? 0 : Math.PI
          let diff = target - s.heading
          diff = Math.atan2(Math.sin(diff), Math.cos(diff))
          s.heading += diff * Math.min(1, dt * 6)
          s.speed = lerp(s.speed, 34 * depthScale(s.y), Math.min(1, dt * 5))
          s.opacity = 0.2 + 0.38 * k
          if (s.t > 0.48 && !s.bulged) {
            s.bulged = true
            splash(s.x + s.dir * 6, s.y, depthScale(s.y), 0)
          }
          if (s.t > 0.7) {
            const sc = depthScale(s.y)
            const d = (36 + Math.random() * 26) * sc
            const slot = s.slot
            slot.reserved = false
            s.bulged = false
            if (spotOK(s.x, s.y, boatX()) && spotOK(s.x + s.dir * d, s.y, boatX())) {
              launch(slot, { x0: s.x, y0: s.y, x1: s.x + s.dir * d, y1: s.y + (Math.random() - 0.5) * 6, h: (24 + Math.random() * 20) * sc, scale: 0.95 * sc, shadow: s })
              s.mode = 'hidden'
              s.opacity = 0
            } else {
              slot.active = false // the way is blocked now (the boat drifted in): it just dives again
              s.mode = 'swim'
              nextLeap = Math.min(nextLeap, clock + 0.4) // and another fish tries soon
            }
          }
        }
        if (s.mode !== 'hidden') {
          const vx = Math.cos(s.heading) * s.speed
          const vy = Math.sin(s.heading) * s.speed * 0.35
          s.x += vx * dt
          s.y += vy * dt
          s.tailPhase += dt * (5 + s.speed * 0.45)
        }
      }

      for (const p of fish) {
        if (!p.active) continue
        if (p.reserved) {
          if (p.pending) {
            p.wait -= dt
            if (p.wait <= 0) {
              const { x0, y0, dir, s, hops } = p.pending
              p.pending = null
              p.reserved = false
              fryHop(p, x0, y0, dir, s, hops)
            }
          }
          continue
        }
        p.t += dt
        const u = p.t / p.T
        if (u >= 1) {
          if (p.fry) {
            splash(p.x1, p.y1, p.scale / 0.55, 0)
            if (p.hops > 0) {
              fryHop(p, p.x1, p.y1, p.dir, p.scale / 0.3, p.hops - 1)
              continue
            }
          } else {
            splash(p.x1, p.y1, p.scale / 0.95, 2)
            const s = p.shadow
            Object.assign(s, { x: p.x1, y: p.y1, mode: 'surface', t: 0, speed: 26 * depthScale(p.y1), heading: p.dir === 1 ? 0.15 : Math.PI - 0.15 })
          }
          p.active = false
          p.el.setAttribute('visibility', 'hidden')
          continue
        }
        p.bx = lerp(p.x0, p.x1, u)
        p.by = lerp(p.y0, p.y1, u)
        p.cx = p.bx
        p.cy = p.by - 4 * p.h * u * (1 - u)
        if (!p.fry && u > 0.06 && u < 0.4 && p.t > p.sprayAt) {
          // Drops shed from the tail on the way up.
          p.sprayAt = p.t + 0.045
          const d = drop(p.cx - p.dir * 8 * p.scale, p.cy + 2 * p.scale, -p.dir * (6 + Math.random() * 14) * p.scale, -(10 + Math.random() * 30) * p.scale, 0.55 * p.scale + 0.25)
          if (d) d.floor = p.by + 1
        }
      }

      for (const r of rings) {
        if (!r.active) continue
        r.t += dt
        if (r.t > r.dur) r.active = false
      }
      for (const d of drops) {
        if (!d.active) continue
        d.t += dt
        d.vy += G * dt
        d.x += d.vx * dt
        d.y += d.vy * dt
        if ((d.vy > 0 && d.y > d.floor) || d.t > 1.4) d.active = false
      }
      for (const c of crowns) {
        if (!c.active) continue
        c.t += dt
        if (c.t > 0.42) c.active = false
      }
    }

    const draw = () => {
      for (const s of shadows) {
        if (!s.el) continue
        s.el.setAttribute('opacity', f(s.opacity))
        if (s.mode === 'hidden') continue
        s.el.setAttribute('transform', shadowTransform(s.x, s.y, s.heading))
        s.tail?.setAttribute('transform', `rotate(${f(Math.sin(s.tailPhase) * 20)})`)
      }
      for (const p of fish) {
        if (!p.active || p.reserved) continue
        if (p.cx === undefined) continue
        const u = clamp(p.t / p.T, 0, 1)
        const vx = Math.abs(p.x1 - p.x0) / p.T
        const vy = (p.y1 - p.y0) / p.T - (4 * p.h * (1 - 2 * u)) / p.T
        const angle = Math.atan2(vy, vx) * DEG
        p.body.setAttribute('transform', `translate(${f(p.cx)} ${f(p.cy)}) scale(${f(p.dir * p.scale)} ${f(p.scale)}) rotate(${f(angle)})`)
        p.tail?.setAttribute('transform', `rotate(${f(Math.sin(p.t * 30) * 24 * (1 - u * 0.6))})`)
        // Hide what is still under the surface (the surface under the fish is the base line).
        p.clip?.setAttribute('height', f(p.by + 0.6 + 2000))
      }
      for (const r of rings) {
        if (!r.active || r.t < 0) {
          r.el.setAttribute('visibility', 'hidden')
          continue
        }
        const u = r.t / r.dur
        const e = 1 - (1 - u) * (1 - u) * (1 - u)
        const rx = lerp(1.5, r.r1, e)
        r.el.setAttribute('visibility', 'visible')
        r.el.setAttribute('cx', f(r.x))
        r.el.setAttribute('cy', f(r.y))
        r.el.setAttribute('rx', f(rx))
        r.el.setAttribute('ry', f(rx * 0.28))
        r.el.setAttribute('opacity', f((1 - u) * 0.85))
        r.el.setAttribute('stroke-width', f(lerp(1.4, 0.4, u)))
      }
      for (const d of drops) {
        if (!d.active) {
          d.el.setAttribute('visibility', 'hidden')
          continue
        }
        d.el.setAttribute('visibility', 'visible')
        d.el.setAttribute('cx', f(d.x))
        d.el.setAttribute('cy', f(d.y))
        d.el.setAttribute('r', f(d.r))
        d.el.setAttribute('opacity', f(clamp(1 - d.t / 1.2, 0, 0.95)))
      }
      for (const c of crowns) {
        if (!c.active) {
          c.el.setAttribute('visibility', 'hidden')
          continue
        }
        const u = c.t / 0.42
        c.el.setAttribute('visibility', 'visible')
        c.el.setAttribute('transform', `translate(${f(c.x)} ${f(c.y)}) scale(${f(c.s * (0.8 + u * 0.5))} ${f(c.s * Math.sin(Math.PI * Math.min(1, u * 1.15)))})`)
        c.el.setAttribute('opacity', f(0.9 * (1 - u * u)))
      }
    }

    hideAll()
    let frame = 0
    let last = 0
    let onScreen = true
    const tick = (now) => {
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
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
    }
  }, [paused])

  return { shadowLayer, jumpLayer }
}

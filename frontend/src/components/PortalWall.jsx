import { useEffect, useRef, useState } from 'react'
import { portalWall } from '../content/landing'
import Icon from '../Icon'

// "Many government sites, one address": home-page screenshots of real Bangladesh government
// sites (public/portals/; list in content/landing.js) on a large, slowly spinning globe
// across a full-width dark-green band, after america.gov's "29,000 websites into one" orbit.
// Each site appears several times, spread evenly over the sphere (Fibonacci lattice). The
// globe turns about a near-vertical axis, so cards sweep across the front, large and
// bright, and round the back, small and faded. The stage is wider than tall, so the globe
// has its own horizontal and vertical radii (an ellipsoid) and fills the band to its
// edges. Styled in LandingPage.css (.lp-wall*).
//
// Driven by requestAnimationFrame rather than CSS keyframes, so one function (place) draws
// both the moving frames and the still frame shown when motion is off (the landing turns
// every CSS animation off then). Only transform, opacity and stacking change per frame.
// Runs only while playing, on screen and with motion allowed; the pause button is there
// because the motion lasts longer than five seconds (WCAG 2.2.2).

const COPIES = 6 // each site appears this many times on the sphere
const SPEED = 0.035 // radians per second: one turn in about three minutes
const START_ANGLE = 0.75
const TILT = -0.13 // radians: the axis leans slightly toward the viewer
const CAMERA = 2.7 // perspective distance, in sphere radii
const SPREAD_X = 0.43 // horizontal radius, as a share of the stage width
const SPREAD_Y = 0.6 // vertical radius, as a share of the stage height
const CARD = 0.2 // base card width, as a share of the card scale (see cardScale)
const RATIO = 300 / 480 // screenshot height / width
const CENTER_Y = 0.5 // vertical centre of the sphere, as a share of the stage height
const MAX_SCALE = 1.06 * (0.72 + 16 / 28) // largest card: front depth times the largest size

const TOTAL = portalWall.sites.length * COPIES

const POINTS = Array.from({ length: TOTAL }, (_, index) => {
  const y = 1 - (2 * (index + 0.5)) / TOTAL
  const ring = Math.sqrt(1 - y * y)
  const angle = index * Math.PI * (3 - Math.sqrt(5))
  return {
    site: portalWall.sites[index % portalWall.sites.length],
    x: ring * Math.cos(angle),
    y: y * 0.98,
    z: ring * Math.sin(angle),
    size: 0.72 + ((index * 13) % 17) / 28, // per-card size, so the field isn't uniform
  }
})

// Cards size with the smaller side, so a wide band doesn't blow them up.
const cardScale = (width, height) => Math.min(width, height * 1.4)

function place(nodes, angle, width, height) {
  const cosA = Math.cos(angle)
  const sinA = Math.sin(angle)
  const cosT = Math.cos(TILT)
  const sinT = Math.sin(TILT)
  const unit = cardScale(width, height) * CARD
  const base = unit * MAX_SCALE // the cards' laid-out width; transforms only shrink it
  POINTS.forEach((point, index) => {
    const node = nodes[index]
    if (!node) return
    // Turn about the vertical axis, then lean the axis.
    const x1 = point.x * cosA + point.z * sinA
    const z1 = -point.x * sinA + point.z * cosA
    const y2 = point.y * cosT - z1 * sinT
    const z2 = point.y * sinT + z1 * cosT // +1 faces the viewer
    const depth = (z2 + 1) / 2 // 0 at the back, 1 at the front
    const perspective = CAMERA / (CAMERA - z2 * 0.88)
    const cardWidth = unit * (0.26 + depth * 0.8) * point.size
    const cx = width * (0.5 + x1 * SPREAD_X * perspective)
    const cy = height * (CENTER_Y + y2 * SPREAD_Y * perspective)
    const scale = cardWidth / base
    node.style.transform = `translate(${(cx - base / 2).toFixed(1)}px, ${(cy - (base * RATIO) / 2).toFixed(1)}px) scale(${scale.toFixed(4)})`
    // Far cards dim and fade toward the dark background (brightness × opacity in one value).
    node.style.opacity = ((0.65 + depth * 0.35) * (0.55 + depth * 0.45)).toFixed(3)
    const order = String(Math.round(depth * 800))
    if (node.style.zIndex !== order) node.style.zIndex = order
  })
}

export default function PortalWall({ motionOff }) {
  const stageRef = useRef(null)
  const nodesRef = useRef([])
  const angleRef = useRef(START_ANGLE)
  const sizeRef = useRef({ width: 1200, height: 640 })
  const [playing, setPlaying] = useState(true)
  const [onScreen, setOnScreen] = useState(false)
  const running = playing && onScreen && !motionOff

  // Card size and globe scale with the stage, so phones see the same composition.
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return undefined
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      sizeRef.current = { width, height }
      stage.style.setProperty('--lp-wall-card', `${(cardScale(width, height) * CARD * MAX_SCALE).toFixed(1)}px`)
      place(nodesRef.current, angleRef.current, width, height)
    })
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return undefined
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!running) {
      place(nodesRef.current, angleRef.current, sizeRef.current.width, sizeRef.current.height)
      return undefined
    }
    let frame = 0
    let last = performance.now()
    const tick = (now) => {
      // Cap the step so a long gap (tab in the background) doesn't jump the globe.
      angleRef.current += (Math.min(now - last, 100) / 1000) * SPEED
      last = now
      place(nodesRef.current, angleRef.current, sizeRef.current.width, sizeRef.current.height)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [running])

  return (
    <div className="lp-wall-stage" ref={stageRef}>
      <div aria-hidden="true" className="lp-wall-field">
        {POINTS.map((point, index) => (
          <div className="lp-wall-card" key={index} ref={(node) => { nodesRef.current[index] = node }}>
            <img alt="" decoding="async" height="300" loading="lazy" src={`/portals/${point.site.id}.webp`} width="480" />
          </div>
        ))}
      </div>

      {!motionOff && (
        <button
          aria-label={playing ? 'অ্যানিমেশন থামান' : 'অ্যানিমেশন চালু করুন'}
          className="lp-wall-pause"
          onClick={() => setPlaying((value) => !value)}
          type="button"
        >
          <Icon name={playing ? 'pause' : 'play'} size={20} />
        </button>
      )}
    </div>
  )
}

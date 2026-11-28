// Shapla (white water lily, Nymphaea nouchali) — Bangladesh's national flower.
// Drawn side-on as it sits on a pond: notched round pad, green-backed sepals, two rows of
// white petals blushing pink at the tips, and a gold centre. <ShaplaDefs /> must be rendered
// once on the page; the flowers reference its gradients by id.

const petal = (length, width) => (
  `M0 0 C ${-width} ${-length * 0.25} ${-width * 0.75} ${-length * 0.8} 0 ${-length} ` +
  `C ${width * 0.75} ${-length * 0.8} ${width} ${-length * 0.25} 0 0Z`
)

export function ShaplaDefs() {
  return (
    <svg aria-hidden="true" height="0" style={{ position: 'absolute' }} width="0">
      <defs>
        <linearGradient id="shapla-petal" x1="0" x2="0" y1="1" y2="0">
          <stop offset="0" stopColor="#eef3e6" />
          <stop offset=".45" stopColor="#ffffff" />
          <stop offset="1" stopColor="#f7d9e3" />
        </linearGradient>
        <linearGradient id="shapla-petal-front" x1="0" x2="0" y1="1" y2="0">
          <stop offset="0" stopColor="#f4f7ee" />
          <stop offset=".55" stopColor="#ffffff" />
          <stop offset="1" stopColor="#fbe7ee" />
        </linearGradient>
        <linearGradient id="shapla-sepal" x1="0" x2="0" y1="1" y2="0">
          <stop offset="0" stopColor="#4f7f4a" />
          <stop offset="1" stopColor="#a9c38c" />
        </linearGradient>
        <radialGradient cx=".45" cy=".4" id="shapla-pad" r=".7">
          <stop offset="0" stopColor="#6fa35f" />
          <stop offset=".7" stopColor="#4c8048" />
          <stop offset="1" stopColor="#3a6a3b" />
        </radialGradient>
        <radialGradient cx=".5" cy=".4" id="shapla-centre" r=".6">
          <stop offset="0" stopColor="#ffe27a" />
          <stop offset="1" stopColor="#e9b62c" />
        </radialGradient>
      </defs>
    </svg>
  )
}

export function LilyPad({ x = 0, y = 0, rx = 26, ry = 7, rotate = 0 }) {
  const point = (degrees) => {
    const radians = (degrees * Math.PI) / 180
    return `${(rx * Math.cos(radians)).toFixed(1)} ${(ry * Math.sin(radians)).toFixed(1)}`
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <path d={`M0 0 L${point(98)} A ${rx} ${ry} 0 1 1 ${point(82)} Z`} fill="url(#shapla-pad)" stroke="#36633a" strokeWidth=".8" />
      <g opacity=".28" stroke="#d9ecc8" strokeWidth=".7">
        <path d={`M0 0 L${point(200)}`} />
        <path d={`M0 0 L${point(250)}`} />
        <path d={`M0 0 L${point(300)}`} />
        <path d={`M0 0 L${point(345)}`} />
      </g>
    </g>
  )
}

export function Shapla({ x = 0, y = 0, scale = 1, pad = true, className = '' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {pad && <LilyPad rx={30} ry={8} x={-2} y={3} />}
      <g className={className}>
        <g transform="scale(1 .92)">
          {[-80, 80].map((angle) => (
            <path d={petal(24, 6)} fill="url(#shapla-sepal)" key={`s${angle}`} transform={`rotate(${angle})`} />
          ))}
          {[-62, -38, -14, 14, 38, 62].map((angle) => (
            <path d={petal(31, 7)} fill="url(#shapla-petal)" key={`b${angle}`} stroke="#e6d8de" strokeWidth=".6" transform={`rotate(${angle})`} />
          ))}
          <ellipse cx="0" cy="-10" fill="url(#shapla-centre)" rx="7.5" ry="4" />
          <g stroke="#e0a91f" strokeLinecap="round" strokeWidth="1.1">
            <path d="M-4 -11 l-1 -5 M-1.5 -12 l-.3 -5.5 M1.5 -12 l.3 -5.5 M4 -11 l1 -5" />
          </g>
          {[[-50, 27], [-25, 27], [0, 20], [25, 27], [50, 27]].map(([angle, length]) => (
            <path d={petal(length, 7.5)} fill="url(#shapla-petal-front)" key={`f${angle}`} stroke="#e6d8de" strokeWidth=".6" transform={`rotate(${angle})`} />
          ))}
        </g>
      </g>
    </g>
  )
}

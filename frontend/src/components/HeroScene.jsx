import { useEffect, useRef } from 'react'
import { BharCarrier, Egret, EgretStyles, PaddyField, PloughTeam, Transplanter } from './HeroField'
import { LilyPad, Shapla } from './Shapla'
import './HeroScene.css'

// গ্রামবাংলা — a rural Bangladeshi morning for the hero (docs/WHITE-LABEL-TEMPLATE-PLAN.md §1.5):
// red sun over the tree line, a homestead with thatched huts, haystack and banana plants,
// taal palms, paddy plots divided by aal with farmers at work (transplanting, ploughing with
// bullocks, carrying paddy on a bhar) and egrets walking and pecking among them (HeroField.jsx),
// a rickshaw on the village road, a country boat with its chhoi and boatman, white shapla on
// the river, and kash flowers on the bank. On phones only the middle of the scene shows
// (about x 306–894 of 1200 at 375px), so the main figures sit there.

function TaalPalm({ x, y, height = 150 }) {
  const fronds = [-150, -125, -100, -80, -55, -30, -10]
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="scene-sway">
      <path d={`M0 0 C -3 ${-height * 0.4} 3 ${-height * 0.7} 0 ${-height}`} fill="none" stroke="#5f4b37" strokeWidth="5" />
      <g transform={`translate(0 ${-height})`}>
        {fronds.map((angle) => (
          <path
            d="M0 0 C 8 -6 22 -8 34 -2 C 22 -2 10 2 0 0Z"
            fill="#3f6a45"
            key={angle}
            transform={`rotate(${angle})`}
          />
        ))}
        <circle cx="0" cy="0" fill="#2f5236" r="5" />
      </g>
      </g>
    </g>
  )
}

function BananaPlant({ x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="scene-sway">
      <path d="M0 0 C -1 -14 1 -30 0 -44" fill="none" stroke="#7a9a4e" strokeWidth="6" strokeLinecap="round" />
      {[
        'M0 -44 C -14 -62 -34 -62 -44 -48 C -30 -54 -14 -52 0 -44Z',
        'M0 -44 C 12 -64 34 -66 46 -50 C 32 -56 14 -54 0 -44Z',
        'M0 -40 C -18 -46 -36 -38 -40 -24 C -28 -36 -14 -38 0 -40Z',
        'M0 -40 C 18 -48 36 -40 42 -26 C 30 -36 14 -38 0 -40Z',
        'M0 -46 C -4 -62 0 -76 8 -84 C 6 -70 4 -58 0 -46Z',
      ].map((d) => <path d={d} fill="#7fb05a" key={d} stroke="#5f8f43" strokeWidth=".8" />)}
      </g>
    </g>
  )
}

function Hut({ x, y, width = 96, wall = 38, flip = false }) {
  const half = width / 2
  return (
    <g transform={`translate(${x} ${y}) ${flip ? 'scale(-1 1)' : ''}`}>
      <rect fill="#c8935f" height={wall} width={width - 16} x={-half + 8} y={-wall} />
      <rect fill="#b37f4f" height={wall} width="14" x={half - 22} y={-wall} />
      <rect fill="#5a3b22" height={wall * 0.62} rx="1.5" width="15" x={-half + 22} y={-wall * 0.62} />
      <rect fill="#4a3020" height="8" width="10" x={-half + 48} y={-wall * 0.7} />
      <path d={`M${-half - 6} ${-wall + 2} Q 0 ${-wall - 46} ${half + 6} ${-wall + 2} L ${half - 4} ${-wall - 4} Q 0 ${-wall - 40} ${-half + 4} ${-wall - 4} Z`} fill="#a87b3b" />
      <path d={`M${-half - 6} ${-wall + 2} Q 0 ${-wall - 46} ${half + 6} ${-wall + 2} Q 0 ${-wall - 18} ${-half - 6} ${-wall + 2}Z`} fill="#c99b4f" />
      <g opacity=".45" stroke="#8a6128" strokeWidth="1">
        {[-0.6, -0.3, 0, 0.3, 0.6].map((t) => (
          <path d={`M${t * half} ${-wall - 22 + Math.abs(t) * 16} L ${t * half * 1.15} ${-wall + 1}`} key={t} />
        ))}
      </g>
    </g>
  )
}

function Haystack({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 -64 V 4" stroke="#6b5136" strokeWidth="2.5" />
      <path d="M-24 0 C -26 -30 -12 -54 0 -58 C 12 -54 26 -30 24 0Z" fill="#dcb257" />
      <path d="M-24 0 C -26 -30 -12 -54 0 -58 C -6 -40 -10 -20 -8 0Z" fill="#e8c46c" />
      <g opacity=".5" stroke="#b98d33" strokeWidth="1"><path d="M-18 -20 q 18 -6 36 0 M-21 -8 q 21 -6 42 0 M-12 -36 q 12 -5 24 0" fill="none" /></g>
    </g>
  )
}

function KashPhool({ x, y, flip = false, scale = 1 }) {
  const stems = [[-18, 70, -8], [-8, 92, -3], [2, 80, 4], [12, 100, 8], [22, 74, 12], [30, 60, 16]]
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
      <g className="scene-kash">
        {stems.map(([dx, h, lean]) => (
          <g key={dx}>
            <path d={`M${dx} 0 Q ${dx + lean * 0.3} ${-h * 0.6} ${dx + lean} ${-h}`} fill="none" stroke="#8aa36a" strokeWidth="1.6" />
            <path
              d={`M${dx + lean} ${-h} C ${dx + lean - 6} ${-h - 8} ${dx + lean - 4} ${-h - 26} ${dx + lean + 3} ${-h - 36} C ${dx + lean + 7} ${-h - 24} ${dx + lean + 6} ${-h - 8} ${dx + lean} ${-h}Z`}
              fill="#fbfaf4"
              opacity=".95"
            />
          </g>
        ))}
        <path d="M-26 0 C -10 -30 -2 -40 4 -46 M38 0 C 26 -26 20 -36 16 -44" fill="none" stroke="#7d9a5c" strokeWidth="2" />
      </g>
    </g>
  )
}

export default function HeroScene({ paused }) {
  const svgRef = useRef(null)

  useEffect(() => {
    const svg = svgRef.current
    if (!svg?.pauseAnimations) return
    if (paused) svg.pauseAnimations()
    else svg.unpauseAnimations()
  }, [paused])

  return (
    <svg aria-hidden="true" className="scene-art" preserveAspectRatio="xMidYMax slice" ref={svgRef} viewBox="0 0 1200 470">
      <EgretStyles />
      <defs>
        <linearGradient id="scene-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#f5efe3" />
          <stop offset=".55" stopColor="#fbe7d4" />
          <stop offset="1" stopColor="#f3ead8" />
        </linearGradient>
        <radialGradient id="scene-glow">
          <stop offset="0" stopColor="#f42a41" stopOpacity=".22" />
          <stop offset="1" stopColor="#f42a41" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="scene-river" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#d6e6e2" />
          <stop offset="1" stopColor="#a8c7c6" />
        </linearGradient>
        <linearGradient id="scene-bank" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8fb06e" />
          <stop offset="1" stopColor="#6f9356" />
        </linearGradient>
        <clipPath id="scene-clip"><rect height="470" width="1200" /></clipPath>
      </defs>
      <g clipPath="url(#scene-clip)">
        <rect fill="url(#scene-sky)" height="470" width="1200" />

        <g className="scene-sun">
          <circle cx="800" cy="214" fill="url(#scene-glow)" r="150" />
          <circle cx="800" cy="214" fill="#f42a41" opacity=".9" r="68" />
        </g>

        <g className="scene-clouds" fill="#ffffff" opacity=".75">
          <ellipse cx="300" cy="96" rx="60" ry="12" /><ellipse cx="330" cy="88" rx="34" ry="12" />
          <ellipse cx="980" cy="70" rx="70" ry="11" /><ellipse cx="1010" cy="62" rx="36" ry="11" />
        </g>

        <g className="scene-birds" fill="none" stroke="#3a4a40" strokeLinecap="round" strokeWidth="1.8">
          <path d="M0 80 q 8 -8 16 0 q 8 -8 16 0" />
          <path d="M40 60 q 6 -6 12 0 q 6 -6 12 0" />
          <path d="M28 104 q 6 -6 12 0 q 6 -6 12 0" />
          <path d="M70 88 q 5 -5 10 0 q 5 -5 10 0" />
        </g>

        {/* distant tree line, in haze */}
        <path d="M0 214 C 60 196 110 204 170 192 C 230 182 290 200 350 190 C 430 176 500 200 580 192 C 660 184 720 206 780 200 C 860 190 920 204 1000 192 C 1070 182 1130 198 1200 188 V 250 H 0 Z" fill="#a9c2a4" opacity=".7" />
        <path d="M0 232 C 90 214 160 224 240 214 C 340 202 420 226 520 220 C 640 212 740 228 860 220 C 960 212 1060 226 1200 216 V 262 H 0 Z" fill="#7fa37f" opacity=".75" />

        <TaalPalm height={150} x={120} y={262} />
        <TaalPalm height={118} x={160} y={264} />
        <TaalPalm height={160} x={1090} y={262} />
        <TaalPalm height={84} x={690} y={268} />
        <g fill="#4f7d55">
          <ellipse cx="1000" cy="248" rx="58" ry="26" /><ellipse cx="1050" cy="244" rx="36" ry="22" /><ellipse cx="1150" cy="250" rx="50" ry="22" />
        </g>

        {/* homestead */}
        <path d="M150 268 C 250 254 400 254 520 266 Z" fill="#c9b17f" />
        <Hut wall={30} width={74} x={352} y={262} />
        <BananaPlant scale={0.9} x={206} y={268} />
        <Hut x={280} y={270} />
        <Haystack x={436} y={268} />
        <BananaPlant scale={1.05} x={492} y={272} />

        {/* flag at the village school */}
        <g transform="translate(560 150)">
          <rect fill="#5b4a3a" height="122" width="3.5" x="0" y="0" />
          <path d="M3.5 4 C 20 0 40 8 60 4 C 76 1 86 4 96 6 L 96 62 C 86 60 76 57 60 60 C 40 64 20 56 3.5 60 Z" fill="var(--color-flag-green)">
            <animate
              attributeName="d"
              dur="3s"
              repeatCount="indefinite"
              values="M3.5 4 C 20 0 40 8 60 4 C 76 1 86 4 96 6 L 96 62 C 86 60 76 57 60 60 C 40 64 20 56 3.5 60 Z;M3.5 4 C 20 8 40 0 60 6 C 76 10 86 6 96 2 L 96 58 C 86 62 76 66 60 62 C 40 56 20 64 3.5 60 Z;M3.5 4 C 20 0 40 8 60 4 C 76 1 86 4 96 6 L 96 62 C 86 60 76 57 60 60 C 40 64 20 56 3.5 60 Z"
            />
          </path>
          <circle cx="46" cy="32" fill="var(--color-flag-red)" r="17">
            <animate attributeName="cy" dur="3s" repeatCount="indefinite" values="32;33.5;32" />
          </circle>
        </g>

        {/* paddy land, farmers and egrets, far to near */}
        <PaddyField />
        <BharCarrier distance={1500} scale={0.5} x={200} y={277} />
        <Egret delay={5} distance={40} duration={20} scale={0.42} x={980} y={287} />
        <PloughTeam scale={1.25} x={532} y={307} />
        <Egret delay={11} distance={60} duration={18} scale={0.5} x={760} y={302} />
        <Egret delay={3} distance={50} duration={19} scale={0.62} x={252} y={334} />
        <Transplanter delay={0} scale={1.15} x={304} y={334} />
        <Transplanter cloth="#b8452f" delay={1.1} scale={1.05} woman x={372} y={327} />
        <Transplanter cloth="#3d6a4a" delay={2.2} scale={1.2} top="#d9cfb6" x={436} y={337} />
        <Egret delay={9} distance={70} duration={17} scale={0.66} x={540} y={326} />
        <Egret delay={14} distance={56} duration={21} scale={0.72} x={660} y={335} />

        {/* village road and rickshaw */}
        <rect fill="#dfcaa0" height="18" width="1200" y="340" />
        <path d="M0 349 H1200" stroke="#cdb789" strokeDasharray="14 12" strokeWidth="2" />
        <rect fill="#9fbf78" height="6" width="1200" y="356" />
        <g className="scene-rickshaw">
          <g transform="translate(0 298) scale(.86)">
            <g className="scene-wheel"><circle cx="20" cy="50" fill="none" r="15" stroke="#2b2b2b" strokeWidth="3" /><path d="M20 35 V65 M5 50 H35 M9 39 L31 61 M31 39 L9 61" stroke="#2b2b2b" strokeWidth="1.2" /></g>
            <g className="scene-wheel"><circle cx="86" cy="50" fill="none" r="15" stroke="#2b2b2b" strokeWidth="3" /><path d="M86 35 V65 M71 50 H101 M75 39 L97 61 M97 39 L75 61" stroke="#2b2b2b" strokeWidth="1.2" /></g>
            <path d="M20 50 L52 30 L86 50" fill="none" stroke="#2b2b2b" strokeWidth="3" />
            <rect fill="#1f7a5c" height="12" rx="3" width="36" x="40" y="18" />
            <path d="M38 18 C 40 -8 76 -10 80 18 Z" fill="#f42a41" />
            <path d="M44 12 C 48 -2 70 -3 74 12" fill="none" stroke="#ffd23f" strokeWidth="3" />
            <path d="M48 6 C 52 0 66 0 70 6" fill="none" stroke="#2b6cd4" strokeWidth="2.5" />
            <circle cx="12" cy="0" fill="#4a3424" r="6" />
            <path d="M12 6 L 16 26 L 20 50 M14 14 L 26 20" fill="none" stroke="#4a3424" strokeLinecap="round" strokeWidth="4" />
          </g>
        </g>

        {/* river */}
        <path d="M0 364 C 220 356 420 372 640 362 C 860 356 1020 372 1200 362 V 470 H 0 Z" fill="url(#scene-river)" />
        <g opacity=".35" stroke="#f26a7a" strokeLinecap="round" strokeWidth="3">
          <path d="M760 378 h 80" /><path d="M772 390 h 56" /><path d="M786 402 h 28" />
        </g>
        <g fill="none" opacity=".6" stroke="#ffffff" strokeWidth="2">
          <path className="scene-ripple" d="M120 394 h80" />
          <path className="scene-ripple" d="M430 422 h120" style={{ animationDelay: '-1s' }} />
          <path className="scene-ripple" d="M880 404 h90" style={{ animationDelay: '-2s' }} />
          <path className="scene-ripple" d="M640 450 h110" style={{ animationDelay: '-3s' }} />
        </g>

        {/* country boat (nouka) with chhoi and boatman */}
        <g className="scene-boat" transform="translate(560 402)">
          <g className="scene-bob">
            <g transform="scale(.9)">
            <path d="M-92 -6 C -60 18 60 18 92 -6 C 70 4 -70 4 -92 -6Z" fill="#4a3222" />
            <path d="M-92 -6 C -70 4 70 4 92 -6 L 86 -10 C 60 -2 -60 -2 -86 -10Z" fill="#6b4a2f" />
            <path d="M-34 -2 C -34 -34 30 -34 30 -2 Z" fill="#9a7546" />
            <g opacity=".5" stroke="#6f5230" strokeWidth="1.2"><path d="M-24 -2 V -24 M-12 -2 V -29 M0 -2 V -30 M12 -2 V -29 M22 -2 V -24" /></g>
            <path d="M-34 -2 C -34 -34 30 -34 30 -2" fill="none" stroke="#7d5c33" strokeWidth="2" />
            <g transform="translate(62 -8)">
              <path d="M-6 0 L -8 -26 L 6 -26 L 4 0Z" fill="#2f6c8f" />
              <path d="M-8 -26 L -6 -44 L 6 -44 L 6 -26Z" fill="#f1ede4" />
              <circle cx="0" cy="-50" fill="#5a3a24" r="6" />
              <path d="M-14 -36 L 28 40" stroke="#6b5136" strokeLinecap="round" strokeWidth="2.5" />
            </g>
            </g>
          </g>
        </g>

        {/* shapla on the water */}
        <LilyPad rx={24} ry={6} x={120} y={432} />
        <Shapla className="scene-shapla" scale={1.1} x={190} y={420} />
        <Shapla className="scene-shapla" scale={0.8} x={262} y={446} />
        <LilyPad rx={20} ry={5} x={330} y={452} />
        <Shapla className="scene-shapla" scale={0.95} x={1000} y={414} />
        <LilyPad rx={22} ry={6} x={1060} y={436} />
        <Shapla className="scene-shapla" scale={0.7} x={930} y={442} />

        {/* near bank with kash flowers */}
        <path d="M0 470 V 452 C 120 444 220 462 340 456 C 420 452 470 466 520 470 Z" fill="url(#scene-bank)" />
        <path d="M760 470 C 820 458 920 448 1040 452 C 1120 454 1170 446 1200 444 V 470 Z" fill="url(#scene-bank)" />
        <KashPhool scale={0.95} x={46} y={466} />
        <KashPhool flip scale={1.1} x={1150} y={462} />
        <KashPhool scale={0.8} x={1060} y={466} />
      </g>
    </svg>
  )
}

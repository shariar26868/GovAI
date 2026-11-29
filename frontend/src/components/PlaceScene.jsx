// Illustrated scenes for the landing's featured places (content/landing.js → featuredPlaces).
// Drawn from what the places look like, not as generic icons:
// - Cox's Bazar faces west over the Bay of Bengal, so the sun sets over the sea; crescent
//   wooden fishing boats and the beach's umbrella chairs.
// - Sajek: a ridge-top village of stilt cottages above a sea of clouds between hill ranges.
// - Sundarbans: a tidal channel between mangroves with stilt roots and breathing roots
//   (pneumatophores) in the mud, a spotted deer and a country boat.
// - Paharpur (Somapura Mahavihara): a square, three-terraced red-brick monument with
//   projecting central bays and a stairway on the north side, its top ruined, with the low
//   walls of the monks' cells in front. Not a pyramid; check any change against photos.
// The scenes keep the subject in the middle of the frame, because the cards crop them to
// different shapes (preserveAspectRatio slice).

function Sea() {
  return (
    <>
      <defs>
        <linearGradient id="ps-sea-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5f7fa6" />
          <stop offset=".55" stopColor="#e9a27f" />
          <stop offset="1" stopColor="#f8d39c" />
        </linearGradient>
        <radialGradient id="ps-sea-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff1c7" stopOpacity=".95" />
          <stop offset="1" stopColor="#ffd08a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ps-sea-water" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#c98a78" />
          <stop offset=".3" stopColor="#4f7a95" />
          <stop offset="1" stopColor="#24506e" />
        </linearGradient>
        <linearGradient id="ps-sea-wet" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#c9a48b" />
          <stop offset="1" stopColor="#d8b994" />
        </linearGradient>
        <linearGradient id="ps-sea-sand" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#f0dcb4" />
          <stop offset="1" stopColor="#dcbd8c" />
        </linearGradient>
      </defs>
      <rect fill="url(#ps-sea-sky)" height="172" width="400" />
      <circle cx="200" cy="150" fill="url(#ps-sea-glow)" r="120" />
      <g fill="#f7c7a1" opacity=".55">
        <ellipse cx="110" cy="70" rx="70" ry="5" />
        <ellipse cx="300" cy="96" rx="80" ry="4" />
        <ellipse cx="160" cy="112" rx="50" ry="3" />
      </g>
      <circle cx="200" cy="152" fill="#ffe8b3" r="24" />
      <g fill="none" stroke="#3b3b4a" strokeLinecap="round" strokeWidth="1.6">
        <path d="M132 82q5-4 9 0q4-4 9 0" />
        <path d="M156 96q4-3 7 0q3-3 7 0" />
        <path d="M250 70q4-3 7 0q3-3 7 0" />
      </g>
      <rect fill="url(#ps-sea-water)" height="80" width="400" y="168" />
      <g fill="#ffe2a8">
        <rect height="2.4" opacity=".9" rx="1.2" width="44" x="178" y="174" />
        <rect height="2" opacity=".75" rx="1" width="34" x="183" y="182" />
        <rect height="2" opacity=".6" rx="1" width="52" x="174" y="191" />
        <rect height="2" opacity=".45" rx="1" width="28" x="186" y="201" />
        <rect height="2" opacity=".3" rx="1" width="40" x="180" y="212" />
      </g>
      <g fill="#24263a">
        <path d="M236 182q18 7 40 0l5-7q-3 9-7 11q-18 6-35 0q-3-1-6-8Z" />
        <path d="M252 180v-14l12 12" fill="none" stroke="#24263a" strokeWidth="1.5" />
        <path d="M98 196q12 5 26 0l3-5q-2 6-5 8q-12 4-22 0q-2-1-4-6Z" opacity=".8" />
      </g>
      <g fill="none" stroke="#fff" strokeLinecap="round">
        <path d="M0 214q60-6 120 0t140-2t140 2" opacity=".35" strokeWidth="2" />
        <path d="M20 226q70-5 150 1t230-3" opacity=".5" strokeWidth="2.4" />
      </g>
      <path d="M0 236q100-10 200-2t200-4v70H0Z" fill="url(#ps-sea-wet)" />
      <path d="M0 236q100-10 200-2t200-4" fill="none" opacity=".9" stroke="#fff" strokeWidth="3" />
      <path d="M0 258q120-10 230-2t170-4v48H0Z" fill="url(#ps-sea-sand)" />
      <g>
        <path d="M126 258v-24" stroke="#5d4a36" strokeWidth="2" />
        <path d="M104 238q22-20 44 0Z" fill="#1f7a63" />
        <path d="M115 238q11-20 22 0Z" fill="#f2c14e" />
        <path d="M112 270l26-6l6 6" fill="none" stroke="#7a5b3a" strokeWidth="3" />
        <path d="M282 262v-24" stroke="#5d4a36" strokeWidth="2" />
        <path d="M260 242q22-20 44 0Z" fill="#c8453a" />
        <path d="M271 242q11-20 22 0Z" fill="#f4efe4" />
        <path d="M268 274l26-6l6 6" fill="none" stroke="#7a5b3a" strokeWidth="3" />
      </g>
    </>
  )
}

function Hill() {
  return (
    <>
      <defs>
        <linearGradient id="ps-hill-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#9fc3dc" />
          <stop offset=".7" stopColor="#e7eef0" />
          <stop offset="1" stopColor="#fbf1dc" />
        </linearGradient>
        <radialGradient id="ps-hill-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fffbea" />
          <stop offset="1" stopColor="#fffbea" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ps-hill-cloud" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#e6edf0" />
        </linearGradient>
        <linearGradient id="ps-hill-ridge" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#3f7350" />
          <stop offset="1" stopColor="#21452f" />
        </linearGradient>
      </defs>
      <rect fill="url(#ps-hill-sky)" height="300" width="400" />
      <circle cx="292" cy="78" fill="url(#ps-hill-glow)" r="60" />
      <circle cx="292" cy="78" fill="#fff6d8" r="15" />
      <path d="M0 150l40-24l36 14l46-36l52 30l40-18l50 26l44-30l50 28l42-16v66H0Z" fill="#a9bfcc" />
      <path d="M0 170l52-26l40 16l50-28l46 26l48-14l44 22l54-30l66 34v40H0Z" fill="#87a5b2" />
      <path d="M0 186q30-12 60-4t70-6t70 8t70-6t70 6t60-4v40H0Z" fill="url(#ps-hill-cloud)" />
      <g fill="#ffffff" opacity=".9">
        <ellipse cx="60" cy="190" rx="70" ry="12" />
        <ellipse cx="200" cy="194" rx="90" ry="12" />
        <ellipse cx="340" cy="190" rx="80" ry="12" />
      </g>
      <path d="M0 196l38-26l30 16l18-8l16 22Z" fill="#5c8a6c" />
      <path d="M300 200l34-30l26 12l40-18v36Z" fill="#5c8a6c" />
      <path d="M0 238q60-26 120-22t90-8t100 8t90-6v90H0Z" fill="url(#ps-hill-ridge)" />
      <g>
        <path d="M128 218v10M150 216v10M172 212v12M206 206v14M228 208v12M262 212v12" stroke="#3a2c22" strokeWidth="2" />
        <rect fill="#f2e6cf" height="12" width="26" x="125" y="204" />
        <path d="M122 205l16-10l16 10Z" fill="#c0463a" />
        <rect fill="#e8d6b4" height="13" width="28" x="160" y="198" />
        <path d="M157 199l17-11l17 11Z" fill="#2f6f8f" />
        <rect fill="#f2e6cf" height="14" width="30" x="203" y="192" />
        <path d="M199 193l19-12l19 12Z" fill="#c78b2e" />
        <rect fill="#e8d6b4" height="12" width="26" x="246" y="200" />
        <path d="M243 201l16-10l16 10Z" fill="#c0463a" />
        <g fill="#26150c" opacity=".55">
          <rect height="5" width="5" x="135" y="208" />
          <rect height="5" width="5" x="171" y="202" />
          <rect height="5" width="5" x="215" y="197" />
          <rect height="5" width="5" x="256" y="204" />
        </g>
      </g>
      <g fill="#1d3d29">
        <circle cx="96" cy="214" r="12" />
        <circle cx="290" cy="206" r="10" />
        <circle cx="306" cy="212" r="12" />
      </g>
      <path d="M0 266q100-12 200-6t200-8v48H0Z" fill="#1a3324" />
    </>
  )
}

function Forest() {
  return (
    <>
      <defs>
        <linearGradient id="ps-forest-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#c6d9cf" />
          <stop offset="1" stopColor="#f2ecd9" />
        </linearGradient>
        <linearGradient id="ps-forest-water" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#9db3a3" />
          <stop offset="1" stopColor="#567a6c" />
        </linearGradient>
      </defs>
      <rect fill="url(#ps-forest-sky)" height="300" width="400" />
      <path d="M0 150q10-14 24-6q8-12 22-4q10-12 24-2q12-10 26 0q10-12 24-2q12-10 26 0q10-10 24-2q12-12 26-2q10-10 24 0q12-12 26-2q10-10 24 0q12-10 26 0q10-10 26 0q14-12 30 0v20H0Z" fill="#577a5e" />
      <rect fill="url(#ps-forest-water)" height="130" width="400" y="166" />
      <g fill="none" opacity=".5" stroke="#e6efe8" strokeLinecap="round" strokeWidth="1.6">
        <path d="M150 190h60M230 198h40M130 212h44M210 222h70" />
      </g>
      <g>
        <path d="M168 204q24 8 52 0l4-6q-28 10-60 0Z" fill="#4a3426" />
        <path d="M180 200q14-12 28 0Z" fill="#a37b46" />
        <path d="M212 198l6-26" stroke="#3a2a1f" strokeWidth="1.6" />
        <circle cx="214" cy="190" fill="#3a2a1f" r="2.6" />
        <path d="M214 193v8" stroke="#3a2a1f" strokeWidth="2.4" />
      </g>
      <path d="M0 240q40-14 90-10q30 4 40 20v50H0Z" fill="#6b5a43" />
      <g stroke="#3f3427" strokeLinecap="round" strokeWidth="1.6">
        <path d="M70 246v-8M80 244v-9M92 246v-7M104 248v-8M114 250v-6M60 248v-6" />
      </g>
      <g fill="none" stroke="#4b3a2b" strokeLinecap="round" strokeWidth="3">
        <path d="M44 150v84M44 200q-14 14-24 38M44 206q12 12 18 30M44 192q-24 18-34 44" />
        <path d="M100 160v74M100 206q-12 12-18 30M100 210q12 10 20 26" />
      </g>
      <g fill="#2e5238">
        <ellipse cx="40" cy="140" rx="48" ry="30" />
        <ellipse cx="104" cy="150" rx="40" ry="26" />
      </g>
      <g fill="#3c6a47">
        <ellipse cx="28" cy="128" rx="28" ry="16" />
        <ellipse cx="112" cy="138" rx="24" ry="14" />
      </g>
      <path d="M262 250q30-18 80-16q40 2 58 10v56H262Z" fill="#6b5a43" />
      <g stroke="#3f3427" strokeLinecap="round" strokeWidth="1.6">
        <path d="M290 248v-8M302 246v-9M318 244v-7M334 246v-8M350 246v-6" />
      </g>
      <g fill="none" stroke="#4b3a2b" strokeLinecap="round" strokeWidth="3">
        <path d="M360 150v90M360 206q-14 14-22 36M360 210q14 12 22 30" />
      </g>
      <g fill="#2e5238">
        <ellipse cx="364" cy="140" rx="50" ry="32" />
      </g>
      <g fill="#3c6a47">
        <ellipse cx="350" cy="128" rx="26" ry="15" />
      </g>
      <g>
        <path d="M296 230q-4-14 6-18h26q8 0 10 6q-2 8-10 10l-28 4Z" fill="#b97a3f" />
        <path d="M330 214l6-12q4-6 8-2l-2 8l-8 10Z" fill="#b97a3f" />
        <path d="M338 200l-4-10M338 200l4-9M343 199l2-8" fill="none" stroke="#5a3d23" strokeLinecap="round" strokeWidth="1.4" />
        <circle cx="344" cy="204" fill="#2b1d12" r="1.2" />
        <path d="M302 230l-2 16M310 232l1 14M326 228l-2 16M332 226l2 14" stroke="#8b5a2e" strokeLinecap="round" strokeWidth="2.6" />
        <g fill="#f5ead8">
          <circle cx="306" cy="218" r="1.6" />
          <circle cx="314" cy="222" r="1.4" />
          <circle cx="320" cy="216" r="1.6" />
          <circle cx="326" cy="222" r="1.4" />
        </g>
      </g>
      <path d="M262 76q6-6 12 0q6-6 12 0" fill="none" stroke="#f9f7f1" strokeLinecap="round" strokeWidth="2.6" />
    </>
  )
}

function Heritage() {
  return (
    <>
      <defs>
        <linearGradient id="ps-her-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8fc0dd" />
          <stop offset="1" stopColor="#e9f1ee" />
        </linearGradient>
        <linearGradient id="ps-her-lawn" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8db567" />
          <stop offset="1" stopColor="#5f8f45" />
        </linearGradient>
        <pattern height="5" id="ps-her-brick" patternUnits="userSpaceOnUse" width="10">
          <path d="M0 4.5h10M5 0v4.5" stroke="#5e2a14" strokeOpacity=".18" strokeWidth=".8" />
        </pattern>
      </defs>
      <rect fill="url(#ps-her-sky)" height="300" width="800" />
      <g fill="#ffffff" opacity=".8">
        <ellipse cx="150" cy="70" rx="50" ry="9" />
        <ellipse cx="520" cy="48" rx="60" ry="10" />
        <ellipse cx="700" cy="84" rx="40" ry="7" />
      </g>
      <path d="M0 214q20-14 40-6q16-12 34-2q20-10 36 0q18-12 36-2q18-10 36 0q18-12 38 0h360q18-12 36-2q18-10 36 0q18-12 38 0q20-14 40-6q16-12 34-2q20-10 36 0v20H0Z" fill="#6f9a62" />
      <rect fill="url(#ps-her-lawn)" height="90" width="800" y="222" />
      <g transform="translate(200 0)">
        <g>
          <rect fill="#a5502c" height="40" width="270" x="65" y="196" />
          <rect fill="#b75d34" height="44" width="124" x="138" y="192" />
          <rect fill="#99482a" height="38" width="196" x="102" y="158" />
          <rect fill="#ad5532" height="42" width="104" x="148" y="154" />
          <rect fill="#8f4427" height="32" width="126" x="137" y="126" />
          <rect fill="#a24f2e" height="36" width="66" x="167" y="122" />
          <path d="M178 122v-14l6-4l4 3l6-6l8 5l6-3l6 6v13Z" fill="#8a4126" />
          <rect fill="url(#ps-her-brick)" height="44" width="270" x="65" y="192" />
          <rect fill="url(#ps-her-brick)" height="42" width="196" x="102" y="154" />
          <rect fill="url(#ps-her-brick)" height="36" width="126" x="137" y="122" />
          <g fill="#6f3019" opacity=".45">
            <rect height="44" width="4" x="138" y="192" />
            <rect height="44" width="4" x="258" y="192" />
            <rect height="42" width="4" x="148" y="154" />
            <rect height="42" width="4" x="248" y="154" />
            <rect height="36" width="3" x="167" y="122" />
            <rect height="36" width="3" x="230" y="122" />
          </g>
          <g fill="#d68a5b" opacity=".75">
            <rect height="3" width="270" x="65" y="208" />
            <rect height="3" width="196" x="102" y="170" />
            <rect height="2.5" width="126" x="137" y="136" />
          </g>
          <g fill="#7a361d" opacity=".55">
            <rect height="5" width="6" x="72" y="214" /><rect height="5" width="6" x="86" y="214" /><rect height="5" width="6" x="100" y="214" /><rect height="5" width="6" x="114" y="214" />
            <rect height="5" width="6" x="280" y="214" /><rect height="5" width="6" x="294" y="214" /><rect height="5" width="6" x="308" y="214" /><rect height="5" width="6" x="322" y="214" />
            <rect height="5" width="6" x="110" y="176" /><rect height="5" width="6" x="124" y="176" /><rect height="5" width="6" x="270" y="176" /><rect height="5" width="6" x="284" y="176" />
          </g>
          <path d="M186 236h28l-2-78h-24Z" fill="#c9784b" />
          <g stroke="#8f4427" strokeOpacity=".55" strokeWidth="1">
            <path d="M187 230h26M187 224h26M187 218h26M187 212h26M187 206h26M187 200h26M188 194h24M188 188h24M188 182h24M188 176h24M188 170h24M188 164h24" />
          </g>
        </g>
      </g>
      <g>
        <rect fill="#a85a3a" height="10" width="800" y="262" />
        <g fill="#7f3c22">
          <rect height="10" width="3" x="30" y="262" /><rect height="10" width="3" x="70" y="262" /><rect height="10" width="3" x="110" y="262" /><rect height="10" width="3" x="150" y="262" /><rect height="10" width="3" x="190" y="262" /><rect height="10" width="3" x="230" y="262" /><rect height="10" width="3" x="270" y="262" /><rect height="10" width="3" x="310" y="262" /><rect height="10" width="3" x="350" y="262" /><rect height="10" width="3" x="390" y="262" /><rect height="10" width="3" x="430" y="262" /><rect height="10" width="3" x="470" y="262" /><rect height="10" width="3" x="510" y="262" /><rect height="10" width="3" x="550" y="262" /><rect height="10" width="3" x="590" y="262" /><rect height="10" width="3" x="630" y="262" /><rect height="10" width="3" x="670" y="262" /><rect height="10" width="3" x="710" y="262" /><rect height="10" width="3" x="750" y="262" /><rect height="10" width="3" x="790" y="262" />
        </g>
        <rect fill="#c06c47" height="2.5" width="800" y="262" />
      </g>
      <path d="M90 230v-16M160 228v-14M640 228v-14M716 230v-16" stroke="#4b3a2b" strokeWidth="3" />
      <g fill="#3f6b33">
        <circle cx="90" cy="198" r="22" />
        <circle cx="160" cy="204" r="16" />
        <circle cx="640" cy="204" r="16" />
        <circle cx="716" cy="196" r="24" />
      </g>
      <g fill="#4d7d3e">
        <circle cx="82" cy="190" r="10" />
        <circle cx="708" cy="188" r="11" />
      </g>
    </>
  )
}

// Paharpur sits in the wide card, so its frame is wide too (the monument stays in the middle).
const SCENES = {
  sea: [Sea, '0 0 400 300'],
  hill: [Hill, '0 0 400 300'],
  forest: [Forest, '0 0 400 300'],
  heritage: [Heritage, '0 0 800 300'],
}

export default function PlaceScene({ kind, className = '' }) {
  const [Scene, viewBox] = SCENES[kind] ?? SCENES.sea
  return (
    <svg aria-hidden="true" className={className} focusable="false" preserveAspectRatio="xMidYMid slice" viewBox={viewBox}>
      <Scene />
    </svg>
  )
}

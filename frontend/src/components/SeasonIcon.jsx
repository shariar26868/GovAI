// Icons for the six seasons, in SEASONS order (lib/bnDate.js): গ্রীষ্ম sun, বর্ষা rain cloud,
// শরৎ kash flowers, হেমন্ত a paddy sheaf, শীত a low sun in fog, বসন্ত a five-petalled
// shimul/palash flower. Same 24px stroke style as Icon.jsx; colour comes from CSS.
const glyphs = [
  <>
    <circle cx="12" cy="12" fill="currentColor" fillOpacity=".18" r="4.5" />
    <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
  </>,
  <>
    <path d="M7 15.5a4 4 0 0 1 .4-8 5.2 5.2 0 0 1 10 1.6 3.3 3.3 0 0 1-.4 6.4Z" fill="currentColor" fillOpacity=".18" />
    <path d="M8.5 18.5 7.6 21M12.5 18.5l-.9 2.5M16.5 18.5l-.9 2.5" />
  </>,
  <>
    <path d="M12 21.5V10M12 21.5c0-4.5-2.4-7.6-5.6-9.6M12 21.5c0-4.5 2.4-7.6 5.6-9.6" />
    <path d="M12 10c-1.6-2.2-1.6-4.8 0-7.5 1.6 2.7 1.6 5.3 0 7.5ZM6.4 11.9c-2.4-.8-3.6-2.9-3.6-5.5 2.4.6 3.8 2.6 3.6 5.5ZM17.6 11.9c2.4-.8 3.6-2.9 3.6-5.5-2.4.6-3.8 2.6-3.6 5.5Z" fill="currentColor" fillOpacity=".18" />
  </>,
  <>
    <path d="M12 21.5V10.5M9 21.5l3-6 3 6M10 15.5h4" />
    <path d="M12 10.5c-2.4-.6-4.6-2.6-5.6-5.8M12 10.5c2.4-.6 4.6-2.6 5.6-5.8M12 10.5V3" />
    <path d="M6.9 6.2l-1.6.6M8.3 8.3l-1.5 1M17.1 6.2l1.6.6M15.7 8.3l1.5 1M12 5.2h-1.4M12 7.6h1.4" />
  </>,
  <>
    <path d="M7 13a5 5 0 0 1 10 0" fill="currentColor" fillOpacity=".18" />
    <path d="M12 4.5v2M6.3 6.8l1.3 1.3M17.7 6.8l-1.3 1.3" />
    <path d="M3 16h18M5.5 19h13M8.5 22h7" />
  </>,
  <>
    <g fill="currentColor" fillOpacity=".18">
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse cx="12" cy="7" key={angle} rx="2.8" ry="4.2" transform={`rotate(${angle} 12 12)`} />
      ))}
    </g>
    <circle cx="12" cy="12" r="1.8" />
  </>,
]

export default function SeasonIcon({ index, size = 24 }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
      width={size}
    >
      {glyphs[index]}
    </svg>
  )
}

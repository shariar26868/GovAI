import { identity } from '../config/site'
import Icon from '../Icon'
import './shared.css'

// Government seal from site config (identity.emblem). Falls back to the landmark glyph
// when a deployment has no emblem. The seal is an official symbol: never animate it.
export default function GovSeal({ size = 56, className = '', decorative = false }) {
  const emblem = identity.emblem
  if (!emblem?.src) {
    return (
      <span className={`gov-seal-fallback ${className}`} style={{ width: size, height: size }}>
        <Icon name="landmark" size={Math.round(size * 0.45)} />
      </span>
    )
  }
  return (
    <img
      alt={decorative ? '' : emblem.alt}
      className={`gov-seal ${className}`}
      height={size}
      src={emblem.src}
      width={size}
    />
  )
}

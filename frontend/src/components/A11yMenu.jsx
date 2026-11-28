import { useEffect, useId, useRef, useState } from 'react'
import Icon from '../Icon'

const root = () => document.documentElement

// Floating accessibility menu, as on bangladesh.gov.bd: text size, high contrast,
// and an "animations off" switch. Settings live on <html> (classes and --text-scale),
// so they apply to everything sized in rem or driven by tokens.
export default function A11yMenu() {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [contrast, setContrast] = useState(false)
  const [motionOff, setMotionOff] = useState(false)
  const panelId = useId()
  const wrapRef = useRef(null)

  useEffect(() => {
    root().style.setProperty('--text-scale', String(1 + step * 0.1))
  }, [step])
  useEffect(() => {
    root().classList.toggle('high-contrast', contrast)
  }, [contrast])
  useEffect(() => {
    root().classList.toggle('no-motion', motionOff)
  }, [motionOff])
  useEffect(() => () => {
    root().style.removeProperty('--text-scale')
    root().classList.remove('high-contrast', 'no-motion')
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const close = (event) => {
      if (event.type === 'keydown' ? event.key === 'Escape' : !wrapRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('click', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('click', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  return (
    <div className="a11y" ref={wrapRef}>
      <button
        aria-controls={panelId}
        aria-expanded={open}
        aria-label="প্রবেশযোগ্যতা মেনু"
        className="a11y-toggle"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <Icon name="accessibility" size={24} />
      </button>
      <div aria-label="প্রবেশযোগ্যতা" className="a11y-panel" hidden={!open} id={panelId} role="group">
        <strong>দেখার সুবিধা</strong>
        <div className="a11y-row">
          <button aria-label="লেখা ছোট করুন" onClick={() => setStep((value) => Math.max(-1, value - 1))} type="button">অ−</button>
          <button onClick={() => setStep(0)} type="button">স্বাভাবিক</button>
          <button aria-label="লেখা বড় করুন" onClick={() => setStep((value) => Math.min(3, value + 1))} type="button">অ+</button>
        </div>
        <button aria-pressed={contrast} onClick={() => setContrast((value) => !value)} type="button">উচ্চ কনট্রাস্ট</button>
        <button aria-pressed={motionOff} onClick={() => setMotionOff((value) => !value)} type="button">অ্যানিমেশন বন্ধ</button>
      </div>
    </div>
  )
}

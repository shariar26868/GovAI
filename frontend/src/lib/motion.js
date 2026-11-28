import { useSyncExternalStore } from 'react'

// Motion is off when the OS asks for reduced motion or the accessibility menu adds
// `no-motion` to <html>. Components use this to stop JS-driven motion (timers, SMIL);
// CSS animations are switched off by the same two signals in LandingPage.css.
const query = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

function subscribe(onChange) {
  query?.addEventListener('change', onChange)
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => {
    query?.removeEventListener('change', onChange)
    observer.disconnect()
  }
}

function getSnapshot() {
  return Boolean(query?.matches) || document.documentElement.classList.contains('no-motion')
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}

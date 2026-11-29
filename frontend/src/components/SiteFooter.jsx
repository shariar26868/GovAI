import { Link } from 'react-router-dom'
import { identity } from '../config/site'
import { footerPortals, footerServices } from '../content/footer'
import { formatBnDate } from '../lib/bnDate'
import { useReducedMotion } from '../lib/motion'
import Icon from '../Icon'
import GovSeal from './GovSeal'
import './shared.css'

const siteLinks = [
  { to: '/', label: 'হোম', icon: 'home' },
  { to: '/explore', label: 'সেবা খুঁজুন', icon: 'search' },
  { to: '/chat', label: 'প্রশ্ন করুন', icon: 'chat' },
  { to: '/explore/bangladesh', label: 'বাংলাদেশ পরিচিতি', icon: 'map' },
  { to: '/faq', label: 'সচরাচর জিজ্ঞাসা', icon: 'info' },
]

// Honest claims only, the same ones the landing's "why us" cards make (content/landing.js).
const promises = ['বিনামূল্যে', 'লগইন লাগে না', 'কোনো বিজ্ঞাপন নেই']

// The site footer, shared by the landing, Explore and the travel guide (the chat page is a
// fixed-height app frame and has none). Styled in shared.css (.site-footer*). Brand block,
// three link columns (site pages, popular service categories, official portals), then a
// bottom bar with the operator credit, last-updated date and "back to top".
// "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার" follows identity.officialBanner, so a deployment that
// hides the official claim (see docs/UI-NOTES.md) hides it here too.
// `dockSpace` leaves room under the bottom bar for the landing's docked ask bar.
export default function SiteFooter({ dockSpace = false }) {
  const reducedMotion = useReducedMotion()
  const updated = formatBnDate(new Date(`${identity.lastUpdated}T12:00:00+06:00`))

  // The router keeps the scroll position, so a footer link would open the next page (or
  // the same page with a new filter) at its bottom. Footer links start at the top instead.
  function openAtTop() {
    window.scrollTo(0, 0)
  }

  function backToTop() {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
    // Keyboard users land back at the top too: the page's skip link is its first stop.
    document.querySelector('[class$="-skip-link"]')?.focus({ preventScroll: true })
  }

  return (
    <footer className={`site-footer${dockSpace ? ' site-footer-dock' : ''}`}>
      <div className="site-footer-wrap site-footer-grid">
        <section aria-label={identity.name} className="site-footer-brand">
          <Link className="site-footer-lockup" onClick={openAtTop} to="/">
            <GovSeal className="site-footer-seal" decorative size={52} />
            <span><strong>{identity.name}</strong><small>{identity.tagline}</small></span>
          </Link>
          <p className="site-footer-about">{identity.meta?.description}</p>
          <ul className="site-footer-promises">
            {promises.map((promise) => (
              <li key={promise}><Icon name="check" size={14} />{promise}</li>
            ))}
          </ul>
          <Link className="site-footer-cta" onClick={openAtTop} to="/chat">
            <Icon name="chat" size={16} />প্রশ্ন করুন
          </Link>
        </section>

        <nav aria-labelledby="site-footer-pages" className="site-footer-col site-footer-pages">
          <h2 className="site-footer-heading" id="site-footer-pages">এক নজরে</h2>
          <ul>
            {siteLinks.map((link) => (
              <li key={link.to}><Link onClick={openAtTop} to={link.to}>{link.label}</Link></li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="site-footer-services" className="site-footer-col site-footer-services">
          <h2 className="site-footer-heading" id="site-footer-services">জনপ্রিয় সেবা</h2>
          <ul>
            {footerServices.map((service) => (
              <li key={service.label}>
                <Link onClick={openAtTop} to={`/explore?category=${encodeURIComponent(service.category)}`}>{service.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="site-footer-portals" className="site-footer-col site-footer-portals">
          <h2 className="site-footer-heading" id="site-footer-portals">সরকারি পোর্টাল</h2>
          <ul>
            {footerPortals.map((portal) => (
              <li key={portal.href}>
                <a href={portal.href} rel="noreferrer" target="_blank">
                  {portal.label}<Icon name="external" size={12} />
                  <span className="visually-hidden"> (নতুন ট্যাবে খোলে)</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

      </div>

      <div className="site-footer-bar">
        <div className="site-footer-wrap site-footer-bar-row">
          <p className="site-footer-credit">
            পরিকল্পনা ও বাস্তবায়ন: <strong>{identity.operator}</strong>
            {identity.officialBanner && <span className="site-footer-gov">গণপ্রজাতন্ত্রী বাংলাদেশ সরকার</span>}
          </p>
          <p className="site-footer-updated">
            সর্বশেষ হালনাগাদ: <time dateTime={identity.lastUpdated}>{updated}</time>
          </p>
          <button className="site-footer-top" onClick={backToTop} type="button">
            <Icon name="arrow" size={16} />ওপরে যান
          </button>
        </div>
      </div>
    </footer>
  )
}

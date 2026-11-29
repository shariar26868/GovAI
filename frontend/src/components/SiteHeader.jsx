import { Link } from 'react-router-dom'
import { identity } from '../config/site'
import Icon from '../Icon'
import A11yMenu from './A11yMenu'
import GovSeal from './GovSeal'
import SiteMenu from './SiteMenu'
import './shared.css'

// The site's top bar, shared by the landing, Explore and the travel guide: the ☰ menu
// (SiteMenu), seal lockup from site config, the "প্রশ্ন করুন" pill and the accessibility
// menu. Styled in shared.css (.site-header*, .site-menu*). By the client's request
// (2026-11-29) the bar itself has no page links: they live in the ☰ menu, ChatGPT-style.
// The chat page has its own sidebar layout and does not use it.
export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-row">
        <SiteMenu />
        <Link aria-label={`${identity.name} — হোম`} className="site-brand" to="/">
          <GovSeal className="site-brand-seal" size={46} />
          <span className="site-brand-text"><strong>{identity.name}</strong><small>{identity.tagline}</small></span>
        </Link>
        <div className="site-header-actions">
          <Link className="site-pill" to="/chat"><Icon name="chat" size={16} />প্রশ্ন করুন</Link>
          <A11yMenu inline />
        </div>
      </div>
    </header>
  )
}

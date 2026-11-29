import { Link } from 'react-router-dom'
import { identity } from '../config/site'
import Icon from '../Icon'
import A11yMenu from './A11yMenu'
import GovSeal from './GovSeal'
import SiteMenu from './SiteMenu'
import './shared.css'

// The site's top bar, shared by the landing, Explore, the travel guide and the FAQ: the ☰ menu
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
          {/* Opens a fresh question with the typing box focused (ChatPage reads `newChat`);
              earlier conversations stay one tap away in the ☰ menu. */}
          <Link className="site-pill" state={{ newChat: true }} to="/chat">
            <span aria-hidden="true" className="site-pill-icon"><Icon name="chatSpark" size={17} /></span>
            <span className="site-pill-label">প্রশ্ন করুন</span>
            <span aria-hidden="true" className="site-pill-arrow"><Icon name="chevron" size={16} /></span>
          </Link>
          <A11yMenu inline />
        </div>
      </div>
    </header>
  )
}

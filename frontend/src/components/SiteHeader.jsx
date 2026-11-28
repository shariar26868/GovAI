import { Link } from 'react-router-dom'
import { identity } from '../config/site'
import Icon from '../Icon'
import A11yMenu from './A11yMenu'
import GovSeal from './GovSeal'
import './shared.css'

const NAV = [
  { id: 'explore', to: '/explore', icon: 'search', label: 'সেবা খুঁজুন' },
  { id: 'guide', to: '/explore/bangladesh', icon: 'globe', label: 'বাংলাদেশ পরিচিতি' },
]

// The site's top bar, shared by the landing, Explore and the travel guide: seal lockup from
// site config, the main navigation (`current` marks the page it is on), the "প্রশ্ন করুন"
// pill and the accessibility menu. Styled in shared.css (.site-header*). The chat page has
// its own sidebar layout and does not use it.
export default function SiteHeader({ current = null }) {
  return (
    <header className="site-header">
      <div className="site-header-row">
        <Link aria-label={`${identity.name} — হোম`} className="site-brand" to="/">
          <GovSeal className="site-brand-seal" size={46} />
          <span className="site-brand-text"><strong>{identity.name}</strong><small>{identity.tagline}</small></span>
        </Link>
        <nav aria-label="প্রধান নেভিগেশন" className="site-nav">
          {NAV.map((item) => (
            <Link aria-current={current === item.id ? 'page' : undefined} className="site-nav-link" key={item.id} to={item.to}>
              <Icon name={item.icon} size={16} />{item.label}
            </Link>
          ))}
        </nav>
        <div className="site-header-actions">
          <Link className="site-pill" to="/chat"><Icon name="chat" size={16} />প্রশ্ন করুন</Link>
          <A11yMenu inline />
        </div>
      </div>
    </header>
  )
}

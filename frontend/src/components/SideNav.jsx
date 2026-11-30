import { useContext, useId } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { identity } from '../config/site'
import { hotlines, roadmap } from '../content/landing'
import Icon from '../Icon'
import { bnDigits } from '../lib/bnDate'
import { ConversationsContext } from '../lib/conversations'
import GovSeal from './GovSeal'
import './shared.css'

const PAGES = [
  { to: '/', icon: 'home', label: 'হোম' },
  { to: '/explore', icon: 'search', label: 'সেবা খুঁজুন' },
  { to: '/explore/bangladesh', icon: 'map', label: 'বাংলাদেশ পরিচিতি' },
  { to: '/faq', icon: 'info', label: 'সচরাচর জিজ্ঞাসা' },
]

const MENU_HOTLINES = ['999', '333'].map((number) => hotlines.find((line) => line.number === number)).filter(Boolean)
const RECENT_LIMIT = 12

// The one side menu of the site: the ☰ panel on the landing, Explore, the guide and the FAQ
// (SiteMenu.jsx) and the chat page's sidebar (ChatPage.jsx) both render it. Three parts:
//   top     seal, name and tagline (→ home), ✕, and the main action: a new conversation
//   middle  (scrolls on its own) the site's pages, this tab's recent conversations, and the
//           planned features folded into one row
//   foot    (always in view) the two hotlines as tiles and the guest account
// The container (a modal <dialog>, or the chat's column that becomes a drawer below 900px)
// and what each action does belong to the caller:
//   onClose(focusTarget?)  after any link, and from ✕ with 'toggle'
//   onNewChat(), onSelectConversation(id), onSignIn(event)
//   activeConversationId   highlighted in the recent list (the chat page only)
//   closeRef, closeClassName  for the ✕ button (the chat hides it while the sidebar is a column)
export default function SideNav({
  activeConversationId = null,
  closeClassName = '',
  closeRef,
  onClose,
  onNewChat,
  onSelectConversation,
  onSignIn,
}) {
  const { pathname } = useLocation()
  const chats = useContext(ConversationsContext)
  const ids = useId()
  const recent = (chats?.conversations ?? []).filter((conversation) => conversation.messages.length > 0)

  return (
    <div className="side-nav">
      <div className="side-nav-top">
        <div className="side-nav-head">
          <Link aria-label={`${identity.name} — হোম`} className="side-nav-brand" onClick={() => onClose()} to="/">
            <GovSeal decorative size={36} />
            <span className="side-nav-brand-text">
              <strong>{identity.name}</strong>
              {identity.tagline && <small>{identity.tagline}</small>}
            </span>
          </Link>
          <button
            aria-label="মেনু বন্ধ করুন"
            className={`side-nav-close ${closeClassName}`}
            onClick={() => onClose('toggle')}
            ref={closeRef}
            type="button"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <button className="side-nav-new" onClick={onNewChat} type="button">
          <Icon name="plus" size={18} />
          <span>নতুন কথোপকথন</span>
        </button>
      </div>

      <div className="side-nav-scroll">
        <nav aria-label="প্রধান মেনু">
          <ul className="side-nav-list">
            {PAGES.map((page) => (
              <li key={page.to}>
                <Link
                  aria-current={pathname === page.to ? 'page' : undefined}
                  className="side-nav-row"
                  onClick={() => onClose()}
                  to={page.to}
                >
                  <Icon name={page.icon} size={18} /><span>{page.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <section aria-labelledby={`${ids}-recent`} className="side-nav-section">
          <h2 className="side-nav-label" id={`${ids}-recent`}>
            <span>সাম্প্রতিক কথোপকথন</span>
            {recent.length > 0 && <span className="side-nav-count"><span className="visually-hidden">, </span>{bnDigits(recent.length)}<span className="visually-hidden">টি</span></span>}
          </h2>
          {recent.length > 0 ? (
            <ul className="side-nav-list">
              {recent.slice(0, RECENT_LIMIT).map((conversation) => (
                <li key={conversation.id}>
                  <button
                    aria-current={conversation.id === activeConversationId ? 'true' : undefined}
                    className="side-nav-row side-nav-chat"
                    onClick={() => onSelectConversation(conversation.id)}
                    title={conversation.title}
                    type="button"
                  >
                    <span>{conversation.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="side-nav-empty">
              <Icon name="chat" size={18} />
              <p><strong>এখনো কোনো কথোপকথন নেই</strong>প্রশ্ন করলে এখানে দেখা যাবে।</p>
            </div>
          )}
          <p className="side-nav-privacy">
            <Icon name="lock" size={12} />শুধু এই ট্যাবে থাকে, বন্ধ করলে মুছে যায়
          </p>
        </section>

        {/* Planned features fold into one row, so they don't crowd what can be used today. */}
        <details className="side-nav-section side-nav-soon">
          <summary className="side-nav-label">
            <span>শিগগিরই আসছে</span>
            <span className="side-nav-count"><span className="visually-hidden">, </span>{bnDigits(roadmap.length)}<span className="visually-hidden">টি সুবিধা</span></span>
            <Icon name="chevron" size={14} />
          </summary>
          <ul className="side-nav-list">
            {roadmap.map((item) => (
              <li className="side-nav-row side-nav-static" key={item.title}>
                <Icon name={item.icon} size={18} />
                <span className="side-nav-soon-text"><span>{item.short}</span><small>{item.text}</small></span>
              </li>
            ))}
          </ul>
        </details>
      </div>

      <div className="side-nav-foot">
        <ul aria-label="হটলাইন" className="side-nav-hotlines">
          {MENU_HOTLINES.map((line) => (
            <li key={line.number}>
              <a className={`side-nav-hotline${line.urgent ? ' side-nav-hotline-urgent' : ''}`} href={`tel:${line.number}`}>
                <span className="side-nav-hotline-number"><Icon name="phone" size={14} /><strong>{bnDigits(line.number)}</strong></span>
                <small>{line.label}</small>
              </a>
            </li>
          ))}
        </ul>
        <button aria-haspopup="dialog" className="side-nav-account" onClick={onSignIn} type="button">
          <span aria-hidden="true" className="side-nav-avatar"><Icon name="user" size={17} /></span>
          <span className="side-nav-account-text">
            <span>অতিথি ব্যবহারকারী</span>
            <small>সাইন ইন বা অ্যাকাউন্ট খুলুন</small>
          </span>
          <Icon name="chevron" size={16} />
        </button>
      </div>
    </div>
  )
}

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
  { to: '/explore/bangladesh', icon: 'globe', label: 'বাংলাদেশ পরিচিতি' },
  { to: '/faq', icon: 'info', label: 'সচরাচর জিজ্ঞাসা' },
]

const MENU_HOTLINES = hotlines.filter((line) => line.number === '999' || line.number === '333')
const RECENT_LIMIT = 12

// The one side menu of the site (client request, 2026-11-30: "the same for all pages"). The ☰
// panel on the landing, Explore and the guide (SiteMenu.jsx) and the chat page's sidebar
// (ChatPage.jsx) both render this, so its rows never drift apart again. ChatGPT-style one-line
// rows: new chat, the site's pages, this tab's recent chats, what is coming, then the hotlines
// and the guest account at the foot. The container (a modal <dialog>, or the chat's column
// that becomes a drawer below 900px) and what each action does belong to the caller:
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
      <div className="side-nav-head">
        <Link aria-label={`${identity.name} — হোম`} className="side-nav-brand" onClick={() => onClose()} to="/">
          <GovSeal decorative size={34} />
          <strong>{identity.name}</strong>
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

      <nav aria-label="প্রধান মেনু" className="side-nav-list">
        <button className="side-nav-row side-nav-new" onClick={onNewChat} type="button">
          <Icon name="plus" size={18} /><span>নতুন চ্যাট</span>
        </button>
        {PAGES.map((page) => (
          <Link
            aria-current={pathname === page.to ? 'page' : undefined}
            className="side-nav-row"
            key={page.to}
            onClick={() => onClose()}
            to={page.to}
          >
            <Icon name={page.icon} size={18} /><span>{page.label}</span>
          </Link>
        ))}
      </nav>

      <section aria-labelledby={`${ids}-recent`}>
        <h2 className="side-nav-label" id={`${ids}-recent`}>
          সাম্প্রতিক কথোপকথন
          {recent.length > 0 && <span> · {bnDigits(recent.length)}</span>}
        </h2>
        {recent.length > 0 ? (
          <ul className="side-nav-list">
            {recent.slice(0, RECENT_LIMIT).map((conversation) => (
              <li key={conversation.id}>
                <button
                  aria-current={conversation.id === activeConversationId ? 'true' : undefined}
                  className="side-nav-row side-nav-text"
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
          <p className="side-nav-note">আপনার কথোপকথন এখানে দেখা যাবে।</p>
        )}
        <p className="side-nav-note side-nav-privacy">
          <Icon name="lock" size={13} />তালিকাটি শুধু এই ট্যাবে থাকে — পাতা রিলোড বা বন্ধ করলে মুছে যায়।
        </p>
      </section>

      <section aria-labelledby={`${ids}-soon`}>
        <h2 className="side-nav-label" id={`${ids}-soon`}>শিগগিরই আসছে</h2>
        <ul className="side-nav-list">
          {roadmap.map((item) => (
            <li className="side-nav-row side-nav-static" key={item.title} title={item.text}>
              <Icon name={item.icon} size={18} /><span>{item.short}</span>
            </li>
          ))}
        </ul>
      </section>

      <ul className="side-nav-list side-nav-foot">
        {MENU_HOTLINES.map((line) => (
          <li key={line.number}>
            <a className="side-nav-row side-nav-hotline" href={`tel:${line.number}`}>
              <Icon name="phone" size={18} /><span><strong>{bnDigits(line.number)}</strong> · {line.label}</span>
            </a>
          </li>
        ))}
        <li>
          <button aria-haspopup="dialog" className="side-nav-row side-nav-account" onClick={onSignIn} type="button">
            <span aria-hidden="true" className="side-nav-avatar">অ</span>
            <span className="side-nav-account-text">
              <span>অতিথি ব্যবহারকারী</span>
              <small>সাইন ইন বা অ্যাকাউন্ট খুলুন</small>
            </span>
            <Icon name="logIn" size={18} />
          </button>
        </li>
      </ul>
    </div>
  )
}

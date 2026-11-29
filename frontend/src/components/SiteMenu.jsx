import { useContext, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { identity } from '../config/site'
import { exampleQuestions, hotlines, roadmap } from '../content/landing'
import Icon from '../Icon'
import { bnDigits } from '../lib/bnDate'
import { ConversationsContext } from '../lib/conversations'
import GovSeal from './GovSeal'
import './shared.css'

const PAGES = [
  { to: '/', icon: 'home', label: 'হোম' },
  { to: '/explore', icon: 'search', label: 'সেবা খুঁজুন' },
  { to: '/explore/bangladesh', icon: 'globe', label: 'বাংলাদেশ পরিচিতি' },
]

const MENU_HOTLINES = hotlines.filter((line) => line.number === '999' || line.number === '333')

// ChatGPT-style menu for the pages with the shared header (client request, 2026-11-29): a
// ☰ button that opens a panel from the left with one-line rows — new chat, the site's pages,
// this tab's recent chats, popular questions, what is coming and the hotlines. A native modal
// <dialog>: focus stays inside, the page behind is inert, Esc closes it, and focus returns to
// the button. A click on the dimmed backdrop closes it too.
export default function SiteMenu() {
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const buttonRef = useRef(null)
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const chats = useContext(ConversationsContext)
  const recent = (chats?.conversations ?? []).filter((conversation) => conversation.messages.length > 0).slice(0, 8)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      closeRef.current?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  function close() {
    setOpen(false)
  }

  function openChat(conversationId) {
    // null: a fresh chat (the first question starts a new conversation).
    const blank = chats?.conversations.find((conversation) => conversation.messages.length === 0)
    chats?.selectConversation(conversationId ?? blank?.id ?? null)
    close()
    navigate('/chat')
  }

  function ask(question) {
    close()
    navigate('/chat', { state: { initialPrompt: question } })
  }

  return (
    <>
      <button
        aria-controls="site-menu"
        aria-expanded={open}
        aria-label="মেনু খুলুন"
        className="site-menu-button"
        onClick={() => setOpen(true)}
        ref={buttonRef}
        type="button"
      >
        <Icon name="menu" size={20} />
      </button>

      <dialog
        aria-label="মেনু"
        className="site-menu"
        id="site-menu"
        onClick={(event) => {
          if (event.target === dialogRef.current) close()
        }}
        onClose={() => {
          setOpen(false)
          // Safari doesn't focus a clicked button, so the dialog can't hand focus back by itself.
          buttonRef.current?.focus({ preventScroll: true })
        }}
        ref={dialogRef}
      >
        <div className="site-menu-panel">
          <div className="site-menu-head">
            <Link aria-label={`${identity.name} — হোম`} className="site-menu-brand" onClick={close} to="/">
              <GovSeal decorative size={34} />
              <strong>{identity.name}</strong>
            </Link>
            <button aria-label="মেনু বন্ধ করুন" className="site-menu-close" onClick={close} ref={closeRef} type="button">
              <Icon name="close" size={20} />
            </button>
          </div>

          <nav aria-label="প্রধান মেনু" className="site-menu-list">
            <button className="site-menu-row site-menu-new" onClick={() => openChat(null)} type="button">
              <Icon name="plus" size={18} /><span>নতুন চ্যাট</span>
            </button>
            {PAGES.map((page) => (
              <Link
                aria-current={pathname === page.to ? 'page' : undefined}
                className="site-menu-row"
                key={page.to}
                onClick={close}
                to={page.to}
              >
                <Icon name={page.icon} size={18} /><span>{page.label}</span>
              </Link>
            ))}
          </nav>

          {recent.length > 0 && (
            <section aria-labelledby="site-menu-recent">
              <h2 className="site-menu-label" id="site-menu-recent">সাম্প্রতিক কথোপকথন</h2>
              <ul className="site-menu-list">
                {recent.map((conversation) => (
                  <li key={conversation.id}>
                    <button className="site-menu-row site-menu-text" onClick={() => openChat(conversation.id)} title={conversation.title} type="button">
                      <span>{conversation.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="site-menu-popular">
            <h2 className="site-menu-label" id="site-menu-popular">জনপ্রিয় প্রশ্ন</h2>
            <ul className="site-menu-list">
              {exampleQuestions.map((item) => (
                <li key={item.question}>
                  <button className="site-menu-row site-menu-text" onClick={() => ask(item.question)} title={item.question} type="button">
                    <span>{item.question}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="site-menu-soon">
            <h2 className="site-menu-label" id="site-menu-soon">শিগগিরই আসছে</h2>
            <ul className="site-menu-list">
              {roadmap.map((item) => (
                <li className="site-menu-row site-menu-static" key={item.title} title={item.text}>
                  <Icon name={item.icon} size={18} /><span>{item.short}</span>
                </li>
              ))}
            </ul>
          </section>

          <ul className="site-menu-list site-menu-foot">
            {MENU_HOTLINES.map((line) => (
              <li key={line.number}>
                <a className="site-menu-row" href={`tel:${line.number}`}>
                  <Icon name="phone" size={18} /><span><strong>{bnDigits(line.number)}</strong> · {line.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  )
}

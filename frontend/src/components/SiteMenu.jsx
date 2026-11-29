import { useContext, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import { ConversationsContext } from '../lib/conversations'
import AuthDialog from './AuthDialog'
import SideNav from './SideNav'
import './shared.css'

// The ☰ button and panel for the pages with the shared header (landing, Explore, the guide).
// The panel's rows are SideNav, the same as the chat page's sidebar. A native modal <dialog>
// that slides in from the left at every width: focus stays inside, the page behind is inert,
// Esc or a click on the dimmed backdrop closes it, and focus returns to the button. The guest
// row opens the same sign-in dialog as the chat page.
export default function SiteMenu() {
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const buttonRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const navigate = useNavigate()
  const chats = useContext(ConversationsContext)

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
    // null: a fresh chat (reuse a blank conversation; the first question starts one otherwise).
    const blank = chats?.conversations.find((conversation) => conversation.messages.length === 0)
    chats?.selectConversation(conversationId ?? blank?.id ?? null)
    close()
    navigate('/chat')
  }

  function signIn() {
    close()
    setAuthOpen(true)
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
          // The panel fills the dialog, so a click on the dialog itself came from the backdrop.
          if (event.target === dialogRef.current) close()
        }}
        onClose={() => {
          setOpen(false)
          // Safari doesn't focus a clicked button, so the dialog can't hand focus back by itself.
          buttonRef.current?.focus({ preventScroll: true })
        }}
        ref={dialogRef}
      >
        <SideNav
          closeRef={closeRef}
          onClose={close}
          onNewChat={() => openChat(null)}
          onSelectConversation={openChat}
          onSignIn={signIn}
        />
      </dialog>

      {authOpen && (
        <AuthDialog
          onClose={() => {
            setAuthOpen(false)
            requestAnimationFrame(() => buttonRef.current?.focus({ preventScroll: true }))
          }}
        />
      )}
    </>
  )
}

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import A11yMenu from './components/A11yMenu'
import Alpona from './components/Alpona'
import AuthDialog from './components/AuthDialog'
import GovSeal from './components/GovSeal'
import OfficialStrip from './components/OfficialStrip'
import { identity } from './config/site'
import { exampleQuestions, hotlines, roadmap } from './content/landing'
import { bnDigits } from './lib/bnDate'
import { createConversationId } from './lib/conversations'
import { useReducedMotion } from './lib/motion'
import { sendQuestion } from './services/api'
import Icon from './Icon'
import './ChatPage.css'

// The Core API accepts questions up to 4000 characters and at most 12 history turns.
const MAX_QUESTION_LENGTH = 4000
const COUNTER_FROM = 3600
const HISTORY_TURNS = 12
const EMPTY_MESSAGES = []
const DRAWER_QUERY = '(max-width: 899px)'
const infoHotline = hotlines.find((line) => line.number === '333')

const bnCount = (value) => bnDigits(value.toLocaleString('en-IN'))

function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

// Height of the visible viewport, so the composer stays above the on-screen keyboard
// on phones (100dvh does not shrink for it). Ignored while the page is pinch-zoomed.
function useVisualViewportHeight() {
  const [height, setHeight] = useState(null)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return undefined
    const update = () => setHeight(viewport.scale > 1.01 ? null : Math.round(viewport.height))
    update()
    viewport.addEventListener('resize', update)
    return () => viewport.removeEventListener('resize', update)
  }, [])
  return height
}

// Gemini's web-search grounding sends every source through a Google redirect, and the
// real site is only in the title (e.g. "epassport.gov.bd").
const REDIRECT_HOSTS = new Set(['vertexaisearch.cloud.google.com'])
const DOMAIN_PATTERN = /^([a-z0-9-]+\.)+[a-z]{2,}$/

const bareHost = (value) => value.toLowerCase().replace(/^www\./, '')

function describeSource(source) {
  try {
    const url = new URL(source.url)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    const rawTitle = source.title?.trim() ?? ''
    let host = bareHost(url.hostname)
    // Same page, same card. Redirect links say nothing about the page, so one card per site.
    let key = url.href
    if (REDIRECT_HOSTS.has(host)) {
      const titleHost = bareHost(rawTitle)
      host = DOMAIN_PATTERN.test(titleHost) ? titleHost : ''
      if (host) key = host
    }
    return {
      key,
      href: url.href,
      host,
      // A title that only repeats the domain is not shown twice.
      title: rawTitle && bareHost(rawTitle) !== host ? rawTitle : '',
      govBd: host === 'gov.bd' || host.endsWith('.gov.bd'),
    }
  } catch {
    return null
  }
}

// Markdown reduced to plain text for the screen-reader announcement of a new answer.
function plainText(markdown) {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_`#>~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Answer headings sit below the page's own headings in the outline.
const shiftHeading = (Tag) => function AnswerHeading({ children }) {
  return <Tag>{children}</Tag>
}

const markdownComponents = {
  h1: shiftHeading('h3'),
  h2: shiftHeading('h4'),
  h3: shiftHeading('h5'),
  h4: shiftHeading('h6'),
  a: ({ href, children }) => (
    <a href={href} rel="noreferrer" target="_blank">
      {children}<span className="visually-hidden"> (নতুন ট্যাবে খোলে)</span>
    </a>
  ),
}

function SourceList({ sources }) {
  const seen = new Set()
  const items = sources.map(describeSource).filter((item) => {
    if (!item || seen.has(item.key)) return false
    seen.add(item.key)
    return true
  })
  if (!items.length) return null
  // Government sites first; otherwise the order the answer cited them in.
  items.sort((a, b) => Number(b.govBd) - Number(a.govBd))
  const govCount = items.filter((item) => item.govBd).length
  const hasOther = govCount < items.length

  return (
    <section aria-label="উত্তরের সূত্র" className="cp-sources">
      <p className="cp-sources-head">
        সূত্র <span>· {bnDigits(items.length)}টি{govCount > 0 && `, এর মধ্যে ${bnDigits(govCount)}টি সরকারি`}</span>
      </p>
      <ul>
        {items.map((item) => (
          <li key={item.key}>
            <a className={item.govBd ? 'cp-source is-gov' : 'cp-source'} href={item.href} rel="noreferrer" target="_blank">
              <span aria-hidden="true" className="cp-source-icon">
                <Icon name={item.govBd ? 'landmark' : 'globe'} size={16} />
              </span>
              <span className="cp-source-body">
                <span className="cp-source-title" dir="auto">{item.title || item.host || 'ওয়েব সূত্র'}</span>
                <span className="cp-source-meta">
                  {item.title && item.host && <span className="cp-source-host" dir="ltr">{item.host}</span>}
                  {item.govBd ? (
                    <span className="cp-source-gov"><Icon name="check" size={12} />সরকারি ঠিকানা</span>
                  ) : (
                    !(item.title && item.host) && <span>ওয়েব সূত্র</span>
                  )}
                </span>
              </span>
              <span aria-hidden="true" className="cp-source-open"><Icon name="external" size={14} /></span>
              <span className="visually-hidden"> (নতুন ট্যাবে খোলে)</span>
            </a>
          </li>
        ))}
      </ul>
      {hasOther && (
        <p className="cp-sources-note">
          <Icon name="info" size={13} />
          সব সূত্র সরকারি ওয়েবসাইট নয়। “সরকারি ঠিকানা” চিহ্ন দেওয়া লিংকগুলো .gov.bd ঠিকানার; অন্যগুলোর তথ্য সরকারি ওয়েবসাইটে মিলিয়ে নিন।
        </p>
      )}
    </section>
  )
}

function AssistantMessage({ message, messageRef }) {
  return (
    <article aria-label={`${identity.name}-এর উত্তর`} className="cp-message cp-message-assistant" ref={messageRef}>
      <div className="cp-assistant-label">
        <GovSeal className="cp-assistant-seal" decorative size={26} />
        <strong>{identity.name}</strong>
        <span>{identity.assistantLabel}</span>
      </div>
      <div className="cp-answer">
        <ReactMarkdown components={markdownComponents}>{message.content}</ReactMarkdown>
      </div>
      {message.sources?.length > 0 && <SourceList sources={message.sources} />}
      {message.disclaimer && (
        <p className="cp-disclaimer"><Icon name="info" size={14} />{message.disclaimer}</p>
      )}
    </article>
  )
}

export default function ChatPage({
  activeConversationId,
  conversations,
  createConversation,
  onSelectConversation,
  onStartConversation,
  updateConversation,
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const motionOff = useReducedMotion()
  const isDrawer = useMediaQuery(DRAWER_QUERY)
  const coarsePointer = useMediaQuery('(pointer: coarse)')
  const viewportHeight = useVisualViewportHeight()
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [failure, setFailure] = useState(null)
  const [announcement, setAnnouncement] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  // Sign-in dialog: null (closed), 'signin' or 'signup'. It always opens on নাগরিক.
  const [authMode, setAuthMode] = useState(null)
  const authReturnRef = useRef(null)
  const textareaRef = useRef(null)
  const scrollRef = useRef(null)
  const lastAnswerRef = useRef(null)
  const toggleRef = useRef(null)
  const drawerCloseRef = useRef(null)
  const pendingFocusRef = useRef(null)
  const handledLocationRef = useRef(null)
  const sendPromptRef = useRef(null)
  const activeConversation = conversations.find((conversation) => conversation.id === activeConversationId)
  const messages = activeConversation?.messages ?? EMPTY_MESSAGES
  const initialPrompt = location.state?.initialPrompt
  const drawerOpen = isDrawer && sidebarOpen
  const visibleFailure = failure && failure.conversationId === activeConversationId ? failure : null
  const lastMessage = messages.at(-1)

  // Focus moves after React has re-rendered, because the target may only just have
  // stopped being inert (e.g. the menu button once the drawer closes).
  useEffect(() => {
    const target = pendingFocusRef.current
    if (!target) return
    pendingFocusRef.current = null
    const nodes = {
      composer: textareaRef.current,
      messages: scrollRef.current,
      toggle: toggleRef.current,
      drawer: drawerCloseRef.current,
    }
    nodes[target]?.focus({ preventScroll: target === 'messages' })
  })

  // Keep the reader where the new content starts: the top of a new answer, or the
  // bottom of the list after a question, the thinking state or an error.
  // Only the message list scrolls. scrollIntoView would also scroll every ancestor,
  // including the fixed-height page frame, and push the strip and top bar off screen.
  useEffect(() => {
    const list = scrollRef.current
    if (!list) return
    const behavior = motionOff ? 'auto' : 'smooth'
    const answer = lastAnswerRef.current
    if (!sending && lastMessage?.role === 'assistant' && answer) {
      const offset = answer.getBoundingClientRect().top - list.getBoundingClientRect().top
      list.scrollTo({ top: Math.max(0, list.scrollTop + offset - 16), behavior })
    } else if (lastMessage) {
      list.scrollTo({ top: list.scrollHeight, behavior })
    } else {
      list.scrollTo({ top: 0 })
    }
  }, [lastMessage, sending, visibleFailure, motionOff])

  useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${textarea.scrollHeight}px`
  }, [draft])

  useEffect(() => {
    if (!drawerOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      setSidebarOpen(false)
      pendingFocusRef.current = 'toggle'
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen])

  function focusAfterRender(target) {
    pendingFocusRef.current = target
  }

  // After sending, keep typing on a keyboard device; on touch, move to the conversation
  // instead so the on-screen keyboard doesn't cover the answer.
  function focusAfterSend() {
    focusAfterRender(coarsePointer ? 'messages' : 'composer')
  }

  function openSidebar() {
    setSidebarOpen(true)
    focusAfterRender('drawer')
  }

  function closeSidebar(focusTarget) {
    setSidebarOpen(false)
    if (focusTarget && isDrawer) focusAfterRender(focusTarget)
  }

  function openAuth(mode, event) {
    // From the drawer, focus comes back to the menu button, since the drawer closes.
    authReturnRef.current = drawerOpen ? toggleRef.current : event.currentTarget
    if (drawerOpen) setSidebarOpen(false)
    setAuthMode(mode)
  }

  function closeAuth() {
    setAuthMode(null)
    const target = authReturnRef.current
    requestAnimationFrame(() => target?.focus({ preventScroll: true }))
  }

  async function requestAnswer(conversationId, question, history) {
    setFailure(null)
    setSending(true)
    setAnnouncement('উত্তর তৈরি হচ্ছে…')
    try {
      const result = await sendQuestion(question, history)
      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        messages: [...conversation.messages, {
          role: 'assistant',
          content: result.answer,
          sources: result.sources ?? [],
          disclaimer: result.disclaimer,
        }],
      }))
      setAnnouncement(`${identity.name}-এর উত্তর: ${plainText(result.answer ?? '')}`)
    } catch (error) {
      setFailure({ conversationId, question, history, message: error.message })
      setAnnouncement('')
    } finally {
      setSending(false)
    }
  }

  function sendPrompt(value, forceNewConversation = false) {
    const question = value.trim()
    if (!question || sending) return

    setDraft('')

    const selectedConversation = forceNewConversation ? null : activeConversation
    const selectedMessages = selectedConversation?.messages ?? EMPTY_MESSAGES
    const conversationId = selectedConversation?.id ?? createConversationId()
    const history = selectedMessages
      .filter((message) => message.role === 'user' || message.role === 'assistant')
      .slice(-HISTORY_TURNS)
      .map(({ role, content }) => ({ role, content }))
    const title = selectedMessages.length === 0
      ? question.length > 34 ? `${question.slice(0, 34)}…` : question
      : selectedConversation?.title ?? 'নতুন কথোপকথন'
    const userMessage = { role: 'user', content: question }

    if (selectedConversation) {
      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        title,
        messages: [...conversation.messages, userMessage],
      }))
    } else {
      onSelectConversation(conversationId)
      createConversation(conversationId, title, userMessage)
    }

    requestAnswer(conversationId, question, history)
  }

  useEffect(() => {
    sendPromptRef.current = sendPrompt
  })

  useEffect(() => {
    if (initialPrompt && handledLocationRef.current !== location.key) {
      handledLocationRef.current = location.key
      navigate('/chat', { replace: true, state: null })
      sendPromptRef.current(initialPrompt, true)
    }
  }, [initialPrompt, location.key, navigate])

  function submitQuestion(event) {
    event.preventDefault()
    sendPrompt(draft)
    focusAfterSend()
  }

  function retry() {
    if (!visibleFailure || sending) return
    requestAnswer(visibleFailure.conversationId, visibleFailure.question, visibleFailure.history)
    focusAfterSend()
  }

  function startNewChat() {
    // Reuse a conversation that is still blank instead of stacking up blank entries.
    const blank = conversations.find((conversation) => conversation.messages.length === 0)
    if (blank) onSelectConversation(blank.id)
    else onStartConversation()
    setFailure(null)
    setDraft('')
    closeSidebar()
    focusAfterRender(coarsePointer ? 'messages' : 'composer')
  }

  function selectConversation(id) {
    onSelectConversation(id)
    closeSidebar()
    focusAfterRender(coarsePointer ? 'messages' : 'composer')
  }

  const title = activeConversation?.title ?? 'নতুন চ্যাট'
  const nearLimit = draft.length >= COUNTER_FROM
  const atLimit = draft.length >= MAX_QUESTION_LENGTH

  return (
    <div
      className={`chat-page ${drawerOpen ? 'cp-drawer-open' : ''}`}
      style={viewportHeight ? { '--cp-height': `${viewportHeight}px` } : undefined}
    >
      <a className="cp-skip-link" href="#cp-question">প্রশ্ন লেখার ঘরে যান</a>
      <OfficialStrip compact />

      <div className="cp-shell">
        <aside
          aria-label="চ্যাট মেনু"
          className={`cp-sidebar ${sidebarOpen ? 'is-open' : ''}`}
          id="cp-sidebar"
          inert={isDrawer && !sidebarOpen}
        >
          <div className="cp-sidebar-head">
            <Link aria-label={`${identity.name} — হোম`} className="cp-brand" onClick={() => closeSidebar()} to="/">
              <GovSeal className="cp-brand-seal" size={34} />
              <span className="cp-brand-text"><strong>{identity.name}</strong></span>
            </Link>
            <button aria-label="মেনু বন্ধ করুন" className="cp-icon-button cp-drawer-close" onClick={() => closeSidebar('toggle')} ref={drawerCloseRef} type="button">
              <Icon name="close" size={20} />
            </button>
          </div>

          {/* ChatGPT-style list (client request, 2026-11-29): every entry is one plain row. */}
          <nav aria-label="চ্যাট ও অন্যান্য পাতা" className="cp-nav">
            <button className="cp-row cp-new-chat" onClick={startNewChat} type="button">
              <Icon name="plus" size={18} /><span>নতুন চ্যাট</span>
            </button>
            <Link className="cp-row" onClick={() => closeSidebar()} to="/explore">
              <Icon name="search" size={18} /><span>সেবা খুঁজুন</span>
            </Link>
            <Link className="cp-row" onClick={() => closeSidebar()} to="/explore/bangladesh">
              <Icon name="globe" size={18} /><span>বাংলাদেশ পরিচিতি</span>
            </Link>
          </nav>

          <section aria-labelledby="cp-recent-title" className="cp-recent">
            <h2 className="cp-sidebar-label" id="cp-recent-title">
              সাম্প্রতিক কথোপকথন
              {conversations.length > 0 && <span> · {bnDigits(conversations.length)}</span>}
            </h2>
            {conversations.length > 0 ? (
              <ul>
                {conversations.slice(0, 12).map((conversation) => {
                  const active = conversation.id === activeConversationId
                  return (
                    <li key={conversation.id}>
                      <button
                        aria-current={active ? 'true' : undefined}
                        className={`cp-row cp-recent-item ${active ? 'is-active' : ''}`}
                        onClick={() => selectConversation(conversation.id)}
                        title={conversation.title}
                        type="button"
                      >
                        <span>{conversation.title}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="cp-recent-empty">আপনার কথোপকথন এখানে দেখা যাবে।</p>
            )}
            <p className="cp-recent-note"><Icon name="lock" size={13} />তালিকাটি শুধু এই ট্যাবে থাকে — পাতা রিলোড বা বন্ধ করলে মুছে যায়।</p>
          </section>

          <section aria-labelledby="cp-soon-title" className="cp-soon">
            <h2 className="cp-sidebar-label" id="cp-soon-title">শিগগিরই আসছে</h2>
            <ul>
              {roadmap.map((item) => (
                <li className="cp-row cp-row-static" key={item.title} title={item.text}>
                  <Icon name={item.icon} size={18} />
                  <span>{item.short}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="cp-sidebar-foot">
            {infoHotline && (
              <a className="cp-row cp-hotline" href={`tel:${infoHotline.number}`}>
                <Icon name="phone" size={18} />
                <span><strong>{bnDigits(infoHotline.number)}</strong> · {infoHotline.label}</span>
              </a>
            )}
            <button
              aria-haspopup="dialog"
              className="cp-row cp-account"
              onClick={(event) => openAuth('signin', event)}
              type="button"
            >
              <span aria-hidden="true" className="cp-guest-avatar">অ</span>
              <span className="cp-account-text">
                <span>অতিথি ব্যবহারকারী</span>
                <small>সাইন ইন বা অ্যাকাউন্ট খুলুন</small>
              </span>
              <Icon name="logIn" size={18} />
            </button>
          </div>
        </aside>

        {drawerOpen && (
          <button aria-label="মেনু বন্ধ করুন" className="cp-backdrop" onClick={() => closeSidebar('toggle')} tabIndex={-1} type="button" />
        )}

        <main className="cp-main" inert={drawerOpen}>
          <header className="cp-topbar">
            <button
              aria-controls="cp-sidebar"
              aria-expanded={drawerOpen}
              aria-label="মেনু খুলুন"
              className="cp-icon-button cp-menu-button"
              onClick={openSidebar}
              ref={toggleRef}
              type="button"
            >
              <Icon name="menu" size={20} />
            </button>
            <Link aria-label={`${identity.name} — হোম`} className="cp-topbar-seal" to="/">
              <GovSeal decorative size={30} />
            </Link>
            <nav aria-label="আপনি এখানে আছেন" className="cp-crumbs">
              <Link to="/">{identity.name}</Link>
              <Icon name="chevron" size={14} />
              <span aria-current="page" title={title}>{title}</span>
            </nav>
            <span className="cp-guest-pill">অতিথি মোড</span>
            <Link className="cp-home-link" to="/">হোম</Link>
            <A11yMenu inline />
            <button
              aria-haspopup="dialog"
              className="cp-signin"
              onClick={(event) => openAuth('signin', event)}
              type="button"
            >
              <Icon name="user" size={18} />
              <span>সাইন ইন</span>
            </button>
          </header>

          <div aria-label="কথোপকথন" className="cp-scroll" ref={scrollRef} role="region" tabIndex={-1}>
            {messages.length === 0 ? (
              <section aria-labelledby="cp-welcome-title" className="cp-welcome">
                <Alpona className="cp-welcome-alpona" />
                <p className="cp-eyebrow"><span aria-hidden="true" className="cp-eyebrow-dot" />{identity.heroEyebrow}</p>
                <h1 id="cp-welcome-title">হ্যালো, বাংলাদেশ</h1>
                <svg aria-hidden="true" className="cp-stitch" preserveAspectRatio="none" viewBox="0 0 460 14">
                  <path d="M4 8 Q 115 2 230 8 T 456 8" fill="none" pathLength="1" stroke="currentColor" strokeLinecap="round" strokeWidth="3" />
                </svg>
                <p className="cp-welcome-sub">আজ কী বিষয়ে সাহায্য দরকার? নিচে প্রশ্ন লিখুন, অথবা একটি উদাহরণ বেছে নিন।</p>
                <h2 className="cp-examples-title">উদাহরণ প্রশ্ন</h2>
                <ul className="cp-examples">
                  {exampleQuestions.map((example) => (
                    <li key={example.question}>
                      <button
                        disabled={sending}
                        onClick={() => {
                          sendPrompt(example.question)
                          focusAfterSend()
                        }}
                        type="button"
                      >
                        <small>{example.topic}</small>
                        <span>{example.question}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : (
              <div className="cp-thread">
                <h1 className="visually-hidden">কথোপকথন: {title}</h1>
                {messages.map((message, index) => (
                  message.role === 'assistant' ? (
                    <AssistantMessage
                      key={`${activeConversationId}-${index}`}
                      message={message}
                      messageRef={index === messages.length - 1 ? lastAnswerRef : undefined}
                    />
                  ) : (
                    <article aria-label="আপনার প্রশ্ন" className="cp-message cp-message-user" key={`${activeConversationId}-${index}`}>
                      <p>{message.content}</p>
                    </article>
                  )
                ))}

                {sending && (
                  <div aria-hidden="true" className="cp-thinking">
                    <GovSeal className="cp-assistant-seal" decorative size={26} />
                    <span className="cp-thinking-dots"><i /><i /><i /></span>
                    <span>উত্তর তৈরি হচ্ছে — তথ্য ও সূত্র খোঁজা হচ্ছে…</span>
                  </div>
                )}

                {visibleFailure && !sending && (
                  <div className="cp-error" role="alert">
                    <Icon name="alert" size={22} />
                    <div>
                      <p className="cp-error-title">উত্তর আনা যায়নি</p>
                      <p>{visibleFailure.message}</p>
                      <div className="cp-error-actions">
                        <button className="cp-retry" onClick={retry} type="button">
                          <Icon name="refresh" size={16} /> আবার চেষ্টা করুন
                        </button>
                        {infoHotline && (
                          <a href={`tel:${infoHotline.number}`}>
                            {infoHotline.label}: {bnDigits(infoHotline.number)}-এ ফোন করুন
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="cp-composer-area">
            <form aria-label={`${identity.name}-কে প্রশ্ন করুন`} className="cp-composer" onSubmit={submitQuestion}>
              <label className="visually-hidden" htmlFor="cp-question">আপনার প্রশ্ন</label>
              <textarea
                aria-describedby={nearLimit ? 'cp-question-hint cp-question-count' : 'cp-question-hint'}
                autoComplete="off"
                id="cp-question"
                maxLength={MAX_QUESTION_LENGTH}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                placeholder={`${identity.name}-কে প্রশ্ন করুন…`}
                ref={textareaRef}
                rows={1}
                value={draft}
              />
              <button
                aria-label={sending ? 'উত্তর তৈরি হচ্ছে' : 'প্রশ্ন পাঠান'}
                className={`cp-send ${sending ? 'is-busy' : ''}`}
                disabled={!draft.trim() || sending}
                type="submit"
              >
                {sending ? <span aria-hidden="true" className="cp-spinner" /> : <Icon name="arrow" size={20} />}
              </button>
            </form>
            <div className="cp-composer-foot">
              <p id="cp-question-hint"><Icon name="shield" size={13} />{identity.name} ভুল করতে পারে। গুরুত্বপূর্ণ তথ্য সরকারি সূত্রে যাচাই করুন।</p>
              {nearLimit && (
                <p className={`cp-count ${atLimit ? 'is-full' : ''}`} id="cp-question-count">
                  {bnCount(draft.length)}/{bnCount(MAX_QUESTION_LENGTH)} অক্ষর{atLimit ? ' — সর্বোচ্চ সীমা' : ''}
                </p>
              )}
            </div>
          </div>
        </main>
      </div>

      <p aria-live="polite" className="visually-hidden" role="status">{announcement}</p>

      {authMode && (
        <AuthDialog initialMode={authMode} onClose={closeAuth} />
      )}
    </div>
  )
}

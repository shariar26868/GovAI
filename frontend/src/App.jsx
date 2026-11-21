import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import { getServices, sendQuestion } from './services/api'
import Icon from './Icon'
import './App.css'

const BangladeshGuide = lazy(() => import('./BangladeshGuide'))

const suggestedQuestions = [
  'বাংলাদেশের সর্বশেষ খবর কী?',
  'নতুন পাসপোর্ট করতে কী কী লাগে?',
  'জন্ম নিবন্ধনের তথ্য কীভাবে সংশোধন করব?',
  'শিক্ষাবৃত্তির জন্য কোথায় আবেদন করব?',
]
const exploreTopics = [
  { icon: 'landmark', title: 'সরকারি সেবা', description: 'নাগরিক সেবা ও সরকারি সহায়তা', query: 'সরকারি সেবা' },
  { icon: 'check', title: 'আবেদন ও প্রক্রিয়া', description: 'আবেদনের ধাপ ও প্রয়োজনীয় তথ্য', query: 'আবেদন' },
  { icon: 'globe', title: 'সুযোগ ও বৃত্তি', description: 'বৃত্তি, চাকরি ও বিভিন্ন সুযোগ', query: 'বৃত্তি' },
  { icon: 'search', title: 'তথ্য ও নিয়ম', description: 'নীতিমালা, বিজ্ঞপ্তি ও জনতথ্য', query: 'সরকারি তথ্য' },
  { icon: 'shield', title: 'বাংলাদেশ পরিচিতি', description: 'দেশ, প্রতিষ্ঠান ও নাগরিক জীবন', query: 'বাংলাদেশ' },
]
const landingFeatures = [
  { icon: 'globe', title: 'নিজের ভাষায় প্রশ্ন করুন', description: 'বাংলা বা ইংরেজিতে আপনার প্রয়োজন লিখুন, কথোপকথন চালিয়ে যান স্বাভাবিকভাবে।' },
  { icon: 'check', title: 'সহজ করে বুঝুন', description: 'জটিল সরকারি প্রক্রিয়া ও পরবর্তী ধাপ সহজ ভাষায় জানুন।' },
  { icon: 'shield', title: 'সূত্র মিলিয়ে দেখুন', description: 'উত্তরের সঙ্গে পাওয়া সরকারি ওয়েব সূত্র দেখে গুরুত্বপূর্ণ তথ্য যাচাই করুন।' },
]
const EMPTY_MESSAGES = []

function getOfficialUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

function createConversationId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function AppRoutes() {
  const [conversations, setConversations] = useState([])
  const [activeConversationId, setActiveConversationId] = useState(null)

  function updateConversation(id, update) {
    setConversations((current) => current.map((conversation) => (
      conversation.id === id ? update(conversation) : conversation
    )))
  }

  function startNewConversation() {
    const id = createConversationId()
    setConversations((current) => [
      { id, title: 'নতুন কথোপকথন', messages: [] },
      ...current,
    ])
    setActiveConversationId(id)
  }

  function createConversation(id, title, firstMessage) {
    setConversations((current) => [
      { id, title, messages: [firstMessage] },
      ...current,
    ])
  }

  return (
    <Routes>
      <Route element={<LandingPage />} path="/" />
      <Route element={<ExplorePage />} path="/explore" />
      <Route
        element={(
          <Suspense fallback={<div className="guide-loading">ভ্রমণ গাইড লোড হচ্ছে…</div>}>
            <BangladeshGuide />
          </Suspense>
        )}
        path="/explore/bangladesh"
      />
      <Route
        element={(
          <ChatPage
            activeConversationId={activeConversationId}
            conversations={conversations}
            createConversation={createConversation}
            onSelectConversation={setActiveConversationId}
            onStartConversation={startNewConversation}
            updateConversation={updateConversation}
          />
        )}
        path="/chat"
      />
      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  )
}

function LandingPage() {
  const navigate = useNavigate()
  const [question, setQuestion] = useState('')

  function openChat(prompt = '') {
    navigate('/chat', { state: { initialPrompt: prompt } })
  }

  function submitQuestion(event) {
    event.preventDefault()
    openChat(question.trim())
  }

  return (
    <div className="landing-page">
      <header className="landing-header">
        <Link aria-label="GovAI — হোম" className="brand" to="/">
          <span className="brand-mark"><Icon name="landmark" size={23} /></span>
          <span className="brand-copy"><strong>GovAI</strong><small>বাংলাদেশ সরকারের সেবা সহকারী</small></span>
        </Link>
        <nav aria-label="প্রধান নেভিগেশন" className="landing-nav">
          <Link to="/explore">Explore</Link>
          <button className="landing-chat-link" onClick={() => openChat()} type="button">
            GovAI-কে প্রশ্ন করুন <Icon name="chevron" size={15} />
          </button>
        </nav>
      </header>

      <main>
        <section aria-labelledby="welcome-title" className="landing-hero">
          <div className="hero-art" aria-hidden="true">
            <div className="art-sun" />
            <div className="art-hill hill-back" />
            <div className="art-hill hill-front" />
            <div className="art-building">
              <div className="building-roof"><span /></div>
              <div className="building-columns"><i /><i /><i /><i /><i /></div>
              <div className="building-base" />
            </div>
            <span className="art-flag"><i /></span>
          </div>
          <div className="landing-hero-copy">
            <div className="official-note"><span className="note-dot" />বাংলাদেশের সরকারি সেবার তথ্য</div>
            <h1 id="welcome-title">হ্যালো, বাংলাদেশ</h1>
            <p>সরকারি সেবা সম্পর্কে জানতে চান? GovAI-কে জিজ্ঞেস করুন।</p>
            <form aria-label="GovAI-কে প্রশ্ন করুন" className="landing-question" onSubmit={submitQuestion}>
              <label className="visually-hidden" htmlFor="landing-question">আপনার প্রশ্ন</label>
              <textarea
                id="landing-question"
                maxLength={4000}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                placeholder="যেমন: আমার সন্তানের পাসপোর্ট করতে কী লাগবে?"
                rows={1}
                value={question}
              />
              <button aria-label="চ্যাট শুরু করুন" className="send-button" disabled={!question.trim()} type="submit">
                <Icon name="send" size={19} />
              </button>
            </form>
            <span className="landing-privacy"><Icon name="shield" size={13} />সাধারণ প্রশ্নে ব্যক্তিগত তথ্য দেবেন না।</span>
            <button className="landing-primary-button" onClick={() => openChat()} type="button">
              চ্যাট শুরু করুন <Icon name="chevron" size={16} />
            </button>
          </div>
        </section>

        <section aria-labelledby="about-title" className="landing-about">
          <div className="section-heading">
            <div><span>GovAI সম্পর্কে</span><h2 id="about-title">সরকারি তথ্য বুঝুন, আত্মবিশ্বাসের সঙ্গে এগোন</h2></div>
            <p>বাংলাদেশের নাগরিক সেবা ও জনতথ্য সহজে খুঁজে পেতে GovAI তৈরি।</p>
          </div>
          <div className="landing-feature-grid">
            {landingFeatures.map((feature) => (
              <article className="landing-feature-card" key={feature.title}>
                <span className="topic-icon"><Icon name={feature.icon} size={19} /></span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
          <div className="landing-explore-cta">
            <div><strong>কোনো নির্দিষ্ট সেবা খুঁজছেন?</strong><span>Explore-এ গিয়ে সরকারি সেবা ও বিষয়ভিত্তিক তথ্য দেখুন।</span></div>
            <Link className="landing-primary-button" to="/explore">Explore দেখুন <Icon name="chevron" size={16} /></Link>
          </div>
        </section>

        <section aria-labelledby="landing-travel-title" className="landing-travel">
          <div className="landing-travel-copy">
            <span className="section-eyebrow">Explore Bangladesh</span>
            <h2 id="landing-travel-title">দেশকে নতুন করে ঘুরে দেখুন</h2>
            <p>সৈকত, পাহাড়, বন, হাওর আর ঐতিহাসিক স্থানের একটি বাছাই করা গাইড—মানচিত্রে জায়গা খুঁজুন, যাতায়াতের ধারণা নিন।</p>
            <Link className="landing-travel-button" to="/explore/bangladesh">
              ভ্রমণ গাইড দেখুন <Icon name="chevron" size={15} />
            </Link>
          </div>
          <div aria-label="ভ্রমণ গাইডে থাকা কয়েকটি জায়গা" className="landing-travel-places">
            <span><strong>কক্সবাজার</strong><small>সমুদ্র ও উপকূল</small></span>
            <span><strong>সাজেক</strong><small>পাহাড় ও উপত্যকা</small></span>
            <span><strong>সুন্দরবন</strong><small>ম্যানগ্রোভ বন</small></span>
            <span><strong>পাহাড়পুর</strong><small>ঐতিহ্য ও প্রত্নতত্ত্ব</small></span>
          </div>
        </section>
      </main>

      <footer className="site-footer landing-footer">
        <Link aria-label="GovAI — হোমে ফিরুন" className="footer-brand" to="/"><Icon name="landmark" size={17} />GovAI</Link>
        <span>বাংলাদেশের মানুষের জন্য সরকারি সেবার সহজ ঠিকানা</span>
        <Link to="/explore">Explore</Link>
      </footer>
    </div>
  )
}

function ExplorePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [services, setServices] = useState([])
  const [servicesState, setServicesState] = useState('loading')
  const [serviceSearch, setServiceSearch] = useState(location.state?.query ?? '')

  useEffect(() => {
    const controller = new AbortController()
    getServices({ limit: 12, q: serviceSearch.trim() }, controller.signal)
      .then(({ items }) => {
        setServices(items)
        setServicesState('ready')
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setServicesState('unavailable')
      })

    return () => controller.abort()
  }, [serviceSearch])

  function openChat(prompt) {
    navigate('/chat', { state: { initialPrompt: prompt } })
  }

  return (
    <div className="explore-page">
      <header className="explore-topbar">
        <Link aria-label="GovAI — হোম" className="brand" to="/">
          <span className="brand-mark"><Icon name="landmark" size={22} /></span>
          <span className="brand-copy"><strong>GovAI</strong><small>বাংলাদেশ সরকারের সেবা সহকারী</small></span>
        </Link>
        <div className="explore-breadcrumb"><Link to="/">GovAI</Link><Icon name="chevron" size={14} /><strong>Explore</strong></div>
        <span className="guest-mode">অতিথি মোড</span>
        <Link className="explore-chat-link" to="/chat">চ্যাট শুরু করুন <Icon name="chevron" size={14} /></Link>
      </header>

      <main className="explore-content">
        <section aria-labelledby="explore-title" className="explore-intro">
          <span className="section-eyebrow">GovAI ঘুরে দেখুন</span>
          <h1 id="explore-title">Explore<span>.</span></h1>
          <p>সরকারি সেবা, তথ্য ও সুযোগ এক জায়গায় খুঁজুন।</p>
        </section>

        <label className="explore-search">
          <Icon name="search" size={19} />
          <span className="visually-hidden">সেবা ও তথ্য খুঁজুন</span>
          <input
            maxLength={100}
            onChange={(event) => setServiceSearch(event.target.value)}
            placeholder="সেবা, আবেদন, বিজ্ঞপ্তি বা বিষয় লিখে খুঁজুন…"
            type="search"
            value={serviceSearch}
          />
        </label>

        <section aria-label="সেবা ও তথ্যের বিভাগ" className="explore-topic-grid">
          {exploreTopics.map((topic) => (
            <button
              className={`explore-topic-card ${topic.title === 'বাংলাদেশ পরিচিতি' ? 'explore-topic-wide' : ''}`}
              key={topic.title}
              onClick={() => {
                if (topic.title === 'বাংলাদেশ পরিচিতি') {
                  navigate('/explore/bangladesh')
                } else {
                  setServiceSearch(topic.query)
                }
              }}
              type="button"
            >
              <span className="explore-topic-icon"><Icon name={topic.icon} size={20} /></span>
              <span><strong>{topic.title}</strong><small>{topic.description}</small></span>
              <Icon name="chevron" size={16} />
            </button>
          ))}
        </section>

        <section aria-labelledby="popular-services-title" className="explore-popular">
          <div className="explore-section-heading">
            <span className="section-eyebrow">সচরাচর খোঁজা হয়</span>
            <h2 id="popular-services-title">{serviceSearch ? 'খোঁজার ফলাফল' : 'জনপ্রিয় সেবা'}</h2>
          </div>
          {services.length > 0 ? (
            <div className="explore-service-list">
              {services.map((service) => {
                const officialUrl = getOfficialUrl(service.source_url)
                return (
                  <article className="explore-service-row" key={service.id}>
                    <button className="explore-service-info" onClick={() => openChat(`${service.name} সম্পর্কে কীভাবে আবেদন করব?`)} type="button">
                      <strong>{service.name}</strong>
                      <span>{service.summary}</span>
                    </button>
                    {officialUrl ? (
                      <a aria-label={`${service.name}: সরকারি ওয়েবসাইটে যান`} href={officialUrl} rel="noreferrer" target="_blank">
                        <Icon name="external" size={16} />
                      </a>
                    ) : (
                      <button aria-label={`${service.name} সম্পর্কে GovAI-কে জিজ্ঞেস করুন`} onClick={() => openChat(`${service.name} সম্পর্কে বলুন`)} type="button">
                        <Icon name="chevron" size={16} />
                      </button>
                    )}
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="catalog-note">
              {servicesState === 'loading'
                ? 'তথ্য খোঁজা হচ্ছে…'
                : servicesState === 'unavailable'
                  ? 'সেবা তালিকার সঙ্গে সংযোগ করা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন।'
                  : 'এ বিষয়ে তালিকাভুক্ত সেবা পাওয়া যায়নি। অন্য শব্দ দিয়ে চেষ্টা করুন বা GovAI-কে প্রশ্ন করুন।'}
            </div>
          )}
        </section>

        <section className="explore-updates">
          <div><span className="section-eyebrow">সর্বশেষ তথ্য</span><h2>সরকারি সূত্র যাচাই করে এগোন</h2><p>GovAI-এর chat-এ প্রশ্ন করুন এবং উত্তরের সঙ্গে পাওয়া সরকারি সূত্র মিলিয়ে নিন।</p></div>
          <button className="text-button" onClick={() => openChat('বাংলাদেশে সরকারি সেবা সম্পর্কে কীভাবে নির্ভরযোগ্য তথ্য পাব?')} type="button">
            GovAI-কে জিজ্ঞেস করুন <Icon name="chevron" size={15} />
          </button>
        </section>
      </main>
    </div>
  )
}

function ChatPage({
  activeConversationId,
  conversations,
  createConversation,
  onSelectConversation,
  onStartConversation,
  updateConversation,
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [chatError, setChatError] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const messagesEndRef = useRef(null)
  const handledLocationRef = useRef(null)
  const sendPromptRef = useRef(null)
  const activeConversation = conversations.find((conversation) => conversation.id === activeConversationId)
  const messages = activeConversation?.messages ?? EMPTY_MESSAGES
  const initialPrompt = location.state?.initialPrompt

  useEffect(() => {
    if (messages.length) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending])

  async function sendPrompt(value, forceNewConversation = false) {
    const question = value.trim()
    if (!question || sending) return

    setDraft('')
    setChatError('')
    setSending(true)

    const selectedConversation = forceNewConversation ? null : activeConversation
    const selectedMessages = selectedConversation?.messages ?? EMPTY_MESSAGES
    const conversationId = selectedConversation?.id ?? createConversationId()
    const history = selectedMessages
      .filter((message) => message.role === 'user' || message.role === 'assistant')
      .slice(-12)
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
    } catch (error) {
      setChatError(error.message)
    } finally {
      setSending(false)
    }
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
  }

  function startNewChat() {
    onStartConversation()
    setChatError('')
    setDraft('')
    setSidebarOpen(false)
  }

  return (
    <div className="chat-workspace">
      <aside className={`chat-sidebar ${sidebarOpen ? 'chat-sidebar-open' : ''}`}>
        <Link aria-label="GovAI হোম" className="brand workspace-brand" onClick={() => setSidebarOpen(false)} to="/">
          <span className="brand-mark"><Icon name="landmark" size={22} /></span>
          <span className="brand-copy"><strong>GovAI</strong><small>বাংলাদেশ সরকারের সেবা সহকারী</small></span>
        </Link>
        <button className="new-chat-button" onClick={startNewChat} type="button">
          <span aria-hidden="true">+</span> নতুন চ্যাট
        </button>
        <span className="sidebar-label">ওয়ার্কস্পেস</span>
        <nav aria-label="ওয়ার্কস্পেস" className="workspace-nav">
          <button className="workspace-nav-item active" onClick={startNewChat} type="button">
            <Icon name="check" size={17} /> নতুন চ্যাট
          </button>
          <Link className="workspace-nav-item" onClick={() => setSidebarOpen(false)} to="/explore">
            <Icon name="search" size={17} /> Explore
          </Link>
          <button className="workspace-nav-item workspace-nav-disabled" disabled type="button">
            <Icon name="check" size={17} /> আবেদন <span>শিগগিরই</span>
          </button>
          <button className="workspace-nav-item workspace-nav-disabled" disabled type="button">
            <Icon name="globe" size={17} /> নথি <span>শিগগিরই</span>
          </button>
          <button className="workspace-nav-item workspace-nav-disabled" disabled type="button">
            <Icon name="bell" size={17} /> বিজ্ঞপ্তি <span>শিগগিরই</span>
          </button>
        </nav>

        <div className="recent-conversations">
          <span className="sidebar-label">সাম্প্রতিক</span>
          {conversations.length > 0 ? conversations.slice(0, 12).map((conversation) => (
            <button
              className={`recent-chat ${conversation.id === activeConversationId ? 'recent-chat-active' : ''}`}
              key={conversation.id}
              onClick={() => {
                onSelectConversation(conversation.id)
                setChatError('')
                setSidebarOpen(false)
              }}
              type="button"
            >
              {conversation.title}
            </button>
          )) : <p className="recent-empty">আপনার কথোপকথন এখানে দেখা যাবে।</p>}
        </div>

        <div className="sidebar-bottom">
          <Link className="help-card" onClick={() => setSidebarOpen(false)} to="/explore">
            <Icon name="globe" size={18} />
            <span><strong>সাহায্য দরকার?</strong><small>সরকারি সেবা খুঁজুন</small></span>
          </Link>
          <div className="guest-account"><span>অ</span><div><strong>অতিথি ব্যবহারকারী</strong><small>সাধারণ প্রশ্নের জন্য</small></div></div>
        </div>
      </aside>

      {sidebarOpen && <button aria-label="সাইডবার বন্ধ করুন" className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} type="button" />}

      <main className="chat-main">
        <header className="chat-topbar">
          <button aria-label="মেনু খুলুন" className="sidebar-toggle" onClick={() => setSidebarOpen(true)} type="button">
            <Icon name="menu" size={20} />
          </button>
          <div className="chat-breadcrumb"><Link to="/">GovAI</Link><Icon name="chevron" size={14} /><strong>{activeConversation?.title ?? 'নতুন চ্যাট'}</strong></div>
          <span className="guest-mode">অতিথি মোড</span>
          <Link className="back-home-link" to="/">হোম</Link>
        </header>

        <section aria-label="GovAI কথোপকথন" className="chat-content">
          {messages.length === 0 ? (
            <div className="chat-welcome">
              <div className="official-note"><span className="note-dot" />বাংলাদেশের সেবা, আরও সহজে</div>
              <h1>হ্যালো, বাংলাদেশ<span>.</span></h1>
              <p>আজ কী বিষয়ে সাহায্য দরকার?</p>
            </div>
          ) : (
            <div aria-live="polite" className="chat-messages">
              {messages.map((message, index) => (
                <article className={`message message-${message.role}`} key={`${activeConversationId}-${index}`}>
                  {message.role === 'assistant' && (
                    <div className="assistant-label">
                      <span className="brand-mark"><Icon name="landmark" size={16} /></span>
                      GovAI <span>সরকারি সেবা সহকারী</span>
                    </div>
                  )}
                  <div className="message-content">
                    <ReactMarkdown
                      components={{
                        a: ({ href, children }) => (
                          <a href={href} rel="noreferrer" target="_blank">{children}</a>
                        ),
                      }}
                    >
                      {message.content}
                    </ReactMarkdown>
                  </div>
                  {message.sources?.length > 0 && (
                    <div className="source-list">
                      <strong><Icon name="check" size={14} />ওয়েব সূত্র ও সেবা পোর্টাল</strong>
                      {message.sources.map((source) => (
                        <a href={source.url} key={source.url} rel="noreferrer" target="_blank">
                          {source.title} <Icon name="external" size={13} />
                        </a>
                      ))}
                    </div>
                  )}
                  {message.disclaimer && <p className="answer-disclaimer">{message.disclaimer}</p>}
                </article>
              ))}
              {sending && <div aria-label="উত্তর তৈরি হচ্ছে" className="thinking" role="status"><span /><span /><span /> সরকারি তথ্য খোঁজা হচ্ছে</div>}
              <div ref={messagesEndRef} />
            </div>
          )}

          <div className={`chat-composer-wrap ${messages.length ? 'chat-composer-docked' : ''}`}>
            {chatError && <p className="chat-inline-error" role="alert">{chatError}</p>}
            <form aria-label="GovAI-কে প্রশ্ন করুন" className="chat-composer workspace-composer" onSubmit={submitQuestion}>
              <label className="visually-hidden" htmlFor="workspace-question">আপনার প্রশ্ন</label>
              <textarea
                autoComplete="off"
                id="workspace-question"
                maxLength={4000}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                placeholder="GovAI-কে প্রশ্ন করুন…"
                rows={1}
                value={draft}
              />
              <button aria-label="প্রশ্ন পাঠান" className="send-button" disabled={!draft.trim() || sending} type="submit">
                <Icon name="send" size={18} />
              </button>
            </form>
            <div className="workspace-composer-note"><Icon name="shield" size={13} />GovAI ভুল করতে পারে। গুরুত্বপূর্ণ তথ্য সরকারি সূত্রে যাচাই করুন।</div>
            {messages.length === 0 && (
              <div className="workspace-suggestions">
                {suggestedQuestions.map((question) => (
                  <button key={question} onClick={() => sendPrompt(question)} type="button">{question}</button>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

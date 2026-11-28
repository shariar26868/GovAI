import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import ChatPage from './ChatPage'
import { createConversationId } from './lib/conversations'
import { getServices } from './services/api'
import Icon from './Icon'
import LandingPage from './LandingPage'
import './App.css'

const BangladeshGuide = lazy(() => import('./BangladeshGuide'))

const exploreTopics = [
  { icon: 'landmark', title: 'সরকারি সেবা', description: 'নাগরিক সেবা ও সরকারি সহায়তা', query: 'সরকারি সেবা' },
  { icon: 'check', title: 'আবেদন ও প্রক্রিয়া', description: 'আবেদনের ধাপ ও প্রয়োজনীয় তথ্য', query: 'আবেদন' },
  { icon: 'globe', title: 'সুযোগ ও বৃত্তি', description: 'বৃত্তি, চাকরি ও বিভিন্ন সুযোগ', query: 'বৃত্তি' },
  { icon: 'search', title: 'তথ্য ও নিয়ম', description: 'নীতিমালা, বিজ্ঞপ্তি ও জনতথ্য', query: 'সরকারি তথ্য' },
  { icon: 'shield', title: 'বাংলাদেশ পরিচিতি', description: 'দেশ, প্রতিষ্ঠান ও নাগরিক জীবন', query: 'বাংলাদেশ' },
]

function getOfficialUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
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

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

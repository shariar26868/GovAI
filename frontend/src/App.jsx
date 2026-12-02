import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import OfficialStrip from './components/OfficialStrip'
import SiteHeader from './components/SiteHeader'
import ExplorePage from './ExplorePage'
import FaqPage from './FaqPage'
import { identity } from './config/site'
import { ConversationsContext, createConversationId } from './lib/conversations'
import LandingPage from './LandingPage'

// Two pages are split into their own chunks: the guide (Leaflet) and the chat
// (react-markdown), so the landing, Explore and the FAQ don't download them up front. Both
// are fetched once the first page has settled, so a later click opens them at once instead
// of showing the loading screen. React.lazy always suspends for one async tick, even for a
// module that has already arrived, so once it is here lazy() gets a thenable that resolves
// synchronously and the page renders in the same pass.
function lazyWithPreload(load) {
  let loaded = null
  const preload = () => load().then((module) => {
    loaded = module
    return module
  })
  const Component = lazy(() => (loaded ? { then: (resolve) => resolve(loaded) } : preload()))
  return [Component, preload]
}

const [BangladeshGuide, loadGuide] = lazyWithPreload(() => import('./BangladeshGuide'))
const [ChatPage, loadChat] = lazyWithPreload(() => import('./ChatPage'))

function usePreloadPages() {
  useEffect(() => {
    const preload = () => {
      loadChat()
      loadGuide()
    }
    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(preload, { timeout: 4000 })
      return () => window.cancelIdleCallback(id)
    }
    const timer = window.setTimeout(preload, 2000)
    return () => window.clearTimeout(timer)
  }, [])
}

// Shown only if someone opens a split page before its chunk has arrived (a direct link on a
// slow connection). The strip and header stay, so the page doesn't blank out and jump.
function GuideLoading() {
  return (
    <div className="route-loading-page">
      <OfficialStrip />
      <SiteHeader />
      <div className="route-loading" role="status">ভ্রমণ গাইড লোড হচ্ছে…</div>
    </div>
  )
}

function ChatLoading() {
  return (
    <div className="route-loading-page">
      <OfficialStrip compact />
      <div className="route-loading" role="status">লোড হচ্ছে…</div>
    </div>
  )
}

// Each page gets its own tab title, so browser tabs, history and screen readers (which read
// the title on a route change) can tell the pages apart. The home page keeps the full
// site title from site.config.json.
const pageTitles = {
  '/explore': 'সরকারি সেবা খুঁজুন',
  '/explore/bangladesh': 'দর্শনীয় স্থান ও ভ্রমণ মানচিত্র',
  '/faq': 'সচরাচর জিজ্ঞাসা',
  '/chat': 'প্রশ্ন করুন',
}

function useRouteTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    const page = pageTitles[pathname.replace(/\/+$/, '')]
    document.title = page ? `${page} | ${identity.name}` : identity.meta.title
  }, [pathname])
}

// BrowserRouter keeps the window's scroll position across pages, so a link far down one
// page (the landing's ভ্রমণ গাইড দেখুন, its place cards, Explore's map card…) opened the next
// page partway down. A new page now starts at the top. Left alone: Back/Forward (POP), where
// the browser restores the old position; links with a #hash, which scroll to their target
// (the FAQ's /faq#faq-<id>); and search-only changes on the same page (filters).
function useScrollToTopOnPageChange() {
  const { pathname, hash } = useLocation()
  const navigationType = useNavigationType()
  useLayoutEffect(() => {
    if (navigationType === 'POP' || hash) return
    window.scrollTo(0, 0)
  }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps -- only a new page resets
}

function AppRoutes() {
  const [conversations, setConversations] = useState([])
  const [activeConversationId, setActiveConversationId] = useState(null)
  usePreloadPages()
  useRouteTitle()
  useScrollToTopOnPageChange()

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

  const conversationsValue = { conversations, activeConversationId, selectConversation: setActiveConversationId }

  return (
    <ConversationsContext.Provider value={conversationsValue}>
      <Routes>
        <Route element={<LandingPage />} path="/" />
        <Route element={<ExplorePage />} path="/explore" />
        <Route element={<FaqPage />} path="/faq" />
        <Route
          element={(
            <Suspense fallback={<GuideLoading />}>
              <BangladeshGuide />
            </Suspense>
          )}
          path="/explore/bangladesh"
        />
        <Route
          element={(
            <Suspense fallback={<ChatLoading />}>
              <ChatPage
                activeConversationId={activeConversationId}
                conversations={conversations}
                createConversation={createConversation}
                onSelectConversation={setActiveConversationId}
                onStartConversation={startNewConversation}
                updateConversation={updateConversation}
              />
            </Suspense>
          )}
          path="/chat"
        />
        <Route element={<Navigate replace to="/" />} path="*" />
      </Routes>
    </ConversationsContext.Provider>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

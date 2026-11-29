import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ChatPage from './ChatPage'
import OfficialStrip from './components/OfficialStrip'
import SiteHeader from './components/SiteHeader'
import ExplorePage from './ExplorePage'
import FaqPage from './FaqPage'
import { ConversationsContext, createConversationId } from './lib/conversations'
import LandingPage from './LandingPage'

// The guide (with Leaflet) is the one page split into its own chunk. It is fetched once the
// first page has settled, so a later click on বাংলাদেশ পরিচিতি opens it at once instead of
// showing the loading screen. React.lazy always suspends for one async tick, even for a
// module that has already arrived, so once it is here lazy() gets a thenable that resolves
// synchronously and the guide renders in the same pass.
let guideModule = null
const loadGuide = () => import('./BangladeshGuide').then((module) => {
  guideModule = module
  return module
})
const BangladeshGuide = lazy(() => (guideModule ? { then: (resolve) => resolve(guideModule) } : loadGuide()))

function usePreloadGuide() {
  useEffect(() => {
    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(() => loadGuide(), { timeout: 4000 })
      return () => window.cancelIdleCallback(id)
    }
    const timer = window.setTimeout(() => loadGuide(), 2000)
    return () => window.clearTimeout(timer)
  }, [])
}

// Shown only if someone opens the guide before its chunk has arrived (a direct link on a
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

function AppRoutes() {
  const [conversations, setConversations] = useState([])
  const [activeConversationId, setActiveConversationId] = useState(null)
  usePreloadGuide()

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

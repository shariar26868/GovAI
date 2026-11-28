import { lazy, Suspense, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ChatPage from './ChatPage'
import ExplorePage from './ExplorePage'
import { createConversationId } from './lib/conversations'
import LandingPage from './LandingPage'
import './App.css'

const BangladeshGuide = lazy(() => import('./BangladeshGuide'))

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

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

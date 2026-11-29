import { createContext } from 'react'

// Conversations live only in React state (App.jsx) for the lifetime of the tab.
export function createConversationId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

// The same conversation list for pages other than the chat (the site menu's recent chats):
// { conversations, activeConversationId, selectConversation(id | null) }. Provided by App.jsx.
export const ConversationsContext = createContext(null)

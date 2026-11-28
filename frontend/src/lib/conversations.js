// Conversations live only in React state (App.jsx) for the lifetime of the tab.
export function createConversationId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

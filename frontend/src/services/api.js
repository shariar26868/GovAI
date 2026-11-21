const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export async function getServices({ q = '', category = '' } = {}, signal) {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (category) params.set('category', category)

  const query = params.size ? `?${params.toString()}` : ''
  const response = await fetch(`${API_BASE_URL}/api/v1/services${query}`, { signal })

  if (!response.ok) {
    throw new Error(`সার্ভার উত্তর দিয়েছে ${response.status} স্ট্যাটাসে।`)
  }

  return response.json()
}

export async function sendQuestion(message, history = [], signal) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history }),
      signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('GovAI সেবার সঙ্গে সংযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।')
  }

  if (!response.ok) {
    let detail = 'এই মুহূর্তে উত্তর তৈরি করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।'
    try {
      const error = await response.json()
      if (typeof error.detail === 'string') {
        detail = error.detail
      } else if (response.status === 503) {
        detail = 'AI সেবা সাময়িকভাবে অনুপলব্ধ। কিছুক্ষণ পরে আবার চেষ্টা করুন।'
      } else if (response.status === 429) {
        detail = 'এ মুহূর্তে AI সেবার অনুরোধসীমা পূর্ণ। কিছুক্ষণ পরে আবার চেষ্টা করুন।'
      }
    } catch (error) {
      if (error.name !== 'SyntaxError') throw error
    }
    throw new Error(detail)
  }

  return response.json()
}

export async function createRegistration(registration, language = 'bn') {
  const messages = language === 'en'
    ? {
        connection: 'Could not connect to the Core API.',
        encryption: 'Registration encryption is not configured on the server. No information was stored.',
        invalid: 'Some information is invalid. Review the form and try again.',
        unavailable: 'Registration could not be saved.',
      }
    : {
        connection: 'Core API-র সঙ্গে সংযোগ করা যাচ্ছে না।',
        encryption: 'রেজিস্ট্রেশন encryption key server-এ configure করা হয়নি। তথ্য সংরক্ষণ করা হয়নি।',
        invalid: 'কিছু তথ্য সঠিক নয়। ফর্ম যাচাই করে আবার চেষ্টা করুন।',
        unavailable: 'রেজিস্ট্রেশন সংরক্ষণ করা যায়নি।',
      }
  let response
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(registration),
    })
  } catch {
    throw new Error(messages.connection)
  }

  if (!response.ok) {
    const result = await response.json().catch(() => ({}))
    if (response.status === 503) {
      throw new Error(messages.encryption)
    }
    if (response.status === 422) {
      throw new Error(messages.invalid)
    }
    throw new Error(typeof result.detail === 'string' ? result.detail : messages.unavailable)
  }

  return response.json()
}

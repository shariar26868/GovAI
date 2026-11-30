import { identity } from '../config/site'
import { normalizeBengali } from '../lib/bnText'

// Under `npm run dev` with no VITE_API_BASE_URL, requests go to the dev server itself and
// vite.config.js proxies /api to the Core API, so the dev server can run on any port
// without that port being in the backend's CORS list. Builds always get the variable
// (Dockerfile build arg).
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
  || (import.meta.env.DEV ? '' : 'http://localhost:8000')

// The Core API returns at most `limit` (1-50, default 12) items. With no `q` and no
// `category` it only ever returns its first 12 services, whatever `limit` says.
export async function getServices({ q = '', category = '', limit } = {}, signal) {
  const params = new URLSearchParams()
  if (q) params.set('q', normalizeBengali(q))
  if (category) params.set('category', normalizeBengali(category))
  if (limit) params.set('limit', String(limit))

  const query = params.size ? `?${params.toString()}` : ''
  const response = await fetch(`${API_BASE_URL}/api/v1/services${query}`, { signal })

  if (!response.ok) {
    throw new Error(`সার্ভার উত্তর দিয়েছে ${response.status} স্ট্যাটাসে।`)
  }

  return response.json()
}

// Bengali text the backends send in `detail` is shown as is; their English details
// (e.g. "No AI provider is configured.") are replaced by a Bengali message for the status.
const BENGALI_SCRIPT = /[\u0980-\u09FF]/

const CHAT_STATUS_MESSAGES = {
  422: 'প্রশ্নটি পাঠানো যায়নি। প্রশ্ন ছোট করে আবার চেষ্টা করুন।',
  429: 'এই মুহূর্তে অনেক অনুরোধ আসছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।',
  503: 'উত্তর দেওয়ার সেবা সাময়িকভাবে বন্ধ আছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।',
  504: 'উত্তর তৈরি করতে বেশি সময় লাগছে। একটু পরে আবার চেষ্টা করুন।',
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
    throw new Error(`${identity.name} সেবার সঙ্গে সংযোগ করা যাচ্ছে না। ইন্টারনেট সংযোগ দেখে একটু পরে আবার চেষ্টা করুন।`)
  }

  if (!response.ok) {
    let detail = CHAT_STATUS_MESSAGES[response.status] ?? 'এই মুহূর্তে উত্তর তৈরি করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।'
    try {
      const error = await response.json()
      if (typeof error.detail === 'string' && BENGALI_SCRIPT.test(error.detail)) {
        detail = error.detail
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

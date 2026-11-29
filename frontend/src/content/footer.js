// Footer link lists (components/SiteFooter.jsx), as data so a deployment can swap them.
import { normalizeBengali } from '../lib/bnText'

// Popular services: each opens Explore on that catalogue category. `category` must match
// a name in content/services.js (and so the backend's `category` string).
export const footerServices = [
  { label: 'জাতীয় পরিচয়পত্র', category: 'পরিচয় ও নাগরিকত্ব' },
  { label: 'জন্ম ও মৃত্যু নিবন্ধন', category: 'জন্ম ও মৃত্যু নিবন্ধন' },
  { label: 'ই-পাসপোর্ট', category: 'পরিচয় ও ভ্রমণ' },
  { label: 'ভূমি সেবা', category: 'ভূমি সেবা' },
  { label: 'ড্রাইভিং লাইসেন্স', category: 'যানবাহন ও লাইসেন্স' },
].map((service) => ({ ...service, category: normalizeBengali(service.category) }))

// Official portals, the same addresses the Core API's catalogue links to
// (core-backend/app/service_catalog.py).
export const footerPortals = [
  { label: 'জাতীয় তথ্য বাতায়ন', href: 'https://bangladesh.gov.bd/' },
  { label: 'মাইগভ', href: 'https://www.mygov.bd/' },
  { label: 'অভিযোগ প্রতিকার ব্যবস্থা', href: 'https://www.grs.gov.bd/' },
  { label: 'বাংলাদেশ ট্যুরিজম বোর্ড', href: 'https://beautifulbangladesh.gov.bd/' },
]

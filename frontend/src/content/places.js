// Content for the travel guide (/explore/bangladesh): the place families, the division
// order and the source labels. The places themselves live in src/data/bangladeshPlaces.js.
//
// The data has 47 distinct `type` strings for 80 places, too many to filter by. Each type
// string belongs to exactly one family here; a place's family follows its `type`. A new
// type string must be added to one family, or the place falls under no family (it still
// shows under "সব ধরন" and in search). Check with familyCheck(), e.g. in the dev server's
// console: (await import('/src/content/places.js')).familyCheck()
import { BANGLADESH_PLACES } from '../data/bangladeshPlaces'
import { normalizeBengali } from '../lib/bnText'

export const placeFamilies = [
  {
    id: 'sea',
    label: 'সমুদ্র ও দ্বীপ',
    icon: 'wave',
    types: ['সমুদ্রসৈকত', 'সমুদ্রসৈকত ও প্রকৃতি', 'দ্বীপ', 'দ্বীপ ও বন্যপ্রাণী', 'দ্বীপ ও উপকূল', 'দ্বীপ ও ঐতিহ্য', 'উপকূল ও নদী'],
  },
  {
    id: 'hills',
    label: 'পাহাড় ও ঝরনা',
    icon: 'mountain',
    types: [
      'পাহাড়', 'পাহাড় ও লেক', 'পাহাড় ও গুহা', 'পাহাড় ও ঐতিহ্য', 'পাহাড় ও ট্রেক', 'পাহাড় ও নদী', 'পাহাড় ও বন',
      'জলপ্রপাত', 'জলপ্রপাত ও ট্রেক', 'ঝরনা ও প্রকৃতি',
    ],
  },
  {
    id: 'forest',
    label: 'বন ও বন্যপ্রাণী',
    icon: 'tree',
    types: [
      'প্রকৃতি', 'প্রকৃতি ও বন', 'ম্যানগ্রোভ বন', 'বন ও বন্যপ্রাণী', 'বন ও জলাভূমি', 'বন ও উদ্যান',
      'বন্যপ্রাণী ও উদ্যান', 'উদ্যান ও প্রকৃতি', 'চা-বাগান ও প্রকৃতি',
    ],
  },
  {
    id: 'water',
    label: 'নদী, হাওর ও লেক',
    icon: 'boat',
    types: [
      'নদী ও পাহাড়', 'নদী ও নৌভ্রমণ', 'নদী ও উপকূল', 'নদী ও স্থানীয় সংস্কৃতি', 'হাওর ও জলাভূমি',
      'লেক ও বিনোদন', 'লেক ও চা-বাগান', 'লেক ও ঐতিহ্য', 'লেক ও প্রকৃতি', 'লেক ও উদ্যান',
    ],
  },
  {
    id: 'heritage',
    label: 'ঐতিহ্য ও প্রত্নতত্ত্ব',
    icon: 'fort',
    types: ['ঐতিহ্য', 'ঐতিহ্য ও স্থাপত্য', 'ঐতিহ্য ও প্রত্নতত্ত্ব', 'ঐতিহ্য ও সাহিত্য'],
  },
  {
    id: 'museum',
    label: 'জাদুঘর ও সংস্কৃতি',
    icon: 'museum',
    types: ['জাদুঘর ও ঐতিহ্য', 'জাদুঘর ও সংস্কৃতি', 'ঐতিহ্য ও জাদুঘর'],
  },
  {
    id: 'religious',
    label: 'ধর্মীয় স্থাপনা',
    icon: 'dome',
    types: ['ধর্মীয় ও ঐতিহাসিক স্থান', 'ধর্মীয় ও স্থাপত্য'],
  },
  {
    id: 'memorial',
    label: 'স্মৃতিসৌধ',
    icon: 'memorial',
    types: ['স্মৃতিসৌধ', 'ঐতিহাসিক স্থান'],
  },
].map((family) => ({ ...family, types: family.types.map(normalizeBengali) }))

const FAMILY_BY_TYPE = new Map(placeFamilies.flatMap((family) => family.types.map((type) => [type, family])))

export function placeFamily(place) {
  return FAMILY_BY_TYPE.get(normalizeBengali(place.type)) ?? null
}

// The eight divisions in the order the national portal lists them. Any division in the
// data that is missing here is appended, so a new one never disappears from the filter.
const DIVISION_ORDER = ['ঢাকা', 'চট্টগ্রাম', 'রাজশাহী', 'খুলনা', 'বরিশাল', 'সিলেট', 'রংপুর', 'ময়মনসিংহ'].map(normalizeBengali)

export const placeDivisions = [
  ...new Set([...DIVISION_ORDER, ...BANGLADESH_PLACES.map((place) => normalizeBengali(place.division))]),
].filter((division) => BANGLADESH_PLACES.some((place) => normalizeBengali(place.division) === division))

// Map defaults (Phase 2 moves these into the places content a deployment provides).
export const MAP_CENTER = [23.685, 90.3563]
export const MAP_ZOOM = 7

// Label for a place's `source` link, from the URL's host rather than a substring check.
const SOURCE_LABELS = [
  { match: (host, path) => host === 'whc.unesco.org' && path.startsWith('/en/list/'), label: 'ইউনেস্কো বিশ্ব ঐতিহ্য' },
  { match: (host) => host === 'beautifulbangladesh.gov.bd', label: 'বাংলাদেশ ট্যুরিজম বোর্ড' },
]

export function sourceInfo(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') return null
    const host = url.hostname.replace(/^www\./, '')
    const known = SOURCE_LABELS.find((entry) => entry.match(host, url.pathname))
    return {
      href: url.href,
      host,
      label: known?.label ?? host,
      named: Boolean(known),
      govBd: host === 'gov.bd' || host.endsWith('.gov.bd'),
    }
  } catch {
    return null
  }
}

// Every place must map to exactly one family; returns the counts and any misses.
export function familyCheck() {
  const counts = Object.fromEntries(placeFamilies.map((family) => [family.label, 0]))
  const unmapped = []
  for (const place of BANGLADESH_PLACES) {
    const matches = placeFamilies.filter((family) => family.types.includes(normalizeBengali(place.type)))
    if (matches.length !== 1) unmapped.push(`${place.id} (${place.type}): ${matches.length}`)
    else counts[matches[0].label] += 1
  }
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  return { total, places: BANGLADESH_PLACES.length, counts, unmapped }
}

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import A11yMenu from './components/A11yMenu'
import BangladeshMap from './components/BangladeshMap'
import GovSeal from './components/GovSeal'
import OfficialStrip from './components/OfficialStrip'
import { identity } from './config/site'
import { MAP_CENTER, MAP_ZOOM, placeDivisions, placeFamilies, placeFamily, sourceInfo } from './content/places'
import { BANGLADESH_PLACES, TOURISM_SOURCE } from './data/bangladeshPlaces'
import { BANGLA_MONTHS, SEASONS, banglaDate, bnDigits, dhakaDateParts, formatBnDate } from './lib/bnDate'
import { normalizeBengali } from './lib/bnText'
import { useReducedMotion } from './lib/motion'
import Icon from './Icon'
import './BangladeshGuide.css'

const SEARCH_DELAY = 300
const PLACE_ZOOM = 10

// Each place with its family and a normalized search text (name, district, division,
// description, type, family, and the Latin id so "sajek" or "cox bazar" still match).
const PLACES = BANGLADESH_PLACES.map((place) => {
  const family = placeFamily(place)
  const division = normalizeBengali(place.division)
  const text = [place.name, place.district, division, place.description, place.type, family?.label ?? '', place.id.replaceAll('-', ' ')]
  return { ...place, division, family, typeKey: normalizeBengali(place.type), haystack: normalizeBengali(text.join(' ').toLocaleLowerCase()) }
})

function searchTokens(query) {
  return normalizeBengali(query.toLocaleLowerCase()).split(/\s+/).filter(Boolean)
}

// The URL is the source of truth: ?q=&division=&type=&kind=&place=. `type` is a family id,
// `kind` one of the data's own type strings (the old page's ধরন list). A kind alone implies
// its family; a kind from another family, and any unknown value, is ignored.
function readFilters(params) {
  const division = normalizeBengali(params.get('division') ?? '')
  const type = params.get('type') ?? ''
  const kindParam = normalizeBengali(params.get('kind') ?? '')
  const kindFamily = kindParam ? placeFamilies.find((family) => family.types.includes(kindParam)) : null
  let family = placeFamilies.some((item) => item.id === type) ? type : ''
  if (!family && kindFamily) family = kindFamily.id
  return {
    query: (params.get('q') ?? '').trim(),
    division: placeDivisions.includes(division) ? division : '',
    family,
    kind: kindFamily && kindFamily.id === family ? kindParam : '',
    placeId: params.get('place') ?? '',
  }
}

// `ignore` leaves one filter out, for the counts shown on that filter's own chips
// (ignoring the family also ignores the kind inside it).
function matches(place, { division, family, kind, tokens }, ignore) {
  if (ignore !== 'division' && division && place.division !== division) return false
  if (ignore !== 'family' && family && place.family?.id !== family) return false
  if (ignore !== 'family' && ignore !== 'kind' && kind && place.typeKey !== kind) return false
  return tokens.every((token) => place.haystack.includes(token))
}

const phoneQuery = typeof window !== 'undefined' ? window.matchMedia('(max-width: 699px)') : null
function subscribePhone(onChange) {
  phoneQuery?.addEventListener('change', onChange)
  return () => phoneQuery?.removeEventListener('change', onChange)
}
const useIsPhone = () => useSyncExternalStore(subscribePhone, () => Boolean(phoneQuery?.matches), () => false)

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character])
}

// Pins are injected by Leaflet as HTML strings, so their classes (gd-pin*) never appear in JSX.
function pinIcon(selected) {
  const size = selected ? 28 : 18
  return L.divIcon({
    className: 'gd-pin-wrap',
    html: `<span class="gd-pin${selected ? ' gd-pin-selected' : ''}"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  })
}

function popupHtml(place) {
  return `<strong class="gd-popup-name">${escapeHtml(place.name)}</strong>`
    + `<span class="gd-popup-meta">${escapeHtml(place.district)}, ${escapeHtml(place.division)} বিভাগ</span>`
    + `<span class="gd-popup-family">${escapeHtml(place.type)}</span>`
}

// Keep the pressed chip of a horizontally scrolling row in view; only the row scrolls.
function keepPressedInView(list) {
  const pressed = list?.querySelector('[aria-pressed="true"]')
  if (!list || !pressed || list.scrollWidth <= list.clientWidth) return
  const item = pressed.getBoundingClientRect()
  const offset = item.left - list.getBoundingClientRect().left + list.scrollLeft
  list.scrollTo({ left: Math.max(0, offset - (list.clientWidth - item.width) / 2), behavior: 'auto' })
}

function PlaceDetail({ place, onAsk, standalone = false }) {
  const source = sourceInfo(place.source)
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`
  const osmUrl = `https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lng}#map=14/${place.lat}/${place.lng}`
  const headingId = `gd-detail-title-${place.id}`
  return (
    <div
      aria-labelledby={standalone ? headingId : undefined}
      className={`gd-detail${standalone ? ' gd-detail-standalone' : ''}`}
      id={standalone ? undefined : `gd-detail-${place.id}`}
      role={standalone ? 'region' : undefined}
    >
      {standalone && (
        <div className="gd-detail-head">
          <span className="gd-family-icon"><Icon name={place.family?.icon ?? 'pin'} size={20} /></span>
          <div>
            <p className="gd-detail-family">{[place.family?.label, place.type].filter((value, index, all) => value && all.indexOf(value) === index).join(' · ')}</p>
            <h3 id={headingId}>{place.name}</h3>
          </div>
        </div>
      )}
      <p className="gd-detail-where"><Icon name="pin" size={15} />{place.district} জেলা, {place.division} বিভাগ</p>
      <p className="gd-detail-text">{place.description}</p>
      <div className="gd-route">
        <p className="gd-route-title"><Icon name="route" size={16} />কীভাবে যাবেন</p>
        <p>{place.route}</p>
      </div>
      <p className="gd-note"><Icon name="shield" size={16} /><span><b>সতর্কতা:</b> {place.note}</span></p>
      <div className="gd-actions">
        <a className="gd-button gd-button-primary" href={directionsUrl} rel="noreferrer" target="_blank">
          <Icon name="route" size={16} />গুগল ম্যাপসে পথ দেখুন
          <span className="visually-hidden"> — {place.name} (নতুন ট্যাবে খোলে)</span>
        </a>
        <a className="gd-button" href={osmUrl} rel="noreferrer" target="_blank">
          <Icon name="map" size={16} />ওপেনস্ট্রিটম্যাপে দেখুন
          <span className="visually-hidden"> — {place.name} (নতুন ট্যাবে খোলে)</span>
        </a>
        <button className="gd-button" onClick={() => onAsk(place)} type="button">
          <Icon name="chat" size={16} />প্রশ্ন করুন
          <span className="visually-hidden">: {place.name} ভ্রমণ</span>
        </button>
      </div>
      {source && (
        <p className="gd-source">
          <span>তথ্যসূত্র:</span>
          <a href={source.href} rel="noreferrer" target="_blank">
            <span dir={source.named ? undefined : 'ltr'}>{source.label}</span>
            <Icon name="external" size={13} />
            <span className="visually-hidden"> (নতুন ট্যাবে খোলে)</span>
          </a>
          {source.govBd && <span className="gd-gov-badge"><Icon name="check" size={12} />সরকারি ঠিকানা</span>}
        </p>
      )}
    </div>
  )
}

export default function BangladeshGuide() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = readFilters(searchParams)
  const { query, division, family, kind, placeId } = filters
  const motionOff = useReducedMotion()
  const isPhone = useIsPhone()
  const [view, setView] = useState('list')
  const [input, setInput] = useState(query)
  const [syncedQuery, setSyncedQuery] = useState(query)
  const [season] = useState(() => banglaDate(dhakaDateParts()))
  const searchId = useId()
  const mapNodeRef = useRef(null)
  const mapRef = useRef(null)
  const markerLayerRef = useRef(null)
  const markersRef = useRef(new Map())
  const listRef = useRef(null)
  const divisionRowRef = useRef(null)
  const familyRowRef = useRef(null)
  const kindRowRef = useRef(null)
  const resultsHeadingRef = useRef(null)
  // Where the latest selection came from: 'list' flies the map to it, 'pin' leaves the map
  // where it is, 'url' (first load, Back) jumps there without animation.
  const selectionSourceRef = useRef('url')

  // The box follows the URL when it changes from outside (Back, a chip), not while typing.
  if (query !== syncedQuery) {
    setSyncedQuery(query)
    if (query !== input.trim()) setInput(query)
  }

  const tokensKey = searchTokens(query).join(' ')
  const filteredPlaces = useMemo(() => {
    const active = { division, family, kind, tokens: tokensKey ? tokensKey.split(' ') : [] }
    return PLACES.filter((place) => matches(place, active))
  }, [division, family, kind, tokensKey])

  // Each chip counts what it would show with the other filters kept.
  const counts = useMemo(() => {
    const active = { division, family, kind, tokens: tokensKey ? tokensKey.split(' ') : [] }
    const byDivision = PLACES.filter((place) => matches(place, active, 'division'))
    const byFamily = PLACES.filter((place) => matches(place, active, 'family'))
    const byKind = PLACES.filter((place) => matches(place, active, 'kind'))
    const tally = (places, key) => places.reduce((map, place) => map.set(key(place), (map.get(key(place)) ?? 0) + 1), new Map())
    return {
      allDivisions: byDivision.length,
      division: tally(byDivision, (place) => place.division),
      allFamilies: byFamily.length,
      family: tally(byFamily, (place) => place.family?.id),
      allKinds: byKind.length,
      kind: tally(byKind, (place) => place.typeKey),
    }
  }, [division, family, kind, tokensKey])

  const selectedPlace = filteredPlaces.find((place) => place.id === placeId) ?? null
  const mapVisible = !isPhone || view === 'map'

  function updateParams(next) {
    setSearchParams((current) => {
      const params = new URLSearchParams(current)
      for (const [key, value] of Object.entries(next)) {
        if (value) params.set(key, value)
        else params.delete(key)
      }
      // A selected place that the new filters hide is deselected.
      const nextFilters = readFilters(params)
      const active = { ...nextFilters, tokens: searchTokens(nextFilters.query) }
      if (nextFilters.placeId && !PLACES.some((place) => place.id === nextFilters.placeId && matches(place, active))) {
        params.delete('place')
      }
      return params
    }, { replace: true })
  }

  const updateParamsRef = useRef(updateParams)
  const selectRef = useRef(null)
  const latestRef = useRef({ filteredPlaces, selectedPlace, motionOff })
  useEffect(() => {
    updateParamsRef.current = updateParams
    selectRef.current = selectPlace
    latestRef.current = { filteredPlaces, selectedPlace, motionOff }
  })

  function selectPlace(id, source) {
    selectionSourceRef.current = source
    updateParams({ place: id })
  }

  // Typing searches after a short pause; Enter searches at once.
  useEffect(() => {
    const trimmed = input.trim()
    if (trimmed === query) return undefined
    const timer = setTimeout(() => updateParamsRef.current({ q: trimmed }), SEARCH_DELAY)
    return () => clearTimeout(timer)
  }, [input, query])

  // The map, once. Wheel zoom is off so the page scrolls past it; on touch screens one
  // finger scrolls the page and two fingers pan and zoom the map, so it never traps scrolling.
  useEffect(() => {
    const node = mapNodeRef.current
    if (!node) return undefined
    const touch = window.matchMedia('(pointer: coarse)').matches
    const map = L.map(node, { scrollWheelZoom: false, zoomControl: false, dragging: !touch }).setView(MAP_CENTER, MAP_ZOOM)
    L.control.zoom({ zoomInTitle: 'বড় করে দেখুন', zoomOutTitle: 'ছোট করে দেখুন' }).addTo(map)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      maxZoom: 19,
    }).addTo(map)
    markerLayerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 100)
    return () => {
      window.clearTimeout(resizeTimer)
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Pins for the filtered places, and fit the map to them.
  useEffect(() => {
    const map = mapRef.current
    const markerLayer = markerLayerRef.current
    if (!map || !markerLayer) return
    markerLayer.clearLayers()
    markersRef.current.clear()
    for (const place of filteredPlaces) {
      // keyboard: false — every pin is also a button in the list, so the map stays one tab stop.
      const marker = L.marker([place.lat, place.lng], { icon: pinIcon(false), title: place.name, alt: place.name, keyboard: false, riseOnHover: true })
        .bindPopup(popupHtml(place), { closeButton: false, className: 'gd-popup', autoPanPadding: [24, 24] })
      marker.on('click', () => selectRef.current?.(place.id, 'pin'))
      marker.addTo(markerLayer)
      markersRef.current.set(place.id, marker)
    }
    const animate = !latestRef.current.motionOff
    if (filteredPlaces.length) {
      map.fitBounds(L.latLngBounds(filteredPlaces.map((place) => [place.lat, place.lng])), { padding: [32, 32], maxZoom: 9, animate })
    } else {
      map.setView(MAP_CENTER, MAP_ZOOM, { animate: false })
    }
  }, [filteredPlaces])

  // The selected pin: its own look, its popup, and (from the list) the map moves to it.
  const selectedId = selectedPlace?.id ?? null
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    markersRef.current.forEach((marker, id) => {
      marker.setIcon(pinIcon(id === selectedId))
      marker.setZIndexOffset(id === selectedId ? 1000 : 0)
    })
    const source = selectionSourceRef.current
    selectionSourceRef.current = null
    if (!selectedId) {
      map.closePopup()
      return
    }
    const place = latestRef.current.selectedPlace
    const marker = markersRef.current.get(selectedId)
    if (!place || !marker) return
    // The popup opens once the map has arrived, so its auto-pan doesn't fight the move.
    const openPopup = () => {
      if (latestRef.current.selectedPlace?.id === place.id) marker.openPopup()
    }
    if (source !== 'list' && source !== 'url') {
      openPopup()
      return
    }
    const zoom = Math.max(map.getZoom(), PLACE_ZOOM)
    map.once('moveend', openPopup)
    if (source === 'list' && !motionOff) map.flyTo([place.lat, place.lng], zoom, { duration: 0.6 })
    else map.setView([place.lat, place.lng], zoom, { animate: false })
  }, [selectedId, filteredPlaces, motionOff])

  // The list keeps the selected place in view. Only the list scrolls, never the page
  // (on phones the list is part of the page and is left alone).
  useEffect(() => {
    const list = listRef.current
    const item = selectedId && list?.querySelector(`[data-place="${selectedId}"]`)
    if (!item || list.scrollHeight <= list.clientHeight || getComputedStyle(list).overflowY === 'visible') return
    const top = item.offsetTop
    const bottom = top + item.offsetHeight
    if (top >= list.scrollTop && bottom <= list.scrollTop + list.clientHeight) return
    list.scrollTo({ top: Math.max(0, top - 8), behavior: latestRef.current.motionOff ? 'auto' : 'smooth' })
  }, [selectedId])

  // A map that was hidden (phone list view) has no size: measure it again when it appears.
  const wasVisibleRef = useRef(mapVisible)
  useEffect(() => {
    const map = mapRef.current
    const wasVisible = wasVisibleRef.current
    wasVisibleRef.current = mapVisible
    if (!map || !mapVisible || wasVisible) return
    map.invalidateSize()
    const { filteredPlaces: places, selectedPlace: place } = latestRef.current
    if (place) map.setView([place.lat, place.lng], Math.max(map.getZoom(), PLACE_ZOOM), { animate: false })
    else if (places.length) map.fitBounds(L.latLngBounds(places.map((item) => [item.lat, item.lng])), { padding: [32, 32], maxZoom: 9, animate: false })
  }, [mapVisible])

  useEffect(() => keepPressedInView(divisionRowRef.current), [division])
  useEffect(() => keepPressedInView(familyRowRef.current), [family])
  useEffect(() => keepPressedInView(kindRowRef.current), [family, kind])

  function submitSearch(event) {
    event.preventDefault()
    updateParams({ q: input.trim() })
    resultsHeadingRef.current?.focus({ preventScroll: true })
    resultsHeadingRef.current?.scrollIntoView({ behavior: motionOff ? 'auto' : 'smooth', block: 'start' })
  }

  function clearAll() {
    setInput('')
    updateParams({ q: '', division: '', type: '', kind: '', place: '' })
  }

  function askAbout(place) {
    navigate('/chat', {
      state: { initialPrompt: `${place.name} (${place.district} জেলা) ঘুরতে যেতে চাই। কীভাবে যাব, কোন সময়ে যাওয়া ভালো, আর কী কী সতর্কতা মানা দরকার?` },
    })
  }

  const activeFamily = placeFamilies.find((item) => item.id === family)
  const hasFilters = Boolean(query || division || family)
  const filterParts = [division && `${division} বিভাগ`, kind ? `${activeFamily.label}: ${kind}` : activeFamily?.label, query && `“${query}”`].filter(Boolean)
  // The family's own types (the old page's ধরন list), most places first.
  const familyKinds = activeFamily
    ? [...activeFamily.types].sort((a, b) => (counts.kind.get(b) ?? 0) - (counts.kind.get(a) ?? 0) || a.localeCompare(b, 'bn'))
    : []
  const count = filteredPlaces.length
  const heading = `${bnDigits(count)}টি দর্শনীয় স্থান`
  const summary = hasFilters ? filterParts.join(' · ') : 'আট বিভাগের বাছাই করা কিছু স্থান — পূর্ণাঙ্গ তালিকা নয়'
  const liveText = hasFilters ? `${heading} পাওয়া গেছে: ${filterParts.join(', ')}` : heading
  const currentSeason = SEASONS[season.seasonIndex]

  return (
    <div className="guide">
      <a className="gd-skip-link" href="#gd-places">স্থানের তালিকায় যান</a>
      <OfficialStrip />

      <header className="gd-header">
        <div className="gd-wrap gd-header-row">
          <Link aria-label={`${identity.name} — হোম`} className="gd-brand" to="/">
            <GovSeal className="gd-brand-seal" size={46} />
            <span className="gd-brand-text"><strong>{identity.name}</strong><small>{identity.tagline}</small></span>
          </Link>
          <nav aria-label="প্রধান নেভিগেশন" className="gd-nav">
            <Link className="gd-nav-link" to="/explore"><Icon name="search" size={16} />সেবা খুঁজুন</Link>
            <Link aria-current="page" className="gd-nav-link" to="/explore/bangladesh"><Icon name="globe" size={16} />বাংলাদেশ পরিচিতি</Link>
          </nav>
          <div className="gd-header-actions">
            <Link className="gd-pill" to="/chat"><Icon name="chat" size={16} />প্রশ্ন করুন</Link>
            <A11yMenu inline />
          </div>
        </div>
      </header>

      <main>
        <section aria-labelledby="gd-title" className="gd-hero">
          <div className="gd-wrap gd-hero-grid">
            <div className="gd-hero-main">
              <nav aria-label="আপনি এখানে আছেন" className="gd-crumbs">
                <Link to="/">হোম</Link>
                <Icon name="chevron" size={13} />
                <Link to="/explore">সেবা খুঁজুন</Link>
                <Icon name="chevron" size={13} />
                <span aria-current="page">বাংলাদেশ পরিচিতি</span>
              </nav>
              <p className="gd-eyebrow"><span aria-hidden="true" className="gd-eyebrow-dot" />ভ্রমণ গাইড</p>
              <h1 id="gd-title">দর্শনীয় স্থান ও ভ্রমণ মানচিত্র</h1>
              <p className="gd-lead">নাম, বিভাগ বা ধরন দিয়ে খুঁজুন, মানচিত্রে দেখুন, আর যাত্রার আগে পথ ও সতর্কতা জেনে নিন।</p>

              <form className="gd-search" onSubmit={submitSearch} role="search">
                <Icon name="search" size={22} />
                <label className="visually-hidden" htmlFor={searchId}>দর্শনীয় স্থানের নাম, জেলা বা বিষয় লিখে খুঁজুন</label>
                <input
                  autoComplete="off"
                  enterKeyHint="search"
                  id={searchId}
                  maxLength={80}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="যেমন: সাজেক, লালবাগ কেল্লা, চা-বাগান…"
                  type="search"
                  value={input}
                />
                {input && (
                  <button aria-label="খোঁজ মুছুন" className="gd-clear" onClick={() => setInput('')} type="button">
                    <Icon name="close" size={18} />
                  </button>
                )}
                <button className="gd-search-button" type="submit">খুঁজুন</button>
              </form>

              <div className="gd-chip-group gd-divisions">
                <span className="gd-chip-label" id="gd-divisions-label">বিভাগ:</span>
                <ul aria-labelledby="gd-divisions-label" ref={divisionRowRef}>
                  <li>
                    <button aria-pressed={!division} className="gd-chip" onClick={() => updateParams({ division: '' })} type="button">
                      সব বিভাগ <span className="gd-count">{bnDigits(counts.allDivisions)}</span>
                    </button>
                  </li>
                  {placeDivisions.map((name) => {
                    const n = counts.division.get(name) ?? 0
                    return (
                      <li key={name}>
                        <button
                          aria-pressed={division === name}
                          className={`gd-chip${n ? '' : ' gd-chip-empty'}`}
                          onClick={() => updateParams({ division: division === name ? '' : name })}
                          type="button"
                        >
                          {name} <span className="gd-count">{bnDigits(n)}<span className="visually-hidden">টি স্থান</span></span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>

            <aside aria-labelledby="gd-season-title" className="gd-season-card">
              <div className="gd-season-top">
                <BangladeshMap className="gd-season-map" decorative />
                <div>
                  <h2 id="gd-season-title">ষড়ঋতুর বাংলাদেশ</h2>
                  <p>এখন <b>{currentSeason}কাল</b> · {season.monthName} মাস</p>
                </div>
              </div>
              <ol className="gd-seasons">
                {SEASONS.map((name, index) => (
                  <li aria-current={index === season.seasonIndex ? 'true' : undefined} key={name}>
                    <strong>{name}</strong>
                    <small>{BANGLA_MONTHS[index * 2]}–{BANGLA_MONTHS[index * 2 + 1]}</small>
                    {index === season.seasonIndex && <span className="gd-season-now">এখন</span>}
                  </li>
                ))}
              </ol>
              <p className="gd-season-note">ঋতুভেদে পথ, নদী ও পাহাড়ের অবস্থা বদলায় — যাত্রার আগে আবহাওয়ার পূর্বাভাস দেখে নিন।</p>
            </aside>
          </div>
        </section>

        <section aria-labelledby="gd-results-title" className="gd-wrap gd-browse" id="gd-places">
          <div className="gd-chip-group gd-families">
            <span className="gd-chip-label" id="gd-families-label">ধরন:</span>
            <ul aria-labelledby="gd-families-label" ref={familyRowRef}>
              <li>
                <button aria-pressed={!family} className="gd-chip gd-family-chip" onClick={() => updateParams({ type: '', kind: '' })} type="button">
                  <Icon name="globe" size={16} />সব ধরন <span className="gd-count">{bnDigits(counts.allFamilies)}</span>
                </button>
              </li>
              {placeFamilies.map((item) => {
                const n = counts.family.get(item.id) ?? 0
                return (
                  <li key={item.id}>
                    <button
                      aria-pressed={family === item.id}
                      className={`gd-chip gd-family-chip${n ? '' : ' gd-chip-empty'}`}
                      onClick={() => updateParams({ type: family === item.id ? '' : item.id, kind: '' })}
                      type="button"
                    >
                      <Icon name={item.icon} size={16} />{item.label} <span className="gd-count">{bnDigits(n)}<span className="visually-hidden">টি স্থান</span></span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          {familyKinds.length > 1 && (
            <div className="gd-chip-group gd-kinds">
              <span className="gd-chip-label" id="gd-kinds-label">
                <Icon name={activeFamily.icon} size={15} />{activeFamily.label}:
              </span>
              <ul aria-labelledby="gd-kinds-label" ref={kindRowRef}>
                <li>
                  <button aria-pressed={!kind} className="gd-chip gd-chip-small" onClick={() => updateParams({ kind: '' })} type="button">
                    সবগুলো <span className="gd-count">{bnDigits(counts.allKinds)}</span>
                  </button>
                </li>
                {familyKinds.map((name) => {
                  const n = counts.kind.get(name) ?? 0
                  return (
                    <li key={name}>
                      <button
                        aria-pressed={kind === name}
                        className={`gd-chip gd-chip-small${n ? '' : ' gd-chip-empty'}`}
                        onClick={() => updateParams({ kind: kind === name ? '' : name })}
                        type="button"
                      >
                        {name} <span className="gd-count">{bnDigits(n)}<span className="visually-hidden">টি স্থান</span></span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <div className="gd-results-head">
            <div>
              <h2 id="gd-results-title" ref={resultsHeadingRef} tabIndex={-1}>{heading}</h2>
              <p>{summary}</p>
            </div>
            {hasFilters && (
              <button className="gd-text-button" onClick={clearAll} type="button">
                <Icon name="close" size={15} /> সব ফিল্টার মুছুন
              </button>
            )}
          </div>
          <p aria-live="polite" className="visually-hidden" role="status">{liveText}</p>

          {isPhone && (
            <div aria-label="দেখার ধরন" className="gd-view-toggle" role="group">
              <button aria-pressed={view === 'list'} onClick={() => setView('list')} type="button"><Icon name="list" size={17} />তালিকা</button>
              <button aria-pressed={view === 'map'} onClick={() => setView('map')} type="button"><Icon name="map" size={17} />মানচিত্র</button>
            </div>
          )}

          <div className={`gd-layout${isPhone ? ` gd-show-${view}` : ''}`}>
            <div className="gd-map-col">
              <div className="gd-map-frame">
                <div aria-describedby="gd-map-credit" aria-label="দর্শনীয় স্থানের মানচিত্র" className="gd-map" ref={mapNodeRef} role="region" />
                {count === 0 && <div className="gd-map-empty">এই ফিল্টারে মানচিত্রে দেখানোর মতো কোনো স্থান নেই</div>}
              </div>
              <p className="gd-map-credit" id="gd-map-credit">
                মানচিত্র © ওপেনস্ট্রিটম্যাপ অবদানকারীরা · পিনগুলো আনুমানিক অবস্থান দেখায় · প্রতিটি স্থান তালিকা থেকেও বেছে নেওয়া যায়
              </p>
              {isPhone && view === 'map' && (
                selectedPlace
                  ? <PlaceDetail onAsk={askAbout} place={selectedPlace} standalone />
                  : <p className="gd-map-hint"><Icon name="pin" size={16} />বিস্তারিত দেখতে মানচিত্রের কোনো পিনে চাপুন।</p>
              )}
            </div>

            <div className="gd-list-col">
              {count === 0 ? (
                <div className="gd-empty">
                  <Icon name="search" size={22} />
                  <div>
                    <p className="gd-empty-title">কোনো দর্শনীয় স্থান পাওয়া যায়নি</p>
                    <p>বানান দেখে নিন, অন্য নামে খুঁজুন, অথবা ফিল্টার সরিয়ে আবার দেখুন। এই তালিকা পূর্ণাঙ্গ নয়।</p>
                    <div className="gd-empty-actions">
                      <button className="gd-button gd-button-primary" onClick={clearAll} type="button">সব ফিল্টার মুছুন</button>
                      {query && (
                        <button
                          className="gd-button"
                          onClick={() => navigate('/chat', { state: { initialPrompt: `${query} — বাংলাদেশের এই দর্শনীয় স্থান সম্পর্কে জানতে চাই` } })}
                          type="button"
                        >
                          <Icon name="chat" size={16} />“{query}” নিয়ে প্রশ্ন করুন
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <ul aria-labelledby="gd-results-title" className="gd-list" ref={listRef}>
                  {filteredPlaces.map((place) => {
                    const selected = place.id === selectedId
                    return (
                      <li className={`gd-item${selected ? ' gd-item-selected' : ''}`} data-place={place.id} key={place.id}>
                        <button
                          aria-controls={selected ? `gd-detail-${place.id}` : undefined}
                          aria-expanded={selected}
                          className="gd-item-button"
                          onClick={() => (selected ? updateParams({ place: '' }) : selectPlace(place.id, 'list'))}
                          type="button"
                        >
                          <span className="gd-family-icon"><Icon name={place.family?.icon ?? 'pin'} size={18} /></span>
                          <span className="gd-item-text">
                            <strong>{place.name}</strong>
                            <small>{place.district} · {place.type}</small>
                          </span>
                          <span className="gd-item-chevron"><Icon name="chevron" size={16} /></span>
                        </button>
                        {selected && <PlaceDetail onAsk={askAbout} place={place} />}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>

          <aside aria-label="ভ্রমণের আগে জেনে নিন" className="gd-disclaimer">
            <Icon name="info" size={18} />
            <p>
              এই তালিকা বাংলাদেশের সব দর্শনীয় স্থানের পূর্ণ তালিকা নয়, আর এখানকার তথ্য সর্বশেষ নাও হতে পারে। প্রবেশ-অনুমতি, নিরাপত্তা,
              আবহাওয়া, পরিবহন, সময়সূচি ও ভাড়া বদলাতে পারে — যাত্রার আগে সংশ্লিষ্ট কর্তৃপক্ষ ও পরিবহন সেবার সর্বশেষ তথ্য যাচাই করুন।
              {' '}
              <a href={TOURISM_SOURCE} rel="noreferrer" target="_blank">
                বাংলাদেশ ট্যুরিজম বোর্ড<Icon name="external" size={12} /><span className="visually-hidden"> (নতুন ট্যাবে খোলে)</span>
              </a>
            </p>
          </aside>
        </section>
      </main>

      <footer className="gd-footer">
        <div className="gd-wrap gd-footer-row">
          <div className="gd-operator">
            <GovSeal size={44} />
            <p>পরিকল্পনা ও বাস্তবায়ন: <strong>{identity.operator}</strong><small>গণপ্রজাতন্ত্রী বাংলাদেশ সরকার</small></p>
          </div>
          <nav aria-label="ফুটার লিংক" className="gd-footer-links">
            <Link to="/">হোম</Link>
            <Link to="/explore">সেবা খুঁজুন</Link>
            <Link to="/chat">প্রশ্ন করুন</Link>
          </nav>
        </div>
        <p className="gd-wrap gd-updated">সাইটটি সর্বশেষ হালনাগাদ করা হয়েছে: {formatBnDate(new Date(`${identity.lastUpdated}T12:00:00+06:00`))}</p>
      </footer>
    </div>
  )
}

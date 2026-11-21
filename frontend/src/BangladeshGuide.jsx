import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { BANGLADESH_PLACES, TOURISM_SOURCE } from './data/bangladeshPlaces'
import Icon from './Icon'

const divisions = ['সব বিভাগ', ...new Set(BANGLADESH_PLACES.map((place) => place.division))]
const placeTypes = ['সব ধরন', ...new Set(BANGLADESH_PLACES.map((place) => place.type))]

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

function createPlaceMarker(isSelected) {
  return L.divIcon({
    className: 'tourist-marker-container',
    html: `<span class="tourist-map-marker${isSelected ? ' tourist-map-marker-selected' : ''}"></span>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  })
}

export default function BangladeshGuide() {
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState('')
  const [division, setDivision] = useState('সব বিভাগ')
  const [type, setType] = useState('সব ধরন')
  const [selectedId, setSelectedId] = useState(BANGLADESH_PLACES[0]?.id ?? '')
  const mapNodeRef = useRef(null)
  const mapRef = useRef(null)
  const markerLayerRef = useRef(null)
  const markersRef = useRef(new Map())

  const filteredPlaces = useMemo(() => {
    const search = query.trim().toLocaleLowerCase()
    return BANGLADESH_PLACES.filter((place) => {
      if (division !== 'সব বিভাগ' && place.division !== division) return false
      if (type !== 'সব ধরন' && place.type !== type) return false
      if (!search) return true
      return [
        place.id.replaceAll('-', ' '),
        place.name,
        place.district,
        place.division,
        place.type,
        place.description,
        place.route,
        ...(place.aliases ?? []),
      ].some((value) => value.toLocaleLowerCase().includes(search))
    })
  }, [division, query, type])

  const selectedPlace = filteredPlaces.find((place) => place.id === selectedId) ?? filteredPlaces[0]

  useEffect(() => {
    const mapElement = mapNodeRef.current
    if (!mapElement) return undefined

    const map = L.map(mapElement, {
      scrollWheelZoom: false,
      zoomControl: true,
    }).setView([23.685, 90.3563], 7)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      maxZoom: 19,
    }).addTo(map)
    const markerLayer = L.layerGroup().addTo(map)

    mapRef.current = map
    markerLayerRef.current = markerLayer
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 100)

    return () => {
      window.clearTimeout(resizeTimer)
      map.remove()
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const markerLayer = markerLayerRef.current
    if (!map || !markerLayer) return

    markerLayer.clearLayers()
    markersRef.current.clear()

    filteredPlaces.forEach((place) => {
      const marker = L.marker([place.lat, place.lng], {
        icon: createPlaceMarker(false),
        title: place.name,
        alt: place.name,
      }).bindPopup(
        `<strong>${escapeHtml(place.name)}</strong><br>${escapeHtml(place.district)}, ${escapeHtml(place.division)}`,
      )
      marker.on('click', () => setSelectedId(place.id))
      marker.addTo(markerLayer)
      markersRef.current.set(place.id, marker)
    })

    if (filteredPlaces.length) {
      const bounds = L.latLngBounds(filteredPlaces.map((place) => [place.lat, place.lng]))
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 8 })
    } else {
      map.setView([23.685, 90.3563], 7)
    }

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 50)
    return () => window.clearTimeout(resizeTimer)
  }, [filteredPlaces])

  useEffect(() => {
    markersRef.current.forEach((marker, id) => {
      marker.setIcon(createPlaceMarker(id === selectedPlace?.id))
    })
  }, [filteredPlaces, selectedPlace?.id])

  function selectPlace(place) {
    setSelectedId(place.id)
    mapRef.current?.flyTo([place.lat, place.lng], Math.max(mapRef.current.getZoom(), 10), { duration: 0.6 })
    markersRef.current.get(place.id)?.openPopup()
  }

  const directionsUrl = selectedPlace
    ? `https://www.google.com/maps/dir/?api=1&destination=${selectedPlace.lat},${selectedPlace.lng}`
    : null
  const openStreetMapUrl = selectedPlace
    ? `https://www.openstreetmap.org/?mlat=${selectedPlace.lat}&mlon=${selectedPlace.lng}#map=14/${selectedPlace.lat}/${selectedPlace.lng}`
    : null

  function submitSearch(event) {
    event.preventDefault()
    setQuery(searchInput.trim())
  }

  return (
    <div className="bangladesh-guide">
      <header className="explore-topbar">
        <Link aria-label="GovAI — হোম" className="brand" to="/">
          <span className="brand-mark"><Icon name="landmark" size={22} /></span>
          <span className="brand-copy"><strong>GovAI</strong><small>বাংলাদেশ সরকারের সেবা সহকারী</small></span>
        </Link>
        <div className="explore-breadcrumb">
          <Link to="/">GovAI</Link><Icon name="chevron" size={14} />
          <Link to="/explore">Explore</Link><Icon name="chevron" size={14} />
          <strong>বাংলাদেশ পরিচিতি</strong>
        </div>
        <Link className="explore-chat-link" to="/chat">চ্যাট শুরু করুন <Icon name="chevron" size={14} /></Link>
      </header>

      <main className="bangladesh-guide-content">
        <Link className="guide-back-link" to="/explore"><Icon name="chevron" size={14} /> Explore-এ ফিরুন</Link>
        <section aria-labelledby="guide-title" className="guide-intro">
          <span className="section-eyebrow">বাংলাদেশ ঘুরে দেখুন</span>
          <h1 id="guide-title">দর্শনীয় স্থান ও ভ্রমণ মানচিত্র<span>.</span></h1>
          <p>বিভাগ বা জায়গার নাম দিয়ে খুঁজুন, মানচিত্রে দেখুন এবং যাত্রার আগে ভ্রমণ-নির্দেশনা যাচাই করুন।</p>
        </section>

        <section aria-label="দর্শনীয় স্থান খুঁজুন" className="guide-filters">
          <form className="guide-search-form" onSubmit={submitSearch} role="search">
            <label className="explore-search guide-search">
              <Icon name="search" size={18} />
              <span className="visually-hidden">দর্শনীয় স্থান খুঁজুন</span>
              <input
                onChange={(event) => {
                  setSearchInput(event.target.value)
                  if (!event.target.value) setQuery('')
                }}
                placeholder="যেমন: কক্সবাজার / Cox Bazar / Sajek"
                type="search"
                value={searchInput}
              />
            </label>
            <button className="guide-search-button" type="submit"><Icon name="search" size={15} /> খুঁজুন</button>
          </form>
          <label>
            <span>বিভাগ</span>
            <select onChange={(event) => setDivision(event.target.value)} value={division}>
              {divisions.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label>
            <span>ধরন</span>
            <select onChange={(event) => setType(event.target.value)} value={type}>
              {placeTypes.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
        </section>

        <div className="guide-result-count">{filteredPlaces.length}টি দর্শনীয় স্থান</div>

        <section aria-label="বাংলাদেশের দর্শনীয় স্থানের মানচিত্র" className="guide-map-layout">
          <div className="guide-map-column">
            <div className="guide-map-frame">
              <div aria-label="বাংলাদেশের দর্শনীয় স্থানের OpenStreetMap" className="guide-map" ref={mapNodeRef} role="application" />
              {filteredPlaces.length === 0 && <div className="guide-map-empty">এই ফিল্টারে কোনো স্থান পাওয়া যায়নি।</div>}
            </div>
            <p className="guide-map-credit">মানচিত্র © OpenStreetMap contributors · পিনগুলো আনুমানিক অবস্থান দেখায়।</p>
          </div>

          <aside aria-label="স্থানসমূহ" className="guide-place-list">
            {filteredPlaces.map((place) => (
              <button
                aria-pressed={place.id === selectedPlace?.id}
                className={`guide-place-card${place.id === selectedPlace?.id ? ' guide-place-card-active' : ''}`}
                key={place.id}
                onClick={() => selectPlace(place)}
                type="button"
              >
                <span className="guide-place-type">{place.type} · {place.division}</span>
                <strong>{place.name}</strong>
                <small>{place.district}</small>
              </button>
            ))}
            {filteredPlaces.length === 0 && <p className="guide-list-empty">অন্য নাম বা বিভাগ দিয়ে খুঁজে দেখুন।</p>}
          </aside>
        </section>

        {selectedPlace && (
          <section aria-live="polite" aria-labelledby="selected-place-title" className="guide-place-details">
            <div className="guide-place-heading">
              <div>
                <span className="section-eyebrow">{selectedPlace.type} · {selectedPlace.district}, {selectedPlace.division}</span>
                <h2 id="selected-place-title">{selectedPlace.name}</h2>
              </div>
              <a className="text-button guide-directions" href={directionsUrl} rel="noreferrer" target="_blank">
                Google Maps-এ পথ দেখুন <Icon name="external" size={14} />
              </a>
            </div>
            <p>{selectedPlace.description}</p>
            <div className="guide-route-box">
              <strong>কীভাবে যাবেন</strong>
              <span>{selectedPlace.route}</span>
            </div>
            <p className="guide-safety-note"><Icon name="shield" size={15} />{selectedPlace.note}</p>
            <div className="guide-place-links">
              {openStreetMapUrl && <a href={openStreetMapUrl} rel="noreferrer" target="_blank">OpenStreetMap-এ দেখুন <Icon name="external" size={13} /></a>}
              <a href={selectedPlace.source} rel="noreferrer" target="_blank">
                তথ্যসূত্র: {selectedPlace.source.includes('unesco.org') ? 'UNESCO বিশ্ব ঐতিহ্য' : 'বাংলাদেশ ট্যুরিজম বোর্ড'}
                {' '}<Icon name="external" size={13} />
              </a>
            </div>
          </section>
        )}

        <p className="guide-disclaimer">
          এই তালিকা বাংলাদেশের সব দর্শনীয় স্থানের পূর্ণ তালিকা নয়। প্রবেশ-অনুমতি, নিরাপত্তা, আবহাওয়া, পরিবহন, সময়সূচি ও ভাড়া বদলাতে পারে—যাত্রার আগে সংশ্লিষ্ট কর্তৃপক্ষ ও পরিবহন সেবার সর্বশেষ তথ্য যাচাই করুন।
          {' '}<a href={TOURISM_SOURCE} rel="noreferrer" target="_blank">বাংলাদেশ ট্যুরিজম বোর্ড <Icon name="external" size={12} /></a>
        </p>
      </main>
    </div>
  )
}

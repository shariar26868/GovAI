import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import A11yMenu from './components/A11yMenu'
import Alpona from './components/Alpona'
import BangladeshMap from './components/BangladeshMap'
import GovSeal from './components/GovSeal'
import OfficialStrip from './components/OfficialStrip'
import { identity } from './config/site'
import { hotlines } from './content/landing'
import { categoryIcon, exampleSearches, serviceCategories, serviceTopics } from './content/services'
import { bnDigits, formatBnDate } from './lib/bnDate'
import { normalizeBengali } from './lib/bnText'
import { useReducedMotion } from './lib/motion'
import { getServices } from './services/api'
import Icon from './Icon'
import './ExplorePage.css'

const SEARCH_DELAY = 300
const RESULT_LIMIT = 50
// With no match for `q`, the Core API answers with these two directory portals and a
// summary quoting the query (core-backend/app/api/routes.py, the empty-search fallback).
const FALLBACK_IDS = new Set(['mygov', 'national-portal'])
const infoHotline = hotlines.find((line) => line.number === '333')

function officialSite(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') return null
    const host = url.hostname.replace(/^www\./, '')
    return { href: url.href, host, govBd: host === 'gov.bd' || host.endsWith('.gov.bd') }
  } catch {
    return null
  }
}

function ServiceCard({ service, onAsk }) {
  const site = officialSite(service.source_url)
  return (
    <article className="ep-service">
      <div className="ep-service-top">
        <span className="ep-service-icon"><Icon name={categoryIcon(service.category)} size={20} /></span>
        <span className="ep-service-cat">{service.category}</span>
        {site?.govBd && <span className="ep-gov-badge"><Icon name="check" size={12} />সরকারি ঠিকানা</span>}
      </div>
      <h3>{service.name}</h3>
      <p>{service.summary}</p>
      <div className="ep-service-actions">
        {site && (
          <a className="ep-service-link" href={site.href} rel="noreferrer" target="_blank" title={service.source_name ?? undefined}>
            <span className="ep-service-host" dir="ltr">{site.host}</span>
            <Icon name="external" size={14} />
            <span className="visually-hidden"> — {service.name}, দাপ্তরিক ওয়েবসাইট (নতুন ট্যাবে খোলে)</span>
          </a>
        )}
        <button className="ep-ask-button" onClick={() => onAsk(`${service.name} সম্পর্কে কীভাবে আবেদন করব?`)} type="button">
          <Icon name="chat" size={15} /> প্রশ্ন করুন
          <span className="visually-hidden">: {service.name}</span>
        </button>
      </div>
    </article>
  )
}

function SkeletonGrid() {
  return (
    <div aria-hidden="true" className="ep-grid">
      {[0, 1, 2, 3, 4, 5].map((key) => (
        <div className="ep-service ep-skeleton" key={key}>
          <i className="ep-skeleton-line ep-skeleton-short" />
          <i className="ep-skeleton-line ep-skeleton-title" />
          <i className="ep-skeleton-line" />
          <i className="ep-skeleton-line ep-skeleton-mid" />
        </div>
      ))}
    </div>
  )
}

export default function ExplorePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = (searchParams.get('q') ?? location.state?.query ?? '').trim()
  const category = normalizeBengali(searchParams.get('category') ?? '')
  const topicId = searchParams.get('topic') ?? ''
  const activeTopic = serviceTopics.find((topic) => topic.id === topicId && topic.categories)
  const motionOff = useReducedMotion()
  const [input, setInput] = useState(query)
  const [syncedQuery, setSyncedQuery] = useState(query)
  const [reloadKey, setReloadKey] = useState(0)
  // Each response is tagged with the request it answers; anything else means "loading".
  const requestKey = `${query}|${category}|${activeTopic?.id ?? ''}|${reloadKey}`
  const [result, setResult] = useState({ key: null, status: 'loading', items: [] })
  const resultsHeadingRef = useRef(null)
  const categoryListRef = useRef(null)
  const searchId = useId()

  // The URL is the source of truth (shareable links, back button); the box follows it
  // when it changes from outside, without fighting the user while they type.
  if (query !== syncedQuery) {
    setSyncedQuery(query)
    if (query !== input.trim()) setInput(query)
  }

  function updateParams(next) {
    setSearchParams((current) => {
      const params = new URLSearchParams(current)
      for (const [key, value] of Object.entries(next)) {
        if (value) params.set(key, value)
        else params.delete(key)
      }
      return params
    }, { replace: true })
  }

  // Search and the category/topic menu are two ways in, not stacked filters: a new search
  // looks across every service (so it clears the menu), and a menu choice replaces the
  // search. Combining them left a stale search term silently emptying every category.
  function applySearch(text) {
    updateParams(text ? { q: text, category: '', topic: '' } : { q: '' })
  }

  const updateParamsRef = useRef(updateParams)
  useEffect(() => {
    updateParamsRef.current = updateParams
  })

  useEffect(() => {
    const trimmed = input.trim()
    if (trimmed === query) return undefined
    const timer = setTimeout(() => {
      updateParamsRef.current(trimmed ? { q: trimmed, category: '', topic: '' } : { q: '' })
    }, SEARCH_DELAY)
    return () => clearTimeout(timer)
  }, [input, query])

  useEffect(() => {
    const controller = new AbortController()
    // A topic is several categories: fetch them together and merge (the API filters by one).
    const groups = activeTopic ? activeTopic.categories : [category]
    Promise.all(groups.map((name) => getServices({ q: query, category: name, limit: RESULT_LIMIT }, controller.signal)))
      .then((pages) => {
        const byId = new Map()
        for (const page of pages) for (const item of page.items) if (!byId.has(item.id)) byId.set(item.id, item)
        const items = [...byId.values()]
        if (pages.length > 1) items.sort((a, b) => a.name.localeCompare(b.name, 'bn'))
        setResult({ key: requestKey, status: 'ready', items })
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setResult({ key: requestKey, status: 'error', items: [] })
      })
    return () => controller.abort()
  }, [query, category, activeTopic, requestKey])

  // When the categories are a horizontal row (narrow screens), keep the selected one in
  // view. Only the row scrolls, never the page.
  useEffect(() => {
    const list = categoryListRef.current
    const selected = list?.querySelector('[aria-pressed="true"]')
    if (!list || !selected || list.scrollWidth <= list.clientWidth) return
    const item = selected.getBoundingClientRect()
    const offset = item.left - list.getBoundingClientRect().left + list.scrollLeft
    const left = offset - (list.clientWidth - item.width) / 2
    list.scrollTo({ left: Math.max(0, left), behavior: 'auto' })
  }, [category])

  function openChat(prompt) {
    navigate('/chat', { state: { initialPrompt: prompt } })
  }

  function submitSearch(event) {
    event.preventDefault()
    applySearch(input.trim())
    resultsHeadingRef.current?.focus()
  }

  function chooseCategory(name) {
    setInput('')
    updateParams({ q: '', category: name === category ? '' : name, topic: '' })
  }

  // Topic cards sit above the directory, so bring the results into view after choosing one.
  function chooseTopic(id) {
    setInput('')
    updateParams({ q: '', topic: id === topicId ? '' : id, category: '' })
    const heading = resultsHeadingRef.current
    heading?.scrollIntoView({ behavior: motionOff ? 'auto' : 'smooth', block: 'start' })
    heading?.focus({ preventScroll: true })
  }

  function clearAll() {
    setInput('')
    updateParams({ q: '', category: '', topic: '' })
  }

  const current = result.key === requestKey
  const status = current ? result.status : 'loading'
  const items = current ? result.items : []
  const normalizedQuery = normalizeBengali(query)
  const isFallback = Boolean(query) && !category && !activeTopic && items.length > 0
    && items.every((item) => FALLBACK_IDS.has(item.id) && item.summary.includes(`“${normalizedQuery}”`))
  const activeCategory = serviceCategories.find((item) => item.name === category)

  let heading
  let summary
  if (query && activeTopic) {
    heading = `“${query}” — ${activeTopic.title}`
    summary = `${bnDigits(items.length)}টি সেবা পাওয়া গেছে`
  } else if (activeTopic) {
    heading = activeTopic.title
    summary = `${bnDigits(activeTopic.categories.length)}টি বিভাগের ${bnDigits(items.length)}টি সেবা`
  } else if (query && category) {
    heading = `“${query}” — ${category}`
    summary = `${bnDigits(items.length)}টি সেবা পাওয়া গেছে`
  } else if (query) {
    heading = `“${query}” খোঁজার ফলাফল`
    summary = isFallback ? 'সরাসরি মিল পাওয়া যায়নি' : `${bnDigits(items.length)}টি সেবা পাওয়া গেছে`
  } else if (category) {
    heading = category
    summary = `এই বিভাগে ${bnDigits(items.length)}টি সেবা`
  } else {
    heading = 'বাছাই করা সেবা'
    summary = 'বিভাগ বেছে নিন বা খুঁজুন — সব সেবা দেখতে পাবেন'
  }
  const liveText = status === 'loading' ? 'সেবা খোঁজা হচ্ছে…' : status === 'error' ? 'সেবার তালিকা আনা যায়নি' : `${heading}: ${summary}`

  return (
    <div className="explore">
      <a className="ep-skip-link" href={`#${searchId}`}>সেবা খোঁজার ঘরে যান</a>
      <OfficialStrip />

      <header className="ep-header">
        <div className="ep-wrap ep-header-row">
          <Link aria-label={`${identity.name} — হোম`} className="ep-brand" to="/">
            <GovSeal className="ep-brand-seal" size={46} />
            <span className="ep-brand-text"><strong>{identity.name}</strong><small>{identity.tagline}</small></span>
          </Link>
          <nav aria-label="প্রধান নেভিগেশন" className="ep-nav">
            <Link aria-current="page" className="ep-nav-link" to="/explore"><Icon name="search" size={16} />সেবা খুঁজুন</Link>
            <Link className="ep-nav-link" to="/explore/bangladesh"><Icon name="globe" size={16} />বাংলাদেশ পরিচিতি</Link>
          </nav>
          <div className="ep-header-actions">
            <Link className="ep-pill" to="/chat"><Icon name="chat" size={16} />প্রশ্ন করুন</Link>
            <A11yMenu inline />
          </div>
        </div>
      </header>

      <main>
        <section aria-labelledby="ep-title" className="ep-hero">
          <div className="ep-wrap ep-hero-grid">
            <div className="ep-hero-main">
              <nav aria-label="আপনি এখানে আছেন" className="ep-crumbs">
                <Link to="/">হোম</Link>
                <Icon name="chevron" size={13} />
                <span aria-current="page">সেবা খুঁজুন</span>
              </nav>
              <p className="ep-eyebrow"><span aria-hidden="true" className="ep-eyebrow-dot" />সরকারি সেবা-ডিরেক্টরি</p>
              <h1 id="ep-title">সরকারি সেবা খুঁজুন</h1>
              <p className="ep-lead">সেবার নাম বা কাজ লিখুন — দাপ্তরিক পোর্টালের লিংক আর আবেদনের পথ এক জায়গায়।</p>

              <form className="ep-search" onSubmit={submitSearch} role="search">
                <Icon name="search" size={22} />
                <label className="visually-hidden" htmlFor={searchId}>সেবার নাম বা বিষয় লিখে খুঁজুন</label>
                <input
                  autoComplete="off"
                  enterKeyHint="search"
                  id={searchId}
                  maxLength={100}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="যেমন: পাসপোর্ট, নামজারি…"
                  type="search"
                  value={input}
                />
                {input && (
                  <button aria-label="খোঁজ মুছুন" className="ep-clear" onClick={() => setInput('')} type="button">
                    <Icon name="close" size={18} />
                  </button>
                )}
                <button className="ep-search-button" type="submit">খুঁজুন</button>
              </form>

              <div className="ep-examples">
                <span id="ep-examples-label">দ্রুত খুঁজুন:</span>
                <ul aria-labelledby="ep-examples-label">
                  {exampleSearches.map((example) => (
                    <li key={example}>
                      <button
                        aria-pressed={normalizeBengali(query) === normalizeBengali(example)}
                        onClick={() => {
                          setInput(example)
                          applySearch(example)
                        }}
                        type="button"
                      >
                        {example}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <ul aria-label="এই ডিরেক্টরি সম্পর্কে" className="ep-facts">
                <li><Icon name="check" size={15} />{bnDigits(serviceCategories.length)}টি সেবা-বিভাগ</li>
                <li><Icon name="check" size={15} />দাপ্তরিক পোর্টালের সরাসরি লিংক</li>
                <li><Icon name="check" size={15} />বিনামূল্যে, লগইন ছাড়াই</li>
              </ul>
            </div>

            <aside aria-labelledby="ep-steps-title" className="ep-steps">
              <Alpona className="ep-steps-alpona" />
              <h2 id="ep-steps-title">কীভাবে ব্যবহার করবেন</h2>
              <ol>
                <li>
                  <span aria-hidden="true">{bnDigits(1)}</span>
                  <div><strong>সেবা খুঁজুন</strong><p>নাম, কাজ বা বিভাগ দিয়ে খুঁজে নিন।</p></div>
                </li>
                <li>
                  <span aria-hidden="true">{bnDigits(2)}</span>
                  <div><strong>দাপ্তরিক পোর্টালে যান</strong><p>“সরকারি ঠিকানা” চিহ্ন দেওয়া .gov.bd লিংকে আবেদন করুন।</p></div>
                </li>
                <li>
                  <span aria-hidden="true">{bnDigits(3)}</span>
                  <div><strong>প্রশ্ন করুন</strong><p>কাগজপত্র, ফি বা ধাপ জানতে {identity.name}-কে জিজ্ঞেস করুন।</p></div>
                </li>
              </ol>
              {infoHotline && (
                <a className="ep-steps-hotline" href={`tel:${infoHotline.number}`}>
                  <Icon name="phone" size={17} />
                  <span>সরাসরি সহায়তা: <b>{bnDigits(infoHotline.number)}</b> · {infoHotline.label}</span>
                </a>
              )}
            </aside>
          </div>
        </section>

        <section aria-labelledby="ep-topics-title" className="ep-wrap ep-topics">
          <div className="ep-topics-head">
            <h2 id="ep-topics-title">বিষয় অনুযায়ী দেখুন</h2>
            <p>প্রয়োজন অনুযায়ী সাজানো সেবার গুচ্ছ — একটি বেছে নিলে নিচে সংশ্লিষ্ট সব সেবা দেখাবে।</p>
          </div>
          <ul>
            {serviceTopics.map((topic) => {
              const body = (
                <>
                  <span className="ep-topic-icon"><Icon name={topic.icon} size={22} /></span>
                  <span className="ep-topic-body">
                    <strong>{topic.title}</strong>
                    <small>{topic.text}</small>
                  </span>
                  <span className="ep-topic-meta">
                    {topic.to ? 'ভ্রমণ গাইড' : `${bnDigits(topic.categories.length)}টি বিভাগ`}
                    <Icon name="chevron" size={16} />
                  </span>
                </>
              )
              return (
                <li className={topic.to ? 'ep-topic-wide' : ''} key={topic.id}>
                  {topic.to ? (
                    <Link className="ep-topic ep-topic-link" to={topic.to}>
                      <BangladeshMap className="ep-topic-map" decorative />
                      {body}
                    </Link>
                  ) : (
                    <button aria-pressed={topicId === topic.id} className="ep-topic" onClick={() => chooseTopic(topic.id)} type="button">
                      {body}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </section>

        <div className="ep-wrap ep-layout">
          <aside aria-labelledby="ep-categories-title" className="ep-categories">
            <h2 id="ep-categories-title">সেবার বিভাগ</h2>
            <ul ref={categoryListRef}>
              <li>
                <button aria-pressed={!category && !activeTopic} className="ep-category" onClick={() => {
                    setInput('')
                    updateParams({ q: '', category: '', topic: '' })
                  }} type="button">
                  <span className="ep-category-icon"><Icon name="globe" size={17} /></span>
                  <span className="ep-category-text"><strong>সব বিভাগ</strong></span>
                </button>
              </li>
              {serviceCategories.map((item) => (
                <li key={item.name}>
                  <button aria-pressed={category === item.name} className="ep-category" onClick={() => chooseCategory(item.name)} type="button">
                    <span className="ep-category-icon"><Icon name={item.icon} size={17} /></span>
                    <span className="ep-category-text"><strong>{item.name}</strong><small>{item.hint}</small></span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <section aria-labelledby="ep-results-title" className="ep-results">
            <div className="ep-results-head">
              <div>
                <h2 id="ep-results-title" ref={resultsHeadingRef} tabIndex={-1}>{heading}</h2>
                <p>{status === 'ready' ? summary : status === 'loading' ? 'খোঁজা হচ্ছে…' : ' '}</p>
              </div>
              {(query || category || activeTopic) && (
                <button className="ep-text-button" onClick={clearAll} type="button">
                  <Icon name="close" size={15} /> সব ফিল্টার মুছুন
                </button>
              )}
            </div>
            <p aria-live="polite" className="visually-hidden" role="status">{liveText}</p>

            {status === 'loading' && <SkeletonGrid />}

            {status === 'error' && (
              <div className="ep-notice ep-notice-error" role="alert">
                <Icon name="alert" size={22} />
                <div>
                  <p className="ep-notice-title">সেবার তালিকা আনা যায়নি</p>
                  <p>সার্ভারের সঙ্গে সংযোগ করা যাচ্ছে না। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।</p>
                  <button className="ep-primary-button" onClick={() => setReloadKey((key) => key + 1)} type="button">
                    <Icon name="refresh" size={16} /> আবার চেষ্টা করুন
                  </button>
                </div>
              </div>
            )}

            {status === 'ready' && isFallback && (
              <div className="ep-notice">
                <Icon name="info" size={22} />
                <div>
                  <p className="ep-notice-title">“{query}” নামে তালিকাভুক্ত কোনো সেবা পাওয়া যায়নি</p>
                  <p>অন্য শব্দে খুঁজে দেখুন, নিচের সরকারি সেবা-ডিরেক্টরিতে খুঁজুন, অথবা {identity.name}-কে সরাসরি প্রশ্ন করুন।</p>
                  <button className="ep-primary-button" onClick={() => openChat(`${query} সম্পর্কে জানতে চাই`)} type="button">
                    <Icon name="chat" size={16} /> “{query}” নিয়ে প্রশ্ন করুন
                  </button>
                </div>
              </div>
            )}

            {status === 'ready' && activeTopic?.note && (
              <div className="ep-notice ep-notice-quiet">
                <Icon name="info" size={20} />
                <div>
                  <p>{activeTopic.note}</p>
                  {activeTopic.ask && (
                    <button className="ep-text-button" onClick={() => openChat(activeTopic.ask)} type="button">
                      <Icon name="chat" size={15} /> প্রশ্ন করুন
                    </button>
                  )}
                </div>
              </div>
            )}

            {status === 'ready' && items.length === 0 && (
              <div className="ep-notice">
                <Icon name="search" size={22} />
                <div>
                  <p className="ep-notice-title">
                    {(activeTopic || activeCategory) && query
                      ? `“${activeTopic?.title ?? activeCategory.name}”-এ “${query}” পাওয়া যায়নি`
                      : 'কোনো সেবা পাওয়া যায়নি'}
                  </p>
                  <p>বানান দেখে নিন, অন্য শব্দে খুঁজুন, অথবা বিভাগের ফিল্টার সরিয়ে আবার দেখুন।</p>
                  <button className="ep-primary-button" onClick={clearAll} type="button">সব সেবা দেখুন</button>
                </div>
              </div>
            )}

            {status === 'ready' && items.length > 0 && (
              <div className="ep-grid">
                {items.map((service) => <ServiceCard key={service.id} onAsk={openChat} service={service} />)}
              </div>
            )}
          </section>
        </div>

        <section aria-label="আরও যা করতে পারেন" className="ep-wrap ep-promos">
          <Link className="ep-promo ep-promo-guide" to="/explore/bangladesh">
            <BangladeshMap className="ep-promo-map" decorative />
            <span className="ep-promo-eyebrow">বাংলাদেশ পরিচিতি</span>
            <strong>দর্শনীয় স্থান ও ভ্রমণ মানচিত্র</strong>
            <span>আট বিভাগের সৈকত, পাহাড়, বন আর ঐতিহাসিক স্থান — মানচিত্রে খুঁজুন, যাতায়াতের ধারণা নিন।</span>
            <span className="ep-promo-cta">ভ্রমণ গাইড দেখুন <Icon name="chevron" size={15} /></span>
          </Link>
          <div className="ep-promo ep-promo-ask">
            <span className="ep-promo-eyebrow">সেবা খুঁজে পাচ্ছেন না?</span>
            <strong>সহজ বাংলায় প্রশ্ন করুন</strong>
            <span>কোন কাগজ লাগবে, কোথায় আবেদন করবেন, ফি কত — সহজ বাংলায় উত্তর পান, যেখানে পাওয়া যায় সেখানে সূত্রের লিংকসহ। গুরুত্বপূর্ণ তথ্য সূত্রে মিলিয়ে নিন।</span>
            <button className="ep-promo-cta" onClick={() => openChat(query ? `${query} সম্পর্কে জানতে চাই` : '')} type="button">
              প্রশ্ন করুন <Icon name="chevron" size={15} />
            </button>
          </div>
        </section>

        <section aria-labelledby="ep-hotlines-title" className="ep-wrap ep-hotlines">
          <h2 id="ep-hotlines-title">জরুরি প্রয়োজনে ফোন করুন</h2>
          <ul>
            {hotlines.map((line) => (
              <li key={line.number}>
                <a className={line.urgent ? 'is-urgent' : ''} href={`tel:${line.number}`}>
                  <Icon name={line.icon} size={18} />
                  <b>{bnDigits(line.number)}</b>
                  <span>{line.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="ep-footer">
        <div className="ep-wrap ep-footer-row">
          <div className="ep-operator">
            <GovSeal size={44} />
            <p>পরিকল্পনা ও বাস্তবায়ন: <strong>{identity.operator}</strong><small>গণপ্রজাতন্ত্রী বাংলাদেশ সরকার</small></p>
          </div>
          <nav aria-label="ফুটার লিংক" className="ep-footer-links">
            <Link to="/">হোম</Link>
            <Link to="/chat">প্রশ্ন করুন</Link>
            <Link to="/explore/bangladesh">বাংলাদেশ পরিচিতি</Link>
          </nav>
        </div>
        <p className="ep-wrap ep-updated">সাইটটি সর্বশেষ হালনাগাদ করা হয়েছে: {formatBnDate(new Date(`${identity.lastUpdated}T12:00:00+06:00`))}</p>
      </footer>
    </div>
  )
}

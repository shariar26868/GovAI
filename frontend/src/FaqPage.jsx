import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import Alpona from './components/Alpona'
import OfficialStrip from './components/OfficialStrip'
import SiteFooter from './components/SiteFooter'
import SiteHeader from './components/SiteHeader'
import { identity } from './config/site'
import { faqs, faqTopics, faqUpdatedOn } from './content/faq'
import { hotlines } from './content/landing'
import { bnDigits, formatBnDate } from './lib/bnDate'
import { normalizeBengali } from './lib/bnText'
import { useReducedMotion } from './lib/motion'
import Icon from './Icon'
import './FaqPage.css'

const SEARCH_DELAY = 300
const QUICK_SEARCHES = ['লগইন', 'ওটিপি', 'সূত্র', 'অভিযোগ', 'হটলাইন']
const HELP_LINES = ['333', '999'].map((number) => hotlines.find((line) => line.number === number)).filter(Boolean)
const updatedLabel = formatBnDate(new Date(`${faqUpdatedOn}T12:00:00+06:00`), { weekday: false })
const anchorId = (id) => `faq-${id}`

// Everything a search can match: the question, the answer, its bullets and the topic name.
const searchText = Object.fromEntries(faqs.map((item) => {
  const topic = faqTopics.find((entry) => entry.id === item.topic)
  return [item.id, normalizeBengali([item.q, ...item.a, ...(item.points ?? []), topic?.title ?? ''].join(' ')).toLowerCase()]
}))

function matches(item, words) {
  return words.every((word) => searchText[item.id].includes(word))
}

function AnswerLink({ link, onAsk }) {
  if (link.to) {
    return <Link className="fq-action" to={link.to}>{link.label}<Icon name="chevron" size={14} /></Link>
  }
  if (link.href) {
    return (
      <a className="fq-action" href={link.href} rel="noreferrer" target="_blank">
        {link.label}<Icon name="external" size={13} />
        <span className="visually-hidden"> (নতুন ট্যাবে খোলে)</span>
      </a>
    )
  }
  if (link.tel) {
    return (
      <a className={`fq-action fq-action-tel${link.urgent ? ' fq-action-urgent' : ''}`} href={`tel:${link.tel}`}>
        <Icon name="phone" size={14} />{link.label}
      </a>
    )
  }
  return (
    <button className="fq-action fq-action-ask" onClick={() => onAsk(link.ask)} type="button">
      <Icon name="chat" size={14} />{link.label}
    </button>
  )
}

// সচরাচর জিজ্ঞাসা: questions about using the site, by topic, as an accordion of native
// <details>. Search and topic live in the URL (?q=, ?topic=, replace) like Explore; a
// question can be linked to directly (#faq-<id>), which opens it and scrolls to it.
export default function FaqPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = (searchParams.get('q') ?? '').trim()
  const topicParam = searchParams.get('topic') ?? ''
  const activeTopic = faqTopics.find((topic) => topic.id === topicParam) ?? null
  const motionOff = useReducedMotion()
  const [input, setInput] = useState(query)
  const [syncedQuery, setSyncedQuery] = useState(query)
  const [openIds, setOpenIds] = useState(() => new Set())
  const [copiedId, setCopiedId] = useState(null)
  const resultsHeadingRef = useRef(null)
  const searchId = useId()

  // The URL is the source of truth; the box follows it when it changes from outside.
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

  const updateParamsRef = useRef(updateParams)
  useEffect(() => {
    updateParamsRef.current = updateParams
  })

  useEffect(() => {
    const trimmed = input.trim()
    if (trimmed === query) return undefined
    const timer = setTimeout(() => updateParamsRef.current({ q: trimmed }), SEARCH_DELAY)
    return () => clearTimeout(timer)
  }, [input, query])

  const words = useMemo(
    () => normalizeBengali(query).toLowerCase().split(/\s+/).filter(Boolean),
    [query],
  )
  const searched = useMemo(() => faqs.filter((item) => matches(item, words)), [words])
  const visible = activeTopic ? searched.filter((item) => item.topic === activeTopic.id) : searched
  const groups = faqTopics
    .map((topic) => ({ topic, items: visible.filter((item) => item.topic === topic.id) }))
    .filter((group) => group.items.length > 0)
  const countFor = (topicId) => searched.filter((item) => item.topic === topicId).length
  const allOpen = visible.length > 0 && visible.every((item) => openIds.has(item.id))

  // A link to one question (#faq-<id>) opens it and brings it into view, clearing any filter
  // that would hide it.
  const hashId = location.hash.startsWith('#faq-') ? decodeURIComponent(location.hash.slice(5)) : ''
  const hashKnown = faqs.some((item) => item.id === hashId)
  const hashHidden = hashKnown && !visible.some((item) => item.id === hashId)
  useEffect(() => {
    if (!hashKnown) return
    setOpenIds((current) => (current.has(hashId) ? current : new Set(current).add(hashId)))
    if (hashHidden) {
      // Clear the filters but keep the #faq-<id> (setSearchParams would drop it).
      setInput('')
      navigate({ pathname: location.pathname, search: '', hash: location.hash }, { replace: true })
      return
    }
    // Once it is open and on the page, bring it into view.
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(anchorId(hashId))
      target?.scrollIntoView({ behavior: motionOff ? 'auto' : 'smooth', block: 'start' })
      target?.querySelector('summary')?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
    // Only when the link itself changes (or the filters that hid it are cleared), not on
    // every later filter change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hashId, hashKnown, hashHidden])

  function setOpen(id, open) {
    setOpenIds((current) => {
      if (current.has(id) === open) return current
      const next = new Set(current)
      if (open) next.add(id)
      else next.delete(id)
      return next
    })
  }

  function toggleAll() {
    setOpenIds((current) => {
      const next = new Set(current)
      for (const item of visible) {
        if (allOpen) next.delete(item.id)
        else next.add(item.id)
      }
      return next
    })
  }

  function chooseTopic(id) {
    updateParams({ topic: id === activeTopic?.id ? '' : id })
  }

  function clearAll() {
    setInput('')
    updateParams({ q: '', topic: '' })
  }

  function submitSearch(event) {
    event.preventDefault()
    updateParams({ q: input.trim() })
    resultsHeadingRef.current?.focus()
  }

  function ask(prompt) {
    navigate('/chat', prompt ? { state: { initialPrompt: prompt } } : undefined)
  }

  async function copyLink(id) {
    const url = `${window.location.origin}/faq#${anchorId(id)}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(id)
      window.setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 2400)
    } catch {
      window.prompt('প্রশ্নটির লিংক:', url)
    }
  }

  let heading
  if (query) heading = `“${query}” খোঁজার ফলাফল`
  else if (activeTopic) heading = activeTopic.title
  else heading = 'সব প্রশ্ন'
  const summary = visible.length > 0
    ? `${bnDigits(visible.length)}টি প্রশ্ন${query && activeTopic ? ` · ${activeTopic.title}` : ''}`
    : 'কোনো প্রশ্ন মেলেনি'

  return (
    <div className="faq">
      <a className="fq-skip-link" href={`#${searchId}`}>প্রশ্ন খোঁজার ঘরে যান</a>
      <OfficialStrip />
      <SiteHeader />

      <main>
        <section aria-labelledby="fq-title" className="fq-hero">
          <div className="fq-wrap fq-hero-grid">
            <div>
              <nav aria-label="আপনি এখানে আছেন" className="fq-crumbs">
                <Link to="/">হোম</Link>
                <Icon name="chevron" size={13} />
                <span aria-current="page">সচরাচর জিজ্ঞাসা</span>
              </nav>
              <p className="fq-eyebrow"><span aria-hidden="true" className="fq-eyebrow-dot" />সহায়তা কেন্দ্র</p>
              <h1 id="fq-title">সচরাচর জিজ্ঞাসা</h1>
              <p className="fq-lead">
                {identity.name} ব্যবহার, উত্তরের নির্ভরযোগ্যতা, গোপনীয়তা আর সহায়তা নিয়ে যেসব প্রশ্ন প্রায়ই আসে, সেগুলোর উত্তর এক জায়গায়।
              </p>

              <form className="fq-search" onSubmit={submitSearch} role="search">
                <Icon name="search" size={22} />
                <label className="visually-hidden" htmlFor={searchId}>প্রশ্ন খুঁজুন</label>
                <input
                  autoComplete="off"
                  enterKeyHint="search"
                  id={searchId}
                  maxLength={100}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="যেমন: টাকা লাগে, ওটিপি…"
                  type="search"
                  value={input}
                />
                {input && (
                  <button aria-label="খোঁজ মুছুন" className="fq-clear" onClick={() => setInput('')} type="button">
                    <Icon name="close" size={18} />
                  </button>
                )}
                <button className="fq-search-button" type="submit">খুঁজুন</button>
              </form>

              <div className="fq-quick">
                <span id="fq-quick-label">দ্রুত খুঁজুন:</span>
                <ul aria-labelledby="fq-quick-label">
                  {QUICK_SEARCHES.map((word) => (
                    <li key={word}>
                      <button
                        aria-pressed={query === word}
                        onClick={() => {
                          setInput(word)
                          updateParams({ q: word })
                        }}
                        type="button"
                      >
                        {word}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <ul aria-label="এই পাতা সম্পর্কে" className="fq-facts">
                <li><Icon name="check" size={15} />{bnDigits(faqs.length)}টি প্রশ্নের উত্তর</li>
                <li><Icon name="check" size={15} />{bnDigits(faqTopics.length)}টি বিষয়</li>
                <li><Icon name="check" size={15} />সর্বশেষ হালনাগাদ: {updatedLabel}</li>
              </ul>
            </div>

            <aside aria-labelledby="fq-help-title" className="fq-help">
              <Alpona className="fq-help-alpona" />
              <h2 id="fq-help-title">উত্তর খুঁজে পাননি?</h2>
              <p>নিজের প্রশ্নটি সরাসরি {identity.name}-কে করুন, সহজ বাংলায় উত্তর পাবেন।</p>
              <button className="fq-primary-button" onClick={() => ask('')} type="button">
                <Icon name="chat" size={17} /> {identity.name}-কে প্রশ্ন করুন
              </button>
              <ul className="fq-help-lines">
                {HELP_LINES.map((line) => (
                  <li key={line.number}>
                    <a className={line.urgent ? 'fq-help-urgent' : ''} href={`tel:${line.number}`}>
                      <Icon name="phone" size={16} />
                      <span><b>{bnDigits(line.number)}</b> · {line.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </section>

        <div className="fq-wrap fq-layout">
          <aside aria-labelledby="fq-topics-title" className="fq-topics">
            <h2 id="fq-topics-title">বিষয়</h2>
            <ul>
              <li>
                <button aria-pressed={!activeTopic} className="fq-topic" onClick={() => updateParams({ topic: '' })} type="button">
                  <Icon name="list" size={17} />
                  <span>সব প্রশ্ন</span>
                  <small><span className="visually-hidden">, </span>{bnDigits(searched.length)}<span className="visually-hidden">টি প্রশ্ন</span></small>
                </button>
              </li>
              {faqTopics.map((topic) => {
                const count = countFor(topic.id)
                return (
                  <li key={topic.id}>
                    <button
                      aria-pressed={activeTopic?.id === topic.id}
                      className={`fq-topic${count === 0 ? ' fq-topic-empty' : ''}`}
                      onClick={() => chooseTopic(topic.id)}
                      type="button"
                    >
                      <Icon name={topic.icon} size={17} />
                      <span>{topic.title}</span>
                      <small><span className="visually-hidden">, </span>{bnDigits(count)}<span className="visually-hidden">টি প্রশ্ন</span></small>
                    </button>
                  </li>
                )
              })}
            </ul>
          </aside>

          <section aria-labelledby="fq-results-title" className="fq-results">
            <div className="fq-results-head">
              <div>
                <h2 id="fq-results-title" ref={resultsHeadingRef} tabIndex={-1}>{heading}</h2>
                <p>{summary}</p>
              </div>
              <div className="fq-results-tools">
                {(query || activeTopic) && (
                  <button className="fq-text-button" onClick={clearAll} type="button">
                    <Icon name="close" size={15} /> সব ফিল্টার মুছুন
                  </button>
                )}
                {visible.length > 1 && (
                  <button aria-pressed={allOpen} className="fq-text-button" onClick={toggleAll} type="button">
                    <Icon name={allOpen ? 'close' : 'plus'} size={15} /> {allOpen ? 'সব বন্ধ করুন' : 'সব উত্তর খুলুন'}
                  </button>
                )}
              </div>
            </div>
            <p aria-live="polite" className="visually-hidden" role="status">{`${heading}: ${summary}`}</p>

            {groups.length === 0 && (
              <div className="fq-notice">
                <Icon name="search" size={22} />
                <div>
                  <p className="fq-notice-title">“{query}” নিয়ে কোনো প্রশ্ন এখানে নেই</p>
                  <p>অন্য শব্দে খুঁজে দেখুন, বিষয়ের ফিল্টার সরিয়ে দেখুন, অথবা প্রশ্নটি সরাসরি {identity.name}-কে করুন।</p>
                  <div className="fq-notice-actions">
                    {query && (
                      <button className="fq-primary-button" onClick={() => ask(query)} type="button">
                        <Icon name="chat" size={16} /> “{query}” নিয়ে প্রশ্ন করুন
                      </button>
                    )}
                    <button className="fq-text-button" onClick={clearAll} type="button">সব প্রশ্ন দেখুন</button>
                  </div>
                </div>
              </div>
            )}

            {groups.map(({ topic, items }) => (
              <section aria-labelledby={`fq-group-${topic.id}`} className="fq-group" key={topic.id}>
                <h3 id={`fq-group-${topic.id}`}>
                  <span className="fq-group-icon"><Icon name={topic.icon} size={18} /></span>
                  {topic.title}
                  {/* keeps screen readers from running the title into the count */}
                  <span className="visually-hidden">, </span>
                  <small>{bnDigits(items.length)}টি প্রশ্ন</small>
                </h3>
                <div className="fq-list">
                  {items.map((item) => (
                    <details
                      className="fq-item"
                      id={anchorId(item.id)}
                      key={item.id}
                      onToggle={(event) => setOpen(item.id, event.currentTarget.open)}
                      open={openIds.has(item.id)}
                    >
                      <summary>
                        <span className="fq-q">{item.q}</span>
                        <span aria-hidden="true" className="fq-toggle"><Icon name="plus" size={18} /></span>
                      </summary>
                      <div className="fq-answer">
                        {item.a.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                        {item.points && (
                          <ul className="fq-points">
                            {item.points.map((point) => (
                              <li key={point}><Icon name="check" size={15} />{point}</li>
                            ))}
                          </ul>
                        )}
                        <div className="fq-answer-foot">
                          {item.links?.map((link) => (
                            <AnswerLink key={`${link.label}-${link.to ?? link.href ?? link.tel ?? 'ask'}`} link={link} onAsk={ask} />
                          ))}
                          <button className="fq-copy" onClick={() => copyLink(item.id)} type="button">
                            <Icon name={copiedId === item.id ? 'check' : 'link'} size={14} />
                            {copiedId === item.id ? 'লিংক কপি হয়েছে' : 'লিংক কপি করুন'}
                            <span className="visually-hidden">: {item.q}</span>
                          </button>
                        </div>
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </section>
        </div>

        <section aria-labelledby="fq-cta-title" className="fq-wrap fq-cta">
          <div>
            <h2 id="fq-cta-title">এখনো প্রশ্ন আছে?</h2>
            <p>যেকোনো সরকারি সেবা নিয়ে নিজের ভাষায় জিজ্ঞেস করুন, অথবা ৩৩৩-এ ফোন করে সরাসরি তথ্য নিন।</p>
          </div>
          <div className="fq-cta-actions">
            <button className="fq-primary-button fq-primary-light" onClick={() => ask('')} type="button">
              <Icon name="chat" size={17} /> প্রশ্ন করুন
            </button>
            <Link className="fq-ghost-button" to="/explore">সেবা খুঁজুন <Icon name="chevron" size={15} /></Link>
          </div>
        </section>
        <p aria-live="polite" className="visually-hidden" role="status">{copiedId ? 'লিংক কপি হয়েছে' : ''}</p>
      </main>

      <SiteFooter />
    </div>
  )
}

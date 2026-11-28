import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import A11yMenu from './components/A11yMenu'
import Alpona from './components/Alpona'
import BangladeshMap from './components/BangladeshMap'
import GovSeal from './components/GovSeal'
import { ShaheedMinarArt, ShaplaPondArt, SmritiSoudhoArt } from './components/HeritageArt'
import HeroScene from './components/HeroScene'
import OfficialStrip from './components/OfficialStrip'
import { ShaplaDefs } from './components/Shapla'
import { identity } from './config/site'
import {
  adminStats, exampleQuestions, featuredPlaces, heritage, hotlines, quickTopics, roadmap, trustPoints,
} from './content/landing'
import { banglaDate, bnDigits, dhakaDateParts, formatBnDate, SEASONS } from './lib/bnDate'
import { useReducedMotion } from './lib/motion'
import { getServices } from './services/api'
import Icon from './Icon'
import './LandingPage.css'

const HERITAGE_ART = { minar: ShaheedMinarArt, soudho: SmritiSoudhoArt, shapla: ShaplaPondArt }

const SERVICE_ICONS = {
  'পরিচয় ও নাগরিকত্ব': 'idcard',
  'পরিচয় ও ভ্রমণ': 'idcard',
  'জন্ম ও মৃত্যু নিবন্ধন': 'document',
  'ভূমি সেবা': 'home',
  'যানবাহন ও লাইসেন্স': 'car',
  'কর ও রাজস্ব': 'document',
  'পুলিশ ও নিরাপত্তা': 'shield',
}

function officialHost(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? { href: url.href, host: url.hostname.replace(/^www\./, '') } : null
  } catch {
    return null
  }
}

// Reveals children once they scroll into view; counts up any [data-count] inside.
function useReveal(motionOff) {
  const ref = useRef(null)
  const [seen, setShown] = useState(false)
  useEffect(() => {
    if (motionOff) return undefined
    const node = ref.current
    if (!node) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShown(true)
        observer.disconnect()
      }
    }, { threshold: 0.15 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [motionOff])
  return [ref, seen || motionOff]
}

function Reveal({ as: Tag = 'div', className = '', delay = 0, motionOff, children, ...props }) {
  const [ref, shown] = useReveal(motionOff)
  return (
    <Tag className={`lp-reveal ${shown ? 'is-in' : ''} ${className}`} ref={ref} style={{ transitionDelay: `${delay}s` }} {...props}>
      {children}
    </Tag>
  )
}

function CountUp({ value, run, motionOff }) {
  const [current, setCurrent] = useState(0)
  useEffect(() => {
    if (!run || motionOff) return undefined
    let frame
    const start = performance.now()
    const step = (now) => {
      const progress = Math.min(1, (now - start) / 1400)
      setCurrent(Math.round(value * (1 - (1 - progress) ** 3)))
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [run, value, motionOff])
  return bnDigits(motionOff ? value : current)
}

function PlaceArt({ kind }) {
  const scenes = {
    sea: (
      <>
        <rect fill="#8cc3d1" height="160" width="200" />
        <circle cx="150" cy="40" fill="#ffd27a" r="18" />
        <path d="M0 92 Q 50 82 100 92 T 200 92 V160 H0Z" fill="#3f8aa3" />
        <path d="M0 104 Q 50 96 100 104 T 200 104" fill="none" opacity=".6" stroke="#fff" strokeWidth="2" />
        <path d="M0 130 Q 80 116 200 128 V160 H0Z" fill="#e9d7ae" />
      </>
    ),
    hill: (
      <>
        <rect fill="#c9dfe6" height="160" width="200" />
        <path d="M0 100 L 40 60 L 80 96 L 130 44 L 200 104 V160 H0Z" fill="#6f9d75" />
        <path d="M0 120 L 60 84 L 110 116 L 160 80 L 200 110 V160 H0Z" fill="#3e6b45" />
        <path d="M0 92 Q 100 80 200 96" fill="none" opacity=".55" stroke="#fff" strokeWidth="10" />
      </>
    ),
    forest: (
      <>
        <rect fill="#a8c4a2" height="160" width="200" />
        <g fill="#24492f"><ellipse cx="30" cy="70" rx="40" ry="34" /><ellipse cx="100" cy="60" rx="44" ry="38" /><ellipse cx="170" cy="72" rx="40" ry="34" /></g>
        <path d="M0 112 Q 100 100 200 114 V160 H0Z" fill="#5f8f86" />
        <path d="M120 120 q 8 -10 16 -2 q 8 6 18 -4" fill="none" stroke="#e0a24a" strokeLinecap="round" strokeWidth="4" />
      </>
    ),
    heritage: (
      <>
        <rect fill="#efd9b4" height="160" width="200" />
        <path d="M40 120 L 60 84 H 140 L 160 120Z" fill="#b8693f" />
        <path d="M60 84 L 76 56 H 124 L 140 84Z" fill="#a35a33" />
        <path d="M76 56 L 92 32 H 108 L 124 56Z" fill="#8e4c2a" />
        <rect fill="#9bb986" height="40" width="200" y="120" />
      </>
    ),
  }
  return <svg aria-hidden="true" preserveAspectRatio="xMidYMid slice" viewBox="0 0 200 160">{scenes[kind]}</svg>
}

export default function LandingPage() {
  const navigate = useNavigate()
  const motionOff = useReducedMotion()
  const [question, setQuestion] = useState('')
  const [exampleIndex, setExampleIndex] = useState(0)
  const [examplesPaused, setExamplesPaused] = useState(false)
  const [inputFocused, setInputFocused] = useState(false)
  const [dockVisible, setDockVisible] = useState(false)
  const [dockQuestion, setDockQuestion] = useState('')
  const [services, setServices] = useState([])
  const [servicesState, setServicesState] = useState('loading')
  const askFormRef = useRef(null)
  const inputRef = useRef(null)
  const [statsRef, statsShown] = useReveal(motionOff)

  const rotating = !examplesPaused && !motionOff && !inputFocused && !question
  const example = exampleQuestions[exampleIndex]
  const [currentSeason] = useState(() => banglaDate(dhakaDateParts()).seasonIndex)

  useEffect(() => {
    if (!rotating) return undefined
    const timer = setInterval(() => setExampleIndex((index) => (index + 1) % exampleQuestions.length), 3800)
    return () => clearInterval(timer)
  }, [rotating])

  useEffect(() => {
    const controller = new AbortController()
    getServices({}, controller.signal)
      .then(({ items }) => {
        setServices(items.slice(0, 6))
        setServicesState('ready')
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setServicesState('unavailable')
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const form = askFormRef.current
    if (!form) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      setDockVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0)
    })
    observer.observe(form)
    return () => observer.disconnect()
  }, [])

  function openChat(prompt = '') {
    navigate('/chat', { state: { initialPrompt: prompt } })
  }

  function submitQuestion(event) {
    event.preventDefault()
    if (question.trim()) openChat(question.trim())
  }

  function fillQuestion(text) {
    setQuestion(text)
    inputRef.current?.focus()
  }

  return (
    <div className="landing">
      <a className="lp-skip-link" href="#lp-main">মূল বিষয়ে যান</a>
      <ShaplaDefs />
      <OfficialStrip />

      <section aria-labelledby="lp-hero-title" className="lp-hero">
        <div aria-hidden="true" className="lp-kantha" />
        <Alpona className="lp-alpona" />
        <BangladeshMap className="lp-hero-map" decorative />

        <div className="lp-wrap">
          <header className="lp-header">
            <Link aria-label={`${identity.name} — হোম`} className="lp-brand" to="/">
              <GovSeal className="lp-brand-seal" size={58} />
              <span aria-hidden="true" className="lp-brand-divider" />
              <span><strong>{identity.name}</strong><small>{identity.tagline}</small></span>
            </Link>
            <nav aria-label="প্রধান নেভিগেশন" className="lp-nav">
              <Link className="lp-nav-link" to="/explore">সেবা খুঁজুন</Link>
              <button className="lp-pill-button" onClick={() => openChat()} type="button">
                প্রশ্ন করুন <Icon name="chevron" size={15} />
              </button>
            </nav>
          </header>

          <div className="lp-hero-copy">
            <p className="lp-eyebrow"><span className="lp-eyebrow-dot" />{identity.heroEyebrow}</p>
            <h1 id="lp-hero-title"><span className="lp-word">হ্যালো,</span> <span className="lp-word">বাংলাদেশ</span></h1>
            <svg aria-hidden="true" className="lp-stitch" preserveAspectRatio="none" viewBox="0 0 460 14">
              <path d="M4 8 Q 115 2 230 8 T 456 8" fill="none" pathLength="1" stroke="currentColor" strokeLinecap="round" strokeWidth="3" />
            </svg>
            <p className="lp-hero-sub">সরকারি সেবার যেকোনো প্রয়োজনে — এখান থেকেই শুরু করুন।</p>
          </div>
        </div>

        <div id="lp-main">
          <form aria-label={`${identity.name}-কে প্রশ্ন করুন`} className="lp-ask" onSubmit={submitQuestion} ref={askFormRef}>
            <div className="lp-ask-field">
              <label className="visually-hidden" htmlFor="lp-question">আপনার কী দরকার, লিখুন</label>
              <textarea
                id="lp-question"
                maxLength={4000}
                onBlur={() => setInputFocused(false)}
                onChange={(event) => setQuestion(event.target.value)}
                onFocus={() => setInputFocused(true)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                ref={inputRef}
                rows={1}
                value={question}
              />
              {!question && (
                <span aria-hidden="true" className="lp-ask-placeholder" key={exampleIndex}>যেমন ‘{example.question}’</span>
              )}
            </div>
            <button aria-label="কথা বলে প্রশ্ন (শিগগিরই)" className="lp-icon-button" disabled title="শিগগিরই" type="button">
              <Icon name="mic" size={20} />
            </button>
            <button aria-label="প্রশ্ন পাঠান" className="lp-send" disabled={!question.trim()} type="submit">
              <Icon name="arrow" size={20} />
            </button>
          </form>

          <div className="lp-scene" role="img" aria-label="উদীয়মান সূর্য, ধানক্ষেত, পথে রিকশা, নদীতে পালতোলা নৌকা ও শাপলা, আর জাতীয় পতাকার চিত্র">
            <HeroScene paused={motionOff} />
            <div className="lp-scene-caption">
              <button className="lp-scene-chip" onClick={() => fillQuestion(example.question)} type="button">
                <b>উদাহরণ {bnDigits(exampleIndex + 1)}/{bnDigits(exampleQuestions.length)}</b> · {example.topic}
              </button>
              {!motionOff && (
                <button aria-pressed={examplesPaused} className="lp-scene-chip" onClick={() => setExamplesPaused((value) => !value)} type="button">
                  <Icon name={examplesPaused ? 'play' : 'pause'} size={13} />
                  {examplesPaused ? 'উদাহরণ চালু করুন' : 'উদাহরণ থামান'}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="lp-wrap lp-quick">
        <p className="lp-quick-label">সবচেয়ে বেশি খোঁজা হয়</p>
        <div className="lp-chips">
          {quickTopics.map((topic) => (
            <button className="lp-chip" key={topic} onClick={() => fillQuestion(`${topic} সম্পর্কে জানতে চাই`)} type="button">{topic}</button>
          ))}
        </div>
      </div>

      <Reveal as="section" aria-label="আমাদের অঙ্গীকার" className="lp-wrap lp-promise" motionOff={motionOff}>
        <p>{identity.name} সহজ বাংলায় সরকারি সেবার তথ্য খুঁজে দেয়, <mark>সঙ্গে দাপ্তরিক সূত্রের লিংক</mark>। এটি বিনামূল্যে, এতে কোনো বিজ্ঞাপন নেই।</p>
      </Reveal>

      <div aria-hidden="true" className="lp-wrap lp-kantha-rule" />

      <section aria-labelledby="lp-country-title" className="lp-band">
        <div className="lp-wrap lp-map-grid">
          <Reveal motionOff={motionOff}>
            <BangladeshMap
              className="lp-map"
              onSelect={(division) => openChat(`${division} বিভাগের সরকারি দপ্তর ও সেবা সম্পর্কে জানতে চাই`)}
            />
          </Reveal>
          <div>
            <Reveal motionOff={motionOff}><p className="lp-eyebrow"><span className="lp-eyebrow-dot" />৮ বিভাগ · ৬৪ জেলা</p></Reveal>
            <Reveal as="h2" delay={0.1} id="lp-country-title" motionOff={motionOff}>টেকনাফ থেকে তেঁতুলিয়া — সবার জন্য এক সেবা-ঠিকানা</Reveal>
            <Reveal as="p" className="lp-lead" delay={0.2} motionOff={motionOff}>
              মন্ত্রণালয় থেকে ইউনিয়ন পরিষদ পর্যন্ত সরকারি দপ্তরের সেবা সম্পর্কে জানুন। মানচিত্রে আপনার বিভাগে চাপ দিলে সেখানকার সেবা নিয়ে প্রশ্ন শুরু হবে।
            </Reveal>
            <div className={`lp-stats lp-reveal ${statsShown ? 'is-in' : ''}`} ref={statsRef}>
              {adminStats.items.map((stat) => (
                <div className="lp-stat" key={stat.label}>
                  <b><CountUp motionOff={motionOff} run={statsShown} value={stat.value} /></b>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
            <p className="lp-source-note">সংখ্যার সূত্র: {adminStats.source}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="lp-why-title" className="lp-band lp-band-muted">
        <div className="lp-wrap">
          <Reveal className="lp-section-head" motionOff={motionOff}>
            <h2 id="lp-why-title">কেন {identity.name}</h2>
            <p>নাগরিককে যেন এক দপ্তর থেকে আরেক দপ্তরে ঘুরতে না হয় — সহজে সঠিক তথ্য আর পরবর্তী ধাপ জানা যায়।</p>
          </Reveal>
          <div className="lp-trust-grid">
            {trustPoints.map((point, index) => (
              <Reveal as="article" className="lp-trust" delay={index * 0.1} key={point.title} motionOff={motionOff}>
                <div className={`lp-tile lp-tile-${point.tone}`}>
                  {point.tone === 'green' && <Alpona className="lp-tile-alpona" />}
                  <span className="lp-tile-badge"><Icon name={point.icon} size={34} /></span>
                </div>
                <h3>{point.title}</h3>
                <p>{point.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="lp-services-title" className="lp-band">
        <div className="lp-wrap">
          <Reveal className="lp-section-head" motionOff={motionOff}>
            <h2 id="lp-services-title">সরকারি সেবা</h2>
            <p>দাপ্তরিক পোর্টালে সরাসরি যান, অথবা {identity.name}-কে জিজ্ঞেস করে আবেদনের ধাপগুলো বুঝে নিন।</p>
          </Reveal>
          {servicesState === 'ready' && services.length > 0 ? (
            <div className="lp-service-grid">
              {services.map((service, index) => {
                const official = officialHost(service.source_url)
                return (
                  <Reveal as="article" className="lp-service" delay={(index % 3) * 0.1} key={service.id} motionOff={motionOff}>
                    <button className="lp-service-main" onClick={() => openChat(`${service.name} সম্পর্কে কীভাবে আবেদন করব?`)} type="button">
                      <span className="lp-service-top">
                        <span className="lp-service-icon"><Icon name={SERVICE_ICONS[service.category] ?? 'landmark'} size={22} /></span>
                        <span className="lp-service-cat">{service.category}</span>
                      </span>
                      <strong>{service.name}</strong>
                      <span className="lp-service-desc">{service.summary}</span>
                    </button>
                    {official && (
                      <a aria-label={`${service.name}: দাপ্তরিক ওয়েবসাইট (নতুন ট্যাবে)`} className="lp-service-link" href={official.href} rel="noreferrer" target="_blank">
                        {official.host} <Icon name="external" size={13} />
                      </a>
                    )}
                  </Reveal>
                )
              })}
            </div>
          ) : (
            <p className="lp-note">
              {servicesState === 'loading' ? 'সেবার তালিকা আনা হচ্ছে…' : 'এই মুহূর্তে সেবার তালিকা আনা যাচ্ছে না।'}
            </p>
          )}
          <Link className="lp-outline-button lp-more" to="/explore">সব সেবা দেখুন <Icon name="chevron" size={15} /></Link>
        </div>
      </section>

      <section aria-labelledby="lp-hotlines-title" className="lp-band lp-band-muted">
        <div className="lp-wrap">
          <Reveal className="lp-section-head" motionOff={motionOff}>
            <h2 id="lp-hotlines-title">জরুরি প্রয়োজনে ফোন করুন</h2>
            <p>সরকারি হেল্পলাইন নম্বর — মোবাইল থেকে চাপ দিলেই কল হবে।</p>
          </Reveal>
          <div className="lp-hotlines">
            {hotlines.map((line, index) => (
              <Reveal
                as="a"
                className={`lp-hotline ${line.urgent ? 'lp-hotline-urgent' : ''}`}
                delay={index * 0.08}
                href={`tel:${line.number}`}
                key={line.number}
                motionOff={motionOff}
              >
                <span className="lp-hotline-icon"><Icon name={line.icon} size={22} /></span>
                <span><b>{bnDigits(line.number)}</b><span>{line.label}</span></span>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="lp-heritage-title" className="lp-band lp-heritage">
        <div className="lp-wrap">
          <Reveal className="lp-section-head" motionOff={motionOff}>
            <div>
              <p className="lp-eyebrow"><span className="lp-eyebrow-dot" />আমাদের ঐতিহ্য</p>
              <h2 id="lp-heritage-title">ভাষা, স্বাধীনতা আর বাংলার প্রকৃতি</h2>
            </div>
            <p>যে ইতিহাস আর প্রকৃতি আমাদের পরিচয় গড়েছে — তার প্রতি শ্রদ্ধা রেখেই নাগরিক সেবার এই আয়োজন।</p>
          </Reveal>
          <div className="lp-heritage-grid">
            {heritage.map((item, index) => {
              const Art = HERITAGE_ART[item.art]
              return (
                <Reveal as="figure" className="lp-heritage-card" delay={index * 0.1} key={item.title} motionOff={motionOff}>
                  <div className="lp-heritage-art"><Art /></div>
                  <figcaption>
                    <span className="lp-heritage-place">{item.place}</span>
                    <strong>{item.title}</strong>
                    <span>{item.text}</span>
                    {item.link && <Link className="lp-heritage-link" to={item.link}>ভ্রমণ গাইডে দেখুন <Icon name="chevron" size={13} /></Link>}
                  </figcaption>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>

      <section aria-labelledby="lp-soon-title" className="lp-band lp-band-muted">
        <div className="lp-wrap">
          <Reveal className="lp-section-head" motionOff={motionOff}>
            <h2 id="lp-soon-title">শিগগিরই আসছে</h2>
            <p>শুধু তথ্য নয় — ধাপে ধাপে আবেদন, অগ্রগতি দেখা আর প্রয়োজনীয় নথি গুছিয়ে রাখার সুবিধা।</p>
          </Reveal>
          <div className="lp-roadmap">
            {roadmap.map((item, index) => (
              <Reveal as="article" className="lp-road" delay={index * 0.08} key={item.title} motionOff={motionOff}>
                <div aria-hidden="true" className="lp-mock">
                  <i className="lp-mock-line lp-mock-accent" /><i className="lp-mock-line" /><i className="lp-mock-line lp-mock-short" />
                </div>
                <span className="lp-soon">শিগগিরই</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="lp-culture-title" className="lp-band">
        <div className="lp-wrap lp-culture">
          <Reveal motionOff={motionOff}>
            <p className="lp-eyebrow"><span className="lp-eyebrow-dot" />বাংলাদেশ পরিচিতি</p>
            <h2 id="lp-culture-title">ষড়ঋতুর দেশকে নতুন করে দেখুন</h2>
            <p className="lp-lead">সৈকত, পাহাড়, বন, হাওর আর ঐতিহাসিক স্থানের বাছাই করা গাইড — মানচিত্রে জায়গা খুঁজুন, যাতায়াতের ধারণা নিন।</p>
            <ul aria-label="ছয় ঋতু" className="lp-seasons">
              {SEASONS.map((season, index) => (
                <li aria-current={index === currentSeason ? 'true' : undefined} className={index === currentSeason ? 'is-now' : ''} key={season}>{season}</li>
              ))}
            </ul>
            <Link className="lp-outline-button" to="/explore/bangladesh">ভ্রমণ গাইড দেখুন <Icon name="chevron" size={15} /></Link>
          </Reveal>
          <div className="lp-places">
            {featuredPlaces.map((place, index) => (
              <Reveal as={Link} className="lp-place" delay={index * 0.08} key={place.name} motionOff={motionOff} to="/explore/bangladesh">
                <PlaceArt kind={place.art} />
                <strong>{place.name}</strong>
                <small>{place.kind}</small>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <footer className="lp-footer">
        <div aria-hidden="true" className="lp-wrap lp-kantha-rule" />
        <div className="lp-wrap">
          <div aria-hidden="true" className="lp-footer-word">{identity.name}<span>.</span></div>
          <div className="lp-operator">
            <GovSeal className="lp-footer-seal" size={84} />
            <p>পরিকল্পনা ও বাস্তবায়ন: <strong>{identity.operator}</strong></p>
            <small>গণপ্রজাতন্ত্রী বাংলাদেশ সরকার</small>
          </div>
          <nav aria-label="ফুটার লিংক" className="lp-footer-links">
            <Link to="/explore">সেবা খুঁজুন</Link>
            <Link to="/chat">প্রশ্ন করুন</Link>
            <Link to="/explore/bangladesh">বাংলাদেশ পরিচিতি</Link>
          </nav>
          <p className="lp-updated">সাইটটি সর্বশেষ হালনাগাদ করা হয়েছে: {formatBnDate(new Date(`${identity.lastUpdated}T12:00:00+06:00`))}</p>
        </div>
      </footer>

      <A11yMenu />

      <div aria-hidden={!dockVisible} className={`lp-dock ${dockVisible ? 'is-shown' : ''}`} inert={!dockVisible}>
        <form
          aria-label="প্রশ্ন করুন"
          onSubmit={(event) => {
            event.preventDefault()
            if (dockQuestion.trim()) openChat(dockQuestion.trim())
          }}
        >
          <label className="visually-hidden" htmlFor="lp-dock-question">আপনার প্রশ্ন</label>
          <input
            id="lp-dock-question"
            onChange={(event) => setDockQuestion(event.target.value)}
            placeholder="যেকোনো সরকারি সেবা নিয়ে প্রশ্ন করুন…"
            type="text"
            value={dockQuestion}
          />
          <button aria-label="প্রশ্ন পাঠান" className="lp-send" disabled={!dockQuestion.trim()} type="submit">
            <Icon name="arrow" size={18} />
          </button>
        </form>
      </div>
    </div>
  )
}

import { useEffect, useId, useState } from 'react'
import { identity } from '../config/site'
import { formatBanglaDate, formatBnDate } from '../lib/bnDate'
import Icon from '../Icon'
import './shared.css'

// Green official-site strip, as on bangladesh.gov.bd: flag, disclosure text, today's date
// in Bengali and the Bangla calendar date. Hidden when identity.officialBanner is null.
// `compact` is a slimmer, full-width line for app-like pages such as the chat.
// Every page renders its own strip, so without this the red rule would replay its grow-in on
// each navigation, which reads as the page still loading. It plays on the first page only.
let introPlayed = false

export default function OfficialStrip({ compact = false }) {
  const [open, setOpen] = useState(false)
  const [now] = useState(() => new Date())
  const [intro] = useState(!introPlayed)
  useEffect(() => {
    introPlayed = true
  }, [])
  const detailsId = useId()
  const banner = identity.officialBanner
  if (!banner) return null

  return (
    <div className={`official-strip${compact ? ' official-strip-compact' : ''}${intro ? ' official-strip-intro' : ''}`}>
      <div className="official-strip-row">
        <div className="official-strip-left">
          <svg aria-hidden="true" className="official-strip-flag" viewBox="0 0 10 6">
            <rect fill="var(--color-flag-green)" height="6" width="10" />
            <circle cx="4.5" cy="3" fill="var(--color-flag-red)" r="2" />
          </svg>
          <span>{banner.text}</span>
          <button aria-controls={detailsId} aria-expanded={open} onClick={() => setOpen((value) => !value)} type="button">
            কীভাবে চিনবেন <span aria-hidden="true" className={`official-strip-caret ${open ? 'open' : ''}`}>⌄</span>
          </button>
        </div>
        <p className="official-strip-date">
          <span className="official-strip-greg">{formatBnDate(now)} · </span>
          <span>{formatBanglaDate(now)}</span>
        </p>
      </div>
      <div className="official-strip-details" hidden={!open} id={detailsId}>
        <div className="official-strip-item">
          <span className="official-strip-icon"><Icon name="landmark" size={18} /></span>
          <p><strong>দাপ্তরিক ঠিকানা .gov.bd দিয়ে শেষ হয়</strong>সরকারি ওয়েবসাইটের ঠিকানার শেষে .gov.bd থাকে। অন্য ঠিকানায় ব্যক্তিগত তথ্য দেওয়ার আগে যাচাই করুন।</p>
        </div>
        <div className="official-strip-item">
          <span className="official-strip-icon"><Icon name="lock" size={18} /></span>
          <p><strong>নিরাপদ সংযোগ (https)</strong>ঠিকানার পাশে তালার চিহ্ন মানে তথ্য এনক্রিপ্ট করে পাঠানো হচ্ছে। শুধু নিরাপদ ওয়েবসাইটেই তথ্য দিন।</p>
        </div>
      </div>
    </div>
  )
}

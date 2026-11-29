import { useEffect, useId, useRef, useState } from 'react'
import { identity } from '../config/site'
import Icon from '../Icon'
import GovSeal from './GovSeal'
import './AuthDialog.css'

// Sign in / create account for the two kinds of account the site plans: citizens and
// government officers. Accounts don't exist yet, so a valid form ends on an honest
// "under development" screen. Nothing typed here is sent or stored anywhere.

const ROLES = [
  {
    id: 'citizen',
    icon: 'user',
    label: 'নাগরিক',
    hint: 'কথোপকথন সংরক্ষণ, আবেদনের অগ্রগতি ও সময়সীমার স্মরণের জন্য।',
  },
  {
    id: 'officer',
    icon: 'landmark',
    label: 'সরকারি কর্মকর্তা',
    hint: 'দপ্তরের সেবা-তথ্য হালনাগাদ ও নাগরিকদের প্রশ্নের ধরন দেখার জন্য।',
  },
]

// Which fields each form asks for, in order.
const FORMS = {
  'citizen-signin': ['phone', 'password'],
  'citizen-signup': ['name', 'phone', 'password'],
  'officer-signin': ['email', 'password'],
  'officer-signup': ['name', 'designation', 'office', 'email', 'phone', 'password'],
}

const FIELDS = {
  name: { label: 'পুরো নাম', type: 'text', autoComplete: 'name', placeholder: 'যেমন: রহিমা খাতুন' },
  designation: { label: 'পদবি', type: 'text', autoComplete: 'organization-title', placeholder: 'যেমন: সহকারী পরিচালক' },
  office: { label: 'মন্ত্রণালয় / দপ্তর', type: 'text', autoComplete: 'organization', placeholder: 'যেমন: স্থানীয় সরকার বিভাগ' },
  email: { label: 'দাপ্তরিক ইমেইল', type: 'email', icon: 'mail', placeholder: 'name@office.gov.bd', ltr: true },
  phone: { label: 'মোবাইল নম্বর', type: 'tel', icon: 'phone', inputMode: 'numeric', placeholder: '01XXXXXXXXX', ltr: true },
  password: { label: 'পাসওয়ার্ড', icon: 'lock', placeholder: '••••••••' },
}

const COPY = {
  signin: { title: 'সাইন ইন করুন', submit: 'সাইন ইন', busy: 'যাচাই হচ্ছে…' },
  signup: { title: 'অ্যাকাউন্ট খুলুন', submit: 'অ্যাকাউন্ট খুলুন', busy: 'অ্যাকাউন্ট তৈরি হচ্ছে…' },
}

const NOTICE = {
  'citizen-signin': 'নাগরিক অ্যাকাউন্টে সাইন ইন এখনো চালু হয়নি।',
  'citizen-signup': 'নাগরিক অ্যাকাউন্ট খোলার ব্যবস্থা এখনো চালু হয়নি।',
  'officer-signin': 'সরকারি কর্মকর্তাদের সাইন ইন এখনো চালু হয়নি।',
  'officer-signup': 'সরকারি কর্মকর্তাদের অ্যাকাউন্ট খোলার ব্যবস্থা এখনো চালু হয়নি।',
  forgot: 'পাসওয়ার্ড পুনরুদ্ধারের ব্যবস্থা এখনো চালু হয়নি।',
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
const toAsciiDigits = (value) => value.replace(/[০-৯]/g, (digit) => String(BN_DIGITS.indexOf(digit)))

// 01XXXXXXXXX, with or without +88 / 88, spaces or dashes, in Bengali or Latin digits.
function normalizePhone(value) {
  return toAsciiDigits(value).replace(/[\s-]/g, '').replace(/^\+?88(?=01)/, '')
}

const passwordRules = [
  { id: 'length', label: 'অন্তত ৮ অক্ষর', test: (value) => value.length >= 8 },
  { id: 'mix', label: 'অক্ষর ও সংখ্যা দুটোই', test: (value) => /\p{L}/u.test(value) && /\d|[০-৯]/.test(value) },
]

function validate(field, rawValue, mode) {
  const value = rawValue.trim()
  switch (field) {
    case 'name':
      return value.length >= 2 ? '' : 'আপনার পুরো নাম লিখুন।'
    case 'designation':
      return value ? '' : 'আপনার পদবি লিখুন।'
    case 'office':
      return value ? '' : 'মন্ত্রণালয় বা দপ্তরের নাম লিখুন।'
    case 'phone':
      if (!value) return 'মোবাইল নম্বর লিখুন।'
      return /^01[3-9]\d{8}$/.test(normalizePhone(value)) ? '' : 'সঠিক মোবাইল নম্বর দিন — ০১ দিয়ে শুরু, ১১ অঙ্কের।'
    case 'email':
      if (!value) return 'দাপ্তরিক ইমেইল লিখুন।'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'সঠিক ইমেইল ঠিকানা দিন।'
      return /\.gov\.bd$/i.test(value) ? '' : 'শুধু .gov.bd ঠিকানার দাপ্তরিক ইমেইল গ্রহণযোগ্য।'
    case 'password':
      if (!rawValue) return 'পাসওয়ার্ড লিখুন।'
      if (mode === 'signup' && !passwordRules.every((rule) => rule.test(rawValue))) return 'পাসওয়ার্ডে নিচের শর্তগুলো পূরণ করুন।'
      return ''
    default:
      return ''
  }
}

function Field({ field, value, error, mode, role, onChange, onBlur, onForgot, inputRef, showPassword, onTogglePassword }) {
  const id = useId()
  const def = FIELDS[field]
  const isPassword = field === 'password'
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const autoComplete = isPassword
    ? mode === 'signup' ? 'new-password' : 'current-password'
    : field === 'phone' ? (mode === 'signin' ? 'username' : 'tel-national')
      : field === 'email' ? (mode === 'signin' ? 'username' : 'email')
        : def.autoComplete
  const hint = field === 'phone' && mode === 'signup' && role === 'citizen'
    ? 'এই নম্বরে যাচাইয়ের কোড যাবে।'
    : field === 'email' && mode === 'signup'
      ? 'যাচাইয়ের লিংক এই ঠিকানায় যাবে।'
      : ''
  const describedBy = [hint && hintId, isPassword && mode === 'signup' && `${id}-rules`, error && errorId].filter(Boolean).join(' ')

  return (
    <div className={`auth-field auth-field-${field} ${error ? 'has-error' : ''}`}>
      <div className="auth-label-row">
        <label htmlFor={id}>{def.label}</label>
        {isPassword && mode === 'signin' && (
          <button className="auth-link auth-forgot" onClick={onForgot} type="button">
            পাসওয়ার্ড ভুলে গেছেন?
          </button>
        )}
      </div>
      <div className="auth-input">
        {def.icon && <Icon name={def.icon} size={18} />}
        {field === 'phone' && <span aria-hidden="true" className="auth-prefix" dir="ltr">+88</span>}
        <input
          aria-describedby={describedBy || undefined}
          aria-invalid={error ? 'true' : undefined}
          autoCapitalize={def.ltr || isPassword ? 'none' : undefined}
          autoComplete={autoComplete}
          dir={def.ltr ? 'ltr' : undefined}
          id={id}
          inputMode={def.inputMode}
          maxLength={field === 'phone' ? 17 : 120}
          name={field}
          onBlur={onBlur}
          onChange={(event) => onChange(event.target.value)}
          placeholder={def.placeholder}
          ref={inputRef}
          spellCheck={false}
          type={isPassword ? (showPassword ? 'text' : 'password') : def.type}
          value={value}
        />
        {isPassword && (
          <button
            aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
            aria-pressed={showPassword}
            className="auth-reveal"
            onClick={onTogglePassword}
            type="button"
          >
            <Icon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
          </button>
        )}
      </div>
      {hint && <p className="auth-hint" id={hintId}>{hint}</p>}
      {isPassword && mode === 'signup' && (
        <ul aria-label="পাসওয়ার্ডের শর্ত" className="auth-rules" id={`${id}-rules`}>
          {passwordRules.map((rule) => {
            const met = rule.test(value)
            return (
              <li className={met ? 'is-met' : ''} key={rule.id}>
                <Icon name={met ? 'check' : 'info'} size={14} />
                {rule.label}
                <span className="visually-hidden">{met ? ' — পূরণ হয়েছে' : ' — এখনো হয়নি'}</span>
              </li>
            )
          })}
        </ul>
      )}
      {error && (
        <p className="auth-error" id={errorId}>
          <Icon name="alert" size={14} />{error}
        </p>
      )}
    </div>
  )
}

export default function AuthDialog({ initialMode = 'signin', onClose }) {
  const dialogRef = useRef(null)
  const headingRef = useRef(null)
  const inputRefs = useRef({})
  const timerRef = useRef(null)
  // Citizens are most people who sign in, so every opening starts on নাগরিক.
  const [role, setRole] = useState('citizen')
  const [mode, setMode] = useState(initialMode)
  const [values, setValues] = useState({})
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  // form → busy → done (the "under development" screen). `notice` says which action it was.
  const [status, setStatus] = useState('form')
  const [notice, setNotice] = useState('')
  const formKey = `${role}-${mode}`
  const fields = FORMS[formKey]
  const roleInfo = ROLES.find((item) => item.id === role)
  const dirty = Object.values(values).some((value) => value)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => clearTimeout(timerRef.current)
  }, [])

  // The heading takes focus when the screen changes, so a screen reader reads the new state.
  useEffect(() => {
    if (status === 'done') headingRef.current?.focus()
  }, [status])

  function close() {
    dialogRef.current?.close()
  }

  function resetFeedback() {
    setErrors({})
    setTouched({})
    setShowPassword(false)
  }

  function chooseRole(next) {
    if (next === role) return
    setRole(next)
    resetFeedback()
  }

  function switchMode() {
    setMode((current) => (current === 'signin' ? 'signup' : 'signin'))
    // Phone or email carries over between the two forms; the password doesn't.
    setValues((current) => ({ ...current, password: '' }))
    resetFeedback()
  }

  function showNotice(key) {
    setNotice(key)
    setStatus('done')
    setValues((current) => ({ ...current, password: '' }))
    setShowPassword(false)
  }

  function change(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    // Once a field has shown an error, it updates as the person types.
    if (touched[field]) setErrors((current) => ({ ...current, [field]: validate(field, value, mode) }))
  }

  function blur(field) {
    const value = values[field] ?? ''
    if (!value && !touched[field]) return
    setTouched((current) => ({ ...current, [field]: true }))
    setErrors((current) => ({ ...current, [field]: validate(field, value, mode) }))
  }

  function submit(event) {
    event.preventDefault()
    if (status !== 'form') return
    const nextErrors = Object.fromEntries(fields.map((field) => [field, validate(field, values[field] ?? '', mode)]))
    setErrors(nextErrors)
    setTouched(Object.fromEntries(fields.map((field) => [field, true])))
    const firstInvalid = fields.find((field) => nextErrors[field])
    if (firstInvalid) {
      inputRefs.current[firstInvalid]?.focus()
      return
    }
    setStatus('busy')
    timerRef.current = setTimeout(() => showNotice(formKey), 550)
  }

  function backToForm() {
    setStatus('form')
    resetFeedback()
    // After the screen switches back, put the person in the first field.
    requestAnimationFrame(() => inputRefs.current[fields[0]]?.focus())
  }

  const done = status === 'done'
  const busy = status === 'busy'
  const titleId = useId()

  return (
    <dialog
      aria-labelledby={titleId}
      className={`auth-dialog ${!done && fields.length > 4 ? 'is-wide' : ''}`}
      onCancel={(event) => {
        if (busy) event.preventDefault()
      }}
      onClick={(event) => {
        // A click on the backdrop closes it, unless that would throw away what was typed.
        if (event.target === dialogRef.current && (!dirty || done)) close()
      }}
      onClose={() => onClose?.()}
      ref={dialogRef}
    >
      <div className="auth-panel">
        <header className="auth-head">
          <span className="auth-brand">
            <GovSeal decorative size={32} />
            <strong>{identity.name}</strong>
          </span>
          <button aria-label="বন্ধ করুন" className="auth-close" disabled={busy} onClick={close} type="button">
            <Icon name="close" size={20} />
          </button>
        </header>

        {done ? (
          <div className="auth-done">
            <div aria-hidden="true" className="auth-done-art">
              <svg className="auth-done-ring" viewBox="0 0 120 120">
                <circle cx="60" cy="60" fill="none" r="56" stroke="currentColor" strokeDasharray="6 9" strokeLinecap="round" strokeWidth="2.5" />
              </svg>
              <span className="auth-done-icon"><Icon name="wrench" size={34} /></span>
            </div>
            <p className="auth-badge"><span aria-hidden="true" />উন্নয়নাধীন</p>
            <h2 id={titleId} ref={headingRef} tabIndex={-1}>এই সুবিধা এখনো তৈরি হচ্ছে</h2>
            <p className="auth-done-lead">{NOTICE[notice]} আমরা শিগগিরই এটি চালু করব।</p>
            <ul className="auth-done-facts">
              <li><Icon name="shieldLock" size={18} />আপনার দেওয়া তথ্য কোথাও পাঠানো বা সংরক্ষণ করা হয়নি।</li>
              <li><Icon name="chat" size={18} />এখনই অতিথি হিসেবে সব প্রশ্ন করা যায় — লগইন লাগে না।</li>
            </ul>
            <div className="auth-done-actions">
              <button className="auth-submit" onClick={close} type="button">অতিথি হিসেবে চালিয়ে যান</button>
              <button className="auth-secondary" onClick={backToForm} type="button">ফিরে যান</button>
            </div>
          </div>
        ) : (
          <>
            <div className="auth-intro">
              <h2 id={titleId}>{COPY[mode].title}</h2>
              <p>{mode === 'signin' ? 'আপনার অ্যাকাউন্টের ধরন বেছে নিন।' : 'কোন ধরনের অ্যাকাউন্ট খুলতে চান?'}</p>
            </div>

            <fieldset className="auth-roles" disabled={busy}>
              <legend className="visually-hidden">অ্যাকাউন্টের ধরন</legend>
              {ROLES.map((item) => (
                <label className="auth-role" key={item.id}>
                  <input
                    checked={role === item.id}
                    className="visually-hidden"
                    name="auth-role"
                    onChange={() => chooseRole(item.id)}
                    type="radio"
                    value={item.id}
                  />
                  <span className="auth-role-icon"><Icon name={item.icon} size={18} /></span>
                  <span className="auth-role-label">{item.label}</span>
                  <span aria-hidden="true" className="auth-role-check"><Icon name="check" size={12} /></span>
                </label>
              ))}
            </fieldset>
            <p className="auth-role-hint" aria-live="polite">{roleInfo.hint}</p>

            <form className="auth-form" noValidate onSubmit={submit}>
              <fieldset disabled={busy}>
                <legend className="visually-hidden">{`${roleInfo.label} — ${COPY[mode].title}`}</legend>
                <div className="auth-grid">
                  {fields.map((field) => (
                    <Field
                      error={touched[field] ? errors[field] : ''}
                      field={field}
                      inputRef={(node) => { inputRefs.current[field] = node }}
                      key={`${formKey}-${field}`}
                      mode={mode}
                      onBlur={() => blur(field)}
                      onChange={(value) => change(field, value)}
                      onForgot={() => showNotice('forgot')}
                      onTogglePassword={() => setShowPassword((current) => !current)}
                      role={role}
                      showPassword={showPassword}
                      value={values[field] ?? ''}
                    />
                  ))}
                </div>

                {role === 'officer' && mode === 'signup' && (
                  <p className="auth-note">
                    <Icon name="info" size={16} />
                    কর্মকর্তার অ্যাকাউন্ট দপ্তরের যাচাইয়ের পরে চালু হবে।
                  </p>
                )}

                <button className={`auth-submit ${busy ? 'is-busy' : ''}`} type="submit">
                  {busy ? <><span aria-hidden="true" className="auth-spinner" />{COPY[mode].busy}</> : <><Icon name="logIn" size={18} />{COPY[mode].submit}</>}
                </button>
              </fieldset>
            </form>

            <p className="auth-switch">
              {mode === 'signin' ? 'অ্যাকাউন্ট নেই?' : 'আগেই অ্যাকাউন্ট আছে?'}
              <button className="auth-link" disabled={busy} onClick={switchMode} type="button">
                {mode === 'signin' ? 'নতুন অ্যাকাউন্ট খুলুন' : 'সাইন ইন করুন'}
              </button>
            </p>

            <div className="auth-divider"><span>অথবা</span></div>

            <button className="auth-guest" disabled={busy} onClick={close} type="button">
              <span aria-hidden="true" className="auth-guest-avatar">অ</span>
              <span>
                <strong>অতিথি হিসেবে চালিয়ে যান</strong>
                <small>লগইন ছাড়াই প্রশ্ন করুন — কিছু সংরক্ষণ হয় না</small>
              </span>
              <Icon name="chevron" size={18} />
            </button>
          </>
        )}
        <p className="visually-hidden" role="status">{busy ? COPY[mode].busy : ''}</p>
      </div>
    </dialog>
  )
}

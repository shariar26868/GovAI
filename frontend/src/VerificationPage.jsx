import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'
import { createRegistration } from './services/api'
import './VerificationPage.css'

const translations = {
  bn: {
    account: 'অ্যাকাউন্ট যাচাই',
    backHome: 'GovAI-তে ফিরে যান',
    demo: 'সাময়িক রেজিস্ট্রেশন',
    demoDescription: 'শুধু মৌলিক তথ্য দিলে তা encrypted অবস্থায় ২৪ ঘণ্টার expiry policy-তে MongoDB-তে রাখা হবে; database cleanup-এ আরও সময় লাগতে পারে। ফোন যাচাই চালু না থাকায় এখনো account তৈরি বা যাচাই হবে না। NID, selfie বা payment নেওয়া হচ্ছে না।',
    steps: [
      ['ব্যক্তিগত তথ্য', 'নাম, জন্মতারিখ ও ঠিকানা'],
      ['জাতীয় পরিচয়পত্র', 'NID-এর দুই পাশ'],
      ['মুখ যাচাই', 'সেলফি যাচাই'],
      ['পেমেন্ট পদ্ধতি', 'প্রদানকারী নির্বাচন'],
      ['পর্যালোচনা', 'তথ্য নিশ্চিত করুন'],
    ],
    stepCount: 'ধাপ',
    of: 'এর মধ্যে',
    sectionTitle: 'আপনার সম্পর্কে বলুন',
    sectionSubtitle: 'রেজিস্ট্রেশন শুরু করতে প্রয়োজনীয় তথ্য দিন। যাচাই চালু না হওয়া পর্যন্ত account সক্রিয় হবে না।',
    nameEn: 'পুরো নাম (ইংরেজি)',
    nameBn: 'পুরো নাম (বাংলা)',
    birthDate: 'জন্মতারিখ',
    gender: 'লিঙ্গ',
    genders: ['নির্বাচন করুন', 'নারী', 'পুরুষ', 'অন্যান্য'],
    division: 'বিভাগ',
    district: 'জেলা',
    area: 'এলাকা / থানা',
    mobile: 'মোবাইল নম্বর',
    mobileHint: 'SMS OTP প্রদানকারী এখনো যুক্ত হয়নি',
    email: 'ইমেইল (ঐচ্ছিক)',
    consent: 'রেজিস্ট্রেশন অনুরোধ ও ফোন যাচাইয়ের জন্য আমার নাম, জন্মতারিখ, ঠিকানা, মোবাইল এবং ঐচ্ছিক ইমেইল encrypted অবস্থায় ২৪ ঘণ্টার expiry policy-তে রাখা হবে, এতে আমি সম্মতি দিচ্ছি। MongoDB cleanup-এ আরও সময় লাগতে পারে। ফোন যাচাই না হওয়া পর্যন্ত account তৈরি হবে না।',
    submitError: 'রেজিস্ট্রেশন জমা হয়নি। Core API চালু আছে কি না যাচাই করে আবার চেষ্টা করুন।',
    submitting: 'তথ্য নিরাপদে জমা হচ্ছে…',
    registrationSaved: 'রেজিস্ট্রেশন অনুরোধ encrypted অবস্থায় সংরক্ষিত হয়েছে। ফোন যাচাই ও account activation এখনো চালু নয়।',
    reference: 'রেজিস্ট্রেশন রেফারেন্স',
    requestNotSubmitted: 'আপনার তথ্য server-এ জমা হয়নি।',
    continue: 'সংরক্ষণ করে এগিয়ে যান',
    back: 'পেছনে',
    next: 'এগিয়ে যান',
    demoBadge: 'নমুনা স্ক্রিন',
    nidTitle: 'জাতীয় পরিচয়পত্র',
    nidSubtitle: 'বাস্তব NID যাচাইয়ের জন্য অনুমোদিত সেবা যুক্ত করতে হবে।',
    front: 'NID-এর সামনের পাশ',
    backSide: 'NID-এর পেছনের পাশ',
    unavailableUpload: 'ডেমোতে নথি আপলোড বন্ধ',
    noFiles: 'কোনো ফাইল বাছাই বা আপলোড করা হবে না।',
    faceTitle: 'মুখ যাচাই',
    faceSubtitle: 'জীবন্ত সেলফি যাচাই করতে অনুমোদিত পরিচয় যাচাই সেবা ও স্পষ্ট সম্মতি প্রয়োজন।',
    cameraUnavailable: 'ক্যামেরা চালু নয়',
    cameraNote: 'এই ডেমো ক্যামেরা খোলে না এবং কোনো ছবি তোলে না।',
    paymentTitle: 'পেমেন্ট পদ্ধতি',
    paymentSubtitle: 'এখানে কোনো ফি নেওয়া হচ্ছে না। পেমেন্ট কেবল কোনো সেবার অনুমোদিত নিয়ম থাকলে প্রযোজ্য।',
    paymentNotConnected: 'পেমেন্ট প্রদানকারী যুক্ত নয়',
    methods: ['বিকাশ', 'নগদ', 'কার্ড'],
    reviewTitle: 'তথ্য পর্যালোচনা করুন',
    reviewSubtitle: 'আপনার মৌলিক তথ্য সাময়িকভাবে সংরক্ষিত। পরিচয় যাচাই বা account activation এখনো হয়নি।',
    contact: 'যোগাযোগ',
    location: 'ঠিকানা',
    identityStatus: 'NID ও মুখ যাচাই',
    identityPending: 'সেবা যুক্ত না হওয়া পর্যন্ত বন্ধ',
    paymentStatus: 'পেমেন্ট',
    paymentNone: 'কোনো পেমেন্ট নেওয়া হয়নি',
    finish: 'ডেমো শেষ করুন',
    successTitle: 'রেজিস্ট্রেশন অনুরোধ গ্রহণ করা হয়েছে',
    successText: 'ফোন নম্বর যাচাইয়ের অপেক্ষায় আছে। ফোন যাচাই চালু না থাকায় পরিচয় যাচাই বা account activation হয়নি।',
    goHome: 'GovAI হোমে ফিরুন',
    notProvided: 'দেওয়া হয়নি',
    select: 'নির্বাচন করুন',
    divisions: ['ঢাকা', 'চট্টগ্রাম', 'রাজশাহী', 'খুলনা', 'বরিশাল', 'সিলেট', 'রংপুর', 'ময়মনসিংহ'],
    progress: 'অ্যাকাউন্ট যাচাই',
  },
  en: {
    account: 'Account verification',
    backHome: 'Back to GovAI',
    demo: 'Temporary registration',
    demoDescription: 'Submitted basic details are encrypted and stored in MongoDB under a 24-hour expiry policy; database cleanup may take longer. Phone verification is not enabled, so no account is created or verified yet. No NID, selfie, or payment is collected.',
    steps: [
      ['Basic information', 'Name, birth date, address'],
      ['National ID', 'NID front and back'],
      ['Face check', 'Selfie verification'],
      ['Payment method', 'Choose a provider'],
      ['Review', 'Confirm your information'],
    ],
    stepCount: 'Step',
    of: 'of',
    sectionTitle: 'Tell us about yourself',
    sectionSubtitle: 'Enter the required details to start registration. Your account will not be activated until verification is available.',
    nameEn: 'Full name (English)',
    nameBn: 'Full name (Bangla)',
    birthDate: 'Date of birth',
    gender: 'Gender',
    genders: ['Select gender', 'Female', 'Male', 'Other'],
    division: 'Division',
    district: 'District',
    area: 'Area / thana',
    mobile: 'Mobile number',
    mobileHint: 'No SMS OTP provider is connected yet',
    email: 'Email (optional)',
    consent: 'I consent to my name, date of birth, address, mobile number, and optional email being encrypted under a 24-hour expiry policy to start registration and verify my phone. MongoDB cleanup may take longer. No account will be created until phone verification.',
    submitError: 'Registration was not submitted. Check that the Core API is running and try again.',
    submitting: 'Submitting securely…',
    registrationSaved: 'Your registration request was stored in encrypted form. Phone verification and account activation are not available yet.',
    reference: 'Registration reference',
    requestNotSubmitted: 'Your information was not submitted to the server.',
    continue: 'Save and continue',
    back: 'Back',
    next: 'Continue',
    demoBadge: 'Preview',
    nidTitle: 'National identity document',
    nidSubtitle: 'Real NID verification requires an approved verification provider.',
    front: 'Front of NID',
    backSide: 'Back of NID',
    unavailableUpload: 'Document uploads are disabled in this demo',
    noFiles: 'No file will be selected or uploaded.',
    faceTitle: 'Face verification',
    faceSubtitle: 'Live selfie verification requires an approved identity provider and your explicit consent.',
    cameraUnavailable: 'Camera is not available',
    cameraNote: 'This demo will not open your camera or capture any images.',
    paymentTitle: 'Payment method',
    paymentSubtitle: 'No fee is charged here. Payment is only required when authorized by the service provider.',
    paymentNotConnected: 'Payment providers are not connected',
    methods: ['bKash', 'Nagad', 'Card'],
    reviewTitle: 'Review your information',
    reviewSubtitle: 'Your basic details are temporarily stored. Identity verification and account activation are not available yet.',
    contact: 'Contact',
    location: 'Address',
    identityStatus: 'NID and face check',
    identityPending: 'Unavailable until a provider is integrated',
    paymentStatus: 'Payment',
    paymentNone: 'No payment collected',
    finish: 'Finish demo',
    successTitle: 'Registration request received',
    successText: 'Your request is pending phone verification. Since phone verification is not enabled, your identity was not verified and no account was activated.',
    goHome: 'Return to GovAI home',
    notProvided: 'Not provided',
    select: 'Select',
    divisions: ['Dhaka', 'Chattogram', 'Rajshahi', 'Khulna', 'Barishal', 'Sylhet', 'Rangpur', 'Mymensingh'],
    progress: 'Account verification',
  },
}

const geography = {
  bn: {
    districts: {
      ঢাকা: ['ঢাকা', 'গাজীপুর', 'নারায়ণগঞ্জ'],
      চট্টগ্রাম: ['চট্টগ্রাম', 'কক্সবাজার', 'কুমিল্লা'],
      রাজশাহী: ['রাজশাহী', 'বগুড়া', 'পাবনা'],
      খুলনা: ['খুলনা', 'যশোর', 'কুষ্টিয়া'],
      বরিশাল: ['বরিশাল', 'পটুয়াখালী', 'ভোলা'],
      সিলেট: ['সিলেট', 'মৌলভীবাজার', 'হবিগঞ্জ'],
      রংপুর: ['রংপুর', 'দিনাজপুর', 'কুড়িগ্রাম'],
      ময়মনসিংহ: ['ময়মনসিংহ', 'জামালপুর', 'নেত্রকোনা'],
    },
  },
  en: {
    districts: {
      Dhaka: ['Dhaka', 'Gazipur', 'Narayanganj'],
      Chattogram: ['Chattogram', "Cox's Bazar", 'Cumilla'],
      Rajshahi: ['Rajshahi', 'Bogura', 'Pabna'],
      Khulna: ['Khulna', 'Jashore', 'Kushtia'],
      Barishal: ['Barishal', 'Patuakhali', 'Bhola'],
      Sylhet: ['Sylhet', 'Moulvibazar', 'Habiganj'],
      Rangpur: ['Rangpur', 'Dinajpur', 'Kurigram'],
      Mymensingh: ['Mymensingh', 'Jamalpur', 'Netrokona'],
    },
  },
}

const exampleAreas = {
  bn: {
    ঢাকা: ['মিরপুর', 'ধানমন্ডি', 'উত্তরা'],
    গাজীপুর: ['গাজীপুর সদর', 'টঙ্গী', 'কালিয়াকৈর'],
    নারায়ণগঞ্জ: ['নারায়ণগঞ্জ সদর', 'ফতুল্লা', 'সিদ্ধিরগঞ্জ'],
    Dhaka: ['Mirpur', 'Dhanmondi', 'Uttara'],
    Gazipur: ['Gazipur Sadar', 'Tongi', 'Kaliakair'],
    Narayanganj: ['Narayanganj Sadar', 'Fatullah', 'Siddhirganj'],
  },
  en: {
    Dhaka: ['Mirpur', 'Dhanmondi', 'Uttara'],
    Gazipur: ['Gazipur Sadar', 'Tongi', 'Kaliakair'],
    Narayanganj: ['Narayanganj Sadar', 'Fatullah', 'Siddhirganj'],
  },
}

const localizedGenders = {
  bn: { female: 'নারী', male: 'পুরুষ', other: 'অন্যান্য' },
  en: { female: 'Female', male: 'Male', other: 'Other' },
}

function getAreas(selectedLanguage, district) {
  const knownAreas = exampleAreas[selectedLanguage][district]
  if (knownAreas) return knownAreas
  const suffix = selectedLanguage === 'en' ? 'Sadar' : 'সদর'
  const north = selectedLanguage === 'en' ? 'North' : 'উত্তর'
  const south = selectedLanguage === 'en' ? 'South' : 'দক্ষিণ'
  return district ? [`${district} ${suffix}`, `${district} ${north}`, `${district} ${south}`] : []
}

const emptyForm = {
  nameEn: '',
  nameBn: '',
  dateOfBirth: '',
  gender: '',
  division: '',
  district: '',
  area: '',
  mobile: '',
  email: '',
}

function VerificationPage() {
  const [language, setLanguage] = useState('bn')
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(emptyForm)
  const [completed, setCompleted] = useState(false)
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const [privacyConsent, setPrivacyConsent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [registration, setRegistration] = useState(null)
  const copy = translations[language]
  const isEnglish = language === 'en'

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'division' ? { district: '', area: '' } : {}),
      ...(name === 'district' ? { area: '' } : {}),
    }))
  }

  function changeLanguage(nextLanguage) {
    if (nextLanguage === language) return

    const previousCopy = translations[language]
    const nextCopy = translations[nextLanguage]
    const nextDivision = nextCopy.divisions[previousCopy.divisions.indexOf(form.division)] ?? ''
    const previousDistricts = geography[language].districts[form.division] ?? []
    const nextDistricts = geography[nextLanguage].districts[nextDivision] ?? []
    const nextDistrict = nextDistricts[previousDistricts.indexOf(form.district)] ?? ''
    const previousAreas = getAreas(language, form.district)
    const nextAreas = getAreas(nextLanguage, nextDistrict)
    const nextArea = nextAreas[previousAreas.indexOf(form.area)] ?? ''

    setForm((current) => ({
      ...current,
      division: nextDivision,
      district: nextDistrict,
      area: nextArea,
    }))
    setLanguage(nextLanguage)
  }

  async function handleContinue(event) {
    event.preventDefault()
    setSubmitError('')
    if (step < copy.steps.length - 1) {
      if (step === 0 && !registration) {
        if (!privacyConsent || submitting) return
        setSubmitting(true)
        try {
          const result = await createRegistration({
            full_name_english: form.nameEn,
            full_name_bangla: form.nameBn,
            date_of_birth: form.dateOfBirth,
            gender: form.gender,
            division: form.division,
            district: form.district,
            area: form.area,
            mobile: form.mobile,
            email: form.email || null,
            privacy_consent: true,
          }, language)
          setRegistration(result)
        } catch (error) {
          setSubmitError(error.message)
          return
        } finally {
          setSubmitting(false)
        }
      }
      setStep((current) => current + 1)
      return
    }
    setCompleted(true)
  }

  function valueOrFallback(value) {
    return value || copy.notProvided
  }

  return (
    <div className={`verification-page ${isEnglish ? 'verification-en' : ''}`}>
      <header className="verification-header">
        <Link aria-label="GovAI home" className="verification-brand" to="/">
          <span className="verification-logo"><Icon name="landmark" size={20} /></span>
          <span className="verification-wordmark">GovAI</span>
        </Link>
        <span className="verification-title">{copy.account}</span>
        <div className="verification-header-actions">
          {!completed && <span className="step-count">{copy.stepCount} {step + 1} {copy.of} {copy.steps.length}</span>}
          <div aria-label={isEnglish ? 'Select language' : 'ভাষা নির্বাচন করুন'} className="language-toggle" role="group">
            <button aria-pressed={isEnglish} onClick={() => changeLanguage('en')} type="button">English</button>
            <button aria-pressed={!isEnglish} onClick={() => changeLanguage('bn')} type="button">বাংলা</button>
          </div>
        </div>
      </header>

      <main className="verification-main">
        <div className="verification-demo-notice" role="note">
          <span className="demo-notice-icon"><Icon name="shield" size={18} /></span>
          <div><strong>{copy.demo}</strong><p>{copy.demoDescription}</p>{registration && <p className="registration-reference">{copy.reference}: <code>{registration.registration_id}</code></p>}</div>
        </div>

        <div className="verification-layout">
          <aside aria-label={copy.progress} className="verification-stepper">
            <div className="stepper-heading">{copy.steps[step][0]}</div>
            <ol>
              {copy.steps.map(([title, description], index) => {
                const state = index < step ? 'complete' : index === step ? 'current' : 'upcoming'
                return (
                  <li className={`stepper-item ${state}`} key={title}>
                    <button
                      aria-current={index === step ? 'step' : undefined}
                      disabled={index > step || completed}
                      onClick={() => setStep(index)}
                      type="button"
                    >
                      <span className="step-indicator">{index < step ? <Icon name="check" size={15} /> : index + 1}</span>
                      <span className="step-copy"><strong>{title}</strong><small>{description}</small></span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </aside>

          <section aria-labelledby="verification-form-title" className="verification-card">
            {completed ? (
              <div aria-live="polite" className="verification-success">
                <span className="success-icon"><Icon name="check" size={27} /></span>
                <h1 id="verification-form-title">{copy.successTitle}</h1>
                <p>{copy.successText}</p>
                <Link className="primary-button" to="/">{copy.goHome}</Link>
              </div>
            ) : (
              <form className="verification-form" onSubmit={handleContinue}>
                <div className="verification-card-heading">
                  <div>
                    <h1 id="verification-form-title">
                      {step === 0 && copy.sectionTitle}
                      {step === 1 && copy.nidTitle}
                      {step === 2 && copy.faceTitle}
                      {step === 3 && copy.paymentTitle}
                      {step === 4 && copy.reviewTitle}
                    </h1>
                    <p>
                      {step === 0 && copy.sectionSubtitle}
                      {step === 1 && copy.nidSubtitle}
                      {step === 2 && copy.faceSubtitle}
                      {step === 3 && copy.paymentSubtitle}
                      {step === 4 && copy.reviewSubtitle}
                    </p>
                  </div>
                  <span className="preview-badge"><Icon name="check" size={14} />{copy.demoBadge}</span>
                </div>

                <div className="verification-card-body">
                  {step === 0 && (
                    <div className="form-grid">
                      <label className="form-field">
                        <span>{copy.nameEn} <i>*</i></span>
                        <input autoComplete="off" maxLength={100} name="nameEn" onChange={updateField} placeholder={isEnglish ? 'Enter full name' : 'ইংরেজিতে পূর্ণ নাম'} required value={form.nameEn} />
                      </label>
                      <label className="form-field">
                        <span>{copy.nameBn} <i>*</i></span>
                        <input autoComplete="off" maxLength={100} name="nameBn" onChange={updateField} placeholder={isEnglish ? 'Enter full name in Bangla' : 'বাংলায় পূর্ণ নাম'} required value={form.nameBn} />
                      </label>
                      <label className="form-field">
                        <span>{copy.birthDate} <i>*</i></span>
                        <input autoComplete="off" max={today} name="dateOfBirth" onChange={updateField} required type="date" value={form.dateOfBirth} />
                      </label>
                      <fieldset className="form-field gender-field">
                        <legend>{copy.gender} <i>*</i></legend>
                        <div className="gender-options">
                          {copy.genders.slice(1).map((gender, index) => {
                            const value = ['female', 'male', 'other'][index]
                            return (
                              <label className={form.gender === value ? 'selected' : ''} key={value}>
                                <input checked={form.gender === value} name="gender" onChange={updateField} required type="radio" value={value} />
                                {gender}
                              </label>
                            )
                          })}
                        </div>
                      </fieldset>
                      <label className="form-field">
                        <span>{copy.division} <i>*</i></span>
                        <select name="division" onChange={updateField} required value={form.division}>
                          <option value="">{copy.select}</option>
                          {copy.divisions.map((division) => <option key={division} value={division}>{division}</option>)}
                        </select>
                      </label>
                      <label className="form-field">
                        <span>{copy.district} <i>*</i></span>
                        <select disabled={!form.division} name="district" onChange={updateField} required value={form.district}>
                          <option value="">{copy.select}</option>
                          {(geography[language].districts[form.division] ?? []).map((district) => <option key={district} value={district}>{district}</option>)}
                        </select>
                      </label>
                      <label className="form-field">
                        <span>{copy.area} <i>*</i></span>
                        <select disabled={!form.district} name="area" onChange={updateField} required value={form.area}>
                          <option value="">{copy.select}</option>
                          {getAreas(language, form.district).map((area) => <option key={area} value={area}>{area}</option>)}
                        </select>
                      </label>
                      <label className="form-field">
                        <span>{copy.mobile} <i>*</i></span>
                        <span className="phone-input">
                          <span className="country-code">🇧🇩 +880</span>
                          <input autoComplete="off" inputMode="numeric" maxLength={11} name="mobile" onChange={updateField} pattern="[0-9]{11}" placeholder="01XXXXXXXXX" required value={form.mobile} />
                        </span>
                        <small className="field-note"><Icon name="check" size={13} />{copy.mobileHint}</small>
                      </label>
                      <label className="form-field">
                        <span>{copy.email}</span>
                        <input autoComplete="off" maxLength={254} name="email" onChange={updateField} placeholder="name@example.com" type="email" value={form.email} />
                      </label>
                      <label className="consent-field">
                        <input checked={privacyConsent} onChange={(event) => setPrivacyConsent(event.target.checked)} required type="checkbox" />
                        <span>{copy.consent}</span>
                      </label>
                      {submitError && <p className="registration-error" role="alert">{submitError} {copy.requestNotSubmitted}</p>}
                    </div>
                  )}

                  {step === 1 && (
                    <div className="provider-placeholder">
                      <span className="placeholder-icon"><Icon name="shield" size={26} /></span>
                      <div className="placeholder-uploads">
                        {[copy.front, copy.backSide].map((side) => (
                          <div aria-disabled="true" className="upload-placeholder" key={side}>
                            <span className="upload-symbol">+</span>
                            <strong>{side}</strong>
                            <small>{copy.unavailableUpload}</small>
                          </div>
                        ))}
                      </div>
                      <p className="provider-note">{copy.noFiles}</p>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="provider-placeholder face-placeholder">
                      <div aria-hidden="true" className="face-illustration"><span className="face-hair" /><span className="face-head"><i /><i /></span><span className="face-shoulders" /></div>
                      <span className="placeholder-title">{copy.cameraUnavailable}</span>
                      <p className="provider-note">{copy.cameraNote}</p>
                      <div className="provider-requirement"><Icon name="shield" size={16} />{copy.faceSubtitle}</div>
                    </div>
                  )}

                  {step === 3 && (
                    <div className="provider-placeholder">
                      <div className="payment-options">
                        {copy.methods.map((method, index) => (
                          <div aria-disabled="true" className={`payment-option payment-${index}`} key={method}>
                            <span>{method}</span>
                            <small>{copy.paymentNotConnected}</small>
                          </div>
                        ))}
                      </div>
                      <p className="provider-note">{copy.paymentSubtitle}</p>
                    </div>
                  )}

                  {step === 4 && registration && <div className="registration-saved" role="status"><Icon name="check" size={16} />{copy.registrationSaved}</div>}
                  {step === 4 && (
                    <div className="review-grid">
                      <div className="review-item"><span>{copy.nameEn}</span><strong>{valueOrFallback(form.nameEn)}</strong></div>
                      <div className="review-item"><span>{copy.nameBn}</span><strong>{valueOrFallback(form.nameBn)}</strong></div>
                      <div className="review-item"><span>{copy.birthDate}</span><strong>{valueOrFallback(form.dateOfBirth)}</strong></div>
                      <div className="review-item"><span>{copy.gender}</span><strong>{valueOrFallback(form.gender ? localizedGenders[language][form.gender] : '')}</strong></div>
                      <div className="review-item"><span>{copy.location}</span><strong>{valueOrFallback([form.area, form.district, form.division].filter(Boolean).join(', '))}</strong></div>
                      <div className="review-item"><span>{copy.contact}</span><strong>{valueOrFallback(form.mobile)}{form.email ? ` · ${form.email}` : ''}</strong></div>
                      <div className="review-item review-status"><span>{copy.identityStatus}</span><strong>{copy.identityPending}</strong></div>
                      <div className="review-item review-status"><span>{copy.paymentStatus}</span><strong>{copy.paymentNone}</strong></div>
                    </div>
                  )}
                </div>

                <div className="verification-card-footer">
                  {step === 0 ? <Link className="text-button" to="/">{copy.backHome}</Link> : <button className="text-button" onClick={() => setStep((current) => current - 1)} type="button">{copy.back}</button>}
                  <button className="primary-button" disabled={submitting || (step === 0 && !privacyConsent)} type="submit">{submitting ? copy.submitting : step === 0 ? copy.continue : step === 4 ? copy.finish : copy.next}<Icon name="chevron" size={16} /></button>
                </div>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}

export default VerificationPage

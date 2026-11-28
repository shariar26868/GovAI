const BENGALI_DIGITS = '০১২৩৪৫৬৭৮৯'

export const BANGLA_MONTHS = ['বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন', 'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র']
export const SEASONS = ['গ্রীষ্ম', 'বর্ষা', 'শরৎ', 'হেমন্ত', 'শীত', 'বসন্ত']

export function bnDigits(value) {
  return String(value).replace(/\d/g, (digit) => BENGALI_DIGITS[digit])
}

// Calendar date as seen in Dhaka, regardless of the visitor's own time zone.
export function dhakaDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka', year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(date)
  const get = (type) => Number(parts.find((part) => part.type === type).value)
  return { year: get('year'), month: get('month'), day: get('day') }
}

export function formatBnDate(date = new Date(), { weekday = true } = {}) {
  return new Intl.DateTimeFormat('bn-BD', {
    timeZone: 'Asia/Dhaka',
    ...(weekday ? { weekday: 'long' } : {}),
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

/*
 * Bangladesh's revised Bangla calendar (2019): 1 Boishakh is 14 April; Boishakh–Ashwin
 * have 31 days, Kartik–Magh and Chaitra 30, Falgun 29 (30 when the Gregorian year it
 * falls in is a leap year). Bangla year = Gregorian year − 593 from 14 April onwards.
 */
export function banglaDate({ year, month, day }) {
  const today = Date.UTC(year, month - 1, day)
  const startYear = today >= Date.UTC(year, 3, 14) ? year : year - 1
  const falgunYear = startYear + 1
  const leap = (falgunYear % 4 === 0 && falgunYear % 100 !== 0) || falgunYear % 400 === 0
  const lengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, leap ? 30 : 29, 30]
  let offset = Math.round((today - Date.UTC(startYear, 3, 14)) / 86_400_000)
  let monthIndex = 0
  while (offset >= lengths[monthIndex]) {
    offset -= lengths[monthIndex]
    monthIndex += 1
  }
  return {
    day: offset + 1,
    monthIndex,
    monthName: BANGLA_MONTHS[monthIndex],
    year: startYear - 593,
    seasonIndex: Math.floor(monthIndex / 2),
  }
}

export function formatBanglaDate(date = new Date()) {
  const bangla = banglaDate(dhakaDateParts(date))
  return `${bnDigits(bangla.day)} ${bangla.monthName} ${bnDigits(bangla.year)} বঙ্গাব্দ`
}

// Service categories as named by the Core API's catalogue (core-backend/app/service_catalog.py).
// `name` must match the backend's `category` string exactly: it is sent as the `category`
// filter. Categories that only exist in MongoDB still show up in search results, with the
// fallback icon. Order is roughly how often citizens need each one. Names are normalized
// to the catalogue's spelling of য় (see lib/bnText.js).
import { normalizeBengali } from '../lib/bnText'

export const serviceCategories = [
  { name: 'পরিচয় ও নাগরিকত্ব', icon: 'idcard', hint: 'জাতীয় পরিচয়পত্র' },
  { name: 'জন্ম ও মৃত্যু নিবন্ধন', icon: 'document', hint: 'জন্ম ও মৃত্যু সনদ' },
  { name: 'পরিচয় ও ভ্রমণ', icon: 'globe', hint: 'ই-পাসপোর্ট' },
  { name: 'ভূমি সেবা', icon: 'home', hint: 'নামজারি, ভূমি কর, খতিয়ান' },
  { name: 'যানবাহন ও লাইসেন্স', icon: 'car', hint: 'ড্রাইভিং লাইসেন্স, নিবন্ধন' },
  { name: 'কর ও রাজস্ব', icon: 'receipt', hint: 'ই-রিটার্ন, ই-টিআইএন' },
  { name: 'পুলিশ ও নিরাপত্তা', icon: 'shield', hint: 'পুলিশ ক্লিয়ারেন্স, জিডি' },
  { name: 'সামাজিক সুরক্ষা', icon: 'heart', hint: 'সর্বজনীন পেনশন' },
  { name: 'শিক্ষা', icon: 'book', hint: 'পরীক্ষার ফলাফল' },
  { name: 'চাকরি ও নিয়োগ', icon: 'briefcase', hint: 'সরকারি নিয়োগ বিজ্ঞপ্তি' },
  { name: 'যাতায়াত', icon: 'train', hint: 'রেলের টিকিট' },
  { name: 'ব্যবসা ও ক্রয়', icon: 'briefcase', hint: 'ই-জিপি দরপত্র' },
  { name: 'অভিযোগ ও সহায়তা', icon: 'chat', hint: 'অভিযোগ প্রতিকার' },
  { name: 'সাধারণ নাগরিক সেবা', icon: 'landmark', hint: 'জাতীয় তথ্য বাতায়ন, মাইগভ' },
].map((category) => ({ ...category, name: normalizeBengali(category.name) }))

const ICON_BY_CATEGORY = Object.fromEntries(serviceCategories.map((category) => [category.name, category.icon]))

export function categoryIcon(category) {
  return ICON_BY_CATEGORY[normalizeBengali(category ?? '')] ?? 'landmark'
}

// Example searches under the search box (six fit on one line at desktop width). Each one
// matches at least one catalogue service.
export const exampleSearches = [
  'পাসপোর্ট', 'জন্ম নিবন্ধন', 'জাতীয় পরিচয়পত্র', 'নামজারি',
  'ড্রাইভিং লাইসেন্স', 'আয়কর',
]

// Topic shortcuts (the old Explore page's topic cards). Each topic is a group of catalogue
// categories, fetched together, so a topic always lists complete, relevant services.
// `note` is shown with the results when the catalogue doesn't cover part of the topic.
// A topic with `to` is a plain link instead.
export const serviceTopics = [
  {
    id: 'citizen',
    icon: 'landmark',
    title: 'সরকারি সেবা',
    text: 'পরিচয়পত্র, জন্ম-মৃত্যু নিবন্ধন ও পাসপোর্ট',
    categories: ['পরিচয় ও নাগরিকত্ব', 'জন্ম ও মৃত্যু নিবন্ধন', 'পরিচয় ও ভ্রমণ'],
  },
  {
    id: 'apply',
    icon: 'document',
    title: 'আবেদন ও প্রক্রিয়া',
    text: 'ভূমি, লাইসেন্স, কর ও অনলাইন আবেদন',
    categories: ['ভূমি সেবা', 'যানবাহন ও লাইসেন্স', 'কর ও রাজস্ব', 'পুলিশ ও নিরাপত্তা', 'যাতায়াত'],
  },
  {
    id: 'opportunity',
    icon: 'briefcase',
    title: 'সুযোগ ও বৃত্তি',
    text: 'চাকরি, শিক্ষা, পেনশন ও দরপত্র',
    categories: ['চাকরি ও নিয়োগ', 'শিক্ষা', 'সামাজিক সুরক্ষা', 'ব্যবসা ও ক্রয়'],
    note: 'বৃত্তির আলাদা কোনো সেবা এই তালিকায় এখনো নেই — বৃত্তি নিয়ে জানতে সরাসরি প্রশ্ন করুন।',
    ask: 'শিক্ষাবৃত্তির জন্য কোথায় আবেদন করব?',
  },
  {
    id: 'info',
    icon: 'info',
    title: 'তথ্য ও নিয়ম',
    text: 'জাতীয় তথ্য বাতায়ন, মাইগভ ও অভিযোগ',
    categories: ['সাধারণ নাগরিক সেবা', 'অভিযোগ ও সহায়তা'],
    note: 'নীতিমালা, আইন ও সরকারি বিজ্ঞপ্তি জাতীয় তথ্য বাতায়নে মন্ত্রণালয়ভিত্তিক সাজানো আছে।',
  },
  {
    id: 'bangladesh',
    icon: 'globe',
    title: 'বাংলাদেশ পরিচিতি',
    text: 'দর্শনীয় স্থান, মানচিত্র ও ভ্রমণ গাইড',
    to: '/explore/bangladesh',
  },
].map((topic) => ({ ...topic, categories: topic.categories?.map(normalizeBengali) }))

// Landing-page content as data, so a deployment can swap it without touching JSX
// (docs/WHITE-LABEL-TEMPLATE-PLAN.md §4 Phase 2). Everything here is Bangladesh-specific
// or GovAI-specific copy.

export const exampleQuestions = [
  { question: 'জাতীয় পরিচয়পত্রে নামের বানান কীভাবে সংশোধন করব?', topic: 'জাতীয় পরিচয়পত্র' },
  { question: 'আমার সন্তানের জন্ম নিবন্ধন করতে কী কী লাগবে?', topic: 'জন্ম নিবন্ধন' },
  { question: 'শিশুর জন্য ই-পাসপোর্ট কীভাবে করব?', topic: 'ই-পাসপোর্ট' },
  { question: 'জমির নামজারি অনলাইনে কীভাবে করব?', topic: 'ভূমি সেবা' },
  { question: 'ড্রাইভিং লাইসেন্স নবায়ন করতে কী লাগে?', topic: 'ড্রাইভিং লাইসেন্স' },
  { question: 'বয়স্ক ভাতার জন্য কোথায় আবেদন করব?', topic: 'সামাজিক সুরক্ষা' },
  { question: 'ধানের রোগ হলে কৃষি অফিসে কীভাবে যোগাযোগ করব?', topic: 'কৃষি' },
  { question: 'সরকারি চাকরির সার্কুলার কোথায় পাব?', topic: 'চাকরি ও নিয়োগ' },
]

export const quickTopics = [
  'জাতীয় পরিচয়পত্র', 'জন্ম নিবন্ধন', 'ই-পাসপোর্ট', 'ভূমি সেবা',
  'ড্রাইভিং লাইসেন্স', 'শিক্ষাবৃত্তি', 'বয়স্ক ভাতা', 'কৃষি পরামর্শ',
]

// Administrative counts as published on bangladesh.gov.bd (checked 2026-11-28).
export const adminStats = {
  source: 'বাংলাদেশ জাতীয় তথ্য বাতায়ন (নভেম্বর ২০২৬)',
  items: [
    { value: 57, label: 'মন্ত্রণালয় ও বিভাগ' },
    { value: 72, label: 'অধিদপ্তর' },
    { value: 8, label: 'বিভাগ' },
    { value: 64, label: 'জেলা' },
    { value: 502, label: 'উপজেলা' },
    { value: 4568, label: 'ইউনিয়ন' },
  ],
}

// Hotlines as listed on bangladesh.gov.bd's emergency-numbers panel (checked 2026-11-28).
export const hotlines = [
  { number: '999', label: 'জাতীয় জরুরি সেবা', icon: 'phone', urgent: true },
  { number: '333', label: 'সরকারি তথ্য ও সেবা', icon: 'info' },
  { number: '109', label: 'নারী ও শিশু নির্যাতন প্রতিরোধ', icon: 'shield' },
  { number: '102', label: 'ফায়ার সার্ভিস হটলাইন', icon: 'flame' },
]

// Honest claims only: chat is held in the browser tab (React state in App.jsx) and the Core API
// does not store conversations; source chips appear when a source is found.
export const trustPoints = [
  {
    icon: 'lock',
    tone: 'green',
    title: 'আপনার তথ্য, আপনার কাছেই।',
    text: 'সাধারণ প্রশ্নের জন্য নাম, এনআইডি নম্বর বা পাসওয়ার্ড লাগে না। GovAI কথোপকথন ডেটাবেসে রাখে না — পাতা বন্ধ করলেই মুছে যায়।',
  },
  {
    icon: 'shield',
    tone: 'sand',
    title: 'উত্তরের সঙ্গে সূত্র।',
    text: 'যেখানে পাওয়া যায়, উত্তরের সঙ্গে সংশ্লিষ্ট সরকারি পোর্টালের লিংক থাকে, যাতে গুরুত্বপূর্ণ তথ্য নিজে মিলিয়ে নিতে পারেন।',
  },
  {
    icon: 'device',
    tone: 'mint',
    title: 'কোনো অ্যাপ নামাতে হবে না।',
    text: 'মোবাইল, ট্যাবলেট বা কম্পিউটারের ব্রাউজারেই চলে — বাংলায় প্রশ্ন করুন, সহজ বাংলায় উত্তর পান।',
  },
]

// Planned features. The landing shows them as roadmap cards; the chat sidebar lists them
// as its "শিগগিরই আসছে" group (ChatPage.jsx), using `short` and `icon`.
export const roadmap = [
  { title: 'আবেদন ও অগ্রগতি ট্র্যাকিং', short: 'আবেদন ও অগ্রগতি', icon: 'document', text: 'এক জায়গা থেকে আবেদন করে দেখুন কোন ধাপে আছে।' },
  { title: 'ডিজিটাল নথি সংরক্ষণ', short: 'নথি সংরক্ষণ', icon: 'idcard', text: 'সনদ ও প্রয়োজনীয় কাগজপত্র নিরাপদে গুছিয়ে রাখুন।' },
  { title: 'বিজ্ঞপ্তি ও সময়সীমার স্মরণ', short: 'বিজ্ঞপ্তি ও স্মরণ', icon: 'bell', text: 'আবেদনের শেষ তারিখ ও নতুন সরকারি বিজ্ঞপ্তি জানুন।' },
  { title: 'কাছের ডিজিটাল সেন্টার', short: 'কাছের ডিজিটাল সেন্টার', icon: 'home', text: 'সরাসরি সহায়তার জন্য নিকটস্থ ইউনিয়ন ডিজিটাল সেন্টার খুঁজুন।' },
]

// National heritage. Plain, factual captions only.
export const heritage = [
  {
    art: 'minar',
    title: 'কেন্দ্রীয় শহীদ মিনার',
    place: 'ঢাকা',
    text: '১৯৫২ সালের ভাষা আন্দোলনের শহীদদের স্মরণে। একুশে ফেব্রুয়ারি এখন আন্তর্জাতিক মাতৃভাষা দিবস।',
  },
  {
    art: 'soudho',
    title: 'জাতীয় স্মৃতিসৌধ',
    place: 'সাভার, ঢাকা',
    text: '১৯৭১ সালের মহান মুক্তিযুদ্ধের শহীদদের স্মরণে নির্মিত।',
    link: '/explore/bangladesh',
  },
  {
    art: 'shapla',
    title: 'শাপলা',
    place: 'জাতীয় ফুল',
    text: 'বর্ষা আর শরতে গ্রামবাংলার বিল-ঝিল ভরে ফোটে সাদা শাপলা।',
  },
]

export const featuredPlaces = [
  { name: 'কক্সবাজার', kind: 'সমুদ্র ও উপকূল', art: 'sea' },
  { name: 'সাজেক', kind: 'পাহাড় ও মেঘ', art: 'hill' },
  { name: 'সুন্দরবন', kind: 'ম্যানগ্রোভ বন', art: 'forest' },
  { name: 'পাহাড়পুর', kind: 'ঐতিহ্য ও প্রত্নতত্ত্ব', art: 'heritage' },
]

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

// Honest claims only: chat is held in the browser tab (React state in App.jsx) and neither backend
// stores conversations (questions do go to the AI provider, so say "our server", not "anywhere");
// source chips appear only when a source is found. Don't promise text size or contrast
// controls: the A11yMenu is development-only for now.
// `demo` picks the small product preview drawn above each card (TrustDemo in LandingPage.jsx).
export const trustPoints = [
  {
    demo: 'privacy',
    icon: 'shieldLock',
    label: 'গোপনীয়তা',
    title: 'পরিচয় না দিয়েই প্রশ্ন করুন',
    text: 'নাম, মোবাইল নম্বর বা এনআইডি — কিছুই দিতে হয় না। কথোপকথন থাকে শুধু আপনার ব্রাউজারের এই ট্যাবে, বন্ধ করলেই মুছে যায়।',
    facts: ['লগইন বা নিবন্ধন ছাড়াই ব্যবহার', 'কথোপকথন আমাদের সার্ভারে জমা হয় না'],
  },
  {
    demo: 'sources',
    icon: 'fileCheck',
    label: 'যাচাইযোগ্য উত্তর',
    title: 'সূত্র দেখে নিজেই মিলিয়ে নিন',
    text: 'সূত্র পাওয়া গেলে উত্তরের নিচেই থাকে মূল পাতার লিংক — ফি, সময়সীমা বা কাগজপত্রের মতো জরুরি তথ্য সরাসরি উৎসে যাচাই করুন।',
    facts: ['সরকারি সাইট আলাদা চিহ্নে চেনা যায়', 'এক ক্লিকে মূল পাতায় পৌঁছান'],
  },
  {
    demo: 'devices',
    icon: 'devices',
    label: 'সবার নাগালে',
    title: 'অ্যাপ ছাড়াই, যেকোনো ডিভাইসে',
    text: 'মোবাইল, ট্যাবলেট বা কম্পিউটারের ব্রাউজারে খুললেই চলে। নিজের মতো করে বাংলায় প্রশ্ন করুন, উত্তর পান সহজ বাংলায়।',
    facts: ['সম্পূর্ণ বিনামূল্যে, বিজ্ঞাপনমুক্ত', 'ছোট পর্দাতেও সহজে পড়া যায়'],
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
// Not shown since 2026-11-30 (the client asked to hide the heritage band). Kept, with
// components/HeritageArt.jsx and the .lp-heritage* rules in LandingPage.css, so the band can be
// put back by restoring its <section> in LandingPage.jsx from git history.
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

// `id` is the place's id in src/data/bangladeshPlaces.js: the card opens the guide with that
// place selected (?place=). `icon` is the guide's family icon. Keep names/districts in step
// with the data file.
export const featuredPlaces = [
  { id: 'cox-bazar-sea-beach', name: 'কক্সবাজার', district: 'কক্সবাজার, চট্টগ্রাম', kind: 'সমুদ্রসৈকত', icon: 'wave', art: 'sea' },
  { id: 'sajek', name: 'সাজেক ভ্যালি', district: 'রাঙামাটি, চট্টগ্রাম', kind: 'পাহাড় ও মেঘ', icon: 'mountain', art: 'hill' },
  { id: 'sundarbans-khulna', name: 'সুন্দরবন', district: 'খুলনা', kind: 'ম্যানগ্রোভ বন', icon: 'tree', art: 'forest' },
  { id: 'paharpur', name: 'পাহাড়পুর বৌদ্ধবিহার', district: 'নওগাঁ, রাজশাহী', kind: 'ইউনেস্কো বিশ্ব ঐতিহ্য', icon: 'fort', art: 'heritage' },
]

// Count of places in src/data/bangladeshPlaces.js and the divisions they cover. Update with the data.
export const guideCoverage = { places: 80, divisions: 8 }

// One line per season (same order as SEASONS in lib/bnDate.js). General, factual notes only.
export const seasonNotes = [
  'গরম আর কালবৈশাখীর সময়, আম-কাঁঠালের মৌসুম। ভ্রমণে দুপুরের কড়া রোদ এড়িয়ে চলুন।',
  'নদী আর হাওর ভরা থাকে, ঝরনায় পানি বাড়ে। পাহাড়ি পথ পিচ্ছিল হতে পারে — পূর্বাভাস দেখে বের হোন।',
  'নীল আকাশে সাদা মেঘ, নদীর চরে কাশফুল। হাওর আর নদীপথে ঘোরার ভালো সময়।',
  'নতুন ধান কাটা আর নবান্নের সময়। আবহাওয়া আরামদায়ক, ভ্রমণের মৌসুম শুরু হয়।',
  'কুয়াশা, খেজুরের রস আর পিঠার মৌসুম। সমুদ্র, পাহাড় আর বনে বেড়ানোর জনপ্রিয় সময়।',
  'শিমুল-পলাশ ফোটে, পহেলা ফাল্গুনে বসন্ত উৎসব। দিন উষ্ণ হতে শুরু করে।',
]

// The "many sites, one address" orbit (components/PortalWall.jsx). Each entry is a real
// Bangladesh government site; `id` names its home-page screenshot in public/portals/
// (captured 29 November 2026 at 1280 x 800, stored as 480 x 300 WebP). Sites change, and the
// officials pictured on them change with governments: recapture when refreshing this list.
// Not included: sites that block automated browsers (BRTA, the Election Commission) and
// pages that were blank or behind a pop-up when captured, and the Prime Minister's Office,
// whose page is mostly a portrait. Each site appears several times on the globe
// (COPIES in PortalWall.jsx).
export const portalWall = {
  sites: [
    { id: 'national-portal', name: 'বাংলাদেশ জাতীয় তথ্য বাতায়ন', domain: 'bangladesh.gov.bd' },
    { id: 'epassport', name: 'ই-পাসপোর্ট', domain: 'epassport.gov.bd' },
    { id: 'ffwc', name: 'বন্যা পূর্বাভাস ও সতর্কীকরণ কেন্দ্র', domain: 'ffwc.gov.bd' },
    { id: 'mutation', name: 'ই-নামজারি', domain: 'mutation.land.gov.bd' },
    { id: 'police', name: 'বাংলাদেশ পুলিশ', domain: 'police.gov.bd' },
    { id: 'mygov', name: 'মাইগভ', domain: 'mygov.bd' },
    { id: 'nbr', name: 'জাতীয় রাজস্ব বোর্ড', domain: 'nbr.gov.bd' },
    { id: 'ldtax', name: 'ভূমি উন্নয়ন কর', domain: 'ldtax.gov.bd' },
    { id: 'nid', name: 'জাতীয় পরিচয়পত্র', domain: 'services.nidw.gov.bd' },
    { id: 'bmd', name: 'বাংলাদেশ আবহাওয়া অধিদপ্তর', domain: 'bmd.gov.bd' },
    { id: 'grs', name: 'অভিযোগ প্রতিকার ব্যবস্থা', domain: 'grs.gov.bd' },
    { id: 'dghs', name: 'স্বাস্থ্য অধিদপ্তর', domain: 'dghs.gov.bd' },
    { id: 'railway', name: 'বাংলাদেশ রেলওয়ে ই-টিকিট', domain: 'eticket.railway.gov.bd' },
    { id: 'dlrms', name: 'ভূমি রেকর্ড ও ম্যাপ', domain: 'dlrms.land.gov.bd' },
    { id: 'bpsc', name: 'বাংলাদেশ সরকারি কর্ম কমিশন', domain: 'bpsc.gov.bd' },
    { id: 'etax', name: 'ই-রিটার্ন', domain: 'etaxnbr.gov.bd' },
    { id: 'dncrp', name: 'জাতীয় ভোক্তা-অধিকার সংরক্ষণ অধিদপ্তর', domain: 'dncrp.gov.bd' },
    { id: 'upension', name: 'জাতীয় পেনশন কর্তৃপক্ষ', domain: 'upension.gov.bd' },
    { id: 'land-ministry', name: 'ভূমি মন্ত্রণালয়', domain: 'land.gov.bd' },
    { id: 'bbs', name: 'বাংলাদেশ পরিসংখ্যান ব্যুরো', domain: 'bbs.gov.bd' },
    { id: 'dshe', name: 'মাধ্যমিক ও উচ্চশিক্ষা অধিদপ্তর', domain: 'dshe.gov.bd' },
    { id: 'a2i', name: 'এসপায়ার টু ইনোভেট (এটুআই)', domain: 'a2i.gov.bd' },
  ],
}

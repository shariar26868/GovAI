// The Core API's service catalogue spells য়, ড় and ঢ় with the single precomposed code
// points, but many Bengali keyboards type them as base letter + nukta (and NFC normalization
// produces that form too), so exact and substring matches miss. Compare and send the
// precomposed form everywhere.
export function normalizeBengali(text) {
  return text
    .replace(/\u09AF\u09BC/g, '\u09DF')
    .replace(/\u09A1\u09BC/g, '\u09DC')
    .replace(/\u09A2\u09BC/g, '\u09DD')
}

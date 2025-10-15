// languages.js
// Language mapping and normalization utilities for the Telegram auto-translator bot.
// Canonical ISO codes we use: zh, en, de, ko, fr, ms (Malay).
// Note: Some translation providers (e.g., LibreTranslate) may not support 'ms'.
//       Higher-level translator will handle graceful fallback if needed.

export const SupportedLanguages = ['zh', 'en', 'de', 'ko', 'fr', 'ms'];

export const LanguageNames = {
  zh: 'Chinese',
  en: 'English',
  de: 'German',
  ko: 'Korean',
  fr: 'French',
  ms: 'Malay'
};

// Build alias -> canonical code map
const aliasPairs = [
  // Chinese
  ['zh', 'zh'],
  ['zh-cn', 'zh'],
  ['zh_hans', 'zh'],
  ['zh-hans', 'zh'],
  ['zh-hant', 'zh'],
  ['cn', 'zh'],
  ['chinese', 'zh'],
  ['简体', 'zh'],
  ['繁体', 'zh'],
  ['中文', 'zh'],
  ['汉语', 'zh'],
  ['華語', 'zh'],
  // English
  ['en', 'en'],
  ['eng', 'en'],
  ['english', 'en'],
  ['英文', 'en'],
  // German
  ['de', 'de'],
  ['deu', 'de'],
  ['ger', 'de'],
  ['german', 'de'],
  ['deutsch', 'de'],
  ['德语', 'de'],
  ['德文', 'de'],
  // Korean
  ['ko', 'ko'],
  ['kor', 'ko'],
  ['kr', 'ko'],
  ['korean', 'ko'],
  ['한국어', 'ko'],
  ['韩语', 'ko'],
  ['韓語', 'ko'],
  ['朝鲜语', 'ko'],
  // French
  ['fr', 'fr'],
  ['fra', 'fr'],
  ['fre', 'fr'],
  ['french', 'fr'],
  ['français', 'fr'],
  ['法语', 'fr'],
  ['法文', 'fr'],
  // Malay
  ['ms', 'ms'],
  ['ms-my', 'ms'],
  ['malay', 'ms'],
  ['bahasa melayu', 'ms'],
  ['马来语', 'ms'],
  ['馬來語', 'ms'],
  ['马来西亚语', 'ms'],
  ['馬來西亞語', 'ms']
];

const aliasMap = new Map(aliasPairs);

/**
 * Normalize an input string (code or human name) to a canonical language code.
 * Returns: 'zh' | 'en' | 'de' | 'ko' | 'fr' | 'ms' or null if not recognized.
 */
export function normalizeLanguage(input) {
  if (!input) return null;
  const norm = String(input).trim().toLowerCase();
  // Prefer direct supported code
  if (SupportedLanguages.includes(norm)) return norm;
  // Try alias map
  if (aliasMap.has(norm)) return aliasMap.get(norm);
  // Try removing spaces, underscores, hyphens
  const collapsed = norm.replace(/[\s_-]+/g, '');
  if (SupportedLanguages.includes(collapsed)) return collapsed;
  if (aliasMap.has(collapsed)) return aliasMap.get(collapsed);
  return null;
}

/**
 * Whether a language code is one of our supported canonical codes.
 */
export function isSupported(code) {
  return SupportedLanguages.includes(code);
}

/**
 * Map provider/server specific codes (variants) to our canonical codes.
 * e.g., 'zh-CN' -> 'zh', 'ms-MY' -> 'ms'
 */
export function canonicalFromServerCode(serverCode) {
  if (!serverCode) return null;
  const s = String(serverCode).trim().toLowerCase();
  // Straight match
  if (SupportedLanguages.includes(s)) return s;
  // Known variants
  if (/^zh(-|_)?(cn|tw|hans|hant)$/.test(s)) return 'zh';
  if (/^ms(-|_)?(my)?$/.test(s)) return 'ms';
  if (/^en(-|_)?[a-z]{2}$/.test(s)) return 'en';
  if (/^de(-|_)?[a-z]{2}$/.test(s)) return 'de';
  if (/^fr(-|_)?[a-z]{2}$/.test(s)) return 'fr';
  if (/^ko(-|_)?[a-z]{2}$/.test(s)) return 'ko';
  // Fallback through normalize
  return normalizeLanguage(s);
}

/**
 * List supported codes with names for help messages.
 */
export function listSupported() {
  return SupportedLanguages.map(code => ({ code, name: LanguageNames[code] }));
}

/**
 * Render a human-friendly language label.
 */
export function displayName(code) {
  const c = normalizeLanguage(code);
  return c ? LanguageNames[c] || c : String(code);
}
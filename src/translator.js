// translator.js
// Translation and language detection via LibreTranslate with graceful fallbacks.

import axios from 'axios';
import pino from 'pino';
import Config from './config.js';
import { normalizeLanguage, canonicalFromServerCode, isSupported } from './languages.js';

const logger = pino({ level: Config.log.level, name: 'translator' });

const http = axios.create({
  baseURL: Config.translate.url,
  timeout: Config.translate.timeoutMs,
  headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }
});

let providerLanguages = null; // Set<string> lowercase provider codes

async function loadProviderLanguages() {
  if (providerLanguages) return providerLanguages;
  try {
    const res = await http.get('/languages');
    const arr = Array.isArray(res.data) ? res.data : (res.data?.languages || []);
    providerLanguages = new Set(arr.map(x => String(x.code || x).toLowerCase()));
    if (providerLanguages.size === 0) throw new Error('Empty languages list');
    logger.debug({ size: providerLanguages.size }, 'Loaded provider languages');
  } catch (err) {
    logger.warn({ err: String(err) }, 'Failed to fetch provider languages; using fallback set');
    providerLanguages = new Set([
      'ar','zh','en','de','fr','ko','ms','ru','es','pt','it','ja','id','zh-cn','en-us','fr-fr','de-de','ko-kr','ms-my'
    ]);
  }
  return providerLanguages;
}

function apiKeyField() {
  return Config.translate.apiKey ? { api_key: Config.translate.apiKey } : {};
}

function findInSet(candidates, set) {
  const lower = candidates.map(c => String(c).toLowerCase());
  for (const c of lower) {
    if (set.has(c)) return c;
  }
  return null;
}

async function providerCodeFromCanonical(code) {
  const set = await loadProviderLanguages();
  const c = normalizeLanguage(code);
  if (!c) return null;
  if (set.has(c)) return c;
  // region variants
  switch (c) {
    case 'zh':
      return findInSet(['zh-cn','zh-hans','zh_hans','zh','cn'], set);
    case 'ms':
      return findInSet(['ms-my','ms_my','ms'], set);
    case 'en':
      return findInSet(['en','en-us','en_gb','en-uk'], set);
    case 'de':
      return findInSet(['de','de-de'], set);
    case 'fr':
      return findInSet(['fr','fr-fr'], set);
    case 'ko':
      return findInSet(['ko','ko-kr'], set);
    default:
      return set.has(c) ? c : null;
  }
}

export async function detectLanguage(text) {
  const q = String(text || '').trim();
  if (!q) return null;
  try {
    const res = await http.post('/detect', { q, ...apiKeyField() });
    let detections = Array.isArray(res.data) ? res.data : (res.data?.detections || []);
    if (Array.isArray(detections[0])) detections = detections[0];
    detections.sort((a, b) => (Number(b.confidence || 0) - Number(a.confidence || 0)));
    const top = detections[0];
    const lang = canonicalFromServerCode(top?.language);
    return isSupported(lang) ? lang : null;
  } catch (err) {
    logger.warn({ err: String(err) }, 'Language detection failed');
    return null;
  }
}

export async function translate(text, target, source = null) {
  const q = String(text || '').trim();
  if (!q) {
    return { text: '', source: null, target: normalizeLanguage(target) || null, skipped: true, reason: 'empty' };
  }
  const targetCanonical = normalizeLanguage(target);
  if (!targetCanonical) {
    throw new Error(`Unsupported target language: ${target}`);
  }
  let sourceCanonical = source ? normalizeLanguage(source) : null;
  if (!sourceCanonical) {
    sourceCanonical = await detectLanguage(q);
  }
  if (sourceCanonical && sourceCanonical === targetCanonical) {
    return { text: q, source: sourceCanonical, target: targetCanonical, skipped: true, reason: 'same_language' };
  }
  // Map to provider codes
  const providerTarget = await providerCodeFromCanonical(targetCanonical);
  if (!providerTarget) {
    throw new Error(`Provider does not support target language: ${targetCanonical}`);
  }
  let providerSource = null;
  if (sourceCanonical) {
    providerSource = await providerCodeFromCanonical(sourceCanonical);
    if (!providerSource) {
      // Some providers accept 'auto' as source; try fallback
      providerSource = 'auto';
    }
  } else {
    providerSource = 'auto';
  }
  try {
    const payload = { q, source: providerSource, target: providerTarget, format: 'text', ...apiKeyField() };
    const res = await http.post('/translate', payload);
    const data = res.data || {};
    const translated = data.translatedText || data.translation || data.text;
    if (typeof translated !== 'string') {
      throw new Error('Unexpected translate response');
    }
    // If detection not provided earlier, try to infer from response meta (optional)
    return { text: translated, source: sourceCanonical || null, target: targetCanonical, skipped: false };
  } catch (err) {
    logger.warn({ err: String(err) }, 'Translate request failed');
    throw err;
  }
}

export async function getSupportedLanguages() {
  const set = await loadProviderLanguages();
  // map provider codes back to canonical if possible
  const canonical = new Set();
  for (const code of set) {
    const c = canonicalFromServerCode(code);
    if (isSupported(c)) canonical.add(c);
  }
  return Array.from(canonical);
}

export default {
  detectLanguage,
  translate,
  getSupportedLanguages
};
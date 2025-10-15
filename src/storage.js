// storage.js
// Simple JSON-based storage for per-chat settings (target language and mode).
// Safe(ish) concurrent writes with debounced flush and atomic rename.

import fs from 'fs/promises';
import pino from 'pino';
import path from 'path';
import { fileURLToPath } from 'url';
import Config from './config.js';
import { normalizeLanguage, isSupported } from './languages.js';

const logger = pino({ level: Config.log.level, name: 'storage' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// data/users.json (relative to project root)
const DATA_DIR = path.resolve(__dirname, '../data');
const DATA_FILE = path.join(DATA_DIR, 'users.json');

let cache = Object.create(null);
let loaded = false;

// Debounced save control
let savePending = false;
let saving = false;
let lastError = null;
const SAVE_DEBOUNCE_MS = 200;

function nowIso() {
  return new Date().toISOString();
}

async function ensureDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (err) {
    logger.warn({ err: String(err) }, 'Failed to ensure data dir');
  }
}

async function loadFile() {
  await ensureDir();
  try {
    const buf = await fs.readFile(DATA_FILE, 'utf8');
    const json = JSON.parse(buf);
    if (json && typeof json === 'object') {
      cache = json;
      loaded = true;
      logger.debug({ entries: Object.keys(cache).length }, 'Loaded storage file');
      return;
    }
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      // Initialize empty file
      cache = Object.create(null);
      loaded = true;
      await saveImmediate();
      logger.info('Initialized new storage file');
      return;
    }
    logger.warn({ err: String(err) }, 'Failed to read/parse storage file; starting with empty');
  }
  cache = Object.create(null);
  loaded = true;
}

async function saveImmediate() {
  await ensureDir();
  const tmp = DATA_FILE + '.tmp';
  const data = JSON.stringify(cache, null, 2);
  try {
    await fs.writeFile(tmp, data, 'utf8');
    await fs.rename(tmp, DATA_FILE);
    lastError = null;
    logger.debug({ bytes: data.length }, 'Saved storage file');
  } catch (err) {
    lastError = err;
    logger.error({ err: String(err) }, 'Failed to save storage file');
    // Best-effort cleanup
    try { await fs.unlink(tmp); } catch {}
  }
}

function scheduleSave() {
  if (savePending) return;
  savePending = true;
  setTimeout(async () => {
    if (saving) { savePending = false; scheduleSave(); return; }
    saving = true;
    try {
      await saveImmediate();
    } finally {
      saving = false;
      savePending = false;
    }
  }, SAVE_DEBOUNCE_MS);
}

async function ensureLoaded() {
  if (!loaded) {
    await loadFile();
  }
}

/**
 * Get or initialize a chat config.
 * @param {string|number} chatId
 * @returns {{ targetLang: string, mode: 'auto'|'manual', updatedAt: string }}
 */
export async function getChatConfig(chatId) {
  await ensureLoaded();
  const key = String(chatId);
  if (!cache[key]) {
    cache[key] = {
      targetLang: normalizeLanguage(Config.bot.defaultTargetLang) || 'en',
      mode: (['auto', 'manual'].includes(Config.bot.defaultMode) ? Config.bot.defaultMode : 'auto'),
      updatedAt: nowIso()
    };
    scheduleSave();
  }
  return cache[key];
}

/**
 * Set chat target language (must be supported)
 * @param {string|number} chatId
 * @param {string} lang
 */
export async function setChatTargetLang(chatId, lang) {
  await ensureLoaded();
  const code = normalizeLanguage(lang);
  if (!code || !isSupported(code)) {
    throw new Error(`Unsupported language: ${lang}`);
  }
  const cfg = await getChatConfig(chatId);
  if (cfg.targetLang !== code) {
    cfg.targetLang = code;
    cfg.updatedAt = nowIso();
    scheduleSave();
  }
  return cfg;
}

/**
 * Set chat mode: 'auto' | 'manual'
 * @param {string|number} chatId
 * @param {'auto'|'manual'|string} mode
 */
export async function setChatMode(chatId, mode) {
  await ensureLoaded();
  const m = String(mode || '').toLowerCase();
  if (!['auto', 'manual'].includes(m)) {
    throw new Error('Mode must be "auto" or "manual"');
  }
  const cfg = await getChatConfig(chatId);
  if (cfg.mode !== m) {
    cfg.mode = m;
    cfg.updatedAt = nowIso();
    scheduleSave();
  }
  return cfg;
}

/**
 * Return a shallow clone of all chat configs
 */
export async function getAllConfigs() {
  await ensureLoaded();
  return { ...cache };
}

/**
 * Force persist now (rarely needed)
 */
export async function flush() {
  await ensureLoaded();
  await saveImmediate();
}

/**
 * Last persistence error if any
 */
export function getLastError() {
  return lastError;
}

export default {
  getChatConfig,
  setChatTargetLang,
  setChatMode,
  getAllConfigs,
  flush,
  getLastError
};
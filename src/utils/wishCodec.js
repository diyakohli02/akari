import defaultWishes from '../data/defaultWishes.json';

export const STORAGE_KEY = 'akari_wishes_v2';
export const MAX_SLOTS = 8;

const DEFAULT_COLORS = [
  '#ff8fab',
  '#72efdd',
  '#ffd166',
  '#b8b8ff',
  '#80ed99',
  '#ffafcc',
  '#90e0ef',
  '#f4a261'
];

/**
 * Normalize an arbitrary wish list into 8 valid slot entries (slots 1..8).
 */
export function normalizeWishes(rawList) {
  const bySlot = new Map();
  if (Array.isArray(rawList)) {
    for (const item of rawList) {
      if (!item || typeof item !== 'object') continue;
      const slot = Number(item.slot);
      if (!Number.isInteger(slot) || slot < 1 || slot > MAX_SLOTS) continue;
      bySlot.set(slot, {
        slot,
        author: typeof item.author === 'string' && item.author.trim() ? item.author.trim().slice(0, 32) : 'friend',
        message: typeof item.message === 'string' && item.message.trim() ? item.message.trim().slice(0, 220) : 'Happy Birthday!',
        color: typeof item.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.color)
          ? item.color
          : DEFAULT_COLORS[slot - 1]
      });
    }
  }

  const result = [];
  for (let s = 1; s <= MAX_SLOTS; s++) {
    if (bySlot.has(s)) {
      result.push(bySlot.get(s));
    } else {
      const fallback = defaultWishes.find((w) => w.slot === s) || {
        slot: s,
        author: 'akari',
        message: 'Happy Birthday!',
        color: DEFAULT_COLORS[s - 1]
      };
      result.push({ ...fallback });
    }
  }
  return result;
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64) {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeWishesToHash(wishes) {
  try {
    const compact = normalizeWishes(wishes).map((w) => ({
      s: w.slot,
      a: w.author,
      m: w.message,
      c: w.color
    }));
    return `#wishes=${toBase64Url(JSON.stringify(compact))}`;
  } catch {
    return '';
  }
}

export function decodeWishesFromHash(hash) {
  try {
    if (!hash || typeof hash !== 'string') return null;
    const match = hash.match(/wishes=([A-Za-z0-9\-_]+)/);
    if (!match) return null;
    const parsed = JSON.parse(fromBase64Url(match[1]));
    if (!Array.isArray(parsed)) return null;
    const expanded = parsed.map((item) => ({
      slot: item.s ?? item.slot,
      author: item.a ?? item.author,
      message: item.m ?? item.message,
      color: item.c ?? item.color
    }));
    return normalizeWishes(expanded);
  } catch {
    return null;
  }
}

export function saveWishesToStorage(wishes) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeWishes(wishes)));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export function loadWishesFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return normalizeWishes(parsed);
  } catch {
    return null;
  }
}

/**
 * Load order: #wishes= URL hash -> localStorage -> src/data/defaultWishes.json
 */
export function loadInitialWishes() {
  if (typeof window !== 'undefined') {
    const fromHash = decodeWishesFromHash(window.location.hash);
    if (fromHash) return fromHash;
  }
  const fromStorage = loadWishesFromStorage();
  if (fromStorage) return fromStorage;
  return normalizeWishes(defaultWishes);
}

export function exportWishesJson(wishes) {
  return JSON.stringify(normalizeWishes(wishes), null, 2);
}

export function importWishesJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!Array.isArray(parsed)) {
    throw new Error('Expected a JSON array of wishes.');
  }
  return normalizeWishes(parsed);
}

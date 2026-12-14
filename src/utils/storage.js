import { PKM, INITCOL } from '../data/index.js';
import { sanitizeBinderConfig } from './binder.js';

export const VALID_STATUSES = new Set(['rangé', 'en main', null]);

/**
 * Lecture sécurisée dans localStorage (résiste au mode privé / quota / SSR / Node).
 */
export function safeStorageGet(key, fallback = null) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : raw;
  } catch {
    return fallback;
  }
}

/**
 * Écriture sécurisée dans localStorage. Retourne true en cas de succès.
 */
export function safeStorageSet(key, value) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Suppression sécurisée dans localStorage.
 */
export function safeStorageRemove(key) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/**
 * Valide et nettoie une collection importée ou relue depuis localStorage.
 * Filtre les clés non-Pokémon et les statuts invalides pour éviter toute pollution prototype ou corruption.
 */
export function validateCollectionImport(parsed, allowedIds = PKM) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Le fichier doit contenir un objet JSON clé/valeur.' };
  }

  const sanitized = { ...INITCOL };
  let validCount = 0;
  let ignoredCount = 0;

  for (const [rawKey, rawVal] of Object.entries(parsed)) {
    if (rawKey === '__proto__' || rawKey === 'constructor' || rawKey === 'prototype') {
      ignoredCount++;
      continue;
    }
    const id = Number(rawKey);
    if (!Number.isInteger(id) || !Object.prototype.hasOwnProperty.call(allowedIds, id)) {
      ignoredCount++;
      continue;
    }
    if (rawVal === null || rawVal === undefined || rawVal === '') {
      sanitized[id] = null;
      validCount++;
    } else if (rawVal === 'rangé' || rawVal === 'en main') {
      sanitized[id] = rawVal;
      validCount++;
    } else {
      ignoredCount++;
    }
  }

  if (validCount === 0 && Object.keys(parsed).length > 0) {
    return { ok: false, error: 'Aucune entrée Pokémon valide détectée dans ce fichier.' };
  }

  return { ok: true, data: sanitized, validCount, ignoredCount };
}

export function loadStoredCollection() {
  const raw = safeStorageGet('pokeclasseur_collection');
  if (!raw) return { ...INITCOL };
  try {
    const parsed = JSON.parse(raw);
    const res = validateCollectionImport(parsed);
    return res.ok ? res.data : { ...INITCOL };
  } catch {
    return { ...INITCOL };
  }
}

export function loadStoredBcfg() {
  const raw = safeStorageGet('pokeclasseur_bcfg');
  if (!raw) return sanitizeBinderConfig(null);
  try {
    return sanitizeBinderConfig(JSON.parse(raw));
  } catch {
    return sanitizeBinderConfig(null);
  }
}

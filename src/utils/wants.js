import { REGIONS } from '../data/regions.js';
import { LEGENDARY_GROUPS } from './binder.js';

export const CARDMARKET_WANTS_LIMIT = 150;

export const ALL_REGION_IDS = REGIONS.map(r => r.id);

export const LEGENDARY_ID_SET = new Set(LEGENDARY_GROUPS.flat());

/**
 * Construit un prédicat vérifiant si un ID Pokémon appartient aux régions sélectionnées.
 */
function buildRegionMatcher(selectedRegionIds) {
  const idSet = selectedRegionIds instanceof Set
    ? selectedRegionIds
    : new Set(Array.isArray(selectedRegionIds) ? selectedRegionIds : ALL_REGION_IDS);

  if (idSet.size === 0) return () => false;

  const ranges = REGIONS
    .filter(r => idSet.has(r.id))
    .map(r => r.range);

  if (ranges.length === 0) return () => false;

  return (id) => {
    for (let i = 0; i < ranges.length; i++) {
      if (id >= ranges[i][0] && id <= ranges[i][1]) return true;
    }
    return false;
  };
}

/**
 * Vérifie si la famille évolutive d'un Pokémon a au moins 2 membres
 * et au moins 1 membre déjà possédé (Rangé ou En main) dans le Pokédex complet.
 */
export function isStartedEvolutionFamily(pokemon, col) {
  const chain = pokemon?.evoChain;
  if (!Array.isArray(chain) || chain.length < 2) return false;
  for (let i = 0; i < chain.length; i++) {
    const st = col[chain[i]];
    if (st === 'rangé' || st === 'en main') return true;
  }
  return false;
}

/**
 * Filtre les Pokémon manquants selon les régions et options de réduction.
 * Retourne :
 * - `candidates` : tous les Pokémon correspondant aux filtres (avant exclusions manuelles)
 * - `selected`   : les Pokémon effectivement retenus pour la copie (hors `excludedIds`)
 */
export function filterMissingPokemon({
  list,
  col,
  selectedRegionIds = ALL_REGION_IDS,
  onlyStartedFamilies = false,
  onlyLegendaries = false,
  includeInHand = false,
  excludedIds = null
}) {
  const matchesRegion = buildRegionMatcher(selectedRegionIds);
  const excludedSet = excludedIds instanceof Set
    ? excludedIds
    : new Set(Array.isArray(excludedIds) ? excludedIds : []);

  const candidates = [];
  const selected = [];

  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    const st = col[p.id];

    // Statut : Manquant uniquement par défaut, ou + En main si activé
    const isMissing = !st;
    const isInHand = st === 'en main';
    if (!isMissing && !(includeInHand && isInHand)) continue;

    // Filtre régions
    if (!matchesRegion(p.id)) continue;

    // Filtre familles déjà commencées (vérifié sur le Pokédex complet)
    if (onlyStartedFamilies && !isStartedEvolutionFamily(p, col)) continue;

    // Filtre légendaires uniquement
    if (onlyLegendaries && !LEGENDARY_ID_SET.has(p.id)) continue;

    candidates.push(p);
    if (!excludedSet.has(p.id)) {
      selected.push(p);
    }
  }

  return { candidates, selected };
}

/**
 * Retourne le nom d'export d'un Pokémon (anglais officiel Cardmarket ou français).
 */
export function getPokemonExportName(pokemon, lang = 'en', englishNames = null) {
  if (lang === 'en' && Array.isArray(englishNames)) {
    const en = englishNames[pokemon.id - 1];
    if (typeof en === 'string' && en.trim()) return en.trim();
  }
  return typeof pokemon?.name === 'string' ? pokemon.name.trim() : '';
}

/**
 * Formate la liste sélectionnée en lignes prêtes pour Cardmarket :
 * 1 Pokémon par ligne, sans doublons, sans numéros #, sans lignes vides.
 */
export function formatWantsLines(pokemonList, { lang = 'en', withQuantity = false, englishNames = null } = {}) {
  const seen = new Set();
  const lines = [];

  for (let i = 0; i < pokemonList.length; i++) {
    const name = getPokemonExportName(pokemonList[i], lang, englishNames);
    if (!name || seen.has(name)) continue;
    seen.add(name);
    lines.push(withQuantity ? `1 ${name}` : name);
  }

  return lines;
}

/**
 * Découpe une liste de lignes en lots compatibles avec la limite Cardmarket (150 cartes / Wants).
 */
export function chunkWantsLines(lines, maxSize = CARDMARKET_WANTS_LIMIT) {
  if (!Array.isArray(lines) || lines.length === 0) return [];
  const limit = Math.max(1, Math.floor(Number(maxSize) || CARDMARKET_WANTS_LIMIT));
  const chunks = [];

  for (let offset = 0; offset < lines.length; offset += limit) {
    const slice = lines.slice(offset, offset + limit);
    chunks.push({
      index: chunks.length + 1,
      start: offset + 1,
      end: offset + slice.length,
      count: slice.length,
      lines: slice,
      text: slice.join('\n')
    });
  }

  return chunks;
}

/**
 * Copie un texte dans le presse-papiers avec repli iOS Safari / PWA.
 */
export async function copyTextToClipboard(text) {
  if (typeof text !== 'string' || text.length === 0) return false;

  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback execCommand ci-dessous (Safari iOS / contexte restreint)
    }
  }

  if (typeof document === 'undefined' || !document.body) return false;

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    textarea.style.fontSize = '16px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return Boolean(ok);
  } catch {
    return false;
  }
}

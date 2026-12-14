/**
 * Helpers partagés pour la progression, les badges, les succès et la recherche.
 */

export function isPokemonOwned(col, id) {
  const st = col?.[id];
  return st === 'rangé' || st === 'en main';
}

/**
 * Vérifie si un badge (arène, Conseil 4, Maître, Kahuna, Capitaine, Team Star, etc.)
 * est débloqué. Évalue toutes les rencontres (encounters) : le badge est débloqué
 * dès qu'au moins une rencontre a toute son équipe possédée.
 */
export function isBadgeUnlocked(badge, col) {
  const encounters = badge?.encounters;
  if (!Array.isArray(encounters) || encounters.length === 0) return false;
  return encounters.some(enc =>
    Array.isArray(enc?.team) &&
    enc.team.length > 0 &&
    enc.team.every(m => isPokemonOwned(col, m.id))
  );
}

/**
 * Convertit un identifiant de région (kanto, johto, ...) en clé(s) de région des badges.
 */
export function getBadgeRegionKeys(regionId) {
  switch (regionId) {
    case 'kanto': return ['kanto'];
    case 'johto': return ['gs'];
    case 'hoenn': return ['rs'];
    case 'sinnoh': return ['dp'];
    case 'unys': return ['bw', 'b2w2'];
    case 'kalos': return ['xy'];
    case 'alola': return ['sm', 'usum'];
    case 'galar': return ['swsh'];
    case 'paldea': return ['sv'];
    default: return [regionId];
  }
}

/**
 * Rattache une clé de région de badge (gs, rs, b2w2, ...) à la région principale.
 */
export function getMainRegionIdFromBadge(badgeRegion) {
  switch (badgeRegion) {
    case 'gs':
    case 'johto':
      return 'johto';
    case 'rs': return 'hoenn';
    case 'dp': return 'sinnoh';
    case 'bw':
    case 'b2w2': return 'unys';
    case 'xy': return 'kalos';
    case 'sm':
    case 'usum': return 'alola';
    case 'swsh': return 'galar';
    case 'sv': return 'paldea';
    default: return badgeRegion;
  }
}

/**
 * Catégorise un badge dresseur dans les groupes UI (arene, conseil4, maitre, teamstar, rival).
 * Les Kahunas et Capitaines d'Alola sont rattachés à 'arene' pour ne plus être orphelins.
 */
export function getBadgeCategory(badge) {
  const role = (badge?.role || '').toLowerCase();
  if (role.includes('maître') || role.includes('maitre')) return 'maitre';
  if (role.includes('conseil') || role.includes('élite') || role.includes('elite')) return 'conseil4';
  if (role.includes('star')) return 'teamstar';
  if (role.includes('rival')) return 'rival';
  if (
    role.includes('arène') ||
    role.includes('arene') ||
    role.includes('champion') ||
    role.includes('kahuna') ||
    role.includes('capitaine') ||
    role.includes('doyen')
  ) {
    return 'arene';
  }
  return 'autre';
}

/**
 * Catégorise un succès (achievement) de façon cohérente sans branches mortes.
 */
export function getAchievementCategory(ach) {
  const id = ach?.id || '';
  const cat = (ach?.cat || '').toLowerCase();
  if (cat === 'pokedex') return 'pokedex';
  if (id.startsWith('champ-')) return 'champions';
  if (id.startsWith('recherche-')) return 'recherche';
  if (id.startsWith('leg-')) return 'legendaires';
  if (id.startsWith('type-')) return 'types';
  if (cat === 'secret' || ach?.secret) return 'secret';
  if (cat === 'ligue' || cat === 'maitre') return 'ligue';
  if (cat === 'special' || cat === 'global' || cat === 'collection') return 'special';
  return 'autre';
}

/**
 * Normalise une chaîne pour une recherche insensible à la casse, aux accents et au préfixe #.
 */
export function normalizeSearchText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Calcule un pourcentage de complétion honnête :
 * - 0% uniquement si count === 0
 * - 100% uniquement si count === total (et total > 0)
 * - Entre les deux : borné à [1, 99] pour éviter d'afficher 100% à 1020/1025 ou 0% à 1/1025.
 */
export function formatCompletionPct(count, total) {
  if (!total || total <= 0 || count <= 0) return 0;
  if (count >= total) return 100;
  const raw = Math.round((count / total) * 100);
  return Math.min(99, Math.max(1, raw));
}

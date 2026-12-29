import { REGIONS } from '../data/regions.js';

const DEFAULT_CFG = {
  gridRows: 3,
  gridCols: 3,
  pagesPerBinder: 11,
  familyRule: true,
  legendaryRule: false
};

/**
 * Duos, trios et quatuors légendaires consécutifs dans l'ordre du Pokédex National.
 * Les quatuors (4 Tokos, 4 Trésors du Fléau) s'alignent sur 1 ligne dès que gridCols >= 4.
 */
export const LEGENDARY_GROUPS = [
  // Kanto
  [144, 145, 146], // Oiseaux légendaires
  [150, 151],      // Mewtwo & Mew
  // Johto
  [243, 244, 245], // Bêtes légendaires
  [249, 250],      // Lugia & Ho-Oh
  // Hoenn
  [377, 378, 379], // Titans légendaires
  [380, 381],      // Duo Éon (Latias & Latios)
  [382, 383, 384], // Trio Météo
  // Sinnoh
  [480, 481, 482], // Gardiens des Lacs
  [483, 484],      // Dialga & Palkia
  // Unys
  [638, 639, 640], // Lames de la Justice
  [641, 642],      // Boréas & Fulguris
  [643, 644],      // Reshiram & Zekrom
  // Kalos
  [716, 717, 718], // Trio Aura
  // Alola
  [785, 786, 787, 788], // Gardiens d'Alola (Tokos)
  // Galar
  [888, 889, 890], // Zacian, Zamazenta & Éthernatos
  [894, 895],      // Regieleki & Regidrago
  [896, 897, 898], // Blizzeval, Spectreval & Sylveroy
  // Paldea
  [1001, 1002, 1003, 1004], // Trésors du Fléau
  [1007, 1008],             // Koraidon & Miraidon
  [1014, 1015, 1016]        // Adoramis
];

const LEGENDARY_MAP = {};
LEGENDARY_GROUPS.forEach(group => {
  group.forEach(id => {
    LEGENDARY_MAP[id] = group;
  });
});

/**
 * Normalise une configuration de classeur pour éviter tout NaN ou valeur hors bornes.
 */
export function sanitizeBinderConfig(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const toPositiveInt = (val, fallback, min, max) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.floor(n)));
  };
  return {
    gridRows: toPositiveInt(src.gridRows, DEFAULT_CFG.gridRows, 1, 6),
    gridCols: toPositiveInt(src.gridCols, DEFAULT_CFG.gridCols, 1, 6),
    pagesPerBinder: toPositiveInt(src.pagesPerBinder, DEFAULT_CFG.pagesPerBinder, 1, 50),
    familyRule: typeof src.familyRule === 'boolean' ? src.familyRule : DEFAULT_CFG.familyRule,
    legendaryRule: typeof src.legendaryRule === 'boolean' ? src.legendaryRule : DEFAULT_CFG.legendaryRule
  };
}

/**
 * Traduit un slot d'affichage indexé à 0 en coordonnées physiques dans un classeur.
 * En cas de débordement régional (> pagesPerBinder), ouvre un volume supplémentaire
 * (ex: A2, A3) sans jamais écraser le classeur de la région suivante.
 */
export function slotToLoc(slot, rawCfg, ci) {
  const cfg = sanitizeBinderConfig(rawCfg);
  const safeSlot = Math.max(0, Math.floor(Number(slot) || 0));
  const regionIdx = Math.max(0, Math.floor(Number(ci) || 0));

  const ps = cfg.gridRows * cfg.gridCols; // Cartes par face (ex: 3x3 = 9)
  const pp = ps * 2;                     // Cartes par page recto/verso (ex: 18)
  const pb = pp * cfg.pagesPerBinder;    // Cartes par volume physique

  const volume = Math.floor(safeSlot / pb) + 1;
  const bi = safeSlot % pb;
  const pg = Math.floor(bi / pp) + 1;
  const globalPage = Math.floor(safeSlot / pp) + 1;
  const si = Math.floor((bi % pp) / ps);
  const pos = bi % ps;
  const baseLetter = String.fromCharCode(65 + regionIdx);

  return {
    classeur: volume > 1 ? `${baseLetter}${volume}` : baseLetter,
    classeurIdx: regionIdx,
    volume,
    page: pg,
    globalPage,
    side: si === 0 ? 'Recto' : 'Verso',
    row: Math.floor(pos / cfg.gridCols) + 1,
    col: (pos % cfg.gridCols) + 1
  };
}

/**
 * Calcule les positions de tous les Pokémon de la liste en fonction des règles de tri.
 */
export function computeSnap(list, fRule, rawCfg) {
  const cfg = sanitizeBinderConfig(rawCfg);
  const useFamilyRule = typeof fRule === 'boolean' ? fRule : cfg.familyRule;
  const useLegendaryRule = cfg.legendaryRule;
  const snap = {};

  REGIONS.forEach(r => {
    const rp = list.filter(p => p.id >= r.range[0] && p.id <= r.range[1]);
    let slot = 0;
    let i = 0;

    while (i < rp.length) {
      const p = rp[i];
      const legGroup = useLegendaryRule ? LEGENDARY_MAP[p.id] : null;
      const isLegGroup = Boolean(legGroup && legGroup.length > 1 && legGroup.length <= cfg.gridCols);

      let groupIds;
      let shouldKeepTogether = false;

      if (isLegGroup) {
        groupIds = new Set(legGroup);
        shouldKeepTogether = true;
      } else if (useFamilyRule) {
        groupIds = new Set(p.evoChain || [p.id]);
        shouldKeepTogether = true;
      } else {
        groupIds = new Set([p.id]);
      }

      let j = i;
      while (j < rp.length && groupIds.has(rp[j].id)) j++;
      const fs = j - i;

      if (shouldKeepTogether && fs > 1) {
        const pr = slot % cfg.gridCols;
        if (pr !== 0 && pr + fs > cfg.gridCols) {
          slot += (cfg.gridCols - pr);
        }
      }

      for (let k = i; k < j; k++) {
        snap[rp[k].id] = {
          ...slotToLoc(slot++, cfg, r.ci),
          regionId: r.id,
          regionName: r.name
        };
      }

      i = j;
    }
  });
  return snap;
}

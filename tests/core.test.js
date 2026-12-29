import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { hexToRgba } from '../src/utils/color.js';
import { slotToLoc, computeSnap, sanitizeBinderConfig } from '../src/utils/binder.js';
import { validateCollectionImport } from '../src/utils/storage.js';
import {
  isBadgeUnlocked,
  getBadgeCategory,
  getAchievementCategory,
  normalizeSearchText,
  formatCompletionPct
} from '../src/utils/progression.js';
import { PLIST, BCFG } from '../src/data/index.js';

test('hexToRgba preserves 0x00 channels and handles shorthands', () => {
  assert.equal(hexToRgba('#38b000', 0.5), 'rgba(56, 176, 0, 0.5)');
  assert.equal(hexToRgba('#000000', 1), 'rgba(0, 0, 0, 1)');
  assert.equal(hexToRgba('#0f0', 0.2), 'rgba(0, 255, 0, 0.2)');
  assert.equal(hexToRgba('invalid', 0.5), 'rgba(128, 128, 128, 0.5)');
});

test('sanitizeBinderConfig clamps and falls back cleanly', () => {
  const cfg = sanitizeBinderConfig({ gridRows: NaN, gridCols: 0, pagesPerBinder: 999, familyRule: 'yes', legendaryRule: 'nope' });
  assert.deepEqual(cfg, { gridRows: 3, gridCols: 1, pagesPerBinder: 50, familyRule: true, legendaryRule: false });
});

test('slotToLoc opens a new volume on overflow without colliding with next region', () => {
  const smallCfg = { gridRows: 3, gridCols: 3, pagesPerBinder: 1, familyRule: false }; // 18 cards/volume
  const lastVol1 = slotToLoc(17, smallCfg, 0);
  const firstVol2 = slotToLoc(18, smallCfg, 0);
  const johtoFirst = slotToLoc(0, smallCfg, 1);

  assert.equal(lastVol1.classeur, 'A');
  assert.equal(lastVol1.classeurIdx, 0);
  assert.equal(lastVol1.volume, 1);

  assert.equal(firstVol2.classeur, 'A2');
  assert.equal(firstVol2.classeurIdx, 0);
  assert.equal(firstVol2.volume, 2);
  assert.equal(firstVol2.page, 1);

  assert.equal(johtoFirst.classeur, 'B');
  assert.equal(johtoFirst.classeurIdx, 1);
  assert.notEqual(firstVol2.classeurIdx, johtoFirst.classeurIdx);
});

test('computeSnap places all 1025 Pokémon without cross-region collisions', () => {
  const snap = computeSnap(PLIST, true, BCFG);
  assert.equal(Object.keys(snap).length, 1025);
  // Bulbizarre (#1) in Kanto (ci=0), Germignon (#152) in Johto (ci=1)
  assert.equal(snap[1].classeurIdx, 0);
  assert.equal(snap[1].regionId, 'kanto');
  assert.equal(snap[152].classeurIdx, 1);
  assert.equal(snap[152].regionId, 'johto');
});

test('computeSnap legendaryRule aligns legendary duos and trios on the same row without overflow', () => {
  const cfg = { ...BCFG, familyRule: true, legendaryRule: true };
  const snap = computeSnap(PLIST, true, cfg);
  assert.equal(Object.keys(snap).length, 1025);

  const sameRow = (ids) => {
    const first = snap[ids[0]];
    return ids.every(id =>
      snap[id].classeur === first.classeur &&
      snap[id].page === first.page &&
      snap[id].side === first.side &&
      snap[id].row === first.row
    );
  };

  // Trios & duos aligned in 3x3
  assert.equal(sameRow([144, 145, 146]), true); // Oiseaux légendaires
  assert.equal(sameRow([243, 244, 245]), true); // Bêtes légendaires
  assert.equal(sameRow([382, 383, 384]), true); // Trio Météo
  assert.equal(sameRow([480, 481, 482]), true); // Gardiens des Lacs
  assert.equal(sameRow([638, 639, 640]), true); // Lames de la Justice
  assert.equal(sameRow([716, 717, 718]), true); // Trio Aura
  assert.equal(sameRow([896, 897, 898]), true); // Trio Couronne
  assert.equal(sameRow([1007, 1008]), true);    // Koraidon & Miraidon

  // No volume overflow on any region in 3x3 (11 pages/binder)
  assert.equal(Object.values(snap).every(loc => loc.volume === 1), true);

  // Quartets align on one row in 4-column grid
  const snap4 = computeSnap(PLIST, true, { ...cfg, gridCols: 4 });
  const sameRow4 = (ids) => {
    const first = snap4[ids[0]];
    return ids.every(id =>
      snap4[id].classeur === first.classeur &&
      snap4[id].page === first.page &&
      snap4[id].side === first.side &&
      snap4[id].row === first.row
    );
  };
  assert.equal(sameRow4([785, 786, 787, 788]), true);     // 4 Tokos
  assert.equal(sameRow4([1001, 1002, 1003, 1004]), true); // 4 Trésors du Fléau
});

test('validateCollectionImport rejects malformed input and strips unknown keys', () => {
  assert.equal(validateCollectionImport(null).ok, false);
  assert.equal(validateCollectionImport([]).ok, false);
  assert.equal(validateCollectionImport({ foo: 'bar' }).ok, false);

  const payload = JSON.parse('{"1":"rangé","25":"en main","99999":"rangé","2":"invalid","__proto__":{"polluted":true}}');
  const res = validateCollectionImport(payload);
  assert.equal(res.ok, true);
  assert.equal(res.data[1], 'rangé');
  assert.equal(res.data[25], 'en main');
  assert.equal(res.data[2], null);
  assert.equal(res.data[99999], undefined);
  assert.equal(({}).polluted, undefined);
});

test('isBadgeUnlocked evaluates all encounters, not only encounters[0]', () => {
  const badge = {
    id: 'test_badge',
    encounters: [
      { id: 'e1', team: [{ id: 1 }, { id: 4 }] },
      { id: 'e2', team: [{ id: 25 }] }
    ]
  };
  assert.equal(isBadgeUnlocked(badge, { 25: 'rangé' }), true);
  assert.equal(isBadgeUnlocked(badge, { 1: 'en main' }), false);
});

test('getBadgeCategory maps Kahuna and Capitaine to arene', () => {
  assert.equal(getBadgeCategory({ role: 'Kahuna' }), 'arene');
  assert.equal(getBadgeCategory({ role: 'Capitaine' }), 'arene');
  assert.equal(getBadgeCategory({ role: "Champion d'Arène" }), 'arene');
  assert.equal(getBadgeCategory({ role: 'Conseil des Quatre' }), 'conseil 4');
  assert.equal(getBadgeCategory({ role: 'Maître de la Ligue' }), 'maitre ligue');
});

test('getAchievementCategory maps pokedex type properly', () => {
  assert.equal(getAchievementCategory({ id: 'dex-100', type: 'pokedex' }), 'pokedex');
  assert.equal(getAchievementCategory({ id: 'dresseur-ultime', type: 'special' }), 'pokedex');
});

test('normalizeSearchText folds French diacritics and casing', () => {
  assert.equal(normalizeSearchText('Évoli'), 'evoli');
  assert.equal(normalizeSearchText('  MÉGA-DRACAUFEU  '), 'mega-dracaufeu');
});

test('formatCompletionPct avoids misleading 0% and 100% rounding', () => {
  assert.equal(formatCompletionPct(0, 1025), 0);
  assert.equal(formatCompletionPct(1, 1025), 1);
  assert.equal(formatCompletionPct(1020, 1025), 99);
  assert.equal(formatCompletionPct(1025, 1025), 100);
});

test('react and react-dom installed versions match strictly (prevents React #527 crash)', () => {
  const require = createRequire(import.meta.url);
  const reactVersion = require('react/package.json').version;
  const reactDomVersion = require('react-dom/package.json').version;
  assert.equal(reactVersion, reactDomVersion);
});

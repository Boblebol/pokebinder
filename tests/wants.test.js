import test from 'node:test';
import assert from 'node:assert/strict';
import { PLIST, INITCOL } from '../src/data/index.js';
import { POKEMON_NAMES_EN } from '../src/data/pokemonNamesEn.js';
import {
  CARDMARKET_WANTS_LIMIT,
  filterMissingPokemon,
  formatWantsLines,
  chunkWantsLines
} from '../src/utils/wants.js';

test('filterMissingPokemon excludes rangé and en main by default, includes en main when toggled', () => {
  const col = { ...INITCOL, 1: 'rangé', 2: 'en main' };
  const base = filterMissingPokemon({ list: PLIST, col, selectedRegionIds: ['kanto'] });
  const ids = new Set(base.selected.map(p => p.id));
  assert.equal(ids.has(1), false);
  assert.equal(ids.has(2), false);
  assert.equal(ids.has(3), true);
  assert.equal(base.selected.length, 149);

  const withHand = filterMissingPokemon({
    list: PLIST,
    col,
    selectedRegionIds: ['kanto'],
    includeInHand: true
  });
  const idsHand = new Set(withHand.selected.map(p => p.id));
  assert.equal(idsHand.has(1), false);
  assert.equal(idsHand.has(2), true);
  assert.equal(withHand.selected.length, 150);
});

test('filterMissingPokemon with empty regions returns empty list', () => {
  const res = filterMissingPokemon({ list: PLIST, col: INITCOL, selectedRegionIds: [] });
  assert.equal(res.candidates.length, 0);
  assert.equal(res.selected.length, 0);
});

test('filterMissingPokemon onlyStartedFamilies handles multi-region families and excludes solo Pokémon', () => {
  // Possède Bulbizarre (#1, Kanto) et Pikachu (#25, Kanto).
  // Famille Pichu (#172, Johto) <-> Pikachu (#25) <-> Raichu (#26) est multi-régions.
  // Métamorph (#132) n'a pas d'évolution.
  const col = { ...INITCOL, 1: 'rangé', 25: 'en main' };

  const kanto = filterMissingPokemon({
    list: PLIST,
    col,
    selectedRegionIds: ['kanto'],
    onlyStartedFamilies: true
  });
  const kantoIds = kanto.selected.map(p => p.id);
  assert.deepEqual(kantoIds, [2, 3, 26]);
  assert.equal(kantoIds.includes(132), false);

  // En ne gardant que Johto, Pichu (#172) doit apparaître car Pikachu (#25) est possédé
  const johto = filterMissingPokemon({
    list: PLIST,
    col,
    selectedRegionIds: ['johto'],
    onlyStartedFamilies: true
  });
  assert.deepEqual(johto.selected.map(p => p.id), [172]);
});

test('filterMissingPokemon onlyLegendaries and manual excludedIds work together', () => {
  const res = filterMissingPokemon({
    list: PLIST,
    col: INITCOL,
    selectedRegionIds: ['kanto'],
    onlyLegendaries: true,
    excludedIds: new Set([145, 151])
  });
  // Kanto légendaires: 144, 145, 146, 150, 151
  assert.deepEqual(res.candidates.map(p => p.id), [144, 145, 146, 150, 151]);
  assert.deepEqual(res.selected.map(p => p.id), [144, 146, 150]);
});

test('formatWantsLines outputs clean 1-per-line Cardmarket names in EN and FR with optional quantity', () => {
  const sample = [
    PLIST[5],   // #6 Dracaufeu / Charizard
    PLIST[28],  // #29 Nidoran♀
    PLIST[82],  // #83 Canarticho / Farfetch'd
    PLIST[121], // #122 M. Mime / Mr. Mime
    PLIST[5]    // doublon volontaire
  ];

  const enLines = formatWantsLines(sample, { lang: 'en', withQuantity: false, englishNames: POKEMON_NAMES_EN });
  assert.deepEqual(enLines, ['Charizard', 'Nidoran♀', "Farfetch'd", 'Mr. Mime']);

  const enDeck = formatWantsLines(sample, { lang: 'en', withQuantity: true, englishNames: POKEMON_NAMES_EN });
  assert.deepEqual(enDeck, ['1 Charizard', '1 Nidoran♀', "1 Farfetch'd", '1 Mr. Mime']);

  const frLines = formatWantsLines(sample, { lang: 'fr', withQuantity: false, englishNames: POKEMON_NAMES_EN });
  assert.deepEqual(frLines, ['Dracaufeu', 'Nidoran♀', 'Canarticho', 'M. Mime']);
});

test('chunkWantsLines splits strictly at Cardmarket 150-card limit', () => {
  assert.deepEqual(chunkWantsLines([]), []);

  const lines150 = Array.from({ length: 150 }, (_, i) => `Pkm${i + 1}`);
  const one = chunkWantsLines(lines150, CARDMARKET_WANTS_LIMIT);
  assert.equal(one.length, 1);
  assert.equal(one[0].start, 1);
  assert.equal(one[0].end, 150);
  assert.equal(one[0].count, 150);

  const lines320 = Array.from({ length: 320 }, (_, i) => `Pkm${i + 1}`);
  const three = chunkWantsLines(lines320, CARDMARKET_WANTS_LIMIT);
  assert.equal(three.length, 3);
  assert.equal(three[0].count, 150);
  assert.equal(three[1].start, 151);
  assert.equal(three[1].end, 300);
  assert.equal(three[2].start, 301);
  assert.equal(three[2].end, 320);
  assert.equal(three[2].count, 20);
  assert.equal(three[2].text.split('\n').length, 20);
});

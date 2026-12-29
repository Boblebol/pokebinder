import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PLIST, PKM, REGIONS, BADGES, ACHIEVEMENTS, TYPE_COLORS, TYPE_TEXT_COLORS, TYPE_LABELS } from '../src/data/index.js';
import { POKEMON_NAMES_EN } from '../src/data/pokemonNamesEn.js';
import { CHAPTERS_PDF, REGION_PRINTABLES } from '../src/data/printables.js';
import { getBadgeCategory, getAchievementCategory } from '../src/utils/progression.js';

test('National Dex dataset covers 1..1025 contiguously', () => {
  assert.equal(PLIST.length, 1025);
  for (let id = 1; id <= 1025; id++) {
    assert.ok(PKM[id], `Missing Pokémon #${id}`);
    assert.ok(PKM[id].name && PKM[id].name.length > 0, `Empty name for #${id}`);
    assert.ok(Array.isArray(PKM[id].types) && PKM[id].types.length >= 1, `Missing types for #${id}`);
  }
});

test('BADGES dataset has zero orphaned categories, normalized regions, and valid Pokémon IDs', () => {
  assert.ok(BADGES.length > 100);
  for (const badge of BADGES) {
    assert.notEqual(badge.region, 'johto', `Badge ${badge.id} should use 'gs', not 'johto'`);
    const cat = getBadgeCategory(badge);
    assert.notEqual(cat, 'autre', `Orphaned badge category for ${badge.id} (${badge.role})`);
    assert.ok(Array.isArray(badge.encounters) && badge.encounters.length > 0, `Badge ${badge.id} has no encounters`);
    for (const enc of badge.encounters) {
      for (const m of enc.team || []) {
        assert.ok(PKM[m.id], `Badge ${badge.id} references unknown Pokémon #${m.id}`);
      }
    }
  }
});

test('ACHIEVEMENTS dataset has 38 global achievements and zero orphaned categories', () => {
  const globals = ACHIEVEMENTS.filter(a => a.region === 'global');
  assert.equal(globals.length, 38);
  for (const ach of ACHIEVEMENTS) {
    const cat = getAchievementCategory(ach);
    assert.notEqual(cat, 'autre', `Orphaned achievement category for ${ach.id} (${ach.type})`);
    assert.equal(typeof ach.check, 'function', `Achievement ${ach.id} missing check()`);
  }
});

test('Every type in TYPE_COLORS has AA text color and French label', () => {
  for (const t of Object.keys(TYPE_COLORS)) {
    assert.ok(TYPE_TEXT_COLORS[t], `Missing TYPE_TEXT_COLORS for ${t}`);
    assert.ok(TYPE_LABELS[t], `Missing TYPE_LABELS for ${t}`);
  }
});

test('POKEMON_NAMES_EN covers 1..1025 with ASCII apostrophes for Cardmarket compatibility', () => {
  assert.equal(POKEMON_NAMES_EN.length, 1025);
  for (let i = 0; i < 1025; i++) {
    const name = POKEMON_NAMES_EN[i];
    assert.equal(typeof name, 'string');
    assert.ok(name.trim().length > 0, `Empty English name at index ${i}`);
    assert.equal(name.includes('\u2019'), false, `Curly apostrophe in English name ${name}`);
  }
  assert.equal(POKEMON_NAMES_EN[5], 'Charizard');
  assert.equal(POKEMON_NAMES_EN[28], 'Nidoran♀');
  assert.equal(POKEMON_NAMES_EN[82], "Farfetch'd");
  assert.equal(POKEMON_NAMES_EN[121], 'Mr. Mime');
  assert.equal(POKEMON_NAMES_EN[1024], 'Pecharunt');
});

test('All printable PDFs referenced in printables.js exist in public/printables/', () => {
  const pubDir = path.resolve(process.cwd(), 'public/printables');
  const regionIds = new Set(REGIONS.map(r => r.id));

  const chaptersFile = path.join(pubDir, CHAPTERS_PDF.filename);
  assert.ok(fs.existsSync(chaptersFile), `Missing chapters PDF: ${chaptersFile}`);
  assert.equal(CHAPTERS_PDF.href, `/printables/${CHAPTERS_PDF.filename}`);

  assert.equal(REGION_PRINTABLES.length, 9);
  for (const item of REGION_PRINTABLES) {
    assert.ok(regionIds.has(item.regionId), `Unknown regionId in printables: ${item.regionId}`);
    assert.equal(item.href, `/printables/${item.filename}`);
    const filePath = path.join(pubDir, item.filename);
    assert.ok(fs.existsSync(filePath), `Missing printable PDF: ${filePath}`);
  }
});

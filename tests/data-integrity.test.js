import test from 'node:test';
import assert from 'node:assert/strict';
import { PLIST, PKM, BADGES, ACHIEVEMENTS, TYPE_COLORS, TYPE_TEXT_COLORS, TYPE_LABELS } from '../src/data/index.js';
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

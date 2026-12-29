#!/usr/bin/env node
/**
 * Génère les planches PDF A4 300 dpi (style FamilyDex : 3×3, 63×88 mm, traits de coupe)
 * pour les cartes Lore de remplissage par région + les grandes feuilles de chapitre A4
 * (jaquettes officielles, carte de la région, plage Pokédex).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { execFileSync } from 'node:child_process';
import { PLIST, REGIONS } from '../src/data/index.js';
import { computeSnap, slotToLoc, LEGENDARY_GROUPS } from '../src/utils/binder.js';
import { REGION_META, LEGENDARY_CARDS, REGION_LORE } from './printables_lore.mjs';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ASSETS_DIR = process.env.PRINTABLES_ASSETS_DIR || path.join(os.tmpdir(), 'pokebinder_assets_opt');
const TMP_HTML_DIR = path.join(os.tmpdir(), 'pokebinder_printables_html');
const OUT_DIR = path.resolve(process.cwd(), 'public/printables');

fs.mkdirSync(TMP_HTML_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const CFG = {
  gridRows: 3,
  gridCols: 3,
  pagesPerBinder: 11,
  familyRule: true,
  legendaryRule: true,
};

const LEGENDARY_FIRST_IDS = new Set(LEGENDARY_GROUPS.map(g => g[0]));

function esc(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('« ', '«\u00A0')
    .replaceAll(' »', '\u00A0»')
    .replaceAll(' !', '\u00A0!')
    .replaceAll(' ?', '\u00A0?')
    .replaceAll(' :', '\u00A0:');
}

function assetUrl(filename) {
  const optName = (filename.startsWith('map_') || filename.startsWith('box_'))
    ? filename.replace(/\.png$/, '.jpg')
    : filename;
  return `file://${path.join(ASSETS_DIR, optName)}`;
}

function pad3(n) {
  return String(n).padStart(3, '0');
}

function computeRegionData() {
  const snap = computeSnap(PLIST, true, CFG);
  const perRegion = [];

  for (const r of REGIONS) {
    const rp = PLIST.filter(p => p.id >= r.range[0] && p.id <= r.range[1]);
    const occupied = new Map();
    let maxSlot = -1;
    for (const p of rp) {
      const loc = snap[p.id];
      const slot = (loc.globalPage - 1) * 18 + (loc.side === 'Verso' ? 9 : 0) + (loc.row - 1) * 3 + (loc.col - 1);
      occupied.set(slot, p);
      if (slot > maxSlot) maxSlot = slot;
    }

    const holes = [];
    for (let s = 0; s < maxSlot; s++) {
      if (!occupied.has(s)) {
        const loc = slotToLoc(s, CFG, r.ci);
        let ns = s + 1;
        while (!occupied.has(ns) && ns <= maxSlot) ns++;
        const nextP = occupied.get(ns) || null;
        holes.push({
          slot: s,
          loc,
          locLabel: `${loc.classeur} · P${loc.page} ${loc.side[0]} · L${loc.row}C${loc.col}`,
          nextP,
        });
      }
    }

    const pagesCount = Math.ceil((maxSlot + 1) / 18);
    const binderLetter = String.fromCharCode(65 + r.ci);
    perRegion.push({
      region: r,
      binderLetter,
      count: rp.length,
      pagesCount,
      holes,
      meta: REGION_META[r.id],
    });
  }
  return perRegion;
}

const CAT_COLORS = {
  BADGE:     { bg: 'rgba(245,158,11,0.18)', border: '#f59e0b', text: '#fde68a' },
  PROPHÉTIE: { bg: 'rgba(168,85,247,0.22)', border: '#c084fc', text: '#f3e8ff' },
  LÉGENDE:   { bg: 'rgba(168,85,247,0.22)', border: '#c084fc', text: '#f3e8ff' },
  MYTHE:     { bg: 'rgba(99,102,241,0.22)', border: '#818cf8', text: '#e0e7ff' },
  ARCHIVE:   { bg: 'rgba(56,189,248,0.18)', border: '#38bdf8', text: '#e0f2fe' },
  LIEU:      { bg: 'rgba(16,185,129,0.18)', border: '#34d399', text: '#d1fae5' },
  OBJET:     { bg: 'rgba(251,146,60,0.18)', border: '#fb923c', text: '#ffedd5' },
  DOSSIER:   { bg: 'rgba(244,63,94,0.20)',  border: '#fb7185', text: '#ffe4e6' },
};

function assignLoreCards(regionId, holes) {
  const pool = [...(REGION_LORE[regionId] || [])];
  const usedLeg = new Set();
  const cards = [];

  // First pass: identify holes right before a legendary group
  const assigned = new Array(holes.length).fill(null);
  holes.forEach((h, idx) => {
    if (h.nextP && LEGENDARY_FIRST_IDS.has(h.nextP.id) && LEGENDARY_CARDS[h.nextP.id] && !usedLeg.has(h.nextP.id)) {
      assigned[idx] = LEGENDARY_CARDS[h.nextP.id];
      usedLeg.add(h.nextP.id);
    }
  });

  let poolIdx = 0;
  for (let i = 0; i < holes.length; i++) {
    const lore = assigned[i] || pool[poolIdx % pool.length];
    if (!assigned[i]) poolIdx++;
    cards.push({
      index: i + 1,
      total: holes.length,
      hole: holes[i],
      lore,
    });
  }
  return cards;
}

function renderCropMarksSvg() {
  // Exact FamilyDex A4 3x3 geometry:
  // A4: 210 x 297 mm | Card: 63 x 88 mm | Grid: 189 x 264 mm
  // marginX = 10.5mm | marginY = 16.5mm
  const xs = [10.5, 73.5, 136.5, 199.5];
  const ys = [16.5, 104.5, 192.5, 280.5];
  const gap = 2;
  const len = 6;
  const lines = [];

  for (const x of xs) {
    // Top ticks
    lines.push(`<line x1="${x}" y1="${16.5 - gap - len}" x2="${x}" y2="${16.5 - gap}" />`);
    // Bottom ticks
    lines.push(`<line x1="${x}" y1="${280.5 + gap}" x2="${x}" y2="${280.5 + gap + len}" />`);
  }
  for (const y of ys) {
    // Left ticks
    lines.push(`<line x1="${10.5 - gap - len}" y1="${y}" x2="${10.5 - gap}" y2="${y}" />`);
    // Right ticks
    lines.push(`<line x1="${199.5 + gap}" y1="${y}" x2="${199.5 + gap + len}" y2="${y}" />`);
  }

  return `<svg class="crop-marks" viewBox="0 0 210 297" width="210mm" height="297mm" xmlns="http://www.w3.org/2000/svg">
    <g stroke="#222" stroke-width="0.25" stroke-linecap="square">${lines.join('')}</g>
  </svg>`;
}

function renderLoreCardHtml(card, region, meta, binderLetter) {
  const { lore, hole, index, total } = card;
  const catStyle = CAT_COLORS[lore.cat] || CAT_COLORS.ARCHIVE;
  const nextLabel = hole.nextP ? `Avant #${pad3(hole.nextP.id)} ${hole.nextP.name}` : 'Fin de section';

  return `
  <div class="card" style="--accent:${meta.accent}; --accent2:${meta.accent2}; --card-bg:${meta.bgCard};">
    <div class="card-outer-border">
      <div class="card-inner-border">
        <div class="card-watermark">${esc(meta.emblem)}</div>

        <div class="card-top">
          <span class="cat-pill" style="background:${catStyle.bg}; border-color:${catStyle.border}; color:${catStyle.text};">
            ${esc(lore.cat)}
          </span>
          <span class="card-num">${esc(region.name.toUpperCase())} · ${String(index).padStart(2, '0')}/${String(total).padStart(2, '0')}</span>
        </div>

        <div class="card-hero">
          <div class="emblem-ring">
            <span class="emblem-glyph">${esc(meta.emblem)}</span>
          </div>
          <h2 class="card-title">${esc(lore.title)}</h2>
          <div class="card-subtitle">${esc(lore.subtitle)}</div>
        </div>

        <div class="card-divider"><span>◆</span></div>

        <div class="card-quote-box">
          <p class="card-quote">${esc(lore.quote)}</p>
        </div>

        <div class="card-note">${esc(lore.note)}</div>

        <div class="card-footer">
          <span class="slot-pill">${esc(hole.locLabel)}</span>
          <span class="next-hint">${esc(nextLabel)}</span>
        </div>
      </div>
    </div>
  </div>`;
}

function buildLoreSheetsHtml(entry) {
  const { region, binderLetter, holes, meta } = entry;
  const cards = assignLoreCards(region.id, holes);
  const sheets = [];
  for (let i = 0; i < cards.length; i += 9) {
    sheets.push(cards.slice(i, i + 9));
  }

  const pagesHtml = sheets.map((sheetCards, sIdx) => {
    const cells = [];
    for (let i = 0; i < 9; i++) {
      if (sheetCards[i]) {
        cells.push(renderLoreCardHtml(sheetCards[i], region, meta, binderLetter));
      } else {
        cells.push(`<div class="card card-empty"></div>`);
      }
    }
    return `
    <section class="sheet">
      ${renderCropMarksSvg()}
      <div class="sheet-header">
        <span>POKÉCLASSEUR · CARTES LORE 63×88 MM</span>
        <span>${esc(region.name.toUpperCase())} (CLASSEUR ${binderLetter}) · PLANCHE ${sIdx + 1}/${sheets.length}</span>
      </div>
      <div class="grid-3x3">
        ${cells.join('\n')}
      </div>
      <div class="sheet-footer">
        <span>Impression A4 · Échelle 100 % (sans ajustement) · Découpe sur traits externes</span>
        <span>${holes.length} cartes · Grille 3×3 (Familles + Légendaires)</span>
      </div>
    </section>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<title>PokéClasseur — ${esc(region.name)} Cartes Lore</title>
<style>
  @page { size: 210mm 297mm; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  html, body { width: 210mm; background: #fff; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif; }

  .sheet {
    position: relative;
    width: 210mm;
    height: 297mm;
    background: #ffffff;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
  }
  .sheet:last-child { page-break-after: auto; break-after: auto; }

  .crop-marks {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 10;
  }

  .sheet-header, .sheet-footer {
    position: absolute;
    left: 10.5mm;
    right: 10.5mm;
    display: flex;
    justify-content: space-between;
    font-size: 6.5pt;
    letter-spacing: 0.08em;
    color: #555;
    font-weight: 600;
  }
  .sheet-header { top: 4.5mm; }
  .sheet-footer { bottom: 4.5mm; font-weight: 500; color: #666; }

  .grid-3x3 {
    position: absolute;
    left: 10.5mm;
    top: 16.5mm;
    width: 189mm;
    height: 264mm;
    display: grid;
    grid-template-columns: repeat(3, 63mm);
    grid-template-rows: repeat(3, 88mm);
    gap: 0;
  }

  .card {
    width: 63mm;
    height: 88mm;
    background: var(--card-bg);
    background-image:
      radial-gradient(circle at 50% 18%, color-mix(in srgb, var(--accent) 28%, transparent), transparent 60%),
      radial-gradient(circle at 85% 90%, color-mix(in srgb, var(--accent2) 18%, transparent), transparent 55%);
    padding: 2.6mm;
    position: relative;
    overflow: hidden;
    color: #f8fafc;
  }
  .card-empty {
    background: #fafafa;
    border: 0.2mm dashed #e2e8f0;
  }

  .card-outer-border {
    width: 100%;
    height: 100%;
    border: 0.45mm solid color-mix(in srgb, var(--accent) 75%, #f5d08a);
    border-radius: 2.4mm;
    padding: 1.1mm;
    display: flex;
  }
  .card-inner-border {
    width: 100%;
    height: 100%;
    border: 0.2mm solid rgba(255, 255, 255, 0.22);
    border-radius: 1.6mm;
    padding: 2.4mm 2.5mm 2mm;
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
  }

  .card-watermark {
    position: absolute;
    right: -3mm;
    bottom: 8mm;
    font-size: 36pt;
    opacity: 0.06;
    line-height: 1;
    pointer-events: none;
  }

  .card-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1.5mm;
    margin-bottom: 2.2mm;
  }
  .cat-pill {
    font-size: 5.2pt;
    font-weight: 800;
    letter-spacing: 0.09em;
    padding: 0.7mm 1.8mm;
    border-radius: 999px;
    border: 0.22mm solid;
    line-height: 1;
  }
  .card-num {
    font-size: 5pt;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: rgba(255,255,255,0.58);
    font-variant-numeric: tabular-nums;
  }

  .card-hero {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    margin-top: 0.6mm;
  }
  .emblem-ring {
    width: 10.5mm;
    height: 10.5mm;
    border-radius: 50%;
    border: 0.35mm solid color-mix(in srgb, var(--accent) 70%, #fcd34d);
    background: radial-gradient(circle, color-mix(in srgb, var(--accent) 28%, #000), rgba(0,0,0,0.45));
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 2mm;
    box-shadow: 0 0 0 0.8mm rgba(255,255,255,0.05);
  }
  .emblem-glyph {
    font-size: 13pt;
    line-height: 1;
  }

  .card-title {
    font-size: 9.2pt;
    font-weight: 800;
    line-height: 1.18;
    letter-spacing: -0.01em;
    color: #ffffff;
    margin-bottom: 1mm;
  }
  .card-subtitle {
    font-size: 6pt;
    font-weight: 600;
    color: color-mix(in srgb, var(--accent2) 70%, #ffffff);
    letter-spacing: 0.02em;
  }

  .card-divider {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2mm;
    margin: 2.6mm 0 2.4mm;
    color: color-mix(in srgb, var(--accent) 75%, #fcd34d);
    font-size: 5pt;
  }
  .card-divider::before, .card-divider::after {
    content: "";
    flex: 1;
    height: 0.2mm;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent);
  }

  .card-quote-box {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.045);
    border: 0.2mm solid rgba(255, 255, 255, 0.11);
    border-radius: 1.6mm;
    padding: 2.4mm 2.6mm;
  }
  .card-quote {
    font-family: Georgia, "Times New Roman", serif;
    font-style: italic;
    font-size: 6.7pt;
    line-height: 1.42;
    text-align: center;
    color: rgba(248, 250, 252, 0.92);
  }

  .card-note {
    margin-top: 2mm;
    text-align: center;
    font-size: 5.5pt;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.62);
  }

  .card-footer {
    margin-top: 2mm;
    padding-top: 1.6mm;
    border-top: 0.2mm solid rgba(255,255,255,0.14);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.7mm;
  }
  .slot-pill {
    font-size: 5.6pt;
    font-weight: 800;
    letter-spacing: 0.06em;
    color: #ffffff;
    background: rgba(255,255,255,0.10);
    padding: 0.5mm 2mm;
    border-radius: 1mm;
    font-variant-numeric: tabular-nums;
  }
  .next-hint {
    font-size: 5pt;
    color: rgba(255,255,255,0.56);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }
</style>
</head>
<body>
${pagesHtml}
</body>
</html>`;
}

function buildChapterCoversHtml(entries) {
  const pagesHtml = entries.map(entry => {
    const { region, binderLetter, count, pagesCount, holes, meta } = entry;
    const rangeStr = `#${pad3(region.range[0])} — #${pad3(region.range[1])}`;
    const boxesHtml = meta.boxes.map((b, i) => `
      <div class="boxart-frame ${meta.boxes.length === 1 ? 'boxart-single' : ''}">
        <img src="${assetUrl(b)}" alt="Jaquette ${esc(region.name)} ${i + 1}" />
      </div>
    `).join('');

    const mascotsHtml = meta.mascots.map(id => `
      <div class="mascot-item">
        <img src="${assetUrl(`pkm_${pad3(id)}.png`)}" alt="#${pad3(id)}" />
        <span>#${pad3(id)}</span>
      </div>
    `).join('');

    return `
    <section class="chapter-page" style="--accent:${meta.accent}; --accent2:${meta.accent2}; --bg:${meta.bgDark};">
      <div class="outer-frame">
        <div class="inner-frame">
          <div class="top-bar">
            <div class="brand">POKÉCLASSEUR · ÉDITION COLLECTOR</div>
            <div class="binder-tag">CLASSEUR ${binderLetter}</div>
            <div class="gen-tag">${esc(meta.gen)} · ${esc(meta.year)}</div>
          </div>

          <header class="hero">
            <div class="region-kicker">CHAPITRE RÉGIONAL</div>
            <h1 class="region-title">${esc(region.name.toUpperCase())}</h1>
            <p class="region-tagline">${esc(meta.tagline)}</p>

            <div class="range-strip">
              <div class="range-pill">
                <span class="range-label">PLAGE POKÉDEX</span>
                <span class="range-val">${rangeStr}</span>
              </div>
              <div class="stat-pill">
                <span class="stat-val">${count}</span>
                <span class="stat-lbl">POKÉMON</span>
              </div>
              <div class="stat-pill">
                <span class="stat-val">${pagesCount}</span>
                <span class="stat-lbl">PAGES (3×3)</span>
              </div>
              <div class="stat-pill">
                <span class="stat-val">${holes.length}</span>
                <span class="stat-lbl">CARTES LORE</span>
              </div>
            </div>
          </header>

          <div class="map-section">
            <div class="section-label">
              <span>CARTOGRAPHIE OFFICIELLE · ${esc(region.name.toUpperCase())}</span>
              <span class="compass">N ✦ E · S · O</span>
            </div>
            <div class="map-frame">
              <img class="map-img" src="${assetUrl(meta.map)}" alt="Carte ${esc(region.name)}" />
            </div>
          </div>

          <div class="lower-grid">
            <div class="boxart-panel">
              <div class="section-label"><span>JAQUETTES · ${esc(meta.games.toUpperCase())}</span></div>
              <div class="boxart-row">
                ${boxesHtml}
              </div>
            </div>

            <div class="lore-panel">
              <div class="section-label"><span>NOTES D’ARCHIVES</span></div>
              <div class="lore-box">
                <div class="lore-emblem">${esc(meta.emblem)}</div>
                <p class="lore-text">${esc(meta.loreIntro)}</p>
                <div class="lore-meta">
                  <div><strong>Classeur :</strong> ${binderLetter} (${rangeStr})</div>
                  <div><strong>Règles :</strong> Familles + Légendaires</div>
                  <div><strong>Format :</strong> 9 cases / face (63×88 mm)</div>
                </div>
              </div>
            </div>
          </div>

          <div class="mascots-bar">
            ${mascotsHtml}
          </div>

          <footer class="chapter-footer">
            <span>POKÉCLASSEUR · CLASSEUR ${binderLetter} — ${esc(region.name.toUpperCase())} (${rangeStr})</span>
            <span>FEUILLE DE CHAPITRE A4</span>
          </footer>
        </div>
      </div>
    </section>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<title>PokéClasseur — Feuilles de Chapitre Régionales (A4)</title>
<style>
  @page { size: 210mm 297mm; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  html, body { width: 210mm; background: #0a0a0f; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Arial, sans-serif; }

  .chapter-page {
    position: relative;
    width: 210mm;
    height: 297mm;
    background: var(--bg);
    background-image:
      radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--accent) 30%, transparent), transparent 55%),
      radial-gradient(ellipse at 85% 95%, color-mix(in srgb, var(--accent2) 22%, transparent), transparent 50%);
    padding: 9mm;
    color: #f8fafc;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
  }
  .chapter-page:last-child { page-break-after: auto; break-after: auto; }

  .outer-frame {
    width: 100%;
    height: 100%;
    border: 0.6mm solid color-mix(in srgb, var(--accent) 70%, #f5d08a);
    border-radius: 4mm;
    padding: 2mm;
    display: flex;
  }
  .inner-frame {
    width: 100%;
    height: 100%;
    border: 0.25mm solid rgba(255,255,255,0.18);
    border-radius: 2.6mm;
    padding: 7mm 8mm 5.5mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .top-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 7.5pt;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: rgba(255,255,255,0.68);
    padding-bottom: 3.5mm;
    border-bottom: 0.25mm solid rgba(255,255,255,0.14);
  }
  .binder-tag {
    color: #ffffff;
    background: color-mix(in srgb, var(--accent) 35%, rgba(255,255,255,0.08));
    border: 0.3mm solid color-mix(in srgb, var(--accent) 80%, #fff);
    padding: 1.2mm 4mm;
    border-radius: 999px;
    font-size: 8pt;
    font-weight: 800;
  }

  .hero {
    text-align: center;
    padding: 4mm 0 2mm;
  }
  .region-kicker {
    font-size: 7.5pt;
    font-weight: 800;
    letter-spacing: 0.24em;
    color: color-mix(in srgb, var(--accent2) 75%, #fff);
    margin-bottom: 1.5mm;
  }
  .region-title {
    font-size: 36pt;
    font-weight: 900;
    letter-spacing: 0.06em;
    line-height: 1.02;
    color: #ffffff;
    text-shadow: 0 2mm 6mm rgba(0,0,0,0.45);
    margin-bottom: 2.2mm;
  }
  .region-tagline {
    font-family: Georgia, "Times New Roman", serif;
    font-style: italic;
    font-size: 10.5pt;
    color: rgba(248,250,252,0.82);
    max-width: 148mm;
    margin: 0 auto 4.5mm;
    line-height: 1.35;
  }

  .range-strip {
    display: flex;
    justify-content: center;
    align-items: stretch;
    gap: 3mm;
  }
  .range-pill {
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 2.2mm 6mm;
    border-radius: 2.5mm;
    background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 34%, #0f172a), color-mix(in srgb, var(--accent2) 22%, #0f172a));
    border: 0.35mm solid color-mix(in srgb, var(--accent) 80%, #fcd34d);
  }
  .range-label {
    font-size: 6pt;
    font-weight: 800;
    letter-spacing: 0.14em;
    color: rgba(255,255,255,0.72);
  }
  .range-val {
    font-size: 16pt;
    font-weight: 900;
    letter-spacing: 0.04em;
    color: #ffffff;
    font-variant-numeric: tabular-nums;
  }
  .stat-pill {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-width: 26mm;
    padding: 2mm 3.5mm;
    border-radius: 2.5mm;
    background: rgba(255,255,255,0.05);
    border: 0.25mm solid rgba(255,255,255,0.14);
  }
  .stat-val {
    font-size: 13.5pt;
    font-weight: 800;
    color: #ffffff;
    font-variant-numeric: tabular-nums;
    line-height: 1.1;
  }
  .stat-lbl {
    font-size: 5.8pt;
    font-weight: 700;
    letter-spacing: 0.1em;
    color: rgba(255,255,255,0.62);
    margin-top: 0.6mm;
  }

  .section-label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 6.8pt;
    font-weight: 800;
    letter-spacing: 0.14em;
    color: rgba(255,255,255,0.65);
    margin-bottom: 2mm;
  }
  .compass { color: color-mix(in srgb, var(--accent2) 70%, #fcd34d); }

  .map-section {
    margin-top: 3.5mm;
  }
  .map-frame {
    width: 100%;
    height: 92mm;
    border-radius: 3mm;
    overflow: hidden;
    border: 0.35mm solid rgba(255,255,255,0.22);
    background: rgba(0,0,0,0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.5mm;
  }
  .map-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    border-radius: 2mm;
  }

  .lower-grid {
    display: grid;
    grid-template-columns: 1.15fr 0.85fr;
    gap: 5mm;
    margin-top: 4mm;
    align-items: stretch;
  }
  .boxart-panel, .lore-panel {
    display: flex;
    flex-direction: column;
  }
  .boxart-row {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4mm;
    background: rgba(255,255,255,0.035);
    border: 0.25mm solid rgba(255,255,255,0.12);
    border-radius: 3mm;
    padding: 3.5mm;
    min-height: 54mm;
  }
  .boxart-frame {
    height: 47mm;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .boxart-frame.boxart-single {
    height: 50mm;
  }
  .boxart-frame img {
    max-height: 100%;
    max-width: 44mm;
    object-fit: contain;
    border-radius: 1.5mm;
    box-shadow: 0 2.5mm 6mm rgba(0,0,0,0.6);
  }

  .lore-box {
    flex: 1;
    background: rgba(255,255,255,0.04);
    border: 0.25mm solid rgba(255,255,255,0.12);
    border-radius: 3mm;
    padding: 4mm 4.5mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .lore-emblem {
    font-size: 16pt;
    line-height: 1;
    margin-bottom: 1.5mm;
  }
  .lore-text {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 8.6pt;
    line-height: 1.48;
    color: rgba(248,250,252,0.88);
    margin-bottom: 3mm;
  }
  .lore-meta {
    border-top: 0.2mm solid rgba(255,255,255,0.14);
    padding-top: 2.5mm;
    font-size: 7.4pt;
    line-height: 1.55;
    color: rgba(255,255,255,0.72);
  }
  .lore-meta strong { color: #ffffff; }

  .mascots-bar {
    margin-top: 4mm;
    display: flex;
    justify-content: space-around;
    align-items: center;
    padding: 2.5mm 4mm;
    border-radius: 3mm;
    background: rgba(255,255,255,0.035);
    border: 0.22mm solid rgba(255,255,255,0.10);
  }
  .mascot-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.8mm;
  }
  .mascot-item img {
    width: 17mm;
    height: 17mm;
    object-fit: contain;
    filter: drop-shadow(0 1mm 2mm rgba(0,0,0,0.45));
  }
  .mascot-item span {
    font-size: 6.2pt;
    font-weight: 700;
    color: rgba(255,255,255,0.62);
    font-variant-numeric: tabular-nums;
  }

  .chapter-footer {
    margin-top: 3mm;
    padding-top: 2.5mm;
    border-top: 0.22mm solid rgba(255,255,255,0.14);
    display: flex;
    justify-content: space-between;
    font-size: 6.5pt;
    font-weight: 700;
    letter-spacing: 0.12em;
    color: rgba(255,255,255,0.52);
  }
</style>
</head>
<body>
${pagesHtml}
</body>
</html>`;
}

function renderPdf(htmlPath, pdfPath) {
  execFileSync(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--allow-file-access-from-files',
    '--no-pdf-header-footer',
    `--print-to-pdf=${pdfPath}`,
    `file://${htmlPath}`,
  ], { stdio: 'pipe' });
}

// Execute generation
const entries = computeRegionData();

// 1. Chapter Covers PDF (all 11 regions)
const coversHtmlPath = path.join(TMP_HTML_DIR, '00_chapter_covers.html');
const coversPdfPath = path.join(OUT_DIR, '00_Feuilles_Chapitres_Regions.pdf');
fs.writeFileSync(coversHtmlPath, buildChapterCoversHtml(entries), 'utf8');
renderPdf(coversHtmlPath, coversPdfPath);
console.log(`✓ ${path.basename(coversPdfPath)} (${entries.length} pages A4)`);

// 2. Per-region Lore Cards PDFs (9 regions with holes)
let fileIdx = 1;
for (const entry of entries) {
  if (entry.holes.length === 0) continue;
  const num = String(fileIdx++).padStart(2, '0');
  const slug = entry.region.name.replace(/[^a-zA-Z0-9À-ÿ]+/g, '_');
  const htmlPath = path.join(TMP_HTML_DIR, `${num}_${entry.region.id}_lore.html`);
  const pdfPath = path.join(OUT_DIR, `${num}_${slug}_Classeur_${entry.binderLetter}_${entry.holes.length}_cartes.pdf`);
  fs.writeFileSync(htmlPath, buildLoreSheetsHtml(entry), 'utf8');
  renderPdf(htmlPath, pdfPath);
  const sheets = Math.ceil(entry.holes.length / 9);
  console.log(`✓ ${path.basename(pdfPath)} (${entry.holes.length} cartes · ${sheets} planches A4)`);
}

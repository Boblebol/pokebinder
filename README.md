<div align="center">

# 🎴 PokéClasseur

**Every Pokémon from `#001` to `#1025`, mapped straight to your physical card binders.**

*Offline-first mobile PWA · iOS-native gestures & motion · Zero backend · 100% local privacy.*

<br />

[![CI](https://github.com/Boblebol/pokebinder/actions/workflows/ci.yml/badge.svg)](https://github.com/Boblebol/pokebinder/actions/workflows/ci.yml)
[![Branch Guard](https://github.com/Boblebol/pokebinder/actions/workflows/branch-guard.yml/badge.svg)](https://github.com/Boblebol/pokebinder/actions/workflows/branch-guard.yml)
[![Release](https://img.shields.io/github/v/release/Boblebol/pokebinder?style=flat-square&color=f59e0b)](https://github.com/Boblebol/pokebinder/releases)
[![National Dex](https://img.shields.io/badge/National_Dex-1%2C025_Pok%C3%A9mon-ef4444?style=flat-square)](#why-pokéclasseur)
[![Zero Backend](https://img.shields.io/badge/backend-zero_%7C_local--first-0ea5e9?style=flat-square)](#architecture)
[![PWA Ready](https://img.shields.io/badge/PWA-offline--ready-22c55e?style=flat-square)](./docs/USAGE.md#2-install-the-pwa)
[![License: MIT](https://img.shields.io/badge/license-MIT-6366f1?style=flat-square)](./LICENSE)

<br />

**[📱 Launch Live PWA](https://harmonious-bunny-8dbee2.netlify.app)** · **[✨ Features](#-why-pokéclasseur)** · **[🗂️ Binder Engine](#-smart-physical-binder-engine)** · **[⚡ 30s Quickstart](#-quickstart-under-30-seconds)** · **[📖 ASD-STE100 Guide](./docs/USAGE.md)**

</div>

---

## ✨ Why PokéClasseur?

Organizing a full National Pokédex in real binders turns into spreadsheet math fast. **PokéClasseur** removes the friction: track your cards in seconds, see exact **binder → page → recto/verso → slot** coordinates, and unlock **152 badges** and **76 achievements** along the way — all offline on your phone.

| Pillar | What you get |
| :--- | :--- |
| **📖 Full National Pokédex (`#001`–`#1025`)** | All **11 regions** (Kanto → Paldea + Hisui & Meltan), French names, accent-insensitive search (`evoli` → `Évoli`, `#025`), instant 3-state cycle (**Manquant → En main → Rangé**), and rich detail sheets (types, weaknesses, base stats + BST, evolution lines, alternate forms, game entries). |
| **🗂️ Smart Physical Binder Engine** | Automatic coordinate calculation for **`3×3`**, **`3×4`**, and **`4×4`** double-sided pages, multi-volume regional overflow protection, interactive binder slots, and the **Family Rule** so evolution chains never split awkwardly across rows. |
| **🏆 Gamified Progression** | Live segmented dashboard ring, regional completion bars, **152 trainer/gym/league badges**, **76 global & regional achievements**, and swipeable unlock toasts. |
| **🍎 iOS-Native PWA Experience** | Built with React 19 + Vite 8, custom Service Worker with offline sprite caching, edge-swipe back navigation, translucent glass TabBar, sliding SegmentedControl, Vaul-style bottom sheet, WCAG AA contrast, and `prefers-reduced-motion` support. |

> [!NOTE]
> **UI Language & Scope:** The application interface and Pokédex names are in **French**. Physical binder slots follow the National Pokédex (`#001`–`#1025`); alternate forms (Mega, Gigantamax, regional forms) live inside each Pokémon's detail sheet by design.

---

## 🗂️ Smart Physical Binder Engine

Configure your real binders once in **Config**, and PokéClasseur computes every slot automatically:

| Setting | Default | Options |
| :--- | :---: | :--- |
| **Page Grid** | `3×3` (9 slots/side) | `3×3`, `3×4`, `4×4` |
| **Pages per Binder** | `11` (22 sides / 198 slots) | `5`–`40` double-sided pages |
| **Family Rule (`Règle famille`)** | `ON` | Keeps evolution chains grouped on the same row |
| **Regional Volumes** | Auto | Overflow creates a dedicated Volume 2 instead of colliding with the next region |

Tap any slot directly inside a binder page to cycle its status (**Manquant → En main → Rangé**) with live feedback.

---

## 🎨 Built-in High-Contrast Themes

All three dark themes are verified for **WCAG AA** contrast and dynamically sync the mobile browser / PWA status bar (`<meta name="theme-color">`):

| Theme | Palette | Accent |
| :--- | :--- | :--- |
| **`Shadow`** *(default)* | Deep obsidian slate (`#0a0a0f`) | Crimson red (`#e63946`) |
| **`Midnight`** | Cool indigo night (`#080c18`) | Electric sky (`#38bdf8`) |
| **`Ember`** | Warm volcanic dark (`#120b09`) | Golden amber (`#f59e0b`) |

---

## ⚡ Quickstart (Under 30 Seconds)

**Requires:** Node.js `20.19+` (or `22.12+`) and `pnpm 10+`.

```bash
# 1. Clone and install dependencies
git clone https://github.com/Boblebol/pokebinder.git
cd pokebinder
pnpm install

# 2. Start local dev server
pnpm dev

# 3. Run full quality gate (ESLint + native node:test + production build)
pnpm check
```

| Script | Purpose |
| :--- | :--- |
| `pnpm dev` | Starts Vite dev server (Service Worker disabled on `localhost`) |
| `pnpm lint` | Runs ESLint with segmented `browser` / `sw` / `node` globals |
| `pnpm test` | Runs zero-dependency native `node:test` suite (`tests/*.test.js`) |
| `pnpm build` | Builds production bundle into `dist/` and injects chunk list into `dist/sw.js` |
| `pnpm check` | Runs `lint` → `test` → `build` sequentially |
| `pnpm preview` | Serves the production build locally |

---

## 🏗️ Architecture

Zero servers. Zero accounts. Zero tracking. Everything stays in your browser's `localStorage` with one-click JSON backup and restore.

```mermaid
flowchart LR
    UI["React 19 PWA<br/>(5 Screens + iOS Motion)"] --> Store["localStorage<br/>(Collection, Binder Config, Theme)"]
    UI --> Data["Static Datasets (src/data)<br/>Lazy-loaded heavy chunks"]
    UI --> Engine["Pure Utils (src/utils)<br/>Binder Layout · Progression · Motion"]
    SW["Service Worker (public/sw.js)<br/>Build-injected App Shell + CDN Cache"] --> CDN["Official Sprites & Showdown CDNs"]
```

---

## 📖 Documentation

- **[`docs/USAGE.md`](./docs/USAGE.md)** — Complete user, configuration, PWA, and developer guide written in **ASD-STE100 (Simplified Technical English)** for maximum clarity.
- **[`CHANGELOG.md`](./CHANGELOG.md)** — Full version history (Keep a Changelog / SemVer).
- **[`CONTRIBUTING.md`](./CONTRIBUTING.md)** — Local workflow, commit conventions, and pull request checklist.
- **[`SECURITY.md`](./SECURITY.md)** — Vulnerability reporting policy.
- **[`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md)** — Community standards.

---

## 🏆 Contributors

<!-- CONTRIBDEX:START -->
<p align="center">
  <a href="https://github.com/Boblebol"><img src="./.contribdex/chibi/boblebol.svg" width="84" alt="Boblebol (PRISM · 216 pts)" /></a>
</p>
<p align="center"><sub><a href="https://github.com/Boblebol">@Boblebol</a></sub></p>
<!-- CONTRIBDEX:END -->

---

## ⚖️ Trademarks, License & Credits

- **License:** Released under the [**MIT License**](./LICENSE).
- **Trademarks:** PokéClasseur is an independent fan project and is not affiliated with Nintendo, Creatures, Game Freak, or The Pokémon Company. All Pokémon names, trademarks, and artwork belong to their respective owners.
- **Author & Credits:** Built by [Alexandre Enouf (`@Boblebol`)](https://github.com/Boblebol) · [Portfolio](https://alexandreenouf.fr). Interaction and motion design inspired by Apple HIG and [Emil Kowalski](https://emilkowal.ski/).

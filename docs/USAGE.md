# PokéClasseur Usage Guide

This guide explains how to use, install, configure, and develop PokéClasseur.
This document uses Simplified Technical English (ASD-STE100) for clarity.

---

## 1. Overview and Scope

PokéClasseur is an offline-first Progressive Web App (PWA) for Pokémon card collectors.
The application runs fully in your web browser without a backend server.
The application interface and Pokémon names are in French.

PokéClasseur includes these datasets:

- **1,025 Pokémon** from the National Pokédex (`#001` to `#1025`).
- **11 regions**: Kanto, Johto, Hoenn, Sinnoh, Unys, Kalos, Alola, Meltan / Melmetal, Galar, Hisui, and Paldea.
- **152 badges** covering gyms, leagues, rivals, and trainer encounters.
- **76 achievements** covering global milestones and regional goals.

> [!NOTE]
> Physical binder slots follow the National Pokédex (`#001` to `#1025`).
> Alternate forms (Mega, Gigantamax, and regional forms) appear inside each Pokémon detail sheet.
> Alternate forms do not use separate binder slots.

---

## 2. Install the PWA

Install PokéClasseur on your device for full-screen mode and offline access.

### 2.1 Install on iPhone or iPad (Safari)

1. Open [PokéClasseur](https://harmonious-bunny-8dbee2.netlify.app) in Safari.
2. Tap the **Share** button in the bottom bar.
3. Scroll down and tap **Add to Home Screen** (`Sur l'écran d'accueil`).
4. Tap **Add** (`Ajouter`).

### 2.2 Install on Android or Desktop (Chrome / Edge)

1. Open [PokéClasseur](https://harmonious-bunny-8dbee2.netlify.app) in Chrome or Edge.
2. Open the **Config** tab.
3. Tap **Installer PokéClasseur** in the PWA section.
4. Confirm the browser prompt.

### 2.3 Update the PWA

PokéClasseur checks for new versions automatically when you open the application.

When a new version is ready:

1. Tap the update banner at the bottom of the screen.
2. Wait for the application to reload.

To check for updates manually:

1. Open the **Config** tab.
2. Tap **Vérifier les mises à jour**.

> [!IMPORTANT]
> Updating the PWA refreshes cached application files only.
> Updates do not delete your collection data in `localStorage`.

---

## 3. Use the Pokédex

Open the **Pokédex** tab to browse, search, and update your collection.

### 3.1 Switch Views

- Tap **National** to view all 1,025 Pokémon in National Pokédex order.
- Tap **Régional** to filter the list by region.

### 3.2 Search and Filter

1. Type a name or number in the search field (for example, `evoli`, `Évoli`, or `#025`).
   The search ignores accents and leading `#` symbols.
2. Tap a status filter chip to narrow the list:
   - **Tous**: Shows all Pokémon.
   - **Rangé**: Shows cards placed in a physical binder.
   - **En main**: Shows cards you own but have not placed in a binder.
   - **Manquant**: Shows cards you do not own yet.
3. Tap **Effacer les filtres** if no Pokémon match your search.

### 3.3 Change a Card Status

Each Pokémon card has three states in this fixed cycle:

```text
Manquant (○) -> En main (✋) -> Rangé (✓) -> Manquant (○)
```

To cycle a card status from the grid:

1. Tap the status button at the bottom of a Pokémon tile.

### 3.4 Open a Pokémon Detail Sheet

1. Tap a Pokémon tile to open its detail sheet.
2. View the Pokémon types, weaknesses, base stats, Base Stat Total (BST), evolution chain, alternate forms, and game entries.
3. Tap any alternate form tab to compare its sprite, types, and base stats.
4. Tap **← Pokédex** or swipe right from the left edge of the screen to go back.

---

## 4. Use the Physical Binders

Open the **Classeurs** tab to see where each card belongs in your physical binders.

### 4.1 Understand Binder Coordinates

PokéClasseur calculates five coordinates for each Pokémon:

| Coordinate | Description |
| :--- | :--- |
| **Binder (`Classeur`)** | The region binder and volume number (for example, `Kanto` or `Kanto Vol. 2`). |
| **Page** | The physical sleeve number inside the binder. |
| **Side (`Recto` / `Verso`)** | The front (`Recto`) or back (`Verso`) side of the page. |
| **Row (`Ligne`)** | The horizontal row on the page. |
| **Column (`Colonne`)** | The vertical column on the page. |

### 4.2 Default Binder Configuration

| Parameter | Default Value | Allowed Range |
| :--- | :---: | :--- |
| Grid format | `3×3` (9 slots per side) | `3×3`, `3×4`, `4×4` |
| Pages per binder | `11` double-sided pages | `5` to `40` pages |
| Family Rule (`Règle famille`) | Enabled (`true`) | Enabled or disabled |

### 4.3 How the Family Rule Works

When the **Family Rule** is enabled, PokéClasseur checks each evolution chain before it places a Pokémon.
If an evolution chain would split across two rows, PokéClasseur moves the chain to the start of the next row.
This rule keeps related evolutions visually aligned on your binder pages.

### 4.4 Regional Volume Overflow

If a region needs more pages than `pagesPerBinder`, PokéClasseur creates a second volume for that region.
The overflow never overwrites Page 1 of the next region.

### 4.5 Update Status from a Binder Page

1. Select a region binder and page.
2. Tap any occupied slot on the page.
3. PokéClasseur cycles the card status and shows a brief confirmation toast.

---

## 5. Track Stats, Badges, and Achievements

### 5.1 Dashboard (`Stats` Tab)

Open the **Stats** tab to monitor your progress:

- View the segmented completion ring (**Rangé**, **En main**, **Manquant**).
- Switch between **Tout** (all regions) and a single region.
- Inspect the horizontal regional completion bars in **Tout** view.
- Check honest percentage values: `100%` appears only when all cards are complete, and `0%` appears only when zero cards are collected.

### 5.2 Export a Missing List for Cardmarket (Wants)

Use the Cardmarket Wants tool to copy a clean list of missing Pokémon (one Pokémon per line):

1. Open the tool from **Pokédex** (`📋 Wants`) or from **Stats** (`📋 Liste de manquants (Cardmarket)`).
2. Uncheck the regions you do not want (all 11 regions are checked by default).
3. Enable reduction filters if needed:
   - **Familles à compléter uniquement**: Keeps only missing evolutions from families where you already own at least one card across the full Pokédex.
   - **Légendaires uniquement**: Keeps only legendary groups.
   - **Inclure « En main »**: Adds cards marked `En main`.
4. Uncheck individual Pokémon in the list to exclude them manually.
5. Select the output language (**Anglais (Cardmarket)** by default, or **Français**) and line format (**Nom seul** or **Decklist `1 `**).
6. Tap **Copier la liste** (or each **Lot** button when the list exceeds the 150-card Cardmarket Wants limit).

### 5.2 Badges and Achievements (`Succès` Tab)

Open the **Succès** tab to track unlockable goals:

- **152 badges**: Gym leaders, Kahunas, Trial Captains, Elite Four, Champions, and rivals.
- **76 achievements**:
  - Tap **🏆 Global** to view the 38 global achievements.
  - Tap **Régional** to view the 38 regional achievements.
- Filter by category (such as starters, professors, gyms, types, or Pokédex milestones).
- Tap any badge card to open its trainer details and required Pokémon team.

When you unlock a badge or achievement, a toast notification appears at the top of the screen.
Swipe up on the toast or tap `✕` to dismiss it.

---

## 6. Back Up and Restore Your Collection

PokéClasseur stores all user data locally in your browser's `localStorage`.

> [!WARNING]
> Clearing site data in your browser deletes your local collection permanently.
> Export a JSON backup regularly to protect your data.

### 6.1 Export a Backup

1. Open the **Stats** tab.
2. Scroll to the **Sauvegarde** section.
3. Tap **Exporter JSON**.
4. Save the downloaded `.json` file to a safe location (such as iCloud Drive or Google Drive).

### 6.2 Import a Backup

1. Open the **Stats** tab.
2. Scroll to the **Sauvegarde** section.
3. Tap **Importer JSON**.
4. Select your `.json` backup file.

PokéClasseur validates every entry before it applies the import:

- Only valid Pokémon IDs (`1` to `1025`) are accepted.
- Only valid card statuses (`missing`, `in_hand`, `in_binder`) are accepted.
- Invalid or corrupted JSON files are rejected without changing your current collection.

### 6.3 Local Storage Keys

| Key | Content |
| :--- | :--- |
| `pokeclasseur_collection` | Map of Pokémon IDs to card statuses. |
| `pokeclasseur_bcfg` | Binder grid format, pages per binder, and Family Rule setting. |
| `pokeclasseur_theme` | Active theme ID (`shadow`, `midnight`, or `ember`). |
| `pokeclasseur_tour_completed` | Flag indicating whether the onboarding tour was completed. |
| `pokeclasseur_last_update_check` | Timestamp of the last manual PWA update check. |

---

## 7. Configure the App

Open the **Config** tab to customize PokéClasseur:

- **Theme**: Choose `Shadow`, `Midnight`, or `Ember`. All themes meet WCAG AA contrast standards.
- **Binder Layout**: Change the grid format (`3×3`, `3×4`, `4×4`), pages per binder, or Family Rule.
- **Product Tour**: Tap **Relancer le guide** to replay the interactive onboarding tour at any time.
- **Reset Collection**: Tap **Réinitialiser la collection** and confirm in the bottom sheet. Swipe down on the sheet to cancel.
- **Accessibility**: PokéClasseur respects your system `prefers-reduced-motion` and `prefers-reduced-transparency` settings automatically.

---

## 8. Local Development

### 8.1 Prerequisites

Make sure that your system meets these requirements:

- **Node.js** version `20.19.0+` or `22.12.0+`.
- **pnpm** version `10.0.0+`.
- **Git** installed on your system.

### 8.2 Setup

1. Clone the repository.
   ```bash
   git clone https://github.com/Boblebol/pokebinder.git
   cd pokebinder
   ```
2. Install the dependencies.
   ```bash
   pnpm install
   ```
3. Start the development server.
   ```bash
   pnpm dev
   ```

> [!NOTE]
> The Service Worker does not register on `localhost`.
> This prevents stale caches during local development.
> Test full offline PWA behavior on an HTTPS preview such as Netlify.

### 8.3 Commands

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Starts the Vite development server. |
| `pnpm lint` | Runs ESLint across source, scripts, tests, and Service Worker files. |
| `pnpm test` | Runs the native `node:test` unit test suite (`tests/*.test.js`). |
| `pnpm build` | Builds the production bundle in `dist/` and injects chunk URLs into `dist/sw.js`. |
| `pnpm check` | Runs `pnpm lint`, `pnpm test`, and `pnpm build` in order. |
| `pnpm preview` | Serves `dist/` locally to inspect the production build. |

---

## 9. Project Structure and Data Maintenance

### 9.1 Directory Map

```text
src/
  App.jsx                 Global state, localStorage, PWA updates, navigation
  main.jsx                React entry point
  index.css               Design tokens, fluid PWA layout, iOS motion curves
  components/             PkCard, PkDetail, PkImg, TabBar, UnlockToast, ProductTour
  hooks/                  usePresence, useSwipeDismiss
  screens/                PokedexScreen, BindersScreen, SuccesScreen, DashboardScreen, SettingsScreen
  data/                   Static Pokémon, regions, evolutions, stats, badges, achievements
  utils/                  binder.js, storage.js, progression.js, color.js, motion.js, assets.js
public/
  sw.js                   Offline Service Worker
  manifest.json           Web App Manifest
  fonts/                  Self-hosted DM Sans and Press Start 2P fonts
scripts/
  update_data.py          Python CLI to inspect and synchronize PokéAPI datasets
tests/
  core.test.js            Binder math, storage validation, color, progression tests
  data-integrity.test.js  Dataset schema and referential integrity tests
  motion.test.js          Gesture physics tests
```

### 9.2 Update Static Datasets

Use `scripts/update_data.py` with `uv` to inspect or refresh static data in `src/data/`:

```bash
# Check current dataset coverage
uv run scripts/update_data.py status

# Synchronize from local file_imports/pokevault_bundle.json and PokéAPI
uv run scripts/update_data.py sync
```

Files inside `file_imports/` are ignored by Git and are not required to run the app.

---

## 10. Deployment and Repository Security

### 10.1 Netlify Deployment

`netlify.toml` defines the production build and security headers:

- **Build command**: `pnpm build`
- **Publish directory**: `dist`
- **SPA redirect**: Routes all paths to `/index.html` with status `200`.
- **Security headers**: Enforces `Content-Security-Policy` (allowing official Pokémon, Showdown, GitHub, and Bulbagarden image CDNs in `img-src` and `connect-src`), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
- **Cache headers**: Serves `/sw.js` with `no-cache` so browsers detect updates immediately.

### 10.2 Repository Governance

The `main` branch is protected by a GitHub Ruleset (`Protect main`), `.github/CODEOWNERS` (`@Boblebol`), and `.github/workflows/branch-guard.yml`:

- Direct pushes to `main` from external contributors are blocked.
- Pull requests require CI (`Lint, test and build`), `Verify Authorized Actor`, and `@Boblebol` code owner approval.
- Repository administrators retain bypass permissions.
- Contributor cards in `README.md` are updated automatically in **chibi-only mode** (`--mode chibi --no-binder`) via `.github/workflows/contribdex.yml`.

---

## 11. Troubleshooting

> [!WARNING]
> **The PWA shows an older version after a release**
> - **Cause**: The browser has not activated the waiting Service Worker yet.
> - **Solution**: Open **Config** and tap **Vérifier les mises à jour**, or close the PWA completely and open it twice.

> [!WARNING]
> **Pokémon or trainer images do not load offline**
> - **Cause**: You have not viewed those images while online yet, so the Service Worker has not cached them.
> - **Solution**: Browse the Pokédex or Succès tabs once while connected to the internet. The Service Worker caches images automatically as they load.

> [!CAUTION]
> **The collection disappeared after clearing browser data**
> - **Cause**: PokéClasseur stores data in `localStorage`, which browsers erase when you clear site storage.
> - **Solution**: Open **Stats**, tap **Importer JSON**, and select your most recent backup file.

> [!WARNING]
> **JSON import fails with a validation error**
> - **Cause**: The file is not valid JSON or contains unsupported Pokémon IDs or status values.
> - **Solution**: Export a fresh backup from **Stats → Exporter JSON** and verify the file structure before importing.

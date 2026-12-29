# Changelog

Tous les changements notables de PokéClasseur sont suivis ici.

Le changelog affiché dans l'application est maintenu dans `src/data/changelog.js` et présenté dans l'écran Config. Ce fichier Markdown sert au dépôt open source, aux releases GitHub et à la lecture de l'historique depuis les tags Git.

## [4.3.0] - 2026-12-29

### Ajouté

- **Pack Impression PDF A4 300 dpi (Cartes Lore & Feuilles de chapitres)** :
  - Ajout dans `public/printables/` des **Feuilles de chapitres A4** (11 régions : jaquettes officielles, carte de région, plage Pokédex, starters & légendaires) et des **9 planches régionales 3×3** (181 cartes Lore 63×88 mm avec traits de coupe externes et repère d'emplacement exact pour combler les trous 3×3 Famille + Légendaires).
  - Ajout des scripts de génération (`scripts/generate_printables.mjs` et `scripts/printables_lore.mjs`).
  - **Téléchargement depuis la PWA** :
    - Section dédiée **Pack Impression (PDF A4 · 300 dpi)** dans **Config** (`SettingsScreen`) juste sous les règles de classeur (Feuilles de chapitres + liste dépliable des 9 régions).
    - Bouton contextuel **`🖨️ Lore PDF`** / **`🖨️ Chapitre`** directement dans l'en-tête de chaque région dans **Classeurs** (`BindersScreen`).
- **PWA & Réseau** : bypass Service Worker sur `/printables/*` (évite de saturer le cache mobile avec les 38 Mo de PDFs) + headers de cache long Netlify dans `netlify.toml` + test d'intégrité vérifiant la présence des 10 PDFs.

## [4.2.0] - 2026-12-29

### Ajouté

- **Liste de manquants Cardmarket (Wants)** :
  - Accessible depuis le **Pokédex** (`📋 Wants`) et depuis **Stats** (`📋 Liste de manquants (Cardmarket)`).
  - Filtres de réduction progressifs : décochage des 11 régions (`Tout cocher` / `Tout décocher`), **Familles à compléter uniquement** (multi-régions pris en compte), **Légendaires uniquement**, **Inclure « En main »**, et sélection/désélection individuelle par Pokémon.
  - Format prêt à coller (un Pokémon par ligne) : **Anglais officiel Cardmarket** par défaut (table locale 1 025 noms chargée en lazy-load, apostrophes ASCII normalisées) ou **Français**, avec option **Decklist (`1 `)**.
  - Gestion de la limite Cardmarket de **150 cartes par Wants** : découpage automatique en lots (`Lot 1`, `Lot 2`, …) avec suivi des lots déjà copiés, repli presse-papiers iOS/PWA et aperçu texte repliable.
- **Tests & Documentation** : 7 nouveaux tests unitaires (`tests/wants.test.js` + intégrité `POKEMON_NAMES_EN`) et section ASD-STE100 ajoutée dans `docs/USAGE.md`.

## [4.1.0] - 2026-12-29

### Ajouté

- **Règle légendaires (`Config`)** : nouvelle option juste sous la **Règle famille** pour regrouper automatiquement les duos et trios légendaires consécutifs sur une même ligne (Oiseaux légendaires, Bêtes légendaires, Trio Météo, Gardiens des Lacs, Lames de la Justice, Trio Aura, Trio Couronne, Koraidon/Miraidon, ainsi que les quatuors Tokos & Trésors du Fléau en grille 4 colonnes) — zéro page supplémentaire en 3×3 et 100 % rétrocompatible (désactivée par défaut).

## [4.0.3] - 2026-12-21

### Corrigé

- **Écran noir au démarrage (React Error #527)** : alignement strict de `react-dom` sur `19.2.7` pour correspondre à `react` `19.2.7` (la PR Dependabot #5 avait mis à jour `react` sans `react-dom`).
- **Garde-fous CI & Dependabot** : ajout d'un test unitaire vérifiant l'égalité exacte `react === react-dom` et groupement des paquets React dans `.github/dependabot.yml`.

## [4.0.2] - 2026-12-15

### Modifié

- **Mise à jour des dépendances** : `react` `19.2.7`, `@types/react` `19.2.17`, `vite` `8.1.4`, `eslint` `10.7.0`, `eslint-plugin-react-refresh` `0.5.8`, `globals` `17.15.0`.
- **CI & Gouvernance GitHub** : mise à jour des GitHub Actions épinglées par SHA vers `actions/checkout@v7.0.1` et `actions/setup-node@v7.2.0`, ajout de `CODEOWNERS`, du workflow `branch-guard.yml` et de la protection de `main` avec bypass Admin.
- **Documentation & ContribDex** : refonte du `README.md`, ajout du guide complet `docs/USAGE.md` conforme à la norme **ASD-STE100**, et intégration de la carte contributeur **ContribDex** en mode Chibi uniquement.

## [4.0.1] - 2026-12-14

### Corrigé

- **Transition d'ouverture des fiches Pokémon & Badges (`usePresence`, `PkDetail`, `BadgeDetail`)** :
  - Suppression de l'annulation du double `requestAnimationFrame` dans `usePresence` (causée par `mounted` dans les dépendances de `useEffect`).
  - Décalage du focus clavier après l'animation avec `{ preventScroll: true }` pour empêcher WebKit/iOS de forcer le scroll vers le bouton hors-écran pendant le slide-in.
  - Décalage du chargement dynamique des données lourdes (`pokedexEntries.js`, ~770 Ko) après la fin de l'animation de 320 ms pour garantir 60 fps à l'ouverture.
- **Swipe-to-dismiss sans flash (`useSwipeDismiss`, `UnlockToast`)** : maintien de la position hors-écran jusqu'au démontage (plus de retour éclair à `0` avant disparition) et clé unique par toast en file d'attente.

## [4.0.0] - 2026-12-14

### Ajouté

- **NavigationStack iOS & Edge-Swipe Back** (`PkDetail`, `BadgeDetail`, `usePresence`, `useSwipeDismiss`) : transitions push/pop asymétriques (`320ms` entrée / `210ms` sortie, courbe iOS `cubic-bezier(0.32, 0.72, 0, 1)`), geste de retour depuis le bord gauche avec suivi 1:1 du doigt, projection d'inertie et assombrissement synchronisé de l'arrière-plan.
- **Toasts façon Sonner / Dynamic Island (`UnlockToast`)** : glisser vers le haut pour fermer avec suivi 1:1, transitions d'entrée/sortie douces et effet de pile visuelle quand plusieurs déblocages se succèdent.
- **Bottom Sheet iOS (style Vaul)** sur la confirmation de réinitialisation (`SettingsScreen`) : ouverture depuis le bas, grabber iOS, fond flouté synchronisé et glisser vers le bas pour fermer.
- **Segmented Control glissant (`UISegmentedControl`)** sur Pokédex et Succès (`National` / `Régional`) animé en GPU (`translate3d`).
- **TabBar translucide iOS (`UIVisualEffectView`)** : matériau `backdrop-filter: blur(22px) saturate(180%)`, icônes pleines sur l'onglet actif avec micro-pop et prise en charge `prefers-reduced-transparency`.
- **En-têtes réactifs au scroll** (`PokedexScreen`, `BindersScreen`, `SuccesScreen`) : séparateur subtil et verre translucide dès que la liste défile dessous.
- **Suite de tests unitaires motion** (`tests/motion.test.js`) couvrant `rubberband`, `project` et `shouldDismissGesture` (17 tests au total).

### Modifié

- **Animations 100 % GPU sans layout thrash** : `UISwitch` migré de `left` vers `transform: translate3d` (+ étirement subtil au toucher), barres de stats `PkDetail` et progression classeur migrées de `width` vers `transform: scaleX`, suppression de `transition: all` sur le backdrop de `ProductTour`.
- **Ergonomie mobile native** : `:hover` cantonné à `@media (hover: hover) and (pointer: fine)` (zéro sticky hover sur iPhone), `touch-action: manipulation`, `overscroll-behavior: contain` sur les zones scrollables, micro-pop sur les changements de statut (`○ → ✋ → ✓`).
- **Accessibilité motion (`prefers-reduced-motion`)** : remplacement des translations et rebonds par des fondus `opacity` doux (`150ms`) tout en préservant les retours visuels d'état.

## [3.0.4] - 2026-12-14

### Corrigé

- **Barre supérieure des fiches Pokémon & Badges (`PkDetail`, `BadgeDetail`)** : suppression du double dégradé `linear-gradient(180deg)` qui créait une coupure franche et un effet de fondu inversé sous la barre de statut. La barre d'actions passe en fond uni `theme.bg` avec séparateur subtil, et le halo coloré devient un `radial-gradient` doux centré derrière le sprite.

## [3.0.3] - 2026-12-14

### Corrigé

- **En-tête PWA iOS (iPhone 17 / Dynamic Island)** : suppression du bandeau `#000000` avec bordure (remplacé par un fond `var(--bg)` uni sans rupture visuelle) et ajout de `+20px` de dégagement sous `env(safe-area-inset-top)` en mode PWA mobile (`display-mode: standalone` + `pointer: coarse`) pour descendre les en-têtes et toasts sous le dégradé système iOS.

## [3.0.2] - 2026-12-14

### Corrigé

- **Bande noire sous la barre de navigation en PWA iOS** : suppression de `height: 100%` sur `#root` (qui court-circuitait `bottom: 0` en mode `black-translucent` sur iOS standalone) et passage explicite en `100vh` / `100lvh` sous `@media (display-mode: standalone)` pour que la `TabBar` descende jusqu'au bord physique inférieur derrière la Home Indicator.
- **Barre de statut iPhone 17 / Dynamic Island** : ajout d'un bandeau `.pwa-status-bar` dédié (`height: env(safe-area-inset-top)`, fond `#000000`, séparateur subtil) afin de détacher proprement la barre système de l'en-tête applicatif tout en restant à `0px` hors mode PWA à encoche.

## [3.0.1] - 2026-12-14

### Corrigé

- **Affichage des sprites Pokémon, dresseurs et badges en PWA** : ajout des 4 CDN d'images (`assets.pokemon.com`, `raw.githubusercontent.com`, `play.pokemonshowdown.com`, `archives.bulbagarden.net`) dans la directive CSP `connect-src` de `netlify.toml` (indispensable pour les `fetch()` interceptés par le Service Worker `sw.js`) + fallback hors-ligne propre dans `sw.js`.
- **Barre du haut en mode PWA standalone (iOS)** : application de `env(safe-area-inset-top)` directement sur `.app-shell` avec synchronisation du fond `html`/`body` sur le thème actif afin que les en-têtes et le contenu défilant ne se fondent plus dans la barre de statut / Dynamic Island.

## [3.0.0] - 2026-12-14

### Ajouté

- Suite de tests automatisés native (`node:test` via `pnpm test`) couvrant le moteur de classeurs, la validation d'import/stockage, les couleurs, la progression et l'intégrité des 1 025 Pokémon, 152 badges et 76 succès, intégrée à la CI GitHub Actions.
- Section **Crédits & À propos** dans l'écran Config avec les liens vers le portfolio, le Lab, le blog, le dépôt GitHub, LinkedIn et le contact d'Alexandre Enouf.
- Graphique horizontal de complétion par région dans la vue « Tout » du Tableau de bord, et jauge circulaire segmentée compacte (Rangé / En main / Manquant).
- En-têtes de sécurité HTTP dans `netlify.toml` (CSP strict, `frame-ancestors 'none'`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).
- Injection automatique au build des chunks `dist/assets/*` dans le Service Worker (`public/sw.js`) pour un vrai fonctionnement hors-ligne.

### Amélioré

- **Design System & Responsive** : tokens CSS unifiés (`--*`), suppression du cadre iPhone figé `390×844` au profit d'un viewport fluide `100dvh` avec `env(safe-area-inset-*)`, suppression des halos néon excessifs.
- **Accessibilité (WCAG AA)** : réactivation du pinch-to-zoom, contrastes AA sur les 3 thèmes (`--accent-fg`), textes secondaires et les 6 badges de types sombres, contrôles convertis en `<button>` / `role="switch"`, focus visible `:focus-visible`, `prefers-reduced-motion`, modales accessibles (Escape + focus), icônes SVG unifiées dans la barre de navigation et indicateurs compatibles daltonisme.
- **Performance** : réduction de ~65 % du bundle JS initial (lazy-loading des écrans secondaires + chargement à la demande de `PDEX`, `POKEMON_FORMS` et `PKM_DETAILS`), `React.memo` sur `PkCard`, `useDeferredValue`, `content-visibility: auto`, skeletons d'images et persistance `localStorage` debouncée.
- **UX & Guide d'accueil** : recherche insensible aux accents et au préfixe `#`, input recherche `16px` (anti-zoom iOS), file d'attente pour les toasts simultanés, modale de confirmation intégrée pour la réinitialisation, bandeau de modifications non enregistrées dans Config, et `ProductTour` corrigé (spotlight sans double assombrissement).

### Corrigé

- **Succès globaux (38/76)** : l'onglet « 🏆 Global » de l'écran Succès affiche désormais bien tous les succès globaux (`region === 'global'`), qui ne polluent plus l'onglet « Tout » régional.
- **Catégories orphelines** : rattachement des 7 succès `'pokedex'` et des 9 badges Alola (`Kahuna` / `Capitaine`) à leurs catégories dédiées, et normalisation à la source de la région d'Albert (`johto` → `gs`).
- **Débordement de classeurs** : ouverture d'un volume supplémentaire (`A2`, `A3`, …) sans jamais écraser la page 1 de la région suivante.
- **Import JSON & stockage** : validation stricte (allowlist IDs/statuts, protection prototype) et `try/catch` sur `localStorage`.
- **Couleurs & médias** : correction de `hexToRgba` sur les canaux `00`, prévention des boucles infinies `onError`, nettoyage du listener `controllerchange` SW et révocation asynchrone de `URL.createObjectURL` lors de l'export.
- **Arrondis & KPIs** : pourcentages honnêtes (`1%–99%` entre 0 et 100 %), KPIs de l'écran Succès synchronisés avec le filtre catégorie actif, et évaluation de toutes les rencontres (`encounters`) pour les badges.

### Supprimé

- Code mort et assets inutilisés (`BadgesScreen.jsx`, `TrainersScreen.jsx`, `PokéClasseur Standalone.html`, `gamePokedexes.js`, `generate-badges.js`, `hero.png`, `icons.svg`, subsets cyrillique/grec).
- Pont `postMessage('*')` et panneau caché `Tweaks`.

## [2.2.0] - 2026-07-13

### Ajouté

- Documentation open source complète : contribution, sécurité, code de conduite et changelog public.
- GitHub Actions pour valider `pnpm lint` et `pnpm build` sur `main` et les pull requests.
- Dependabot pour les dépendances npm et les actions GitHub.
- Templates GitHub pour bug reports, feature requests et pull requests.
- Metadata npm/repo dans `package.json`, avec engines Node/pnpm et commande `pnpm check`.

### Amélioré

- README restructuré avec badges, architecture, données, stockage local, contribution et disclaimer de marques.
- `.gitignore` renforcé pour caches, environnements locaux et artefacts de build.
- ESLint stabilisé pour que la CI reflète l'état réel du dépôt.

### Corrigé

- Suppression de petites erreurs lint existantes : variables inutilisées, hook conditionnel dans le guide, dépendances `useMemo` inutiles.
- Suppression d'une clé dupliquée dans la map d'assets de badges.

## [2.1.0] - 2026-06-03

### Ajouté

- Guide d'accueil interactif avec spotlight dynamique sur les vrais éléments de l'application.
- Bulles d'information contextuelles avec positionnement intelligent.
- Recalcul du spotlight au scroll et au redimensionnement.

### Amélioré

- Défilement automatique vers les éléments hors champ pendant le guide.
- Zone spotlight interactive pour conserver les interactions utiles pendant l'onboarding.

## [2.0.7] - 2026-05-27

### Corrigé

- Avatars de dresseurs, Conseil 4, rivaux et champions sur Pokémon Showdown.
- Fallbacks d'images pour dresseurs et badges manquants.

## [2.0.6] - 2026-05-27

### Ajouté

- Navigation depuis les cartes du dashboard vers la page Succès avec le bon filtre régional.

### Amélioré

- Calculs des objectifs régionaux et des badges sur toutes les régions supportées.
- Descriptions Pokédex affichées dans un tableau vertical plus lisible.
- Alignement visuel des cartes Pokémon dans la grille.

## [2.0.5] - 2026-05-27

### Ajouté

- Changelog consultable depuis le panneau PWA des réglages.
- Filtre de succès spéciaux.
- Cartes de statistiques cliquables vers les succès correspondants.

### Amélioré

- Version affichée dynamiquement depuis le changelog in-app.
- Avertissement quand la règle famille implique 11 pages pour Kanto et Unys.

## [2.0.4] - 2026-05-27

### Corrigé

- Placement de Mewtwo, Mew et des derniers Pokémon d'Unys dans les classeurs.
- Migration automatique des configurations de classeur existantes vers 11 pages.

## [2.0.3] - 2026-05-26

### Ajouté

- Interaction directe dans les classeurs : tap sur une case pour cycler le statut.
- Feedback tactile au tap sur les cases.

## [2.0.2] - 2026-05-26

### Amélioré

- Retour depuis une fiche Pokémon sans perdre la position dans la grille.
- Alignement automatique du Pokémon consulté au retour dans le Pokédex.

## [2.0.1] - 2026-05-26

### Ajouté

- Guide d'installation iOS/Safari dans les réglages.

### Amélioré

- Overlay du tour ajusté pour ne pas couvrir la barre d'onglets.

## [2.0.0] - 2026-05-26

### Ajouté

- Guide d'accueil interactif pour les nouvelles collections vides.
- Bouton de rejeu du guide depuis les réglages.

## [1.2.0] - 2026-05-26

### Amélioré

- Système unifié de floutage/verrouillage pour Progression, Collection et Secrets.
- Succès secrets masqués jusqu'au déblocage.
- Progression des objectifs de collection toujours lisible.

## [1.1.9] - 2026-05-26

### Ajouté

- Panneau PWA dans les réglages avec état en ligne/hors ligne, dernière vérification et recherche de mise à jour.

## [1.1.8] - 2026-05-26

### Ajouté

- Maîtrises de type.
- Paliers Pokédex enrichis.
- Succès starters et légendaires.
- Évaluations des professeurs régionaux.

## [1.1.7] - 2026-05-26

### Ajouté

- Succès de familles complètes pour les starters de toutes les générations.

### Corrigé

- Filtres régionaux et affichage des têtes de professeurs dans les succès.

## [1.1.6] - 2026-05-26

### Amélioré

- Fiches de badges avec tête du champion et illustration du badge.
- Notifications de déblocage avec les deux visuels.

## [1.1.5] - 2026-05-26

### Ajouté

- Images officielles pour cartes de succès et notifications.
- Avatars Showdown pour champions, Conseil 4 et rivaux.
- Médailles de badges depuis Bulbapedia.

## [1.1.4] - 2026-05-26

### Ajouté

- Notifications toast lors du déblocage de badges et succès.
- Détection et installation des mises à jour PWA.

## [1.1.3] - 2026-05-25

### Amélioré

- Installabilité PWA avec icônes PNG.
- Initialisation de collection par défaut plus robuste.

## [1.1.2] - 2026-05-25

### Ajouté

- Descriptions Pokédex françaises complètes par version depuis PokéAPI.

## [1.1.1] - 2026-05-25

### Ajouté

- Import de descriptions Pokédex complètes.

### Amélioré

- CLI `scripts/update_data.py` pour l'import et la mise à jour des données.

## [1.1.0] - 2026-05-25

### Ajouté

- Restructuration des succès et badges.
- Filtres de catégories.
- Progression par région.

## [1.0.0] - 2026-05-24

### Ajouté

- Première version modulaire React/Vite.
- PWA offline, polices locales, manifest et configuration Netlify.
- Données statiques et structure initiale des écrans.

[2.2.0]: https://github.com/Boblebol/pokebinder/releases/tag/v2.2.0
[2.1.0]: https://github.com/Boblebol/pokebinder/releases/tag/v2.1.0
[2.0.7]: https://github.com/Boblebol/pokebinder/releases/tag/v2.0.7
[2.0.6]: https://github.com/Boblebol/pokebinder/releases/tag/v2.0.6
[2.0.5]: https://github.com/Boblebol/pokebinder/releases/tag/v2.0.5
[2.0.4]: https://github.com/Boblebol/pokebinder/releases/tag/v2.0.4
[2.0.3]: https://github.com/Boblebol/pokebinder/releases/tag/v2.0.3
[2.0.2]: https://github.com/Boblebol/pokebinder/releases/tag/v2.0.2
[2.0.1]: https://github.com/Boblebol/pokebinder/releases/tag/v2.0.1
[2.0.0]: https://github.com/Boblebol/pokebinder/releases/tag/v2.0.0
[1.2.0]: https://github.com/Boblebol/pokebinder/releases/tag/v1.2.0
[1.1.9]: https://github.com/Boblebol/pokebinder/releases/tag/v1.1.9
[1.1.8]: https://github.com/Boblebol/pokebinder/releases/tag/v1.1.8
[1.1.7]: https://github.com/Boblebol/pokebinder/releases/tag/v1.1.7
[1.1.6]: https://github.com/Boblebol/pokebinder/releases/tag/v1.1.6
[1.1.5]: https://github.com/Boblebol/pokebinder/releases/tag/v1.1.5
[1.1.4]: https://github.com/Boblebol/pokebinder/releases/tag/v1.1.4
[1.1.3]: https://github.com/Boblebol/pokebinder/releases/tag/v1.1.3
[1.1.2]: https://github.com/Boblebol/pokebinder/releases/tag/v1.1.2
[1.1.1]: https://github.com/Boblebol/pokebinder/releases/tag/v1.1.1
[1.1.0]: https://github.com/Boblebol/pokebinder/releases/tag/v1.1.0
[1.0.0]: https://github.com/Boblebol/pokebinder/releases/tag/v1.0.0

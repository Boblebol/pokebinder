// ── Changelog PokéClasseur ─────────────────────────────────────────────────
export const CHANGELOG = [
  {
    version: '4.3.0',
    date: '2026-12-29',
    title: 'Pack Impression PDF (Cartes Lore & Chapitres)',
    items: [
      '🖨️ Télécharge les Feuilles de chapitres A4 (11 régions) et les 181 Cartes Lore 63×88 mm (9 régions, 300 dpi, traits de coupe externes) directement depuis Config ou l\'en-tête de chaque Classeur',
      '⚡ Service Worker mis à jour pour exclure les PDFs lourds du cache hors-ligne PWA (zéro surcharge de stockage mobile)',
    ],
  },
  {
    version: '4.2.0',
    date: '2026-12-29',
    title: 'Liste de Manquants Cardmarket (Wants)',
    items: [
      '📋 Nouvel outil « Liste Cardmarket » accessible depuis le Pokédex (Wants) et Stats : copie tes Pokémon manquants (1 par ligne) en 1 tap',
      '🎛️ Filtres de réduction : décochage par région, familles à compléter uniquement (multi-régions inclus), légendaires uniquement, inclure « En main » et cases individuelles',
      '🌍 Noms anglais officiels par défaut (ou français), format Nom seul ou Decklist (1 ), découpage auto par lots de 150 (limite Cardmarket) + aperçu texte de secours',
    ],
  },
  {
    version: '4.1.0',
    date: '2026-12-29',
    title: 'Règle Légendaires dans les Classeurs',
    items: [
      '✨ Nouvelle option « Règle légendaires » sous la Règle famille dans Config : aligne automatiquement les duos et trios légendaires sur une même ligne (+0 page en 3×3, quatuors inclus en 4 colonnes)',
    ],
  },
  {
    version: '4.0.3',
    date: '2026-12-21',
    title: 'Correctif Écran Noir au Démarrage (React 19.2.7)',
    items: [
      '🐛 Alignement de react-dom sur 19.2.7 (corrige le crash React #527 causant un écran noir au chargement)',
      '🛡️ Garde-fou CI + groupement Dependabot pour empêcher toute désynchronisation future entre react et react-dom',
    ],
  },
  {
    version: '4.0.2',
    date: '2026-12-15',
    title: 'Maintenance, Dépendances & Documentation',
    items: [
      '📦 Mise à jour de la stack (React 19.2.7, Vite 8.1.4, ESLint 10.7, GitHub Actions v7)',
      '🛡️ Sécurisation du dépôt (CODEOWNERS, Branch Guard, ContribDex Chibi) & guide d\'utilisation complet (ASD-STE100)',
    ],
  },
  {
    version: '4.0.1',
    date: '2026-12-14',
    title: 'Correctif Fluidité Ouverture Fiches Pokémon',
    items: [
      '🍎 Ouverture fluide à 60 fps des fiches Pokémon & Badges : suppression du double déclenchement d\'animation, du saut de focus iOS et du chargement bloquant pendant le slide-in',
      '👆 Swipe retour & fermeture de toasts sans flash de retour avant disparition',
    ],
  },
  {
    version: '4.0.0',
    date: '2026-12-14',
    title: 'Animations & Gestes Natifs iOS (Emil Kowalski)',
    items: [
      '🍎 Navigation iOS fluide : animations d\'entrée/sortie sur les fiches Pokémon & Badges + geste retour depuis le bord gauche (edge-swipe) avec suivi 1:1 du doigt',
      '🪟 TabBar translucide façon iOS (blur + icônes remplies actives), Segmented Control glissant (National/Régional) et en-têtes glass au scroll',
      '🔔 Toasts de déblocage façon Dynamic Island / Sonner (glisser vers le haut pour fermer + pile visuelle) et Bottom Sheet iOS (style Vaul) sur la réinitialisation',
      '⚡ Animations 100 % GPU (UISwitch, barres de stats à la volée, progression classeur), zéro sticky-hover sur iPhone et support propre de prefers-reduced-motion & prefers-reduced-transparency',
    ],
  },
  {
    version: '3.0.4',
    date: '2026-12-14',
    title: 'Barre Supérieure Fiche Pokémon & Badges',
    items: [
      '🎨 Suppression du double dégradé inversé dans la barre du haut des fiches Pokémon et dresseurs : barre d\'actions unie assortie au thème + halo radial doux centré derrière le sprite',
    ],
  },
  {
    version: '3.0.3',
    date: '2026-12-14',
    title: 'Ajustement Haut de Page PWA iOS',
    items: [
      '🔝 Abaissement de l\'en-tête (+20px sous `safe-area-inset-top`) et fond uni `var(--bg)` sans bordure ni décalage noir pour éliminer l\'effet de fondu sous la Dynamic Island (iPhone 17)',
    ],
  },
  {
    version: '3.0.2',
    date: '2026-12-14',
    title: 'Correctif Plein Écran & Safe-Areas iPhone PWA',
    items: [
      '📱 Suppression de la bande noire sous la barre de navigation en mode PWA iOS (`100lvh` en standalone + retrait du `height: 100%` qui bloquait `bottom: 0`)',
      '🔝 Bandeau de barre de statut dédié `#000000` avec séparateur subtil sous la Dynamic Island (iPhone 17) pour ne plus fondre l\'en-tête dans le haut du téléphone',
    ],
  },
  {
    version: '3.0.1',
    date: '2026-12-14',
    title: 'Correctif Assets PWA & Safe-Area iOS',
    items: [
      '🖼️ Restauration des sprites Pokémon, dresseurs et badges en mode PWA (ajout des CDN d\'images dans la CSP connect-src pour le Service Worker)',
      '📱 Fix de la barre du haut en mode PWA iOS : zone de sécurité dédiée sous la barre de statut / Dynamic Island sans chevauchement ni fondu au scroll',
    ],
  },
  {
    version: '3.0.0',
    date: '2026-12-14',
    title: 'Refonte Performance, Accessibilité, PWA & Crédits',
    items: [
      '🏆 Correction de l\'onglet Global (38 succès enfin visibles) et rattachement des badges Alola (Kahuna/Capitaine) et paliers Pokédex',
      '⚡ Bundle initial réduit de 65 % (lazy-loading des écrans et données Pokédex) + grille ultra-fluide (memo, content-visibility)',
      '📱 Layout fluide plein écran (suppression du faux cadre iPhone), zoom réactivé, safe-areas iOS et icônes SVG unifiées',
      '♿ Accessibilité WCAG AA sur les 3 thèmes, contrastes renforcés, navigation clavier, Escape sur les modales et mode daltonien',
      '📊 Nouveau Tableau de bord : anneau segmenté Rangé/En main, barres par région et pourcentages honnêtes',
      '🔌 Mode hors-ligne PWA fiabilisé (précachage des assets + cache des 4 CDN d\'images) et validation stricte de l\'import JSON',
      '🎯 Guide d\'accueil corrigé (spotlight propre sans double assombrissement) et file d\'attente pour les notifications de déblocage',
      '👤 Ajout de la section Crédits & À propos dans Config (portfolio, Lab, blog, GitHub)',
    ],
  },
  {
    version: '2.2.0',
    date: '2026-07-13',
    title: 'Préparation Open Source & CI',
    items: [
      '📚 README, guide de contribution, sécurité, code de conduite et changelog public remis au propre',
      '✅ Ajout d’une CI GitHub Actions qui vérifie le lint et le build sur chaque pull request',
      '🤖 Ajout de Dependabot pour suivre les dépendances npm et GitHub Actions',
      '🧹 Stabilisation d’ESLint, nettoyage des fichiers ignorés et metadata projet complétées',
      '🏷️ Historique de versions aligné avec des tags Git manquants pour faciliter les releases',
    ],
  },
  {
    version: '2.1.0',
    date: '2026-06-03',
    title: 'Tutoriel Interactif avec Spotlights & Focus',
    items: [
      '🎯 Nouveau système de spotlight dynamique qui met en évidence les éléments réels de l\'application',
      '💬 Bulle d\'information contextuelle avec positionnement intelligent (au-dessus, en-dessous ou centrée)',
      '👆 Zone spotlight interactive permettant de cliquer directement sur les éléments (ex: cocher les cartes du classeur pendant le guide)',
      '📜 Défilement automatique intelligent (scrollIntoView) pour amener les éléments hors-champ (comme le bouton d\'export) au centre de l\'écran avant de les pointer',
      '🔄 Recalcul de position en temps réel lors du défilement ou du redimensionnement de l\'écran',
    ],
  },
  {
    version: '2.0.7',
    date: '2026-05-27',
    title: 'Placeholders & Correctifs d\'Images',
    items: [
      '🖼️ Correction complète des avatars de dresseurs (Conseil 4, Rivaux et Champions) sur Pokémon Showdown (0% d\'erreurs 404)',
      '⭐ Intégration de placeholders SVG pour les badges manquants ou en erreur',
      '👤 Intégration de placeholders silhouettes pour les dresseurs non chargés',
    ],
  },
  {
    version: '2.0.6',
    date: '2026-05-27',
    title: 'Objectifs multi-régions & Tableau Pokédex',
    items: [
      '🗺️ Correction des succès et badges régionaux sur le Tableau de bord pour toutes les régions (Johto, Hoenn, etc.)',
      '🔗 Navigation synchronisée : cliquer sur une carte d\'objectifs du Dashboard ouvre désormais la page Succès sur le bon onglet régional',
      '📖 Remplacement du sélecteur d\'entrées Pokédex par un tableau vertical propre, listant tous les jeux et descriptions correspondantes en même temps',
    ],
  },
  {
    version: '2.0.5',
    date: '2026-05-27',
    title: 'Navigation & Succès Spéciaux',
    items: [
      '⚠️ Avertissement dans les Réglages quand la règle famille est active (Kanto et Unys = 11 pages)',
      '🌟 Nouveau filtre "Spéciaux" dans la page Succès pour retrouver les succès légendaires cachés',
      '→ Les cartes de la page Stats sont maintenant cliquables et ouvrent la page Succès avec le bon filtre',
      '→ Navigation directe vers Starters, Arènes, Professeurs, Maîtrises, Pokédex et Succès Spéciaux',
    ],
  },
  {
    version: '2.0.4',
    date: '2026-05-27',
    title: 'Correction Kanto & Unys (Mewtwo)',
    items: [
      '🐛 Correction : Mewtwo, Mew et les derniers Pokémon d\'Unys n\'apparaissaient pas dans les classeurs',
      '📖 Le nombre de pages par classeur passe de 10 à 11 pour absorber les sauts de ligne de la règle famille',
      '🔄 Migration automatique pour les utilisateurs existants',
    ],
  },
  {
    version: '2.0.3',
    date: '2026-05-27',
    title: 'Classeurs interactifs',
    items: [
      '👆 Cliquer sur une pochette dans les Classeurs change maintenant le statut du Pokémon (→ En main → Rangé → vide)',
      '✨ Effet de zoom tactile au tap pour un meilleur feedback',
    ],
  },
  {
    version: '2.0.2',
    date: '2026-05-27',
    title: 'Scroll intelligent dans le Pokédex',
    items: [
      '📜 Fermer la fiche d\'un Pokémon ne revient plus tout en haut de la liste',
      '🎯 Au retour, le Pokémon consulté s\'aligne automatiquement en haut de l\'écran sans animation saccadée',
      '⚡ La grille reste montée en mémoire pour conserver la position de défilement',
    ],
  },
  {
    version: '2.0.1',
    date: '2026-05-26',
    title: 'Guide installation iOS',
    items: [
      '📱 Affichage automatique d\'un guide d\'installation sur iPhone/iPad (Safari ne propose pas d\'installation automatique)',
      '3 étapes claires : Bouton Partager → Sur l\'écran d\'accueil → Ajouter',
    ],
  },
  {
    version: '2.0.0',
    date: '2026-05-26',
    title: 'Guide d\'accueil interactif',
    items: [
      '✨ Nouveau guide d\'accueil qui se lance automatiquement pour les nouvelles collections vides',
      '🗺️ 6 étapes pour découvrir le Pokédex, les Classeurs, les Succès, les Stats et les Réglages',
      '⚙️ Bouton "Rejouer le guide" dans les Réglages pour le relancer à tout moment',
      '🔵 L\'overlay du guide ne bloque plus la barre de navigation du bas',
    ],
  },
  {
    version: '1.2.0',
    date: '2026-05-25',
    title: 'Système de floutage unifié & Succès secrets',
    items: [
      '🔒 Succès secrets : titre et description masqués jusqu\'au déblocage (affichés comme "Succès Mystère")',
      '👁 Badges d\'arènes : nom, rôle et ville toujours visibles — seule l\'équipe adverse reste floutée',
      '🎯 Succès de collection : jamais floutés, barre de progression toujours lisible',
    ],
  },
  {
    version: '1.1.9',
    date: '2026-05-25',
    title: 'Infos de mise à jour dans les Réglages',
    items: [
      '📊 Panneau PWA dans les Réglages : version installée, état (À jour / Mise à jour prête / Hors ligne)',
      '🕐 Affichage de la date de la dernière vérification',
      '🔍 Bouton "Rechercher une mise à jour" et "Installer" si disponible',
    ],
  },
  {
    version: '1.1.8',
    date: '2026-05-25',
    title: 'Enrichissement des succès & Maîtrises de type',
    items: [
      '🥋 18 nouveaux succès "Maîtrise de Type" (Feu, Eau, Plante…)',
      '📖 Nouveaux succès Pokédex : paliers de capture, mémoire vivante, tous les types',
      '🌱 Succès starters pour les 9 générations',
      '🏆 Succès légendaires pour les trios iconiques (Oiseaux, Golems, Lacs…)',
      '🎓 Évaluations des professeurs régionaux à 50% et 100% de complétion',
    ],
  },
  {
    version: '1.1.7',
    date: '2026-05-25',
    title: 'Têtes des Professeurs & Starters régionaux',
    items: [
      '🎓 Les têtes des Professeurs (Oak, Orme, Bouleaux…) s\'affichent correctement dans les succès de région',
      '🌱 Succès pour les familles complètes de starters de chaque génération',
      '🐛 Correction du filtre "Professeur" qui ne montrait pas les succès de championnats régionaux',
    ],
  },
  {
    version: '1.1.6',
    date: '2026-05-24',
    title: 'Double visuel Champion & Badge',
    items: [
      '🖼 Les fiches de badges affichent maintenant la tête du Champion ET l\'illustration du badge simultanément',
      '🔔 Les notifications toast de déblocage affichent aussi les deux visuels',
    ],
  },
  {
    version: '1.1.5',
    date: '2026-05-24',
    title: 'Intégration graphique des succès',
    items: [
      '🖼 Remplacement des émojis par les images officielles dans les cartes de succès et les notifications',
      '👤 Avatars Showdown pour les Champions, l\'Élite 4 et les rivaux de toutes générations',
      '🎖 Médailles de badges officielles depuis Bulbapedia',
    ],
  },
];

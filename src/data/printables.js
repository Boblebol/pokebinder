// ── PDFs A4 300 dpi (Cartes Lore 63×88 mm & Feuilles de Chapitres) ─────────

export const CHAPTERS_PDF = {
  id: 'chapters',
  label: 'Feuilles de chapitres (11 régions)',
  filename: '00_Feuilles_Chapitres_Regions.pdf',
  href: '/printables/00_Feuilles_Chapitres_Regions.pdf',
  pages: 11,
  sizeLabel: '9,3 Mo',
  description: 'Jaquettes officielles, carte de la région et plage Pokédex (format A4).'
};

export const REGION_PRINTABLES = [
  {
    regionId: 'kanto',
    binder: 'A',
    name: 'Kanto',
    cards: 37,
    sheets: 5,
    sizeLabel: '5,3 Mo',
    filename: '01_Kanto_Classeur_A_37_cartes.pdf',
    href: '/printables/01_Kanto_Classeur_A_37_cartes.pdf'
  },
  {
    regionId: 'johto',
    binder: 'B',
    name: 'Johto',
    cards: 14,
    sheets: 2,
    sizeLabel: '2,4 Mo',
    filename: '02_Johto_Classeur_B_14_cartes.pdf',
    href: '/printables/02_Johto_Classeur_B_14_cartes.pdf'
  },
  {
    regionId: 'hoenn',
    binder: 'C',
    name: 'Hoenn',
    cards: 20,
    sheets: 3,
    sizeLabel: '3,3 Mo',
    filename: '03_Hoenn_Classeur_C_20_cartes.pdf',
    href: '/printables/03_Hoenn_Classeur_C_20_cartes.pdf'
  },
  {
    regionId: 'sinnoh',
    binder: 'D',
    name: 'Sinnoh',
    cards: 15,
    sheets: 2,
    sizeLabel: '2,6 Mo',
    filename: '04_Sinnoh_Classeur_D_15_cartes.pdf',
    href: '/printables/04_Sinnoh_Classeur_D_15_cartes.pdf'
  },
  {
    regionId: 'unys',
    binder: 'E',
    name: 'Unys',
    cards: 31,
    sheets: 4,
    sizeLabel: '5,0 Mo',
    filename: '05_Unys_Classeur_E_31_cartes.pdf',
    href: '/printables/05_Unys_Classeur_E_31_cartes.pdf'
  },
  {
    regionId: 'kalos',
    binder: 'F',
    name: 'Kalos',
    cards: 15,
    sheets: 2,
    sizeLabel: '2,5 Mo',
    filename: '06_Kalos_Classeur_F_15_cartes.pdf',
    href: '/printables/06_Kalos_Classeur_F_15_cartes.pdf'
  },
  {
    regionId: 'alola',
    binder: 'G',
    name: 'Alola',
    cards: 15,
    sheets: 2,
    sizeLabel: '2,5 Mo',
    filename: '07_Alola_Classeur_G_15_cartes.pdf',
    href: '/printables/07_Alola_Classeur_G_15_cartes.pdf'
  },
  {
    regionId: 'galar',
    binder: 'I',
    name: 'Galar',
    cards: 13,
    sheets: 2,
    sizeLabel: '2,2 Mo',
    filename: '08_Galar_Classeur_I_13_cartes.pdf',
    href: '/printables/08_Galar_Classeur_I_13_cartes.pdf'
  },
  {
    regionId: 'paldea',
    binder: 'K',
    name: 'Paldea',
    cards: 21,
    sheets: 3,
    sizeLabel: '3,2 Mo',
    filename: '09_Paldea_Classeur_K_21_cartes.pdf',
    href: '/printables/09_Paldea_Classeur_K_21_cartes.pdf'
  }
];

export const REGION_PRINTABLES_BY_ID = Object.fromEntries(
  REGION_PRINTABLES.map((item) => [item.regionId, item])
);

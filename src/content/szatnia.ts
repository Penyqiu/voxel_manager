/** Cztery standardy szatni, od najniższych lig do Ekstraklasy. */
export const OPIS_SZATNI = [
  { nazwa: 'Haczyki i wiadro', opis: 'Deska z haczykami, wiadro na wodę i żarówka. Kto pierwszy, ten wiesza bliżej okna.' },
  { nazwa: 'Świeżo malowana', opis: 'Jest kaloryfer, lamperia w barwach klubu i kartki z nazwiskami przyklejone taśmą.' },
  { nazwa: 'Metalowe szafki', opis: 'Każdy ma swoją szafkę z nazwiskiem. Zamki działają, jeśli się w nie uderzy.' },
  { nazwa: 'Jak z telewizji', opis: 'Podświetlone wnęki, miękkie siedziska i ekran na odprawy. Nikt już nie pamięta wiadra.' },
] as const;

export const NAZWY_TROFEOW = {
  liga: ['mistrzostwo ligi', 'mistrzostwa ligi', 'mistrzostw ligi'],
  gmina: ['puchar gminny', 'puchary gminne', 'pucharów gminnych'],
  hala: ['puchar z hali', 'puchary z hali', 'pucharów z hali'],
  europa: ['puchar europejski', 'puchary europejskie', 'pucharów europejskich'],
} as const;
export type Trofeum = keyof typeof NAZWY_TROFEOW;

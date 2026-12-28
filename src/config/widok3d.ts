/** Wygląd sceny 3D. Nic tutaj nie wpływa na wynik meczu. */
export const WIDOK = {
  /** Zawodnicy są więksi niż naprawdę, żeby było ich widać z kamery telewizyjnej. */
  skalaLudzi: 1.6,
  /** Najwięcej kibiców rysowanych na scenie; frekwencja powyżej tylko zagęszcza trybuny. */
  kibicow: 2400,
  kamera: {
    tv: { y: 33, z: 62, kat: 30, sledzenie: 0.62 },
    taktyka: { y: 98, z: 4, kat: 45 },
    powtorka: { odleglosc: 15, y: 5.5, kat: 42 },
  },
  cien: 2048,
  deszcz: 1400,
  snieg: 1200,
};

/** Barwy otoczenia zależnie od miesiąca. */
export const PORY = {
  lato: { trawa: '#5f8f3c', pole: ['#c9a94e', '#8fa64a', '#b98f45', '#6f8f3e'], drzewa: ['#3f7a35', '#4d8a3b', '#376b30'] },
  jesien: { trawa: '#6d8440', pole: ['#8a6a42', '#a08a52', '#7a5c3a', '#75803f'], drzewa: ['#b5702a', '#c9962f', '#94512a'] },
  zima: { trawa: '#7d8464', pole: ['#8c7a60', '#9a927e', '#7d6c55', '#868a70'], drzewa: ['#6b5a48', '#5d6a4a', '#75634f'] },
  wiosna: { trawa: '#69a045', pole: ['#8fb04f', '#d9c84a', '#7ba046', '#9a7a4c'], drzewa: ['#7fae4b', '#e3b9c4', '#6a9c42'] },
} as const;

export const NIEBO = {
  slonce: { gora: '#6fb1e0', dol: '#d9ecf2', slonce: 2.9, tlo: 1.5, mgla: 420 },
  chmury: { gora: '#a9b9c4', dol: '#d5dcdc', slonce: 1.5, tlo: 1.9, mgla: 340 },
  deszcz: { gora: '#7f8c96', dol: '#aab4b6', slonce: 0.9, tlo: 1.7, mgla: 230 },
  mgla: { gora: '#c4cbcb', dol: '#ccd2d0', slonce: 0.8, tlo: 1.9, mgla: 130 },
  snieg: { gora: '#b9c4cd', dol: '#dfe5e8', slonce: 1.2, tlo: 2.1, mgla: 230 },
  wieczor: { gora: '#1c2a48', dol: '#4d5a78', slonce: 1.9, tlo: 0.95, mgla: 300 },
} as const;

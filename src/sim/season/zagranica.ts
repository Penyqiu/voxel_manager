import { KLUBOW_W_LIDZE, KOLEJEK, LIGI, PIERWSZY_ROK, TYGODNI } from '../../config/ligi.ts';
import { GOLE_W_TLE as G, POZIOM_KRAJU, SILA_ZAGRANICY as S } from '../../config/zagranica.ts';
import { BARWY } from '../../content/kluby.ts';
import { KRAJE } from '../../content/zagranica.ts';
import { ogranicz } from '../liczby.ts';
import { los, losZakres, nowyRng, potasuj, skrot, wybierz } from '../rng/rng.ts';
import { nowaKadra, pustaTaktyka } from '../model/generator.ts';
import { KRAJE_ID, type Barwy, type Klub, type Kraj, type Mecz, type StanGry } from '../model/typy.ts';
import { kolejkaTygodnia, KLUBOW_W_POLSCE } from '../stan.ts';
import { miejscowy } from '../model/zawodnik.ts';
import { tabela, tabelaLigi, type WierszTabeli } from './tabela.ts';
import { terminarzLigi } from './terminarz.ts';

/**
 * Ligi zagraniczne żyją w tle: ich tabele wynikają wprost z ziarna gry, więc nic nie kosztują i nie ruszają innych losów.
 * Dopiero gdy gracz podpisze umowę, dziesięć klubów tego kraju dostaje kadry i dołącza do świata pod numerami 81-90.
 */
const NUMERY = Array.from({ length: KLUBOW_W_LIDZE }, (_, i) => KLUBOW_W_POLSCE + 1 + i);

/** Kraj, w którym teraz pracujemy. */
export const krajGracza = (s: Pick<StanGry, 'kluby'>): Kraj | undefined => s.kluby[KLUBOW_W_POLSCE]?.zagranica;

export function klubZagraniczny(seed: string, kraj: Kraj, id: number): { id: number; nazwa: string; miejscowosc: string; barwy: Barwy } {
  const [nazwa, miejscowosc] = KRAJE[kraj].kluby[id - KLUBOW_W_POLSCE - 1]!.split('|') as [string, string];
  return { id, nazwa, miejscowosc, barwy: BARWY[skrot(seed, 'barwy', kraj, id) % BARWY.length]! };
}

/** Siła klubu w tle: marka zostaje na lata, forma zmienia się co sezon. */
export function silaZagraniczna(seed: string, kraj: Kraj, id: number, rok: number): number {
  const marka = losZakres(nowyRng(skrot(seed, 'marka', kraj, id)), -S.marka, S.marka);
  const sezon = losZakres(nowyRng(skrot(seed, 'forma', kraj, id, rok)), -S.sezon, S.sezon);
  return LIGI[POZIOM_KRAJU[kraj]].sila + ogranicz(marka + sezon, -S.najwyzej, S.najwyzej);
}

function gole(r: { stan: number }, srednia: number): number {
  const prog = Math.exp(-srednia);
  let [n, p] = [0, los(r)];
  while (p > prog && n < 9) { n++; p *= los(r); }
  return n;
}

const rozegrane = (tydzien: number): number => Array.from({ length: tydzien }, (_, t) => kolejkaTygodnia(t)).reduce((a, b) => Math.max(a, b), 0);

/** Tabela ligi w tle po kolejkach rozegranych przed podanym tygodniem. */
export function tabelaWTle(seed: string, kraj: Kraj, rok: number, tydzien: number = TYGODNI): WierszTabeli[] {
  const sila = new Map(NUMERY.map((id) => [id, silaZagraniczna(seed, kraj, id, rok)]));
  const doKolejki = tydzien >= TYGODNI ? KOLEJEK : rozegrane(tydzien);
  const mecze = terminarzLigi(potasuj(nowyRng(skrot(seed, 'terminarz', kraj, rok)), NUMERY)).filter((m) => m.kolejka <= doKolejki).map((m) => {
    const r = nowyRng(skrot(seed, 'wTle', kraj, rok, m.kolejka, m.dom));
    const d = (sila.get(m.dom)! - sila.get(m.gosc)!) * G.naPunkt;
    return { ...m, wynik: [gole(r, G.srednio * G.dom * Math.exp(d)), gole(r, (G.srednio / G.dom) * Math.exp(-d))] } as unknown as Mecz;
  });
  return tabela(NUMERY, mecze, skrot(seed, kraj, rok));
}

/** Tabela, którą widzi gracz: prawdziwa w kraju, w którym pracuje, a w pozostałych ta z tła. */
export const tabelaKraju = (s: StanGry, kraj: Kraj): WierszTabeli[] =>
  krajGracza(s) === kraj ? tabelaLigi(s, POZIOM_KRAJU[kraj], kraj) : tabelaWTle(s.seed, kraj, s.sezon.rok, s.sezon.tydzien);

/** Mistrz zakończonego sezonu. Sezony rozegrane przez gracza są zapisane, reszta wynika z tła. */
export function mistrzKraju(s: StanGry, kraj: Kraj, rok: number): string {
  const zapisany = s.mistrzowieZagranicy.find((m) => m.kraj === kraj && m.rok === rok);
  if (zapisany) return zapisany.klub;
  const k = klubZagraniczny(s.seed, kraj, tabelaWTle(s.seed, kraj, rok)[0]!.klub);
  return `${k.nazwa} ${k.miejscowosc}`;
}

export const krajeInneNiz = (kraj?: Kraj): Kraj[] => KRAJE_ID.filter((x) => x !== kraj);

/** Powołuje do życia dziesięć klubów kraju, z kadrami i terminarzem. Wolno tylko latem, zanim ruszy liga. */
export function otworzLige(s: StanGry, kraj: Kraj): void {
  const r = nowyRng(skrot(s.seed, 'liga', kraj, s.sezon.rok));
  const poziom = POZIOM_KRAJU[kraj];
  const liga = LIGI[poziom];
  const rok = s.sezon.rok;
  const przed = rok > PIERWSZY_ROK ? tabelaWTle(s.seed, kraj, rok - 1) : [];
  for (const id of NUMERY) {
    const sila = silaZagraniczna(s.seed, kraj, id, rok);
    const ambicja = sila - liga.sila;
    const m = przed.findIndex((w) => w.klub === id);
    const k: Klub = {
      ...klubZagraniczny(s.seed, kraj, id), zagranica: kraj, poziom, kadra: [], taktyka: pustaTaktyka(),
      saldo: Math.round(liga.przychod * (0.15 + 0.02 * (ambicja + 4))), reputacja: Math.round(50 + ambicja * 4), stadion: 8 - poziom, budowa: null,
      cenaBiletu: liga.bilet, trening: 'technika', zgranie: 0, styl: wybierz(r, ['wyrownany', 'ofensywny', 'defensywny', 'pressing'] as const),
      ambicja, ostatniWBKlasie: false, sponsor: 1, historia: m < 0 ? [] : [{ rok: rok - 1, poziom, miejsce: m + 1, punkty: przed[m]!.punkty }], tytuly: m === 0 ? 1 : 0,
    };
    for (const z of nowaKadra(r, () => s.nastepnyId++, sila, poziom, rok)) {
      miejscowy(k, z);
      z.klubId = id;
      s.zawodnicy[z.id] = z;
      k.kadra.push(z.id);
    }
    s.kluby.push(k);
  }
  const od = s.sezon.mecze.length;
  terminarzLigi(potasuj(r, NUMERY)).forEach((m, i) => s.sezon.mecze.push({ id: od + i + 1, poziom, ...m, wynik: null, gole: [], strzaly: [0, 0], kartki: [], kontuzje: [], widzow: 0 }));
}

/** Po wyjeździe z kraju jego kluby wracają do tła. Znikają kadry, mecze i wszystko, co wskazywało na ich numery. */
export function zamknijLige(s: StanGry): void {
  const obcy = (id: number): boolean => id > KLUBOW_W_POLSCE && id <= KLUBOW_W_POLSCE + KLUBOW_W_LIDZE;
  for (const k of s.kluby.slice(KLUBOW_W_POLSCE)) {
    for (const id of k.kadra) { delete s.zawodnicy[id]; delete s.wiedza[id]; }
    delete s.odwet[k.id];
    delete s.gadzety[k.id];
  }
  // Procent od sprzedaży należał do klubu, którego już nie ma. Pod tym samym numerem może wkrótce stanąć inny.
  for (const z of Object.values(s.zawodnicy)) if (z.klauzula && obcy(z.klauzula.klub)) delete z.klauzula;
  s.kluby.length = KLUBOW_W_POLSCE;
  s.sezon.mecze = s.sezon.mecze.filter((m) => !obcy(m.dom));
  if (s.sezon.karaKlub !== undefined && obcy(s.sezon.karaKlub)) { s.sezon.kara = 0; delete s.sezon.karaKlub; }
  s.dawneKluby = s.dawneKluby.filter((id) => !obcy(id));
}

import { AWANSUJE, KLUBOW_W_LIDZE, KOLEJEK, LIGI, PIERWSZY_ROK, SPADA, TYGODNI } from '../../config/ligi.ts';
import { GOLE_W_TLE as G, POZIOM_KRAJU, SILA_ZAGRANICY as S } from '../../config/zagranica.ts';
import { BARWY } from '../../content/kluby.ts';
import { KRAJE } from '../../content/zagranica.ts';
import { ogranicz } from '../liczby.ts';
import { los, losZakres, nowyRng, potasuj, skrot, wybierz } from '../rng/rng.ts';
import { nowaKadra, pustaTaktyka } from '../model/generator.ts';
import { KRAJE_ID, type Barwy, type Klub, type Kraj, type Mecz, type Poziom, type StanGry } from '../model/typy.ts';
import { klubyLigi, kolejkaTygodnia, KLUBOW_W_POLSCE, KLUBOW_ZA_GRANICA, pelnaNazwa } from '../stan.ts';
import { miejscowy } from '../model/zawodnik.ts';
import { tabela, tabelaLigi, type WierszTabeli } from './tabela.ts';
import { terminarzLigi } from './terminarz.ts';

/**
 * Ligi zagraniczne żyją w tle: ich tabele, awanse i spadki wynikają wprost z ziarna gry, więc nic nie kosztują i nie ruszają innych losów.
 * Dopiero gdy gracz podpisze umowę, dwadzieścia klubów tego kraju dostaje kadry i dołącza do świata pod numerami 81-100.
 */
const NUMERY = Array.from({ length: KLUBOW_ZA_GRANICA }, (_, i) => KLUBOW_W_POLSCE + 1 + i);
/** Od czego zależą losy lig w tle. */
export type Tlo = Pick<StanGry, 'seed' | 'skladyLig'>;

/** Kraj, w którym teraz pracujemy. */
export const krajGracza = (s: Pick<StanGry, 'kluby'>): Kraj | undefined => s.kluby[KLUBOW_W_POLSCE]?.zagranica;
/** Poziomy obu lig kraju, od najwyższej. */
export const ligiKraju = (kraj: Kraj): [Poziom, Poziom] => [POZIOM_KRAJU[kraj], (POZIOM_KRAJU[kraj] + 1) as Poziom];

export function klubZagraniczny(seed: string, kraj: Kraj, id: number): { id: number; nazwa: string; miejscowosc: string; barwy: Barwy } {
  const [nazwa, miejscowosc] = KRAJE[kraj].kluby[id - KLUBOW_W_POLSCE - 1]!.split('|') as [string, string];
  return { id, nazwa, miejscowosc, barwy: BARWY[skrot(seed, 'barwy', kraj, id) % BARWY.length]! };
}

/** Skład najwyższej ligi na początku sezonu. Liczy się rok po roku od początku gry albo od naszego wyjazdu, więc wyniki pamiętamy. */
const sklady = new Map<string, ReadonlySet<number>>();
function gora(s: Tlo, kraj: Kraj, rok: number): ReadonlySet<number> {
  const znany = s.skladyLig.filter((x) => x.kraj === kraj && x.rok <= rok).sort((a, b) => b.rok - a.rok)[0];
  if (znany?.rok === rok) return new Set(znany.gora);
  if (rok <= PIERWSZY_ROK) return new Set(NUMERY.slice(0, KLUBOW_W_LIDZE));
  const klucz = `${s.seed}|${kraj}|${rok}|${znany ? `${znany.rok}:${znany.gora.join()}` : ''}`;
  let w = sklady.get(klucz);
  if (!w) {
    const [pierwsza, druga] = ligiKraju(kraj).map((p) => tabelaWTle(s, kraj, rok - 1, p).map((x) => x.klub)) as [number[], number[]];
    w = new Set([...pierwsza.slice(0, -SPADA), ...druga.slice(0, AWANSUJE)]);
    if (sklady.size > 2000) sklady.clear();
    sklady.set(klucz, w);
  }
  return w;
}

export const poziomWTle = (s: Tlo, kraj: Kraj, id: number, rok: number): Poziom => ligiKraju(kraj)[gora(s, kraj, rok).has(id) ? 0 : 1];
/** Numery klubów grających w danym sezonie na podanym poziomie. */
export const klubyWTle = (s: Tlo, kraj: Kraj, rok: number, poziom: Poziom = POZIOM_KRAJU[kraj]): number[] => {
  const g = gora(s, kraj, rok);
  return NUMERY.filter((id) => g.has(id) === (poziom === POZIOM_KRAJU[kraj]));
};

/** Siła klubu w tle względem jego ligi: marka zostaje na lata, forma zmienia się co sezon. */
export function silaZagraniczna(s: Tlo, kraj: Kraj, id: number, rok: number): number {
  const marka = losZakres(nowyRng(skrot(s.seed, 'marka', kraj, id)), -S.marka, S.marka);
  const sezon = losZakres(nowyRng(skrot(s.seed, 'forma', kraj, id, rok)), -S.sezon, S.sezon);
  return LIGI[poziomWTle(s, kraj, id, rok)].sila + ogranicz(marka + sezon, -S.najwyzej, S.najwyzej);
}

function gole(r: { stan: number }, srednia: number): number {
  const prog = Math.exp(-srednia);
  let [n, p] = [0, los(r)];
  while (p > prog && n < 9) { n++; p *= los(r); }
  return n;
}

const rozegrane = (tydzien: number): number => Array.from({ length: tydzien }, (_, t) => kolejkaTygodnia(t)).reduce((a, b) => Math.max(a, b), 0);

type MeczWTle = { kolejka: number; dom: number; gosc: number; wynik: [number, number] | null };
/** Cały sezon ligi w tle. Kolejki po podanym tygodniu czekają bez wyniku. */
function meczeWTle(s: Tlo, kraj: Kraj, rok: number, poziom: Poziom, tydzien: number): MeczWTle[] {
  const ids = klubyWTle(s, kraj, rok, poziom);
  const sila = new Map(ids.map((id) => [id, silaZagraniczna(s, kraj, id, rok)]));
  const doKolejki = tydzien >= TYGODNI ? KOLEJEK : rozegrane(tydzien);
  return terminarzLigi(potasuj(nowyRng(skrot(s.seed, 'terminarz', kraj, rok)), ids)).map((m) => {
    if (m.kolejka > doKolejki) return { ...m, wynik: null };
    const r = nowyRng(skrot(s.seed, 'wTle', kraj, rok, m.kolejka, m.dom));
    const d = (sila.get(m.dom)! - sila.get(m.gosc)!) * G.naPunkt;
    return { ...m, wynik: [gole(r, G.srednio * G.dom * Math.exp(d)), gole(r, (G.srednio / G.dom) * Math.exp(-d))] };
  });
}

/** Tabela ligi w tle po kolejkach rozegranych przed podanym tygodniem. */
export const tabelaWTle = (s: Tlo, kraj: Kraj, rok: number, poziom: Poziom = POZIOM_KRAJU[kraj], tydzien: number = TYGODNI): WierszTabeli[] =>
  tabela(klubyWTle(s, kraj, rok, poziom), meczeWTle(s, kraj, rok, poziom, tydzien) as unknown as Mecz[], skrot(s.seed, kraj, rok));

/** Tabela, którą widzi gracz: prawdziwa w kraju, w którym pracuje, a w pozostałych ta z tła. */
export const tabelaKraju = (s: StanGry, kraj: Kraj, poziom: Poziom = POZIOM_KRAJU[kraj]): WierszTabeli[] =>
  krajGracza(s) === kraj ? tabelaLigi(s, poziom, kraj) : tabelaWTle(s, kraj, s.sezon.rok, poziom, s.sezon.tydzien);

/** Mistrz zakończonego sezonu. Sezony rozegrane przez gracza są zapisane, reszta wynika z tła. */
export function mistrzKraju(s: StanGry, kraj: Kraj, rok: number): string {
  const zapisany = s.mistrzowieZagranicy.find((m) => m.kraj === kraj && m.rok === rok);
  return zapisany ? zapisany.klub : pelnaNazwa(klubZagraniczny(s.seed, kraj, tabelaWTle(s, kraj, rok)[0]!.klub));
}

export const krajeInneNiz = (kraj?: Kraj): Kraj[] => KRAJE_ID.filter((x) => x !== kraj);

/** Powołuje do życia kluby jednej ligi: kadry, historię i terminarz. Kolejki sprzed bieżącego tygodnia dostają wyniki z tła. */
function otworzPoziom(s: StanGry, kraj: Kraj, poziom: Poziom): Klub[] {
  const r = nowyRng(skrot(s.seed, 'liga', kraj, s.sezon.rok, poziom));
  const liga = LIGI[poziom];
  const rok = s.sezon.rok;
  const przed = rok > PIERWSZY_ROK ? ligiKraju(kraj).map((p) => ({ p, t: tabelaWTle(s, kraj, rok - 1, p) })) : [];
  const kluby: Klub[] = [];
  for (const id of klubyWTle(s, kraj, rok, poziom)) {
    const sila = silaZagraniczna(s, kraj, id, rok);
    const ambicja = sila - liga.sila;
    const zeszly = przed.find((x) => x.t.some((w) => w.klub === id));
    const m = zeszly ? zeszly.t.findIndex((w) => w.klub === id) : -1;
    const k: Klub = {
      ...klubZagraniczny(s.seed, kraj, id), zagranica: kraj, poziom, kadra: [], taktyka: pustaTaktyka(),
      saldo: Math.round(liga.przychod * (0.15 + 0.02 * (ambicja + 4))), reputacja: Math.round(50 + ambicja * 4), stadion: 8 - poziom, budowa: null,
      cenaBiletu: liga.bilet, trening: 'technika', zgranie: 0, styl: wybierz(r, ['wyrownany', 'ofensywny', 'defensywny', 'pressing'] as const),
      ambicja, ostatniWBKlasie: false, sponsor: 1, historia: zeszly ? [{ rok: rok - 1, poziom: zeszly.p, miejsce: m + 1, punkty: zeszly.t[m]!.punkty }] : [], tytuly: m === 0 && zeszly!.p === POZIOM_KRAJU[kraj] ? 1 : 0,
    };
    for (const z of nowaKadra(r, () => s.nastepnyId++, sila, poziom, rok)) {
      miejscowy(k, z);
      z.klubId = id;
      s.zawodnicy[z.id] = z;
      k.kadra.push(z.id);
    }
    kluby.push(k);
  }
  const od = s.sezon.mecze.length;
  meczeWTle(s, kraj, rok, poziom, s.sezon.tydzien).forEach((m, i) => s.sezon.mecze.push({ id: od + i + 1, poziom, ...m, gole: [], strzaly: [0, 0], kartki: [], kontuzje: [], widzow: 0 }));
  return kluby;
}

/** Obie ligi kraju, do którego przyjeżdżamy. Kluby leżą w kolejności numerów, niezależnie od tego, gdzie teraz grają. */
export function otworzLige(s: StanGry, kraj: Kraj): void {
  s.kluby.push(...ligiKraju(kraj).flatMap((p) => otworzPoziom(s, kraj, p)).sort((a, b) => a.id - b.id));
}

/** Zapisy sprzed drugiej ligi: kluby 91-100 dołączają w trakcie sezonu, z wynikami z tła. */
export function dolaczDrugaLige(s: StanGry, kraj: Kraj): void {
  s.kluby.push(...otworzPoziom(s, kraj, ligiKraju(kraj)[1]));
}

/** Po wyjeździe z kraju jego kluby wracają do tła. Znikają kadry, mecze i wszystko, co wskazywało na ich numery. */
export function zamknijLige(s: StanGry): void {
  const obcy = (id: number): boolean => id > KLUBOW_W_POLSCE && id <= KLUBOW_W_POLSCE + KLUBOW_ZA_GRANICA;
  const kraj = krajGracza(s);
  // Liga gra dalej bez nas, ale od składu, który zostawiliśmy.
  if (kraj) s.skladyLig.push({ kraj, rok: s.sezon.rok, gora: klubyLigi(s, POZIOM_KRAJU[kraj], kraj).map((k) => k.id) });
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

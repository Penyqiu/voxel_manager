import {
  AI_MECZ, AWANTURNIK, FIZJO, FORMACJA, KONTRA, KONTUZJE, MECZ, MIEJSCA, NASTAWIENIE, OCENY, OKRZYK, PRESSING, TEMPO, USTAWIENIE_OKRZYKU, WIEZ, type Kroki,
  LINIA, SLUPEK, SPALONY,
} from '../../config/mecz.ts';
import { PRZEPISY } from '../../config/epoka.ts';
import { LIGI } from '../../config/ligi.ts';
import { RECEPTA, ROZCZYTANI, STALE, SZTAB, TRENER_RYWALA } from '../../config/otoczenie.ts';
import { NAUKA, ODPRAWA } from '../../config/warsztat.ts';
import { MURAWA, OSTROSC, SEDZIOWIE } from '../../config/sezon.ts';
import { kluczUstawienia, trafienie, znane } from '../season/trenerzy.ts';
import { KADRA } from '../../config/zawodnicy.ts';
import { LAWKA } from '../../config/zarzad.ts';
import { logit, ogranicz, sigmoid } from '../liczby.ts';
import { los, losInt, losNormalny, losZakres, nowyRng, skrot, szansa, wybierzWazony } from '../rng/rng.ts';
import { mnoznikStanu, silaZCech } from '../model/zawodnik.ts';
import { MOMENTY } from '../../config/kariera.ts';
import { moznaZmienic, planMomentow, szukajMomentu, WYBOROW, ZE_ZMIANA } from './momenty.ts';
import { czekaRzut, rozegrajRzut, type CzekaRzut } from './rzuty.ts';
import { AKCJE } from '../../config/akcje.ts';
import { cechyAkcji, rozegrajAkcje, ulozAkcje, type Ludz } from './akcje.ts';
import { KRYCIE, ZADANIA } from '../../config/zadania.ts';
import { dopasowanie, mnoznikZysku, poziomDruzyny, zadanieZawodnika } from './zadania.ts';
import { przeprowadzRozmowe } from './rozmowa.ts';
import type {
  Akcja, DecyzjaMeczu, DruzynaMeczu, Klub, OpisFazy, Okrzyk, Poziom, Pozycja, Relacja, RozmowaLawki, StanMeczu, StatyDruzyny, StrefaCzynnika,
  Suwak, Ton, TypTrenera, TypZadania, TypZdarzeniaMeczu, Umiejetnosc, WarunkiMeczu, ZasadyMeczu, Zawodnik, ZawodnikMeczu, ZdarzenieMeczu,
} from '../model/typy.ts';

type Strona = 0 | 1;
const TWARDO = { obrRozegrania: OSTROSC[1].ustawienie.obrRozegrania ?? 0, obrAtaku: OSTROSC[1].ustawienie.obrAtaku ?? 0 };
const rywal = (d: Strona): Strona => (d === 0 ? 1 : 0);

export function mnoznikKondycji(k: number): number {
  if (k >= MECZ.progKondycji) return 1;
  return 1 - Math.min(MECZ.najwiekszySpadek, (MECZ.spadekPrzy40 * (MECZ.progKondycji - k)) / (MECZ.progKondycji - 40));
}

export function mnoznikPozycji(z: { pozycja: Pozycja; poboczne: Pozycja[] }, miejsce: Pozycja): number {
  if (z.pozycja === miejsce) return 1;
  return z.poboczne.includes(miejsce) ? KADRA.poboczna : KADRA.obca;
}

const puste = (): StatyDruzyny => ({
  gole: 0, strzaly: 0, celne: 0, posiadanie: 0, rozne: 0, faule: 0, spalone: 0, zolte: 0, czerwone: 0, xg: 0,
  rozegrania: 0, udaneRozegrania: 0, ataki: 0, odbiory: 0, strzalyPo70: 0,
});
const pustyWklad = (): Record<StrefaCzynnika, number> => ({
  sila: 0, taktyka: 0, zmeczenie: 0, oslabienie: 0, boisko: 0, skutecznosc: 0, bramkarz: 0,
});

/** Siły drużyny w krokach. `s` to siła bez zmęczenia, `z` strata przez zmęczenie. */
interface Sily {
  pos: [number, number];
  roz: [number, number];
  obrRoz: [number, number];
  atk: [number, number];
  obrAtk: [number, number];
  br: [number, number];
  brak: number;
  t: Kroki;
  czas: number;
  zmeczenie: number;
  kontra: number;
}
/** Druzyna wewnątrz silnika trzyma przeliczone siły, żeby wznowiony mecz był identyczny. */
type Druzyna = DruzynaMeczu & { sily?: Sily };

type SumaUstawien = Pick<Sily, 't' | 'czas' | 'zmeczenie' | 'kontra'>;
/** Suma ustawień zależy tylko od taktyki, okrzyku i trenerów, więc każdą kombinację liczymy raz. */
const PAMIEC = new Map<string, SumaUstawien>();

function ustawienia(d: Druzyna): SumaUstawien {
  const { formacja, pressing, tempo, nastawienie } = d.taktyka;
  const klucz = formacja + pressing + tempo + nastawienie + (d.okrzyk?.typ ?? '') + (d.trener ?? '') + (d.przeciw ? trafienie(d.przeciw, d.taktyka) : '') + (d.trenerBramkarzy ? 'b' : '')
    + '|' + (d.taktyka.ostrosc ?? 0) + (d.murawa ?? '') + (d.pozwala ?? '') + (d.odprawa ? d.odprawa.typ + (d.odprawa.trafiona ? 1 : 0) : '') + (rozpracowanie(d) || '');
  let u = PAMIEC.get(klucz);
  if (!u) PAMIEC.set(klucz, (u = sumujUstawienia(d)));
  return u;
}

/** Jak bardzo rywal przygotował się na nasze powtarzane ustawienie. Zmiana ustawienia w trakcie meczu psuje mu plan. */
const rozpracowanie = (d: Druzyna): number => (d.przeciw?.pamiec?.length ? znane(d.przeciw.pamiec, kluczUstawienia(d.taktyka)) * (d.przeciw.pilnosc ?? 0) : 0);

function sumujUstawienia(d: Druzyna): SumaUstawien {
  const t: Kroki = { posiadanie: 0, rozegranie: 0, atak: 0, strzal: 0, obrRozegrania: 0, obrAtaku: 0, obrStrzalu: 0 };
  let czas = 1;
  let zmeczenie = 1;
  let kontra = 0;
  const k = d.taktyka;
  const traf = d.przeciw ? trafienie(d.przeciw, k) : 0;
  for (const u of [FORMACJA[k.formacja], PRESSING[k.pressing], TEMPO[k.tempo], NASTAWIENIE[k.nastawienie], d.okrzyk ? USTAWIENIE_OKRZYKU[d.okrzyk.typ] : {},
    d.trener ? TRENER_RYWALA[d.trener].ustawienie : {}, traf > 0 ? RECEPTA : traf < 0 ? ROZCZYTANI : {}, d.trenerBramkarzy ? { obrStrzalu: SZTAB.role.bramkarze.obrona } : {},
    d.odprawa ? ODPRAWA[d.odprawa.typ][d.odprawa.trafiona ? 'trafiona' : 'chybiona'] : {},
    OSTROSC[k.ostrosc ?? 0].ustawienie, ...(d.murawa ? [MURAWA[d.murawa].ustawienie, MURAWA[d.murawa].tempo[k.tempo], MURAWA[d.murawa].pressing[k.pressing]] : [])]) {
    t.posiadanie += u.posiadanie ?? 0;
    t.rozegranie += u.rozegranie ?? 0;
    t.atak += u.atak ?? 0;
    t.strzal += u.strzal ?? 0;
    t.obrRozegrania += u.obrRozegrania ?? 0;
    t.obrAtaku += u.obrAtaku ?? 0;
    t.obrStrzalu += u.obrStrzalu ?? 0;
    czas *= u.czas ?? 1;
    zmeczenie *= u.zmeczenie ?? 1;
    kontra += u.kontra ?? 0;
  }
  if (k.ostrosc === 1) { const p = (d.pozwala ?? 1) - 1; t.obrRozegrania += p * TWARDO.obrRozegrania; t.obrAtaku += p * TWARDO.obrAtaku; }
  const r = rozpracowanie(d);
  if (r) for (const [krok, ile] of Object.entries(NAUKA.kara)) t[krok as keyof Kroki] += ile * r;
  return { t, czas, zmeczenie, kontra };
}

/** Kłótnia albo przyjaźń działa tylko wtedy, gdy obaj są na boisku. */
function wplywRelacji(d: DruzynaMeczu, idx: number): number {
  let w = 1;
  for (const [a, b, x] of d.relacje) if ((a === idx || b === idx) && d.boisko.includes(a === idx ? b : a)) w += x;
  return w;
}

function przelicz(d: Druzyna): void {
  const miejsca = MIEJSCA[d.taktyka.formacja];
  // Sumy na linię: [z zmęczeniem, bez zmęczenia].
  const n = { OB: 0, PO: 0, NA: 0 };
  const a = { obrOB: 0, obrOB0: 0, tyl: 0, tyl0: 0, kreacja: 0, kreacja0: 0, odbior: 0, odbior0: 0, przod: 0, przod0: 0, wsparcie: 0, wsparcie0: 0, blok: 0, blok0: 0 };
  let br = 10;
  let br0 = 10;
  let gra = 0;
  let suma = 0;
  for (let i = 0; i < 11; i++) {
    const idx = d.boisko[i]!;
    if (idx < 0) continue;
    gra++;
    const z = d.zawodnicy[idx]!;
    const p = miejsca[i]!;
    const m0 = mnoznikPozycji(z, p) * z.mnoznik * (z.kryty ?? 1) * (d.relacje.length ? wplywRelacji(d, idx) : 1);
    const m = m0 * mnoznikKondycji(z.kondycja);
    const c = z.cechy;
    if (p === 'BR') {
      br = c.bramkarstwo * m;
      br0 = c.bramkarstwo * m0;
      continue;
    }
    n[p]++;
    const rozgr = (c.podania + c.technika) / 2;
    const obr = (c.obrona + c.szybkosc) / 2;
    const ruch = (c.szybkosc + c.technika) / 2;
    suma += Math.max(rozgr, obr, ruch) * m;
    if (p === 'OB') {
      a.obrOB += obr * m; a.obrOB0 += obr * m0;
      a.tyl += rozgr * m; a.tyl0 += rozgr * m0;
      a.blok += c.obrona * m; a.blok0 += c.obrona * m0;
    } else if (p === 'PO') {
      a.kreacja += rozgr * m; a.kreacja0 += rozgr * m0;
      a.odbior += obr * m; a.odbior0 += obr * m0;
      a.wsparcie += ruch * m; a.wsparcie0 += ruch * m0;
    } else {
      a.przod += ruch * m; a.przod0 += ruch * m0;
    }
  }
  // Pusta linia (po czerwonych kartkach) gra na 70% przeciętnego zawodnika drużyny.
  const zapas = gra > 1 ? (suma / (gra - 1)) * 0.7 : 10;
  const sr = (x: number, ile: number) => (ile ? x / ile : zapas);
  const para = (x: number, x0: number): [number, number] => [x0, x - x0];
  const kre = sr(a.kreacja, n.PO), kre0 = sr(a.kreacja0, n.PO);
  d.sily = {
    pos: para(kre, kre0),
    roz: para(kre * 0.6 + sr(a.tyl, n.OB) * 0.4, kre0 * 0.6 + sr(a.tyl0, n.OB) * 0.4),
    obrRoz: para(sr(a.odbior, n.PO), sr(a.odbior0, n.PO)),
    atk: para(sr(a.przod, n.NA) * 0.6 + sr(a.wsparcie, n.PO) * 0.4, sr(a.przod0, n.NA) * 0.6 + sr(a.wsparcie0, n.PO) * 0.4),
    obrAtk: para(sr(a.obrOB, n.OB), sr(a.obrOB0, n.OB)),
    br: para(br * 0.75 + sr(a.blok, n.OB) * 0.25, br0 * 0.75 + sr(a.blok0, n.OB) * 0.25),
    brak: 11 - gra,
    ...ustawienia(d),
  };
  if (!d.taktyka.zadania) return;
  for (const { typ, zysk } of zadaniaNaBoisku(d)) {
    for (const [pole, ile] of Object.entries(ZADANIA[typ].zysk)) d.sily[pole as 'atk'][0] += ile * zysk;
    for (const [pole, ile] of Object.entries(ZADANIA[typ].cena)) d.sily[pole as 'atk'][0] -= ile;
  }
}

/** Zadania, które ktoś teraz wykonuje: zawodnik jest na boisku i na właściwej pozycji. */
function zadaniaNaBoisku(d: DruzynaMeczu): { typ: TypZadania; idx: number; zysk: number }[] {
  const miejsca = MIEJSCA[d.taktyka.formacja];
  const wynik: { typ: TypZadania; idx: number; zysk: number }[] = [];
  let poziom: number | undefined;
  d.boisko.forEach((idx, nr) => {
    const z = d.zawodnicy[idx];
    const typ = z && zadanieZawodnika(d.taktyka, z.id);
    if (!typ || ZADANIA[typ].pozycja !== miejsca[nr]) return;
    poziom ??= poziomDruzyny(d.boisko.slice(1).filter((i) => i >= 0).map((i) => d.zawodnicy[i]!.cechy));
    wynik.push({ typ, idx, zysk: mnoznikZysku(dopasowanie(z.cechy, poziom, typ, z.wyuczone)) });
  });
  return wynik;
}

/** Plaster wybiera najgroźniejszego rywala na boisku i idzie za nim, także po zmianie. */
function ustawKrycie(st: StanMeczu): void {
  for (const s of [0, 1] as const) {
    if (!st.druzyny[s].taktyka.zadania?.plaster) continue;
    const plaster = zadaniaNaBoisku(st.druzyny[s]).find((x) => x.typ === 'plaster');
    const d = st.druzyny[rywal(s)] as Druzyna;
    const groza = (z: ZawodnikMeczu) => (z.cechy.strzal + z.cechy.szybkosc + z.cechy.technika) * z.mnoznik * (z.pozycja === 'NA' ? 1.1 : 1);
    const upatrzony = d.zawodnicy.findIndex((z) => z.id === st.druzyny[s].cel);
    const cel = plaster && d.boisko.includes(upatrzony) && upatrzony >= 0 ? upatrzony : plaster && d.boisko.slice(1).filter((i) => i >= 0 && d.zawodnicy[i]!.pozycja !== 'OB').sort((a, b) => groza(d.zawodnicy[b]!) - groza(d.zawodnicy[a]!))[0];
    const byl = d.zawodnicy.findIndex((z) => z.kryty !== undefined);
    if (byl === (cel ?? -1)) continue;
    if (byl >= 0) delete d.zawodnicy[byl]!.kryty;
    if (plaster && cel !== undefined) d.zawodnicy[cel]!.kryty = 1 - KRYCIE * plaster.zysk;
    przelicz(d);
  }
}

/** Średnie różnice cech między krokami wynikające z profili pozycji. Wyrównują krok przy równych drużynach. */
const KOREKTA = { posiadanie: 0, rozegranie: 1.3, atak: -1, strzal: 0 };

type Krok = keyof typeof KOREKTA;
const POLA: Record<Krok, { a: 'pos' | 'roz' | 'atk'; b: 'pos' | 'obrRoz' | 'obrAtk' | 'br'; ta: keyof Kroki; tb: keyof Kroki }> = {
  posiadanie: { a: 'pos', b: 'pos', ta: 'posiadanie', tb: 'posiadanie' },
  rozegranie: { a: 'roz', b: 'obrRoz', ta: 'rozegranie', tb: 'obrRozegrania' },
  atak: { a: 'atk', b: 'obrAtk', ta: 'atak', tb: 'obrAtaku' },
  strzal: { a: 'atk', b: 'br', ta: 'strzal', tb: 'obrStrzalu' },
};

/** Szansa powodzenia kroku. Przy okazji zapisuje, które czynniki ją zmieniły. */
function szansaKroku(
  st: StanMeczu, d: Strona, krok: Krok, baza: number,
  opcje: { wykonawca?: [number, number]; dodatek?: number; obrona?: number } = {},
): number {
  const A = st.druzyny[d] as Druzyna;
  const B = st.druzyny[rywal(d)] as Druzyna;
  const a = A.sily!;
  const b = B.sily!;
  const p = POLA[krok];
  const [as, az] = opcje.wykonawca ?? a[p.a];
  const [bs, bz] = b[p.b];
  const sila = as - bs - (opcje.wykonawca ? 0 : KOREKTA[krok]);
  const ta = a.t[p.ta] + (opcje.dodatek ?? 0);
  const tb = b.t[p.tb] + (opcje.obrona ?? 0);
  const roznica = sila + az - bz + ta - tb + A.bonus - B.bonus - (a.brak - b.brak) * MECZ.brakZawodnika;
  const szansaP = sigmoid(logit(baza) + MECZ.k * roznica);
  const w = MECZ.wartosc[krok] * MECZ.k * szansaP * (1 - szansaP);
  A.wklad.sila += w * sila;
  A.wklad.zmeczenie += w * az;
  B.wklad.zmeczenie += w * bz;
  A.wklad.taktyka += w * ta;
  B.wklad.taktyka += w * tb;
  A.wklad.boisko += w * A.bonus;
  B.wklad.boisko += w * B.bonus;
  A.wklad.oslabienie -= w * a.brak * MECZ.brakZawodnika;
  B.wklad.oslabienie -= w * b.brak * MECZ.brakZawodnika;
  return szansaP;
}

/* ---------- Przygotowanie ---------- */

function zawodnikMeczu(z: Zawodnik): ZawodnikMeczu {
  return {
    id: z.id, wiek: z.wiek, pozycja: z.pozycja, poboczne: z.poboczne, cechy: z.cechy, kondycja: z.kondycja,
    mnoznik: mnoznikStanu(z), morale: z.morale, charakter: z.charakter, ocena: OCENY.start, gole: 0, asysty: 0, zolte: 0, czerwona: false,
    kontuzja: 0, wszedl: -1, zszedl: -1, ...(z.wyuczone && { wyuczone: z.wyuczone }),
  };
}

export interface StronaMeczu {
  klub: Klub;
  /** Mapa zawodników klubu. */
  zawodnicy: Record<number, Zawodnik>;
  gracz: boolean;
  bonus: number;
  relacje?: readonly Relacja[];
  tony?: readonly Ton[];
  umiejetnosci?: readonly Umiejetnosc[];
  zrozumienie?: number;
  /** Trener rywala, gdy ta drużyna gra przeciwko graczowi. */
  trener?: TypTrenera;
  /** Trener po drugiej stronie, gdy to drużyna gracza. */
  przeciw?: DruzynaMeczu['przeciw'];
  odprawa?: DruzynaMeczu['odprawa'];
  cel?: number;
  stale?: number;
  trenerBramkarzy?: boolean;
  /** Czy gra ma pytać o decyzje w kluczowych chwilach. */
  momenty?: boolean;
}

function druzyna(s: StronaMeczu, zmiany: number): Druzyna {
  const zawodnicy: ZawodnikMeczu[] = [];
  const dodaj = (id: number) => {
    const z = s.zawodnicy[id];
    if (!z) return -1;
    zawodnicy.push(zawodnikMeczu(z));
    return zawodnicy.length - 1;
  };
  const boisko = s.klub.taktyka.sklad.map(dodaj);
  const lawka = s.klub.taktyka.lawka.slice(0, MECZ.lawka).map(dodaj).filter((i) => i >= 0);
  for (const i of boisko) if (i >= 0) zawodnicy[i]!.wszedl = 0;
  const nr = (id: number) => zawodnicy.findIndex((z) => z.id === id);
  const umiejetnosci = [...(s.umiejetnosci ?? [])];
  const d: Druzyna = {
    klubId: s.klub.id, nazwa: s.klub.nazwa, gracz: s.gracz,
    taktyka: { ...s.klub.taktyka, sklad: [], lawka: [] },
    zawodnicy, boisko, lawka, zmiany, bonus: s.bonus, staty: puste(), wklad: pustyWklad(), pomoc70: 0,
    relacje: (s.relacje ?? []).map((r): [number, number, number] => [nr(r.a), nr(r.b), WIEZ[r.typ]]).filter(([a, b]) => a >= 0 && b >= 0),
    okrzyk: null, okrzykow: OKRZYK.naMecz + (umiejetnosci.includes('krzykacz') ? 1 : 0), okrzykOd: 0, uzyteOkrzyki: [],
    tony: [...(s.tony ?? [])], rozmowa: null, umiejetnosci,
    ...(s.trener && { trener: s.trener }), ...(s.przeciw && { przeciw: s.przeciw }), ...(s.stale !== undefined && { stale: s.stale }), ...(s.trenerBramkarzy && { trenerBramkarzy: true }),
    ...(s.zrozumienie !== undefined && { zrozumienie: s.zrozumienie }), ...(s.odprawa && { odprawa: s.odprawa }), ...(s.cel && { cel: s.cel }),
  };
  przelicz(d);
  return d;
}

export function nowyMecz(seed: number, poziom: Poziom, dom: StronaMeczu, gosc: StronaMeczu, puchar = false, warunki?: WarunkiMeczu, zasady?: ZasadyMeczu): StanMeczu {
  const zmian = zasady?.zmian ?? MECZ.zmian;
  const st: StanMeczu = {
    poziom, rng: nowyRng(seed), faza: 0, sekunda: 0,
    druzyny: [druzyna(dom, zmian), druzyna(gosc, zmian)], dom: dom.klub.id,
    nastepna: { typ: 'gra', druzyna: -1, kontra: 0 },
    zdarzenia: [], poPrzerwie: false, koniec: false, walkower: -1, ostatnia: null, puchar, seria: null, moment: null, przebieg: { przewaga: Array<number>(18).fill(0), strzaly: [] }, ...(warunki && { warunki }), ...(zasady && { zasady }),
  };
  if (warunki) (st.druzyny as Druzyna[]).forEach((d, i) => { d.murawa = warunki.murawa; d.pozwala = SEDZIOWIE[warunki.sedzia].pozwala[i]!; przelicz(d); });
  if (dom.momenty || gosc.momenty) {
    st.momenty = planMomentow(seed, dom.momenty ? 0 : 1);
    st.lawka = { strona: st.momenty.strona, rng: nowyRng(skrot(seed, 'lawka')), zostalo: LAWKA.naMecz, od: 0, uwagi: 0, wyrzucony: false };
    st.rzuty = { strona: st.momenty.strona, rng: nowyRng(skrot(seed, 'rzuty')), kod: 0 };
    st.akcje = { strona: st.momenty.strona, seed: skrot(seed, 'akcje'), atak: 0, obrona: 0, od: 0, ruchy: null };
  }
  zdarzenie(st, 'poczatek', 0);
  for (const d of [0, 1] as const) sprawdzWalkower(st, d);
  return st;
}

export const wynikMeczu = (st: StanMeczu): [number, number] => [st.druzyny[0].staty.gole, st.druzyny[1].staty.gole];

function zdarzenie(st: StanMeczu, typ: TypZdarzeniaMeczu, druzyna: Strona, zawodnik?: number, zawodnik2?: number, co?: ZdarzenieMeczu['co'], moment?: ZdarzenieMeczu['moment'], rzut?: OpisFazy['rzut']): void {
  const z: ZdarzenieMeczu = { faza: st.faza, sekunda: Math.round(st.sekunda), typ, druzyna, wynik: wynikMeczu(st) };
  if (zawodnik !== undefined) z.zawodnik = zawodnik;
  if (zawodnik2 !== undefined) z.zawodnik2 = zawodnik2;
  if (co) z.co = co;
  if (moment) z.moment = moment;
  if (rzut) z.rzut = rzut;
  if (st.seria) z.karne = [...st.seria.gole];
  st.zdarzenia.push(z);
}

const naBoisku = (d: DruzynaMeczu): number => d.boisko.reduce((n, i) => n + (i >= 0 ? 1 : 0), 0);

function sprawdzWalkower(st: StanMeczu, d: Strona): boolean {
  if (st.koniec || naBoisku(st.druzyny[d]) >= MECZ.minZawodnikow) return st.koniec;
  st.koniec = true;
  st.walkower = d;
  st.druzyny[d].staty.gole = 0;
  st.druzyny[rywal(d)].staty.gole = 3;
  zdarzenie(st, 'walkower', d);
  return true;
}

/* ---------- Ustawianie zawodników ---------- */

export const silaNaMiejscu = (z: ZawodnikMeczu, p: Pozycja): number =>
  silaZCech(z.cechy, p) * mnoznikPozycji(z, p) * z.mnoznik * mnoznikKondycji(z.kondycja);

/** Rozstawia obecnych zawodników na miejscach formacji, zaczynając od najlepszych dopasowań. */
function rozstaw(d: Druzyna): void {
  const miejsca = MIEJSCA[d.taktyka.formacja];
  const wPolu = d.boisko.slice(1).filter((i) => i >= 0);
  const wolne: Record<Pozycja, number[]> = { BR: [], OB: [], PO: [], NA: [] };
  for (let i = 1; i < 11; i++) wolne[miejsca[i]!].push(i);
  const pary = wPolu.flatMap((i) => (['OB', 'PO', 'NA'] as const).map((p) => ({ i, p, s: silaNaMiejscu(d.zawodnicy[i]!, p) })));
  pary.sort((x, y) => y.s - x.s || x.i - y.i);
  const nowe = [d.boisko[0]!, ...Array<number>(10).fill(-1)];
  const uzyci = new Set<number>();
  for (const { i, p } of pary) {
    if (uzyci.has(i) || !wolne[p].length) continue;
    nowe[wolne[p].shift()!] = i;
    uzyci.add(i);
  }
  d.boisko = nowe;
}

function zejdz(st: StanMeczu, d: Druzyna, idx: number): number {
  const miejsce = d.boisko.indexOf(idx);
  d.boisko[miejsce] = -1;
  d.zawodnicy[idx]!.zszedl = st.sekunda;
  return miejsce;
}

function wpusc(st: StanMeczu, strona: Strona, miejsce: number, idx: number, zaKogo: number): void {
  const d = st.druzyny[strona];
  d.boisko[miejsce] = idx;
  d.lawka = d.lawka.filter((i) => i !== idx);
  d.zawodnicy[idx]!.wszedl = st.sekunda;
  d.zmiany--;
  zdarzenie(st, 'zmiana', strona, d.zawodnicy[idx]!.id, d.zawodnicy[zaKogo]!.id);
}

function najlepszyNaMiejsce(d: DruzynaMeczu, indeksy: number[], p: Pozycja): number {
  let naj = -1;
  let s = -1;
  for (const i of indeksy) {
    const x = silaNaMiejscu(d.zawodnicy[i]!, p);
    if (x > s) { s = x; naj = i; }
  }
  return naj;
}

/** Uzupełnia miejsce po zejściu zawodnika albo zostawia osłabienie. Bramka nigdy nie zostaje pusta. */
function uzupelnij(st: StanMeczu, strona: Strona, miejsce: number, zszedl: number, moznaZmienic: boolean): void {
  const d = st.druzyny[strona] as Druzyna;
  const p = MIEJSCA[d.taktyka.formacja][miejsce]!;
  if (moznaZmienic && d.zmiany > 0 && d.lawka.length) {
    const bramkarze = d.lawka.filter((i) => d.zawodnicy[i]!.pozycja === 'BR');
    const polowi = d.lawka.filter((i) => d.zawodnicy[i]!.pozycja !== 'BR');
    const pula = p === 'BR' ? (bramkarze.length ? bramkarze : polowi) : polowi;
    if (pula.length) return wpusc(st, strona, miejsce, najlepszyNaMiejsce(d, pula, p), zszedl);
  }
  if (p !== 'BR') return;
  const wPolu = d.boisko.slice(1).filter((i) => i >= 0);
  if (!wPolu.length) return;
  const rezerwowyBramkarz = d.lawka.find((i) => d.zawodnicy[i]!.pozycja === 'BR');
  if (!moznaZmienic && d.zmiany > 0 && rezerwowyBramkarz !== undefined) {
    // Czerwona kartka bramkarza: schodzi najsłabszy zawodnik z pola, wchodzi rezerwowy bramkarz.
    let slaby = wPolu[0]!;
    for (const i of wPolu) if (silaNaMiejscu(d.zawodnicy[i]!, d.zawodnicy[i]!.pozycja) < silaNaMiejscu(d.zawodnicy[slaby]!, d.zawodnicy[slaby]!.pozycja)) slaby = i;
    zejdz(st, d, slaby);
    return wpusc(st, strona, 0, rezerwowyBramkarz, slaby);
  }
  const kto = najlepszyNaMiejsce(d, wPolu, 'BR');
  d.boisko[d.boisko.indexOf(kto)] = -1;
  d.boisko[0] = kto;
}

/* ---------- Decyzje ---------- */

export type BladDecyzji = 'brakZmian' | 'niedostepny' | 'nieNaBoisku';

export function sprawdzZmiane(d: DruzynaMeczu, schodzi: number, wchodzi: number): BladDecyzji | null {
  if (d.zmiany <= 0) return 'brakZmian';
  if (!d.boisko.some((i) => i >= 0 && d.zawodnicy[i]!.id === schodzi)) return 'nieNaBoisku';
  if (!d.lawka.some((i) => d.zawodnicy[i]!.id === wchodzi)) return 'niedostepny';
  return null;
}

export type BladOkrzyku = 'brak' | 'trwa' | 'zaWczesnie';
export function sprawdzOkrzyk(d: DruzynaMeczu, sekunda: number): BladOkrzyku | null {
  if (d.okrzykow <= 0) return 'brak';
  if (d.okrzyk) return 'trwa';
  return sekunda < d.okrzykOd ? 'zaWczesnie' : null;
}

function krzyknij(st: StanMeczu, strona: Strona, typ: Okrzyk): void {
  const d = st.druzyny[strona];
  if (st.seria || sprawdzOkrzyk(d, st.sekunda)) return;
  d.okrzyk = { typ, do: st.sekunda + OKRZYK.trwa };
  d.okrzykOd = st.sekunda + OKRZYK.przerwa;
  d.okrzykow--;
  d.uzyteOkrzyki.push(typ);
  zdarzenie(st, 'okrzyk', strona, undefined, undefined, typ);
}

export type BladRozmowy = 'brak' | 'trybuny' | 'zaWczesnie';
/** Czy trener może teraz zagadać sędziego albo ławkę rywala. */
export function sprawdzRozmowe(st: StanMeczu): BladRozmowy | null {
  const l = st.lawka;
  return !l || l.zostalo <= 0 || st.seria ? 'brak' : l.wyrzucony ? 'trybuny' : st.sekunda < l.od ? 'zaWczesnie' : null;
}
export const szansaPogawedki = (st: StanMeczu, co: RozmowaLawki): number =>
  co === 'spokoj' ? 1 : co === 'protest' ? szansaProtestu(st) : LAWKA.prowokacja.szansa;

function ustawGwizdki(st: StanMeczu, s: Strona, w: { x: number; sila: number }): void {
  const d = st.druzyny[s] as Druzyna;
  d.bonus += w.sila - (d.gwizdki?.sila ?? 0);
  d.gwizdki = { ...w, do: st.sekunda + LAWKA.trwa };
}

/** Protest, uspokojenie swoich albo zaczepka. Ma własne losy, więc nie przesuwa przebiegu meczu bez rozmów. */
function zagadaj(st: StanMeczu, strona: Strona, co: RozmowaLawki): void {
  if (sprawdzRozmowe(st)) return;
  const l = st.lawka!;
  l.zostalo--;
  l.od = st.sekunda + LAWKA.przerwa;
  const udana = los(l.rng) < szansaPogawedki(st, co);
  const widzi = los(l.rng) < LAWKA.prowokacja.widzi;
  if (co === 'spokoj') ustawGwizdki(st, strona, LAWKA.spokoj);
  else if (co === 'protest') ustawGwizdki(st, strona, LAWKA.protest[udana ? 'udany' : 'nieudany']);
  else ustawGwizdki(st, udana ? rywal(strona) : strona, LAWKA.prowokacja[udana ? 'udany' : 'nieudany']);
  const uwaga = co === 'protest' ? !udana : co === 'prowokacja' && widzi;
  if (uwaga) l.uwagi++;
  l.wyrzucony = l.uwagi >= LAWKA.uwag;
  if (l.wyrzucony) st.druzyny[strona].okrzykow = 0;
  zdarzenie(st, 'lawka', strona);
  st.zdarzenia.at(-1)!.lawka = { co, udana, ...(uwaga && { kartka: l.wyrzucony ? 'czerwona' : 'zolta' }) };
}

function zastosuj(st: StanMeczu, strona: Strona, dec: DecyzjaMeczu): void {
  const d = st.druzyny[strona] as Druzyna;
  if (dec.zmiana && !sprawdzZmiane(d, dec.zmiana.schodzi, dec.zmiana.wchodzi)) {
    const { schodzi, wchodzi } = dec.zmiana;
    const kto = d.boisko.find((i) => i >= 0 && d.zawodnicy[i]!.id === schodzi)!;
    const nowy = d.lawka.find((i) => d.zawodnicy[i]!.id === wchodzi)!;
    wpusc(st, strona, zejdz(st, d, kto), nowy, kto);
    if (d.boisko[0] !== nowy) rozstaw(d);
  }
  if (dec.okrzyk) krzyknij(st, strona, dec.okrzyk);
  if (dec.lawka) zagadaj(st, strona, dec.lawka);
  if (dec.taktyka) {
    const formacja = d.taktyka.formacja;
    Object.assign(d.taktyka, dec.taktyka);
    if (d.taktyka.formacja !== formacja) rozstaw(d);
    if (Object.keys(dec.taktyka).some((k) => k !== 'autoZmiany')) zdarzenie(st, 'taktyka', strona);
  }
  przelicz(d);
}

/** Najlepszy rezerwowy z pola wchodzi za wskazanego zawodnika. */
function zdejmij(st: StanMeczu, strona: Strona, idx: number): void {
  const d = st.druzyny[strona] as Druzyna;
  const miejsce = zejdz(st, d, idx);
  uzupelnij(st, strona, miejsce, idx, true);
}

/** Szansa, że sędzia zmięknie po rozmowie z ławką. */
export const szansaProtestu = (st: StanMeczu): number => MOMENTY.sedzia.szansa + (st.warunki ? SEDZIOWIE[st.warunki.sedzia].protest : 0);

/** Skutek kluczowej chwili. Bez decyzji albo przy niemożliwej działa pierwszy, ostrożny wybór. */
function rozstrzygnijMoment(st: StanMeczu, decyzja = 0): void {
  const m = st.momenty!;
  const { typ, zawodnik } = st.moment!;
  st.moment = null;
  const s = m.strona;
  const d = st.druzyny[s] as Druzyna;
  const idx = d.boisko.find((i) => i >= 0 && d.zawodnicy[i]!.id === zawodnik) ?? -1;
  if (zawodnik !== undefined && idx < 0) return;
  let w = decyzja > 0 && decyzja < WYBOROW[typ] ? Math.floor(decyzja) : 0;
  const zmiana = () => ZE_ZMIANA.has(typ) && w === 2;
  if (zmiana() && !moznaZmienic(d)) w = 0;
  m.byly.push(typ);
  const z = d.zawodnicy[idx];
  let udany: boolean | undefined;
  const ryzyko = (p: number): boolean => szansa(m.rng, p);
  const uraz = () => {
    z!.kontuzja = losInt(m.rng, ...MOMENTY.uraz);
    zdarzenie(st, 'kontuzja', s, z!.id);
    uzupelnij(st, s, zejdz(st, d, idx), idx, true);
  };
  const zapisz = () => zdarzenie(st, 'moment', s, zawodnik, undefined, undefined, { typ, wybor: w, ...(udany !== undefined && { udany }) });
  if (zmiana()) {
    zapisz();
    zdejmij(st, s, idx);
    return przelicz(d);
  }
  switch (typ) {
    case 'lider':
      if (w === 0) z!.mnoznik *= MOMENTY.lider.spokoj;
      else { udany = !ryzyko(MOMENTY.lider.uraz); z!.mnoznik *= MOMENTY.lider.premia; }
      break;
    case 'skurcze':
      if (w === 0) z!.mnoznik *= MOMENTY.lider.spokoj;
      else { udany = !ryzyko(MOMENTY.skurcze.uraz); z!.kondycja = Math.min(100, z!.kondycja + MOMENTY.skurcze.kondycja); }
      break;
    case 'kartka':
      if (w === 0) z!.mnoznik *= MOMENTY.kartka.spokoj;
      else { udany = !ryzyko(MOMENTY.kartka.czerwona); z!.mnoznik *= MOMENTY.kartka.premia; }
      break;
    case 'sedzia':
      if (w === 1) { udany = ryzyko(szansaProtestu(st)); d.bonus += udany ? MOMENTY.sedzia.zysk : MOMENTY.sedzia.strata; }
      break;
    case 'prowadzimy':
      if (w > 0) d.okrzyk = { typ: w === 1 ? 'czas' : 'naprzod', do: st.sekunda + OKRZYK.trwa };
      break;
    case 'przegrywamy': {
      if (w === 1) udany = ryzyko(MOMENTY.przegrywamy.szansa);
      const mnoznik = w === 0 ? MOMENTY.przegrywamy.spokoj : udany ? MOMENTY.przegrywamy.zysk : MOMENTY.przegrywamy.strata;
      for (const x of d.zawodnicy) if (x.zszedl < 0) x.mnoznik *= mnoznik;
      break;
    }
    case 'karny':
      if (w === 1) { m.mlody = { id: zawodnik!, stary: d.taktyka.karny }; d.taktyka.karny = zawodnik!; }
      break;
    case 'bramkarz': break;
  }
  zapisz();
  if (udany === false && (typ === 'lider' || typ === 'skurcze')) { uraz(); przelicz(d); sprawdzWalkower(st, s); }
  else if (udany === false && typ === 'kartka') { z!.zolte++; d.staty.zolte++; wyrzuc(st, s, idx); }
  else przelicz(d);
}

/** Młody podszedł do karnego. Wynik zostaje mu w nogach do końca meczu, a w głowie na dłużej. */
function poKarnymMlodego(st: StanMeczu, opis: OpisFazy): void {
  const m = st.momenty;
  if (!m?.mlody || opis.typ !== 'karny') return;
  const d = st.druzyny[m.strona];
  const { id, stary } = m.mlody;
  delete m.mlody;
  d.taktyka.karny = stary;
  const gol = opis.wynik === 'gol';
  const z = d.zawodnicy.find((x) => x.id === id)!;
  z.mnoznik *= gol ? MOMENTY.karny.gol : MOMENTY.karny.pudlo;
  m.morale.push([id, gol ? MOMENTY.karny.morale : MOMENTY.karny.moralePudlo]);
}

/** Zmiany asystenta: zmęczony schodzi, gdy na ławce czeka ktoś lepszy na to miejsce. */
function zmianyAutomatyczne(st: StanMeczu, strona: Strona): void {
  const d = st.druzyny[strona] as Druzyna;
  if (d.zmiany <= 0 || st.sekunda < AI_MECZ.zmianyOd || st.faza % AI_MECZ.zmianyCoFaz !== strona) return;
  let naj = { zysk: 0, miejsce: -1, kto: -1 };
  for (let m = 1; m < 11; m++) {
    const idx = d.boisko[m]!;
    if (idx < 0 || d.zawodnicy[idx]!.kondycja > AI_MECZ.zmianaPonizej) continue;
    const p = MIEJSCA[d.taktyka.formacja][m]!;
    const obecny = silaNaMiejscu(d.zawodnicy[idx]!, p);
    const kto = najlepszyNaMiejsce(d, d.lawka.filter((i) => d.zawodnicy[i]!.pozycja !== 'BR'), p);
    if (kto < 0) continue;
    const zysk = silaNaMiejscu(d.zawodnicy[kto]!, p) - obecny;
    if (zysk > naj.zysk) naj = { zysk, miejsce: m, kto };
  }
  if (naj.kto < 0) return;
  const stary = d.boisko[naj.miejsce]!;
  zejdz(st, d, stary);
  wpusc(st, strona, naj.miejsce, naj.kto, stary);
  przelicz(d);
}

function taktykaAI(st: StanMeczu, strona: Strona): void {
  const d = st.druzyny[strona] as Druzyna;
  if (d.gracz || st.faza % 5 !== 0) return;
  const w = wynikMeczu(st);
  const roznica = w[strona] - w[rywal(strona)];
  let nowe: Suwak = d.taktyka.nastawienie;
  if (roznica < 0 && st.sekunda >= AI_MECZ.ryzykoOd) nowe = 1;
  else if (roznica > 0 && st.sekunda >= AI_MECZ.obronaOd) nowe = -1;
  if (nowe === d.taktyka.nastawienie) return;
  d.taktyka.nastawienie = nowe;
  zdarzenie(st, 'taktyka', strona);
  przelicz(d);
}

/* ---------- Przebieg fazy ---------- */

const WAGI_LOSOWANIA = new Float64Array(11);
/** Losuje zawodnika na boisku z wagą zależną od miejsca. Bez alokacji, bo dzieje się w każdej fazie. */
function losujNaBoisku(st: StanMeczu, strona: Strona, waga: (z: ZawodnikMeczu, p: Pozycja, idx: number) => number): number {
  const d = st.druzyny[strona];
  const miejsca = MIEJSCA[d.taktyka.formacja];
  let suma = 0;
  let ostatni = -1;
  for (let m = 0; m < 11; m++) {
    const idx = d.boisko[m]!;
    const w = idx < 0 ? 0 : waga(d.zawodnicy[idx]!, miejsca[m]!, idx);
    WAGI_LOSOWANIA[m] = w;
    suma += w;
    if (w > 0) ostatni = idx;
  }
  if (suma <= 0) return -1;
  let p = los(st.rng) * suma;
  for (let m = 0; m < 11; m++) {
    p -= WAGI_LOSOWANIA[m]!;
    if (p < 0) return d.boisko[m]!;
  }
  return ostatni;
}

/** Wariant stałego fragmentu z taktyki drużyny. */
const wariant = (d: DruzynaMeczu, typ: 'rozny' | 'wolny' | 'karny'): { strzal: number; gol: number } =>
  typ === 'rozny' ? STALE.rozny[d.taktyka.wariantRoznego] : STALE.wolny[d.taktyka.wariantWolnego];

/** Kto podchodzi do piłki: wyznaczony, jeśli jest na boisku, a inaczej najlepszy z pozostałych. */
function wykonawcaStalego(d: DruzynaMeczu, typ: 'rozny' | 'wolny'): ZawodnikMeczu {
  const cecha = typ === 'wolny' && d.taktyka.wariantWolnego === 'strzal' ? 'strzal' : 'podania';
  const pole = d.boisko.slice(1).filter((i) => i >= 0).map((i) => d.zawodnicy[i]!);
  const wyznaczony = pole.find((z) => z.id === d.taktyka[typ]);
  return wyznaczony ?? pole.reduce((a, z) => (z.cechy[cecha] > a.cechy[cecha] ? z : a));
}

function stalyFragment(st: StanMeczu, strona: Strona, typ: 'rozny' | 'wolny', opis: OpisFazy): void {
  const d = st.druzyny[strona];
  const w = wariant(d, typ);
  const kto = wykonawcaStalego(d, typ);
  opis.wykonawca = kto.id;
  opis.wariant = typ === 'rozny' ? d.taktyka.wariantRoznego : d.taktyka.wariantWolnego;
  const pSzturm = opis.bramkarzWPolu ? MOMENTY.bramkarz.strzal : 0;
  if (szansa(st.rng, Math.max(pSzturm, w.strzal * (1 + STALE.wplyw * ((d.stale ?? STALE.przecietny) - STALE.przecietny))))) {
    // Przy strzale z wolnego cecha strzelca liczy się już w samym strzale.
    const dodatek = opis.wariant === 'strzal' ? 0 : ogranicz((kto.cechy.podania - LIGI[st.poziom].sila) * STALE.cecha, -STALE.cechaMax, STALE.cechaMax);
    return oddajStrzal(st, strona, typ, opis, dodatek);
  }
  opis.wynik = 'strataAtak';
  if (opis.wariant === 'krotki' && szansa(st.rng, STALE.krotkiZostaje)) st.nastepna = { typ: 'gra', druzyna: strona, kontra: 0 };
  else st.druzyny[rywal(strona)].staty.odbiory++;
}

function wykonawcaStrzalu(st: StanMeczu, strona: Strona, typ: 'gra' | 'rozny', bez = -1): number {
  const d = st.druzyny[strona];
  const wagi = MECZ.strzelcy[typ];
  const kto = losujNaBoisku(st, strona, (z, p) => (z.id === bez ? 0 : wagi[p] * (0.4 + z.cechy.strzal / 100) * strzelaCzesciej(d, z.id, p)));
  return kto >= 0 ? kto : d.boisko.find((i) => i >= 0)!;
}

/** Kto podejdzie do karnego: wyznaczony albo najlepszy strzelec na boisku. */
function wykonawcaKarnego(d: DruzynaMeczu): number {
  const wyznaczony = d.boisko.find((i) => i >= 0 && d.zawodnicy[i]!.id === d.taktyka.karny);
  return wyznaczony ?? d.boisko.filter((i) => i >= 0).reduce((a, b) => (d.zawodnicy[b]!.cechy.strzal > d.zawodnicy[a]!.cechy.strzal ? b : a));
}

/** Karny albo wolny, przed którym gra pyta trenera. `mlody` to junior, któremu właśnie oddano piłkę. */
export function rzutPrzedNami(st: StanMeczu, mlody?: number): CzekaRzut | null {
  const s = st.seria;
  const strona: Strona = s ? (s.strzaly[0] === s.strzaly[1] ? s.pierwsza : rywal(s.pierwsza)) : st.nastepna.druzyna === 1 ? 1 : 0;
  const d = st.druzyny[strona];
  return czekaRzut(st, () => strzelecSerii(d, s!.strzaly[strona]), (typ) => (typ === 'karny' ? d.zawodnicy[wykonawcaKarnego(d)]! : wykonawcaStalego(d, 'wolny')), mlody);
}

/** Wybór gracza zmienia szansę gola i ustala strony. Bez wyboru wszystko zostaje po staremu. */
function zWyborem(st: StanMeczu, strona: Strona, opis: OpisFazy, p: number, strzelec: ZawodnikMeczu, bramkarz: ZawodnikMeczu | null, wolny: boolean): number {
  const w = st.rzuty?.kod ? rozegrajRzut(st.rzuty.rng, p, st.rzuty.kod, st.rzuty.strona === strona, strzelec, bramkarz, wolny) : null;
  if (!w) return p;
  opis.rzut = w.rzut;
  return w.p;
}

function strzelaCzesciej(d: DruzynaMeczu, id: number, p: Pozycja): number {
  const t = zadanieZawodnika(d.taktyka, id);
  return t && ZADANIA[t].pozycja === p ? ZADANIA[t].strzaly ?? 1 : 1;
}
function silaStrzalu(d: DruzynaMeczu, idx: number): [number, number] {
  const z = d.zawodnicy[idx]!;
  const miejsce = MIEJSCA[d.taktyka.formacja][d.boisko.indexOf(idx)] ?? z.pozycja;
  const s = z.cechy.strzal * mnoznikPozycji(z, miejsce) * z.mnoznik * (z.kryty ?? 1);
  return [s, s * (mnoznikKondycji(z.kondycja) - 1)];
}

const WAGA_ASYSTY: Record<Pozycja, number> = { BR: 0, OB: 1, PO: 3, NA: 2 };
const WAGA_FAULU: Record<Pozycja, number> = { BR: 0.05, OB: 3, PO: 3, NA: 1 };
const WAGA_FAULOWANEGO: Record<Pozycja, number> = { BR: 0, OB: 0.5, PO: 2, NA: 3 };

/** Jaka część niestrzelonych karnych to obrony. Bramkarz, który poleciał gdzie indziej, niczego nie obroni. */
const obronaKarnego = (opis: OpisFazy): number => (!opis.rzut ? 0.7 : opis.rzut.miejsce === opis.rzut.bramkarz ? 0.9 : 0);

/** Czy strzał z gry jest na tyle ważny, żeby oddać go graczowi. Pytanie nie rusza losów meczu. */
function kluczowaAkcja(st: StanMeczu, strona: Strona, idx: number, p: number, kontra: boolean): Akcja | null {
  const a = st.akcje;
  if (!a) return null;
  const jak = a.strona === strona ? 'atak' : 'obrona';
  if (a[jak] >= AKCJE.najwyzej[jak] || st.sekunda < a.od || idx === st.druzyny[strona].boisko[0]) return null;
  const seed = skrot(a.seed, st.faza);
  const koncowka = st.sekunda >= AKCJE.koncowkaOd && Math.abs(st.druzyny[0].staty.gole - st.druzyny[1].staty.gole) <= 1;
  if (los(nowyRng(skrot(seed, 'czy'))) >= (kontra ? AKCJE.szansa.kontra : koncowka ? AKCJE.szansa.koncowka : AKCJE.szansa.zwykla[jak])) return null;
  a[jak]++;
  a.od = st.sekunda + AKCJE.przerwa;
  const ludz = (d: DruzynaMeczu, i: number): Ludz => { const z = d.zawodnicy[i]!; return { id: z.id, c: cechyAkcji(z.cechy, z.mnoznik * (z.kryty ?? 1) * mnoznikKondycji(z.kondycja), LIGI[st.poziom].sila) }; };
  const linia = (d: DruzynaMeczu, kolejnosc: readonly Pozycja[]) => {
    const m = MIEJSCA[d.taktyka.formacja];
    return kolejnosc.flatMap((q) => d.boisko.filter((i, k) => i >= 0 && m[k] === q)).map((i) => ({ i, l: ludz(d, i) }));
  };
  const [d, o] = [st.druzyny[strona], st.druzyny[rywal(strona)]];
  const a0 = ulozAkcje(seed, jak, kontra, p, ludz(d, idx), linia(d, ['NA', 'PO']).filter((x) => x.i !== idx).map((x) => x.l), linia(o, ['OB', 'PO']).map((x) => x.l), o.boisko[0]! >= 0 ? ludz(o, o.boisko[0]!) : null);
  return { ...a0, boisko: [[...st.druzyny[0].boisko], [...st.druzyny[1].boisko]] };
}

/** Kluczowa akcja, która czeka w następnej fazie. Silnik zagląda do niej na kopii, więc niczego nie rozstrzyga. */
export function akcjaPrzedNami(st: StanMeczu, decyzje: readonly DecyzjaMeczu[], strona: Strona): Akcja | null {
  const a = st.akcje;
  if (!a || st.koniec || st.seria || st.nastepna.typ !== 'gra' || (a.atak >= AKCJE.najwyzej.atak && a.obrona >= AKCJE.najwyzej.obrona)) return null;
  const kopia = structuredClone({ ...st, zdarzenia: [] });
  kopia.akcje!.podglad = true;
  krokMeczu(kopia, decyzje, strona);
  const w = kopia.akcje!.podglad;
  return typeof w === 'object' ? w : null;
}

/** Rozgrywa wybory gracza. Zwraca null, gdy faza skończyła się bez strzału. */
function wedlugWyborow(st: StanMeczu, strona: Strona, opis: OpisFazy, akcja: Akcja): { idx: number; p: number; obrona: number; blok: number } | null {
  const ruchy = st.akcje!.ruchy!;
  const w = rozegrajAkcje(akcja, ruchy, true);
  const x = w.wyniki.at(-1)!;
  const [d, o] = [st.druzyny[strona], st.druzyny[rywal(strona)]];
  const nr = (q: DruzynaMeczu, id: number) => q.zawodnicy.findIndex((z) => z.id === id);
  opis.akcja = { akcja, ruchy };
  if (w.podal !== null) opis.asysta = w.podal;
  if (x.stan === 'strzal') {
    if (x.uklad.kto.id !== akcja.uklad.kto.id && w.podal === null) opis.asysta = akcja.uklad.kto.id;
    const reszta = Math.max(1e-6, 1 - x.ocena.gol);
    return { idx: nr(d, x.uklad.kto.id), p: x.p, obrona: x.ocena.obrona / reszta, blok: x.ocena.blok / reszta };
  }
  delete opis.asysta;
  if (x.stan === 'faul') { faul(st, strona, true, opis, { winny: nr(o, x.winny), ofiara: nr(d, x.uklad.kto.id), karny: x.karny }); return null; }
  if (x.stan !== 'strata') throw new Error('Akcja nie ma zakończenia.');
  opis.wynik = 'strataAtak';
  o.staty.odbiory++;
  const typ = ruchy[w.wyniki.length - 1]!.typ;
  const nasz = akcja.strona === 'atak';
  zdarzenie(st, 'akcja', nasz ? strona : rywal(strona), nasz ? x.uklad.kto.id : x.zabral, nasz ? x.zabral : x.uklad.kto.id);
  st.zdarzenia.at(-1)!.akcja = typ;
  st.nastepna = { typ: 'gra', druzyna: rywal(strona), kontra: 0 };
  return null;
}

/** Czy powtórka wideo zmienia decyzję. Ma własne losy i nie rusza akcji, które rozegrał gracz. */
const wideo = (st: StanMeczu, typ: OpisFazy['typ'], opis: OpisFazy, co: 'cofa' | 'reka'): boolean =>
  !!st.zasady?.wideo && typ === 'gra' && !opis.akcja && !opis.pustaBramka && szansa(nowyRng(skrot(st.rng.stan, st.faza, 'wideo')), PRZEPISY.wideo[co]);

function oddajStrzal(st: StanMeczu, strona: Strona, typ: OpisFazy['typ'], opis: OpisFazy, dodatek: number): void {
  const d = st.druzyny[strona];
  const o = st.druzyny[rywal(strona)];
  const r = st.rng;
  let idx: number;
  if (typ === 'karny') {
    idx = wykonawcaKarnego(d);
  } else if (typ === 'wolny' && opis.wariant === 'strzal' && opis.wykonawca !== undefined) idx = d.boisko.find((i) => i >= 0 && d.zawodnicy[i]!.id === opis.wykonawca)!;
  else idx = wykonawcaStrzalu(st, strona, typ === 'gra' ? 'gra' : 'rozny', opis.wykonawca);
  if (opis.bramkarzWPolu && opis.wariant !== 'strzal' && d.boisko[0]! >= 0 && szansa(st.momenty!.rng, MOMENTY.bramkarz.glowka)) idx = d.boisko[0]!;
  let strzelec = d.zawodnicy[idx]!;
  const baza = typ === 'karny' ? MECZ.karny : LIGI[st.poziom].strzal * (typ === 'gra' ? 1 : wariant(d, typ).gol * (typ === 'wolny' && st.zasady?.pianka ? PRZEPISY.pianka.gol : 1));
  // Bramkarz strzela głową jak przeciętny obrońca, a do pustej bramki trafia prawie każdy.
  const pusta = opis.pustaBramka === true;
  const pZwykle = szansaKroku(st, strona, 'strzal', baza, { wykonawca: idx === d.boisko[0] && opis.bramkarzWPolu ? [LIGI[st.poziom].sila - 8, 0] : silaStrzalu(d, idx), dodatek, obrona: typ === 'gra' ? liniaObrony(st, strona, 'strzal') : 0 });
  const bramkarz = o.boisko[0]! >= 0 ? o.zawodnicy[o.boisko[0]!]! : null;
  let p = pusta ? MOMENTY.bramkarz.pustaBramka : typ === 'karny' || (typ === 'wolny' && opis.wariant === 'strzal') ? zWyborem(st, strona, opis, pZwykle, strzelec, bramkarz, typ === 'wolny') : pZwykle;
  let zablokowany = MECZ.zablokowany;
  let bezGola = pusta ? 0 : typ === 'karny' ? obronaKarnego(opis) : MECZ.celnyBezGola;
  const akcja = typ === 'gra' && !pusta ? kluczowaAkcja(st, strona, idx, p, opis.kontra) : null;
  if (akcja && st.akcje!.podglad) { st.akcje!.podglad = akcja; return; }
  // Gracz oddał akcję zawodnikom: liczy się jak zwykle, a obraz rusza z zatrzymanego kadru.
  if (akcja && st.akcje!.ruchy?.length === 0) opis.akcja = { akcja, ruchy: [] };
  if (akcja && st.akcje!.ruchy?.length) {
    const w = wedlugWyborow(st, strona, opis, akcja);
    if (!w) return;
    strzelec = d.zawodnicy[(idx = w.idx)]!;
    p = w.p;
    bezGola = w.obrona;
    zablokowany = w.obrona < 0.999 ? w.blok / (1 - w.obrona) : 0;
  }
  const pCelnyBezGola = (1 - p) * bezGola;
  const pCelny = p + pCelnyBezGola;
  const golZCelnego = p / pCelny;
  d.staty.strzaly++;
  if (st.sekunda >= 4200) d.staty.strzalyPo70++;
  d.staty.xg += p;
  opis.strzelec = strzelec.id;
  const x = los(r);
  if (opis.asysta !== undefined) { /* Asystę dał już gracz. */ } else if (typ === 'gra' && szansa(r, 0.72)) {
    const as = losujNaBoisku(st, strona, (z, p2, i) => (i === idx ? 0 : WAGA_ASYSTY[p2] * z.cechy.podania));
    if (as >= 0) opis.asysta = d.zawodnicy[as]!.id;
  } else if (opis.wykonawca !== undefined && opis.wykonawca !== strzelec.id) opis.asysta = opis.wykonawca;
  if (x < p && wideo(st, typ, opis, 'cofa')) {
    // Gol, którego nie ma: strzał zostaje w statystykach jak niecelny, a piłkę dostaje rywal.
    d.wklad.skutecznosc -= p;
    d.staty.spalone = (d.staty.spalone ?? 0) + 1;
    opis.wynik = 'gol';
    opis.cofniety = true;
    zdarzenie(st, 'cofniety', strona, strzelec.id);
    st.nastepna = { typ: 'gra', druzyna: rywal(strona), kontra: 0 };
    return;
  }
  if (x < pCelny) {
    d.staty.celne++;
    d.wklad.skutecznosc += golZCelnego - p;
    if (x < p) {
      o.wklad.bramkarz -= 1 - golZCelnego;
      d.staty.gole++;
      strzelec.gole++;
      strzelec.ocena += OCENY.gol;
      const as = d.zawodnicy.find((z) => z.id === opis.asysta);
      if (as) { as.asysty++; as.ocena += OCENY.asysta; }
      o.boisko.forEach((i, m) => {
        if (i < 0) return;
        const p2 = MIEJSCA[o.taktyka.formacja][m]!;
        if (p2 === 'BR') o.zawodnicy[i]!.ocena += OCENY.wpuszczonyBR;
        else if (p2 === 'OB') o.zawodnicy[i]!.ocena += OCENY.wpuszczonyOB;
      });
      opis.wynik = 'gol';
      zdarzenie(st, 'gol', strona, strzelec.id, opis.asysta, undefined, undefined, opis.rzut);
      st.nastepna = { typ: 'gra', druzyna: rywal(strona), kontra: 0 };
      return;
    }
    o.wklad.bramkarz += golZCelnego;
    if (bramkarz) bramkarz.ocena += OCENY.obrona;
    opis.wynik = 'obrona';
    if (opis.rzut) opis.rzut = { ...opis.rzut, bramkarz: opis.rzut.miejsce };
    zdarzenie(st, 'obrona', strona, strzelec.id, bramkarz?.id, undefined, undefined, opis.rzut);
  } else {
    d.wklad.skutecznosc -= p;
    strzelec.ocena += OCENY.pudlo;
    opis.wynik = typ !== 'karny' && x < pCelny + (1 - pCelny) * zablokowany ? 'blok' : 'pudlo';
    zdarzenie(st, opis.wynik, strona, strzelec.id, undefined, undefined, undefined, opis.rzut);
    const osobne = nowyRng(skrot(r.stan, st.faza, 'slupek'));
    if (opis.wynik === 'pudlo' && szansa(osobne, SLUPEK.czesc)) st.zdarzenia.at(-1)!.slupek = opis.slupek = opis.rzut ? (opis.rzut.miejsce === 1 ? 'poprzeczka' : 'slupek') : szansa(osobne, SLUPEK.poprzeczka) ? 'poprzeczka' : 'slupek';
  }
  if (opis.wynik === 'blok' && wideo(st, typ, opis, 'reka')) {
    zdarzenie(st, 'reka', strona, strzelec.id);
    zdarzenie(st, 'karny', strona);
    st.nastepna = { typ: 'karny', druzyna: strona, kontra: 0 };
    return;
  }
  if (opis.wynik !== 'pudlo' && szansa(r, MECZ.roznyPoStrzale)) {
    d.staty.rozne++;
    st.nastepna = { typ: 'rozny', druzyna: strona, kontra: 0 };
    zdarzenie(st, 'rozny', strona);
  } else st.nastepna = { typ: 'gra', druzyna: rywal(strona), kontra: 0 };
}

/** Dopisuje fazę do danych wykresów. Nie losuje i nie zmienia meczu. */
function zapiszPrzebieg(st: StanMeczu, opis: OpisFazy, xg: number): void {
  const w = opis.cofniety ? 'pudlo' : opis.wynik;
  const strzal = w === 'gol' || w === 'obrona' || w === 'pudlo' || w === 'blok';
  const i = Math.min(17, Math.floor(opis.odSekundy / 300));
  const ile = strzal ? 2 + xg * 8 : w === 'strataAtak' || w === 'faul' ? 1 : 0.3;
  st.przebieg.przewaga[i] = Math.round((st.przebieg.przewaga[i]! + (opis.druzyna === 0 ? ile : -ile)) * 10) / 10;
  if (strzal && opis.strzelec !== undefined) st.przebieg.strzaly.push({ minuta: Math.min(90, Math.floor(opis.odSekundy / 60) + 1), druzyna: opis.druzyna, zawodnik: opis.strzelec, xg: Math.round(xg * 1000) / 1000, wynik: w, ...(opis.typ === 'karny' && { karny: true }) });
}

function losujZPola(st: StanMeczu, strona: Strona, waga: (z: ZawodnikMeczu, p: Pozycja) => number): number {
  const kto = losujNaBoisku(st, strona, waga);
  return kto >= 0 ? kto : st.druzyny[strona].boisko.find((i) => i >= 0)!;
}

/** Średnia szybkość linii na boisku, już po zmęczeniu. */
function szybkoscLinii(d: DruzynaMeczu, p: Pozycja): number {
  const kto = MIEJSCA[d.taktyka.formacja].flatMap((q, m) => (q === p && d.boisko[m]! >= 0 ? [d.zawodnicy[d.boisko[m]!]!] : []));
  return kto.length ? kto.reduce((a, z) => a + z.cechy.szybkosc * mnoznikKondycji(z.kondycja), 0) / kto.length : 0;
}

/** Ile punktów daje broniącym ich linia obrony, gdy atakuje `strona`. */
function liniaObrony(st: StanMeczu, strona: Strona, krok: 'atak' | 'strzal'): number {
  const o = st.druzyny[rywal(strona)];
  const linia = o.taktyka.linia ?? 0;
  if (!linia || krok === 'atak') return linia * LINIA.atak;
  const roznica = szybkoscLinii(o, 'OB') - szybkoscLinii(st.druzyny[strona], 'NA');
  return linia * (LINIA.strzal + ogranicz(roznica * LINIA.szybkosc, -LINIA.najwyzej, LINIA.najwyzej));
}

/** Część straconych ataków to spalone. Losy są osobne: spalony zmienia tylko opis straty, a nie przebieg meczu. */
function spalony(st: StanMeczu, strona: Strona): void {
  const r = nowyRng(skrot(st.rng.stan, st.faza, 'spalony'));
  const d = st.druzyny[strona];
  const t = d.taktyka;
  if (!szansa(r, SPALONY.linia[st.druzyny[rywal(strona)].taktyka.linia ?? 0] * (1 + SPALONY.tempo * t.tempo) * (1 + SPALONY.nastawienie * t.nastawienie))) return;
  const m = MIEJSCA[d.taktyka.formacja];
  const kto = wybierzWazony(r, d.boisko.map((idx, i) => ({ idx, p: m[i]! })).filter((x) => x.idx >= 0 && x.p !== 'BR'), (x) => (x.p === 'NA' ? 8 : x.p === 'PO' ? 1 : 0.1));
  if (!kto) return;
  d.staty.spalone = (d.staty.spalone ?? 0) + 1;
  zdarzenie(st, 'spalony', strona, d.zawodnicy[kto.idx]!.id);
}

/** Drużyna `strona` atakuje, rywal fauluje. */
function faul(st: StanMeczu, strona: Strona, wAtaku: boolean, opis: OpisFazy, znany?: { winny: number; ofiara: number; karny: boolean }): void {
  const r = st.rng;
  const obr = rywal(strona);
  const o = st.druzyny[obr] as Druzyna;
  const winny = znany?.winny ?? losujZPola(st, obr, (x, p) => WAGA_FAULU[p] * (x.zolte ? MECZ.ostroznosc : 1) * (x.charakter === 'awanturnik' ? AWANTURNIK.faule : 1));
  const ofiara = znany?.ofiara ?? losujZPola(st, strona, (_, p) => WAGA_FAULOWANEGO[p]);
  const z = o.zawodnicy[winny]!;
  const ostrosc = OSTROSC[o.taktyka.ostrosc ?? 0];
  const sedzia = st.warunki && SEDZIOWIE[st.warunki.sedzia];
  const karny = MECZ.faulKarny * ostrosc.karne * (sedzia?.karne ?? 1) * (o.gwizdki?.x ?? 1);
  o.staty.faule++;
  opis.wynik = 'faul';
  opis.faulujacy = z.id;
  opis.faulowany = st.druzyny[strona].zawodnicy[ofiara]!.id;
  zdarzenie(st, 'faul', obr, z.id, opis.faulowany);
  let typ: OpisFazy['typ'] = 'gra';
  if (znany) typ = znany.karny ? 'karny' : 'wolny';
  else if (wAtaku) {
    const x = los(r);
    typ = x < karny ? 'karny' : x < karny + MECZ.faulWolny ? 'wolny' : 'gra';
  }
  st.nastepna = { typ, druzyna: strona, kontra: 0 };
  if (typ === 'karny') zdarzenie(st, 'karny', strona);
  if (typ === 'wolny') zdarzenie(st, 'wolny', strona);
  const k = los(r);
  if (k < MECZ.czerwona) z.czerwona = true;
  else if (k < MECZ.czerwona + MECZ.zolta * (z.charakter === 'awanturnik' ? AWANTURNIK.kartki : 1) * (o.okrzyk?.typ === 'faulowac' ? OKRZYK.kartki : 1) * ostrosc.kartki * (sedzia?.kartki ?? 1) * (o.gwizdki?.x ?? 1)) {
    z.zolte++;
    z.ocena += OCENY.zolta;
    o.staty.zolte++;
    zdarzenie(st, 'zolta', obr, z.id);
    if (z.zolte >= 2) z.czerwona = true;
  }
  if (z.czerwona) wyrzuc(st, obr, winny);
}

function wyrzuc(st: StanMeczu, strona: Strona, idx: number): void {
  const d = st.druzyny[strona] as Druzyna;
  const z = d.zawodnicy[idx]!;
  z.czerwona = true;
  z.ocena += OCENY.czerwona;
  d.staty.czerwone++;
  zdarzenie(st, 'czerwona', strona, z.id);
  uzupelnij(st, strona, zejdz(st, d, idx), idx, false);
  przelicz(d);
  sprawdzWalkower(st, strona);
}

function kontuzja(st: StanMeczu, strona: Strona, idx: number): void {
  const d = st.druzyny[strona] as Druzyna;
  const z = d.zawodnicy[idx]!;
  const k = wybierzWazony(st.rng, KONTUZJE, (x) => x.waga)!;
  z.kontuzja = losInt(st.rng, k.od, k.do);
  zdarzenie(st, 'kontuzja', strona, z.id);
  uzupelnij(st, strona, zejdz(st, d, idx), idx, true);
  przelicz(d);
  sprawdzWalkower(st, strona);
}

function zmecz(st: StanMeczu): void {
  for (const x of st.druzyny) {
    const d = x as Druzyna;
    const mnoz = MECZ.zmeczenie * d.sily!.zmeczenie;
    for (let i = 0; i < 11; i++) {
      const idx = d.boisko[i]!;
      if (idx < 0) continue;
      const z = d.zawodnicy[idx]!;
      const zadanie = zadanieZawodnika(d.taktyka, z.id);
      z.kondycja = Math.max(5, z.kondycja - mnoz * (zadanie ? ZADANIA[zadanie].zmeczenie ?? 1 : 1) * (1.4 - z.cechy.wytrzymalosc / 150) * (i === 0 ? MECZ.zmeczenieBramkarza : 1));
    }
  }
}

/** Rozgrywa jedną fazę. Decyzje z numerem tej fazy działają od jej początku. */
export function krokMeczu(st: StanMeczu, decyzje: readonly DecyzjaMeczu[] = [], stronaGracza: Strona = 0): OpisFazy | null {
  if (st.koniec) return null;
  if (st.rzuty) st.rzuty.kod = decyzje.find((x) => x.faza === st.faza && x.rzut !== undefined)?.rzut ?? 0;
  if (st.akcje) st.akcje.ruchy = decyzje.find((x) => x.faza === st.faza && x.akcja !== undefined)?.akcja ?? null;
  if (st.seria) return strzalSerii(st);
  const r = st.rng;
  if (st.moment) {
    const wybor = decyzje.find((x) => x.faza === st.faza && x.moment !== undefined)?.moment;
    if (st.moment.typ === 'bramkarz') st.momenty!.szturm = wybor === 1;
    rozstrzygnijMoment(st, wybor);
    if (st.koniec) return null;
  }
  for (const dec of decyzje) if (dec.faza === st.faza) zastosuj(st, stronaGracza, dec);
  if (!st.poPrzerwie && st.sekunda >= MECZ.sekund / 2) {
    st.poPrzerwie = true;
    st.nastepna = { typ: 'gra', druzyna: 1, kontra: 0 };
    zdarzenie(st, 'przerwa', 0);
    for (const d of st.druzyny) for (const i of d.boisko) if (i >= 0) d.zawodnicy[i]!.kondycja = Math.min(100, d.zawodnicy[i]!.kondycja + MECZ.odpoczynekWPrzerwie);
    const ton = decyzje.find((x) => x.faza === st.faza && x.rozmowa)?.rozmowa;
    if (ton && !st.lawka?.wyrzucony) {
      const w = wynikMeczu(st);
      const d = st.druzyny[stronaGracza];
      przeprowadzRozmowe(d, ton, w[stronaGracza] - w[rywal(stronaGracza)]);
      zdarzenie(st, 'rozmowa', stronaGracza, undefined, undefined, ton);
      przelicz(d);
    }
  }
  for (const s of [0, 1] as const) {
    const d = st.druzyny[s] as Druzyna;
    if (d.okrzyk && st.sekunda >= d.okrzyk.do) { d.okrzyk = null; przelicz(d); }
    if (d.gwizdki && st.sekunda >= d.gwizdki.do) { d.bonus -= d.gwizdki.sila; delete d.gwizdki; }
    taktykaAI(st, s);
    if (!d.gracz || d.taktyka.autoZmiany) zmianyAutomatyczne(st, s);
    if (!d.sily || st.faza % MECZ.przeliczCo === 0) przelicz(d);
    if (st.sekunda >= 4200 && d.pomoc70 === 0) {
      const m = MIEJSCA[d.taktyka.formacja];
      const po = d.boisko.filter((i, k) => i >= 0 && m[k] === 'PO').map((i) => d.zawodnicy[i]!.kondycja);
      d.pomoc70 = po.length ? po.reduce((a, b) => a + b, 0) / po.length : 1;
    }
  }
  ustawKrycie(st);
  const [A, B] = st.druzyny as [Druzyna, Druzyna];
  const typ = st.nastepna.typ;
  let strona: Strona = st.nastepna.druzyna === -1 ? 0 : st.nastepna.druzyna;
  const kontra = st.nastepna.kontra;
  if (typ === 'gra' && kontra === 0) {
    const pA = szansaKroku(st, 0, 'posiadanie', 0.5);
    const x = los(r);
    // Drużyna wznawiająca grę ma piłkę częściej, ale nie zawsze ją utrzyma.
    if (st.nastepna.druzyna === -1) strona = x < pA ? 0 : 1;
    else strona = x < sigmoid(logit(pA) + (st.nastepna.druzyna === 0 ? 0.35 : -0.35)) ? 0 : 1;
  }
  const d = st.druzyny[strona] as Druzyna;
  const o = st.druzyny[rywal(strona)] as Druzyna;
  const czas = MECZ.sekundNaFaze * A.sily!.czas * B.sily!.czas * losZakres(r, 0.8, 1.2) * (kontra ? 0.6 : 1);
  const opis: OpisFazy = {
    nr: st.faza, odSekundy: st.sekunda, doSekundy: st.sekunda + czas, typ, druzyna: strona, kontra: kontra > 0, wynik: 'brak',
    boisko: [[...A.boisko], [...B.boisko]], drugaPolowa: st.poPrzerwie,
  };
  if (st.pustaBramka === rywal(strona)) opis.pustaBramka = true;
  delete st.pustaBramka;
  if (st.momenty?.szturm) { opis.bramkarzWPolu = true; st.momenty.szturm = false; }
  st.sekunda += czas * 0.8;
  st.nastepna = { typ: 'gra', druzyna: rywal(strona), kontra: 0 };
  d.staty.posiadanie += czas;

  const xgPrzed = d.staty.xg;
  if (typ === 'karny') oddajStrzal(st, strona, 'karny', opis, 0);
  else if (typ === 'rozny' || typ === 'wolny') stalyFragment(st, strona, typ, opis);
  else {
    d.staty.rozegrania++;
    const pr = kontra ? 1 : szansaKroku(st, strona, 'rozegranie', MECZ.rozegranie);
    const f = los(r);
    const sedzia = st.warunki && SEDZIOWIE[st.warunki.sedzia];
    const ostro = OSTROSC[o.taktyka.ostrosc ?? 0].faule * (sedzia ? sedzia.faule * (strona === 0 ? sedzia.goscie : 1) : 1) * (o.okrzyk?.typ === 'faulowac' ? OKRZYK.faule : 1) * (o.trener ? TRENER_RYWALA[o.trener].faule : 1) * (o.gwizdki?.x ?? 1);
    if (f < MECZ.faul * (1 + 0.15 * o.taktyka.pressing) * ostro) faul(st, strona, false, opis);
    else if (szansa(r, pr)) {
      d.staty.udaneRozegrania++;
      d.staty.ataki++;
      const pa = szansaKroku(st, strona, 'atak', MECZ.atak, { dodatek: kontra, obrona: liniaObrony(st, strona, 'atak') });
      if (szansa(r, MECZ.faulWAtaku * ostro)) faul(st, strona, true, opis);
      else if (szansa(r, pa)) oddajStrzal(st, strona, 'gra', opis, 0);
      else {
        opis.wynik = 'strataAtak';
        o.staty.odbiory++;
        // Im odważniej grał atakujący, tym częściej strata otwiera drogę do kontry.
        const groza = KONTRA + d.sily!.kontra;
        if (groza > 0 && szansa(r, 0.05 * groza)) st.nastepna = { typ: 'gra', druzyna: rywal(strona), kontra: groza };
        else spalony(st, strona);
      }
    } else {
      opis.wynik = 'strataRozegranie';
      o.staty.odbiory++;
    }
  }

  if (!st.koniec && szansa(r, MECZ.kontuzja * (st.warunki ? MURAWA[st.warunki.murawa].urazy : 1))) {
    const s: Strona = szansa(r, 0.5) ? 0 : 1;
    const kto = losujZPola(st, s, (z, p) => (p === 'BR' ? 0.3 : 1) * (1.6 - z.kondycja / 100));
    if (!st.druzyny[s].umiejetnosci.includes('fizjo') || !szansa(r, FIZJO)) kontuzja(st, s, kto);
  }
  poKarnymMlodego(st, opis);
  if (opis.bramkarzWPolu && opis.wynik !== 'gol' && !st.koniec && !(st.nastepna.typ === 'rozny' && st.nastepna.druzyna === strona)) {
    st.nastepna = { typ: 'gra', druzyna: rywal(strona), kontra: MOMENTY.bramkarz.kontra };
    st.pustaBramka = strona;
  }
  zmecz(st);
  st.sekunda = opis.doSekundy;
  st.faza++;
  st.ostatnia = opis;
  zapiszPrzebieg(st, opis, d.staty.xg - xgPrzed);
  if (!st.koniec && st.sekunda >= MECZ.sekund) {
    if (st.puchar && st.druzyny[0].staty.gole === st.druzyny[1].staty.gole) {
      st.sekunda = MECZ.sekund;
      for (const d of st.druzyny) d.okrzyk = null;
      st.seria = { pierwsza: szansa(r, 0.5) ? 0 : 1, strzaly: [0, 0], gole: [0, 0] };
      zdarzenie(st, 'seria', st.seria.pierwsza);
    } else zakoncz(st);
  }
  st.moment = szukajMomentu(st);
  return opis;
}

/** Czy seria jest rozstrzygnięta: najpierw po pięć strzałów, potem do pierwszej pomyłki. */
export function koniecSerii(strzaly: readonly [number, number], gole: readonly [number, number]): boolean {
  const n = MECZ.karnychWSerii;
  if (Math.min(...strzaly) < n) return gole[0] + n - strzaly[0] < gole[1] || gole[1] + n - strzaly[1] < gole[0];
  return strzaly[0] === strzaly[1] && gole[0] !== gole[1];
}

/** Kolejność strzelców: wyznaczony do karnych, potem najlepsi strzelcy, bramkarz na końcu. */
function strzelecSerii(d: DruzynaMeczu, nr: number): ZawodnikMeczu {
  const waga = (i: number) => (d.zawodnicy[i]!.id === d.taktyka.karny ? 200 : 0) + d.zawodnicy[i]!.cechy.strzal - (i === d.boisko[0] ? 300 : 0);
  const kto = d.boisko.filter((i) => i >= 0).sort((a, b) => waga(b) - waga(a) || a - b);
  return d.zawodnicy[kto[nr % kto.length]!]!;
}

function strzalSerii(st: StanMeczu): OpisFazy {
  const s = st.seria!;
  const strona: Strona = s.strzaly[0] === s.strzaly[1] ? s.pierwsza : rywal(s.pierwsza);
  const d = st.druzyny[strona];
  const o = st.druzyny[rywal(strona)];
  const z = strzelecSerii(d, s.strzaly[strona]);
  const br = o.boisko[0]! >= 0 ? o.zawodnicy[o.boisko[0]!]! : null;
  const opis: OpisFazy = {
    nr: st.faza, odSekundy: st.sekunda, doSekundy: st.sekunda, typ: 'karny', druzyna: strona, kontra: false, wynik: 'brak', strzelec: z.id,
    boisko: [[...st.druzyny[0].boisko], [...st.druzyny[1].boisko]], drugaPolowa: true, seria: true,
  };
  const p = zWyborem(st, strona, opis, sigmoid(logit(MECZ.karny) + MECZ.k * (z.cechy.strzal * z.mnoznik - (br ? br.cechy.bramkarstwo * br.mnoznik : 10))), z, br, false);
  const x = los(st.rng);
  const wynik = x < p ? 'gol' : x < p + (1 - p) * obronaKarnego(opis) ? 'obrona' : 'pudlo';
  opis.wynik = wynik;
  s.strzaly[strona]++;
  if (wynik === 'gol') s.gole[strona]++;
  zdarzenie(st, wynik === 'gol' ? 'karnyGol' : 'karnyPudlo', strona, z.id, br?.id, undefined, undefined, opis.rzut);
  st.faza++;
  st.ostatnia = opis;
  if (koniecSerii(s.strzaly, s.gole)) zakoncz(st);
  return opis;
}

function zakoncz(st: StanMeczu): void {
  st.koniec = true;
  const w = st.seria?.gole ?? wynikMeczu(st);
  for (const s of [0, 1] as const) {
    const bilans = Math.sign(w[s] - w[rywal(s)]);
    for (const z of st.druzyny[s].zawodnicy) {
      if (z.wszedl < 0) continue;
      z.ocena = ogranicz(z.ocena + (bilans > 0 ? OCENY.wygrana : bilans < 0 ? OCENY.porazka : 0) + losNormalny(st.rng, 0, OCENY.szum), 1, 10);
    }
  }
  zdarzenie(st, 'koniec', 0);
}

export function rozegrajMecz(st: StanMeczu, decyzje: readonly DecyzjaMeczu[] = [], stronaGracza: Strona = 0): StanMeczu {
  while (!st.koniec) krokMeczu(st, decyzje, stronaGracza);
  return st;
}

export const minutyZawodnika = (st: StanMeczu, z: ZawodnikMeczu): number =>
  z.wszedl < 0 ? 0 : Math.round(((z.zszedl < 0 ? Math.min(st.sekunda, MECZ.sekund) : z.zszedl) - z.wszedl) / 60);

export const minuta = (sekunda: number): number => Math.min(90, Math.floor(sekunda / 60) + 1);

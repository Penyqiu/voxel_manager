import { BOISKO, OS } from '../../config/transmisja.ts';
import { MECZ, MIEJSCA } from '../../config/mecz.ts';
import { BRAMKARZ } from '../../config/bramkarz.ts';
import { ogranicz } from '../liczby.ts';
import { interwencja, miejsceBramkarza } from './bramkarz.ts';
import { droga, nadLinia, poDrodze, poZiemi, probki, Swobodna, wysokoscLotu, type Punkt3 } from './pilka.ts';
import { broni, celObrony, rozegrajAkcje } from './akcje.ts';
import { kadrAkcji } from './osAkcji.ts';
import { los, losZakres, nowyRng, skrot, type Rng } from '../rng/rng.ts';
import type { Formacja, OpisFazy, Pozycja, StanMeczu, ZdarzenieMeczu } from '../model/typy.ts';

/** Najwięcej zawodników drużyny, jacy mogą pojawić się w meczu. */
export const NA_DRUZYNE = 11 + MECZ.lawka;
/** Numer zawodnika na osi czasu: drużyna * NA_DRUZYNE + indeks w `zawodnicy`. */
export const numer = (druzyna: number, idx: number): number => druzyna * NA_DRUZYNE + idx;
export const LUDZI = 2 * NA_DRUZYNE;

export interface Klatka {
  /** Pary x, z. NaN oznacza, że zawodnika nie ma na boisku. */
  ludzie: Float32Array;
  pilka: [number, number, number];
  /** Tor piłki od poprzedniej klatki: kolejne trójki x, y, z, ostatnia równa `pilka`. */
  tor?: number[];
}
export type TypAkcji = 'podanie' | 'strzal' | 'wslizg' | 'interwencja' | 'radosc' | 'upadek' | 'glowka' | 'kartka' | 'przyjecie' | 'klatka' | 'zwod' | 'wolej' | 'wybicie' | 'aut' | 'spalony';
export interface AkcjaOsi {
  t: number;
  typ: TypAkcji;
  kto: number;
  /** Strona zwodu albo ta, w którą rzuca się bramkarz, kolor kartki (1 czerwona) albo rodzaj radości po golu (0-4). */
  strona?: number;
  /** Punkt, do którego zawodnik jest wtedy zwrócony: cel kopnięcia, piłka albo rywal. */
  ku?: [x: number, z: number];
  /** Do kogo z własnej drużyny leci piłka. Po tym sprawdzamy spalonego. */
  do?: number;
  /** Interwencja bramkarza: czy łapie bez rzutu, pochylenie ciała i wysokość piłki. */
  lapie?: boolean;
  kat?: number;
  wys?: number;
}
export interface OsFazy {
  klatki: Klatka[];
  akcje: AkcjaOsi[];
  znaczniki: { t: number; zdarzenie: ZdarzenieMeczu }[];
  /** Pozycje nie łączą się z poprzednią fazą: widok robi cięcie montażowe. */
  ciecie: boolean;
  dlugosc: number;
  /** Karny albo bezpośredni wolny: skąd leci piłka, w którą stronę i do kiedy kamera stoi za strzelcem. */
  zza?: { x: number; z: number; ka: 1 | -1; do: number };
  /** Każdy rzut wolny pod bramką: gdzie leży piłka i od kiedy stoi mur, a sędzia maluje linię. */
  mur?: { x: number; z: number; ka: 1 | -1; od: number };
  /** Kluczowa akcja: gdzie jest piłka, na co patrzy kamera i do kiedy trzyma ten kadr. */
  kadr?: { strona: 'atak' | 'obrona'; x: number; z: number; px: number; pz: number; ka: 1 | -1; do: number };
  /** Trener jeszcze wybiera miejsce strzału. */
  czeka?: boolean;
  /** Drużyny wychodzą na boisko przed pierwszym gwizdkiem. */
  wejscie?: boolean;
}

export interface StanOsi {
  rng: Rng;
  x: Float32Array;
  z: Float32Array;
  vx: Float32Array;
  vz: Float32Array;
  naBoisku: Uint8Array;
  pilka: [number, number, number];
  posiadacz: number;
  drugaPolowa: boolean;
  start: boolean;
}

const POL = BOISKO.dlugosc / 2;
const BOK = BOISKO.szerokosc / 2;

/** Mur staje dziewięć metrów od piłki, na drodze do bramki. */
function miejsceWMurze(x: number, z: number, ka: number, nr: number): [number, number] {
  const [dx, dz] = [POL * ka - x, -z];
  const d = Math.hypot(dx, dz);
  const bok = (nr - (OS.wMurze - 1) / 2) * 1.15;
  return [x + (dx / d) * 9.15 - (dz / d) * bok, z + (dz / d) * 9.15 + (dx / d) * bok];
}
const DT = 1 / OS.klatekNaSekunde;
/** Miejsce zmian przy linii bocznej, po stronie kamery telewizyjnej. */
const ZMIANA = { x: 0, z: BOK + 2.5 };

export function nowaOs(seed: number): StanOsi {
  return {
    rng: nowyRng(skrot(seed, 'os')),
    x: new Float32Array(LUDZI).fill(NaN), z: new Float32Array(LUDZI).fill(NaN),
    vx: new Float32Array(LUDZI), vz: new Float32Array(LUDZI), naBoisku: new Uint8Array(LUDZI),
    pilka: [0, 0.2, 0], posiadacz: -1, drugaPolowa: false, start: true,
  };
}

/** Kierunek ataku drużyny: gospodarz zaczyna w prawo, po przerwie strony się zmieniają. */
export const kierunek = (druzyna: number, drugaPolowa: boolean): 1 | -1 => ((druzyna === 0) !== drugaPolowa ? 1 : -1);

/** Miejsce w szyku w układzie drużyny: `u` rośnie w stronę bramki rywala. */
function szyk(p: Pozycja, nr: number, ilu: number, pu: number, pv: number, atak: boolean, linia = 0): [number, number] {
  if (p === 'BR') return [ogranicz(-49.5 + (pu + 50) * 0.07, -51, -40), ogranicz(pv * 0.12, -3, 3)];
  const szer = p === 'NA' ? (ilu === 2 ? 26 : 48) : atak ? 54 : 46;
  const v = ilu === 1 ? 0 : (nr / (ilu - 1) - 0.5) * szer;
  // Boczni obrońcy i pomocnicy wychodzą wyżej niż środkowi: linia lekko się wygina.
  const luk = ilu > 2 ? (Math.abs(nr / (ilu - 1) - 0.5) * 2) ** 2 * (p === 'NA' ? -4 : 4) : 0;
  const u = p === 'OB' ? (atak ? ogranicz(pu * 0.5 - 21, -40, 6) : ogranicz(pu * 0.62 - 17 + linia, -45, 4 + linia))
    : p === 'PO' ? (atak ? ogranicz(pu * 0.6 - 2, -28, 28) : ogranicz(pu * 0.66 - 4, -36, 18))
      : (atak ? ogranicz(pu * 0.55 + 16, -6, 43) : ogranicz(pu * 0.45 + 13, -14, 30));
  return [u + luk, ogranicz(v + pv * 0.24, -BOK + 1, BOK - 1)];
}

interface Osoba { nr: number; druzyna: 0 | 1; idx: number; p: Pozycja; wLinii: number; ilu: number }

export function obsada(st: StanMeczu, opis: Pick<OpisFazy, 'boisko'>): Osoba[] {
  const w: Osoba[] = [];
  for (const d of [0, 1] as const) {
    const miejsca = MIEJSCA[st.druzyny[d].taktyka.formacja as Formacja];
    const licz: Record<Pozycja, number> = { BR: 0, OB: 0, PO: 0, NA: 0 };
    miejsca.forEach((p, m) => {
      const wLinii = licz[p]++;
      const idx = opis.boisko[d][m]!;
      if (idx >= 0) w.push({ nr: numer(d, idx), druzyna: d, idx, p, wLinii, ilu: miejsca.filter((q) => q === p).length });
    });
  }
  return w;
}

/**
 * Zamienia jedną fazę silnika na ruch 22 zawodników i piłki. Tylko odtwarza to, co silnik już rozstrzygnął.
 * Każdy ruch jest całkowany z ograniczoną prędkością, więc nikt nie przeskakuje między klatkami.
 */
export function klatkiFazy(os: StanOsi, st: StanMeczu, opis: OpisFazy, zdarzenia: readonly ZdarzenieMeczu[]): OsFazy {
  const r = os.rng;
  const ludzie = obsada(st, opis);
  const osoba = new Map(ludzie.map((o) => [o.nr, o]));
  const klatki: Klatka[] = [];
  const akcje: AkcjaOsi[] = [];
  const at = opis.druzyna;
  const ob: 0 | 1 = at === 0 ? 1 : 0;
  const kier = (d: number) => kierunek(d, opis.drugaPolowa);
  // Seria rzutów karnych odbywa się na jedną bramkę.
  const seria = opis.seria === true;
  const ka = seria ? 1 : kier(at);
  const nrZawodnika = (d: 0 | 1, id: number | undefined): number => {
    const i = id === undefined ? -1 : st.druzyny[d].zawodnicy.findIndex((z) => z.id === id);
    return i >= 0 && osoba.has(numer(d, i)) ? numer(d, i) : -1;
  };

  const odGwizdka = seria || os.start || os.drugaPolowa !== opis.drugaPolowa || os.posiadacz === -2;
  const przesuniecie = new Map(ludzie.map((o) => [o.nr, [losZakres(r, -2.5, 2.5), losZakres(r, -2.5, 2.5)] as const]));
  const cel = new Map<number, [number, number]>();
  let nacisk = true;
  /** Tor piłki wewnątrz bieżącej klatki i bramkarz, który trzyma ją w rękach. */
  let tor: number[] | undefined;
  let wRekach = -1;
  /** Czy atakujący bez piłki trzymają się linii spalonego. Kto już dostaje podanie, może za nią wybiec. */
  let pilnuj = !seria && opis.typ !== 'karny' && !opis.akcja;
  const wolni = new Set<number>();
  /** Linia spalonego w układzie atakujących: przedostatni rywal, piłka albo połowa boiska. */
  const liniaSpalonego = (): number => {
    let [a, b] = [-POL, -POL];
    for (const o of ludzie) if (o.druzyna === ob) { const u = os.x[o.nr]! * ka; if (u > a) { b = a; a = u; } else if (u > b) b = u; }
    return Math.max(0, os.pilka[0] * ka, b);
  };

  /** Czy między piłką a bramką broniących nie ma już żadnego obrońcy. */
  const samNaSam = (): boolean => {
    const B = BRAMKARZ.ustawienie;
    const [bx, , bz] = os.pilka;
    const [dx, dz] = [POL * ka - bx, -bz];
    const d = Math.hypot(dx, dz);
    return d < B.pilkaOd && Math.abs(dz) < d * 0.75 && !ludzie.some((o) => {
      if (o.druzyna !== ob || o.p === 'BR') return false;
      const t = ((os.x[o.nr]! - bx) * dx + (os.z[o.nr]! - bz) * dz) / (d * d);
      return t > 0 && t < 1 && Math.hypot(os.x[o.nr]! - bx - dx * t, os.z[o.nr]! - bz - dz * t) < B.korytarz;
    });
  };

  const ustaw = (o: Osoba): [number, number] => {
    const k = kier(o.druzyna);
    if (o.p === 'BR' && !seria) {
      const [u, v] = miejsceBramkarza(os.pilka[0] * k, os.pilka[2] * k, o.druzyna === ob && samNaSam());
      return [u * k, v * k];
    }
    const [u, v] = szyk(o.p, o.wLinii, o.ilu, os.pilka[0] * k, os.pilka[2] * k, o.druzyna === at, OS.linia * (st.druzyny[o.druzyna].taktyka.linia ?? 0));
    const [du, dv] = przesuniecie.get(o.nr)!;
    return [(u + du) * k, (v + dv) * k];
  };

  if (odGwizdka) {
    // Początek połowy albo wznowienie po golu: wszyscy stoją na własnych połowach.
    os.pilka = [0, 0.2, 0];
    os.posiadacz = -1;
    for (let i = 0; i < LUDZI; i++) { os.x[i] = NaN; os.z[i] = NaN; os.vx[i] = 0; os.vz[i] = 0; os.naBoisku[i] = 0; }
    for (const o of ludzie) {
      const k = kier(o.druzyna);
      const [u, v] = szyk(o.p, o.wLinii, o.ilu, -14, 0, false);
      os.x[o.nr] = Math.min(u, -1.5) * k;
      os.z[o.nr] = v * k;
      os.naBoisku[o.nr] = 1;
    }
    os.start = false;
    os.drugaPolowa = opis.drugaPolowa;
  }
  if (seria) {
    // Drużyny czekają w środku boiska, przy piłce jest tylko strzelec i bramkarz.
    os.pilka = [POL - BOISKO.karny, 0.2, 0];
    for (const o of ludzie) {
      const bramkarze = o.p === 'BR';
      const [x, z] = o.nr === nrZawodnika(at, opis.strzelec) ? [POL - BOISKO.karny - 5, 1.5]
        : bramkarze ? (o.druzyna === ob ? [POL - 0.4, 0] : [POL - 14, 24])
          : [(o.druzyna === 0 ? -1 : 1) * 2.5 + (o.idx % 2) * 0.9, (o.druzyna === 0 ? -1 : 1) * (2 + (o.idx % 11) * 1.4)];
      os.x[o.nr] = x!;
      os.z[o.nr] = z!;
      cel.set(o.nr, [x!, z!]);
    }
  }
  for (const o of ludzie) {
    if (os.naBoisku[o.nr] || !Number.isNaN(os.x[o.nr]!)) { os.naBoisku[o.nr] = 1; continue; }
    // Rezerwowy wchodzi zza linii bocznej.
    os.naBoisku[o.nr] = 1;
    os.x[o.nr] = ZMIANA.x + losZakres(r, -2, 2);
    os.z[o.nr] = ZMIANA.z;
  }
  for (let i = 0; i < LUDZI; i++) if (os.naBoisku[i] && !osoba.has(i)) os.naBoisku[i] = 0;

  const czas = () => (klatki.length ? (klatki.length - 1) * DT : 0);
  const odl = (nr: number, x: number, z: number) => Math.hypot(os.x[nr]! - x, os.z[nr]! - z);

  function klatka(): void {
    const l = new Float32Array(LUDZI * 2);
    for (let i = 0; i < LUDZI; i++) { l[i * 2] = os.x[i]!; l[i * 2 + 1] = os.z[i]!; }
    klatki.push({ ludzie: l, pilka: [...os.pilka], ...(tor && { tor }) });
    tor = undefined;
  }

  /** Piłka leci według wzoru także między klatkami. */
  const lec = (p: { tor: number[]; koniec: Punkt3 }): void => { tor = p.tor; os.pilka = p.koniec; };
  /** Rzut z miejsca do miejsca w podanej liczbie klatek. Zwraca prędkość na końcu. */
  function rzuc(x: number, y: number, z: number, n: number, luk = 0): Punkt3 {
    const [sx, sy, sz] = os.pilka;
    const T = n * DT;
    for (let i = 0; i < n; i++) krok(() => lec(probki((q) => { const t = (i + q) * DT; const s = droga(t / T); return [sx + (x - sx) * s, wysokoscLotu(sy, y, T, t), sz + (z - sz) * s + luk * Math.sin((Math.PI * t) / T)]; })));
    const v = (OS.pilka.opor * Math.exp(-OS.pilka.opor)) / (1 - Math.exp(-OS.pilka.opor)) / T;
    return [(x - sx) * v, (y - sy) / T - (OS.pilka.ciezar * T) / 2, (z - sz) * v];
  }
  /** Piłka niczyja odbija się i toczy. */
  function pusc(v: Punkt3, n: number): void {
    const b = new Swobodna(os.pilka, v);
    for (let i = 0; i < n; i++) krok(() => lec(b.klatka()));
  }

  function idz(nr: number, x: number, z: number, mnoznik = 1): void {
    const dx = x - os.x[nr]!;
    const dz = z - os.z[nr]!;
    const d = Math.hypot(dx, dz);
    const v = Math.min(OS.bieg * mnoznik, d / DT);
    // Rozpędzanie i hamowanie w dwóch-trzech klatkach zamiast nagłych zwrotów.
    const cx = d > 0.01 ? (dx / d) * v : 0;
    const cz = d > 0.01 ? (dz / d) * v : 0;
    os.vx[nr] = os.vx[nr]! + (cx - os.vx[nr]!) * 0.62;
    os.vz[nr] = os.vz[nr]! + (cz - os.vz[nr]!) * 0.62;
    os.x[nr] = os.x[nr]! + os.vx[nr]! * DT;
    os.z[nr] = os.z[nr]! + os.vz[nr]! * DT;
  }

  /** Jeden krok czasu: ruch wszystkich ludzi, potem `pilka` ustala nowe położenie piłki. */
  function krok(pilka: () => void): void {
    let presujacy = -1;
    if (nacisk) {
      let naj = 14;
      for (const o of ludzie) if (o.druzyna === ob && o.p !== 'BR' && !cel.has(o.nr)) {
        const d = odl(o.nr, os.pilka[0], os.pilka[2]);
        if (d < naj) { naj = d; presujacy = o.nr; }
      }
    }
    const granica = pilnuj ? liniaSpalonego() - OS.spalony.zapas : Infinity;
    for (const o of ludzie) {
      let c = cel.get(o.nr);
      if (o.druzyna === at && o.nr !== os.posiadacz && !wolni.has(o.nr)) {
        const [x, z] = c ?? ustaw(o);
        if (x * ka > granica || os.x[o.nr]! * ka > granica) c = [Math.min(x * ka, granica) * ka, z];
      }
      if (c) idz(o.nr, c[0], c[1]);
      else if (o.nr === presujacy) idz(o.nr, os.pilka[0] - kier(ob) * 1.8, os.pilka[2], 0.85);
      else { const [x, z] = ustaw(o); idz(o.nr, x, z, 0.72); }
    }
    for (let i = 0; i < LUDZI; i++) {
      if (os.naBoisku[i] || Number.isNaN(os.x[i]!)) continue;
      // Schodzący truchta do linii bocznej i dopiero tam znika.
      if (Math.hypot(os.x[i]! - ZMIANA.x, os.z[i]! - ZMIANA.z) < 1.5) { os.x[i] = NaN; os.z[i] = NaN; } else idz(i, ZMIANA.x, ZMIANA.z, 0.9);
    }
    pilka();
    klatka();
  }

  /** Kierunek od zawodnika do punktu; gdy stoi w tym punkcie, w stronę ataku. */
  const strona = (nr: number, x: number, z: number): [number, number] => {
    const [dx, dz] = [x - os.x[nr]!, z - os.z[nr]!];
    const d = Math.hypot(dx, dz);
    return d > 0.15 ? [dx / d, dz / d] : [kier(osoba.get(nr)!.druzyna), 0];
  };

  /** Piłka jest przed zawodnikiem: tam, dokąd biegnie albo dokąd chce zagrać. */
  const przyNodze = (nr: number, ku?: readonly [number, number]) => () => {
    const v = Math.hypot(os.vx[nr]!, os.vz[nr]!);
    const [kx, kz] = ku ? strona(nr, ku[0], ku[1]) : v > 1.5 ? [os.vx[nr]! / v, os.vz[nr]! / v] : strona(nr, os.pilka[0], os.pilka[2]);
    // W pełnym biegu piłka jest wypychana przed siebie co drugi krok.
    const przed = 0.55 + (!ku && v > 5 && klatki.length % 2 ? OS.wypuszcza : 0);
    const x = os.x[nr]! + kx * przed;
    const z = os.z[nr]! + kz * przed;
    // Piłka goni zawodnika z ograniczoną prędkością, więc nigdy nie przeskakuje.
    const d = Math.hypot(x - os.pilka[0], z - os.pilka[2]);
    const m = Math.min(1, (OS.toczenie * DT) / Math.max(d, 1e-6));
    os.pilka = [os.pilka[0] + (x - os.pilka[0]) * m, nr === wRekach ? os.pilka[1] + (BRAMKARZ.wRekach - os.pilka[1]) * 0.5 : Math.max(0.2, os.pilka[1] * 0.4), os.pilka[2] + (z - os.pilka[2]) * m];
  };

  /** Najpierw trzeba dobiec do piłki. Bez tego przyciągałby ją z daleka. */
  function dobiegnij(nr: number): void {
    const bylo = cel.get(nr);
    for (let t = 0; t < OS.dobieg && odl(nr, os.pilka[0], os.pilka[2]) > OS.zasiegNogi; t += DT) {
      cel.set(nr, [os.pilka[0], os.pilka[2]]);
      krok(() => { os.pilka = [os.pilka[0], Math.max(0.2, os.pilka[1] * 0.4), os.pilka[2]]; });
    }
    if (bylo) cel.set(nr, bylo); else cel.delete(nr);
  }

  /** Zawodnik biegnie z piłką do punktu albo do limitu czasu. */
  function prowadz(nr: number, x: number, z: number, limit: number, blisko = 2): void {
    dobiegnij(nr);
    cel.set(nr, [x, z]);
    os.posiadacz = nr;
    // Najwyżej jeden zwód w biegu, gdy ktoś zagradza drogę.
    let kluczy = los(r) < OS.zwod.szansa ? OS.zwod.klatek : 0;
    let bok = 0;
    for (let t = 0; t < limit && odl(nr, x, z) > blisko; t += DT) {
      const [dx, dz] = strona(nr, x, z);
      const przedNim = (o: Osoba) => { const [ox, oz] = [os.x[o.nr]! - os.x[nr]!, os.z[o.nr]! - os.z[nr]!]; return ox * dx + oz * dz > 0 && Math.hypot(ox, oz) < OS.zwod.zasieg; };
      if (!bok && kluczy && ludzie.some((o) => o.druzyna !== osoba.get(nr)!.druzyna && o.p !== 'BR' && przedNim(o))) {
        bok = los(r) < 0.5 ? -1 : 1;
        akcje.push({ t: czas(), typ: 'zwod', kto: nr, strona: bok });
      }
      cel.set(nr, bok && kluczy-- > 0 ? [os.x[nr]! + dx * 3 - dz * bok * OS.zwod.wBok, os.z[nr]! + dz * 3 + dx * bok * OS.zwod.wBok] : [x, z]);
      if (kluczy < 0) kluczy = 0;
      krok(przyNodze(nr));
    }
    cel.delete(nr);
  }

  /** Bramkarz z piłką w rękach stoi przodem do boiska. */
  function trzyma(nr: number, ile: number): void {
    wRekach = os.posiadacz = nr;
    cel.set(nr, [ogranicz(os.x[nr]!, -POL + 1.5, POL - 1.5), os.z[nr]!]);
    for (let i = 0; i < ile; i++) krok(przyNodze(nr, [0, os.z[nr]!]));
  }

  /** Krok z piłką w stronę celu, żeby przed kopnięciem mieć ją przed sobą. */
  function krokDo(nr: number, x: number, z: number): void {
    const [dx, dz] = strona(nr, x, z);
    cel.set(nr, [os.x[nr]! + dx * OS.krokObrotu, os.z[nr]! + dz * OS.krokObrotu]);
    krok(przyNodze(nr, [x, z]));
  }
  const maPrzedSoba = (nr: number, x: number, z: number): boolean => {
    const [dx, dz] = strona(nr, x, z);
    const [px, pz] = [os.pilka[0] - os.x[nr]!, os.pilka[2] - os.z[nr]!];
    return px * dx + pz * dz > 0.75 * Math.max(0.3, Math.hypot(px, pz));
  };
  function obroc(nr: number, x: number, z: number): void {
    for (let t = 0; t < OS.obrot && !maPrzedSoba(nr, x, z); t += DT) krokDo(nr, x, z);
    cel.delete(nr);
  }

  /**
   * Lot piłki do zawodnika. Cel jest ruchomy, więc piłka zawsze trafia do niego. `jak` mówi, czym ją przejmie:
   * bez tego długie zagranie czasem gasi klatką, a krótkie zawsze nogą.
   */
  function podaj(od: number, doKogo: number, x: number, z: number, typ: TypAkcji = 'podanie', jak?: keyof typeof OS.wysokosc, naSpalony = false): void {
    const swoj = od !== doKogo && osoba.get(od)!.druzyna === osoba.get(doKogo)!.druzyna;
    // Do swojego podaje się dopiero wtedy, gdy nie stoi na spalonym. Z autu i z rożnego spalonego nie ma.
    const uczciwie = swoj && osoba.get(od)!.druzyna === at && typ !== 'aut' && !naSpalony && !(opis.typ === 'rozny' && os.pilka[0] * ka > POL - 1);
    const doLinii = (): [number, number] => (uczciwie ? [Math.min(x * ka, liniaSpalonego() - OS.spalony.zapas) * ka, z] : [x, z]);
    const naLinii = () => uczciwie && odl(doKogo, ...doLinii()) < 2.5;
    const spalony = () => uczciwie && os.x[doKogo]! * ka > liniaSpalonego() - 0.1;
    cel.set(doKogo, doLinii());
    // Podający czeka, aż odbiorca zbliży się do miejsca podania.
    const staly = cel.has(od);
    if (!staly) dobiegnij(od);
    const spotkanie = (): [number, number] => {
      const d = odl(doKogo, x, z);
      const u = Math.min(1, (odl(doKogo, os.pilka[0], os.pilka[2]) / OS.podanie) * OS.bieg / Math.max(d, 0.01));
      return [os.x[doKogo]! + (x - os.x[doKogo]!) * u, os.z[doKogo]! + (z - os.z[doKogo]!) * u];
    };
    for (let t = 0; (t < OS.spalony.powrot && spalony()) || t < OS.dojscie && ((odl(doKogo, x, z) > 9 && !naLinii()) || (!staly && t < OS.obrot && !maPrzedSoba(od, ...spotkanie()))); t += DT) {
      cel.set(doKogo, doLinii());
      if (staly) krok(() => undefined); else krokDo(od, ...spotkanie());
    }
    const zagranie: AkcjaOsi = { t: czas(), typ, kto: od, ...(swoj && { do: doKogo }) };
    akcje.push(zagranie);
    wolni.add(doKogo);
    cel.set(doKogo, [x, z]);
    const [sx, sy, sz] = os.pilka;
    // Kopiący dokłada nogę i zostaje, zamiast od razu wracać w szyk.
    const [kx, kz] = strona(od, ...spotkanie());
    if (od !== doKogo) cel.set(od, [os.x[od]! + kx * 0.5, os.z[od]! + kz * 0.5]);
    const d0 = odl(doKogo, sx, sz);
    const wyrzut = typ === 'aut';
    // Długa piłka od bramkarza to już wybicie, a nie podanie.
    if (typ === 'podanie' && d0 > OS.dlugaPilka && osoba.get(od)!.p === 'BR') zagranie.typ = 'wybicie';
    const n = Math.max(1, Math.ceil(d0 / (wyrzut ? OS.wyrzut : OS.podanie) / DT));
    const przejmie = jak ?? (d0 > OS.dlugaPilka && od !== doKogo && osoba.get(doKogo)!.p !== 'BR' && los(r) < OS.naKlatke ? 'klatka' : 'noga');
    const h = OS.wysokosc[przejmie];
    os.posiadacz = -1;
    // Krótkie podanie idzie po ziemi, reszta lobem.
    const ziemia = !wyrzut && d0 <= OS.dlugaPilka && sy < 0.5 && przejmie === 'noga';
    for (let i = 1; i <= n; i++) {
      if (i > OS.poKopnieciu && od !== doKogo) cel.delete(od);
      krok(() => lec(probki((q) => {
        const t = (i - 1 + q) * DT;
        const s = droga(t / (n * DT));
        // Odbiorca biegnie także wewnątrz klatki, a piłkę bierze z przodu, od strony podającego.
        const [ox, oz] = [os.x[doKogo]! - os.vx[doKogo]! * DT * (1 - q), os.z[doKogo]! - os.vz[doKogo]! * DT * (1 - q)];
        const d = Math.max(0.5, Math.hypot(sx - ox, sz - oz));
        const [cx, cz] = od === doKogo ? [ox, oz] : [ox + ((sx - ox) / d) * 0.45, oz + ((sz - oz) / d) * 0.45];
        return [sx + (cx - sx) * s, ziemia ? poZiemi(t / (n * DT)) : wysokoscLotu(sy, h, n * DT, t), sz + (cz - sz) * s];
      })));
    }
    os.posiadacz = doKogo;
    wolni.delete(doKogo);
    cel.delete(od);
    cel.delete(doKogo);
    zagranie.ku = [os.x[doKogo]!, os.z[doKogo]!];
    // Kto uderza bez przyjęcia, składa się już do strzału.
    if (od !== doKogo && (przejmie === 'noga' || przejmie === 'klatka')) akcje.push({ t: czas(), typ: przejmie === 'klatka' ? 'klatka' : 'przyjecie', kto: doKogo, ku: [sx, sz] });
  }

  /** Piłka zagrana w puste miejsce: wybicie z pola karnego albo zagranie, które wychodzi na aut. */
  function wPuste(od: number, x: number, z: number, typ: 'podanie' | 'wybicie'): void {
    dobiegnij(od);
    obroc(od, x, z);
    akcje.push({ t: czas(), typ, kto: od, ku: [x, z] });
    const [sx, , sz] = os.pilka;
    const [kx, kz] = strona(od, x, z);
    cel.set(od, [os.x[od]! + kx * 0.5, os.z[od]! + kz * 0.5]);
    const d = Math.hypot(x - sx, z - sz);
    const n = Math.max(1, Math.ceil(d / OS.podanie / DT));
    os.posiadacz = -1;
    const v = rzuc(x, OS.pilka.promien, z, typ === 'wybicie' ? n + 1 : n);
    cel.delete(od);
    pusc([v[0], -v[1] * OS.pilka.odbicie, v[2]], 2);
  }

  const najblizszy = (d: 0 | 1, x: number, z: number, warunek: (o: Osoba) => boolean = () => true): number => {
    let naj = Infinity;
    let kto = -1;
    for (const o of ludzie) if (o.druzyna === d && warunek(o)) {
      const q = odl(o.nr, x, z);
      if (q < naj) { naj = q; kto = o.nr; }
    }
    return kto;
  };
  const wPolu = (o: Osoba) => o.p !== 'BR';
  /** Punkt w układzie atakującej drużyny zamieniony na boisko. */
  const pkt = (u: number, v: number): [number, number] => [u * ka, v * ka];
  const pilkaU = () => os.pilka[0] * ka;

  const strzelec = nrZawodnika(at, opis.strzelec);
  const asysta = nrZawodnika(at, opis.asysta);
  // Bramkarz, który pobiegł do przodu, nie zdąży już interweniować.
  const bramkarz = opis.pustaBramka ? -1 : ludzie.find((o) => o.druzyna === ob && o.p === 'BR')?.nr ?? -1;
  const szturmowiec = opis.bramkarzWPolu ? ludzie.find((o) => o.druzyna === at && o.p === 'BR')?.nr ?? -1 : -1;
  const naSpalonym = nrZawodnika(at, zdarzenia.find((z) => z.typ === 'spalony')?.zawodnik);
  const stronaV = los(r) < 0.5 ? -1 : 1;
  let tSkutku = -1;
  let zza: { x: number; z: number; ka: 1 | -1 } | null = null;
  let mur: OsFazy['mur'];
  let kadr: OsFazy['kadr'];
  /** Strzał z wyborem: gdzie mierzył strzelec, w układzie atakujących. */
  let mierz: { z: number; y: number; moc: number; jak: 'plasko' | 'gora' | 'rotacja' } | null = null;

  function strzel(nr: number, typ: 'strzal' | 'glowka' | 'wolej'): void {
    const bramka = POL * ka;
    const uderzenie: AkcjaOsi = { t: czas(), typ, kto: nr };
    akcje.push(uderzenie);
    pilnuj = false;
    os.posiadacz = -1;
    const [sx, sy0, sz] = os.pilka;
    const sy = typ === 'glowka' ? OS.wysokosc.glowa : sy0;
    let tx: number;
    let ty: number;
    let tz: number;
    const rog = los(r) < 0.5 ? -1 : 1;
    if (opis.wynik === 'gol') { tx = bramka + 1.3 * ka; ty = losZakres(r, 0.4, 1.9); tz = rog * losZakres(r, 1.6, 3.1); }
    else if (opis.wynik === 'obrona') { tx = bramka - 0.9 * ka; ty = losZakres(r, 0.4, 1.8); tz = rog * losZakres(r, 0.3, 2.6); }
    else if (opis.wynik === 'blok') {
      const d = najblizszy(ob, sx + ka * 5, sz, wPolu);
      tx = sx + (bramka - sx) * 0.3; ty = 0.6; tz = sz * 0.8;
      if (d >= 0) { cel.set(d, [tx, tz]); akcje.push({ t: czas(), typ: 'wslizg', kto: d, ku: [sx, sz] }); }
    } else { tx = bramka + 4 * ka; const gora = los(r) < 0.45; ty = gora ? losZakres(r, 3.4, 5.5) : losZakres(r, 0.4, 1.6); tz = gora ? losZakres(r, -4, 4) : rog * losZakres(r, 4.8, 8); }
    const w = opis.rzut;
    if (w && opis.wynik !== 'blok') {
      // Lewo od strzelca to ujemne z przy ataku w prawo.
      const bok = (w.miejsce - 1) * ka;
      if (opis.wynik === 'gol') tz = bok ? bok * losZakres(r, 2, 3.1) : losZakres(r, -0.5, 0.5);
      else if (opis.wynik === 'obrona') tz = bok ? bok * losZakres(r, 1.4, 2.6) : losZakres(r, -0.4, 0.4);
      else if (bok) { tz = bok * losZakres(r, 4.6, 6.5); ty = losZakres(r, 0.4, 2.6); } else { tz = losZakres(r, -1, 1); ty = losZakres(r, 3.6, 5.2); }
    }
    if (mierz && opis.wynik !== 'blok') {
      const m = mierz;
      const bok = Math.sign(m.z) || rog;
      ty = Math.min(2.15, m.y + losZakres(r, -0.15, 0.25));
      if (opis.wynik !== 'pudlo') tz = ogranicz(m.z + losZakres(r, -0.3, 0.3), -3.3, 3.3) * ka;
      else if (Math.abs(m.z) < 3.3 && m.jak === 'gora') { tz = m.z * ka; ty = losZakres(r, 3, 4); } else tz = bok * ogranicz(Math.abs(m.z), losZakres(r, 4.2, 5), 14) * ka;
    }
    if (opis.slupek) {
      const poprzeczka = opis.slupek === 'poprzeczka';
      [tx, ty, tz] = [bramka - 0.15 * ka, poprzeczka ? BOISKO.wysokoscBramki + 0.06 : losZakres(r, 0.4, 1.8), poprzeczka ? ogranicz(tz, -2.8, 2.8) : (Math.sign(tz) || rog) * (BOISKO.bramka / 2 + 0.1)];
    }
    const dobitka = zdarzenia.some((q) => q.typ === 'rozny');
    const broniacy = opis.wynik === 'blok' ? -1 : bramkarz;
    // Bramkarz broni na głębokości, na której stoi, a nie zawsze na linii.
    const plan = broniacy < 0 ? bramka : ogranicz(Math.max(os.x[broniacy]! * ka, sx * ka + 1.5), 0, POL - 0.4) * ka;
    const z0 = broniacy < 0 ? 0 : os.z[broniacy]!;
    const naPlanie = () => ogranicz((plan - sx) / (tx - sx), 0, 1);
    if (broniacy >= 0 && opis.wynik === 'gol' && !w && !mierz && Math.abs(sz + (tz - sz) * naPlanie() - z0) < 1.6) tz = -tz;
    if (broniacy >= 0 && opis.wynik === 'obrona') {
      tz = sz + (tz - sz) * naPlanie();
      tx = plan - BRAMKARZ.rzut.przedSoba * ka;
      // Strzał prosto w bramkarza zmienia się w rożny tylko wtedy, gdy trzeba go przenieść nad poprzeczką.
      if (dobitka && Math.abs(tz - z0) < BRAMKARZ.rzut.odKiedy + 0.2) ty = losZakres(r, 2.2, 2.5);
    }
    const pudlo = opis.wynik === 'pudlo' && !opis.slupek;
    const nad = pudlo && ty > BOISKO.wysokoscBramki ? Math.max(ty, 2.9) : 0;
    // Obok słupka mierzymy na linii bramki i przedłużamy tor za nią.
    if (pudlo && !nad) tz = sz + ((Math.sign(tz) || rog) * Math.max(Math.abs(tz), BOISKO.bramka / 2 + 0.6) - sz) * ((tx - sx) / (bramka - sx));
    uderzenie.ku = [tx, tz];
    const [kx, kz] = strona(nr, tx, tz);
    cel.set(nr, [os.x[nr]! + kx * 0.8, os.z[nr]! + kz * 0.8]);
    const lot = mierz ? 0.55 + 0.6 * mierz.moc : w?.sposob === 2 ? 0.5 : w?.sposob === 1 ? 1.2 : 1;
    const [dlX, dlZ] = [tx - sx, tz - sz];
    const luk = mierz?.jak === 'rotacja' ? (1.7 * (Math.sign(mierz.z) || 1) * ka) / Math.max(1, Math.hypot(dlX, dlZ)) : 0;
    const n = Math.max(1, Math.ceil(Math.hypot(dlX, dlZ) / (OS.strzal * lot) / DT));
    // Nad poprzeczką ma przejść na linii bramki, a nie dopiero za nią.
    if (nad) ty = nadLinia(sx, sy, tx, ty, n * DT, nad);
    os.pilka[1] = sy;
    let lapie = false;
    if (broniacy >= 0) {
      const T = n * DT;
      const t = opis.wynik === 'obrona' ? T : T * poDrodze(naPlanie());
      const zc = opis.wynik === 'obrona' ? tz : sz + dlZ * naPlanie();
      const hc = opis.wynik === 'obrona' ? ty : wysokoscLotu(sy, ty, T, t);
      let cel1 = zc;
      let brakuje = opis.wynik === 'obrona' ? 0 : BRAMKARZ.mija;
      let rusza = opis.wynik !== 'pudlo' || Math.abs(zc) < 5.5;
      if (w && opis.wynik !== 'obrona' && w.bramkarz !== w.miejsce) { cel1 = (w.bramkarz - 1) * 3 * ka; brakuje = 0; rusza = w.bramkarz !== 1; } else if (opis.wynik === 'gol' && !w && los(r) < BRAMKARZ.zlaStrona) { cel1 = z0 - (Math.sign(zc - z0) || 1) * 2.5; brakuje = 0; }
      if (rusza) {
        const x0 = os.x[broniacy]!;
        const i = interwencja([x0, z0], [opis.wynik === 'obrona' ? tx : plan, hc, cel1], [sx, sz], brakuje);
        const bok = Math.sign(cel1 - z0) || 1;
        // Gdy piłka przeszła blisko, a wpadła, bramkarz rzucił się za późno.
        const spozniony = brakuje > 0 && (i.z - z0) * bok < 0;
        lapie = i.lapie;
        cel.set(broniacy, spozniony ? [x0, z0] : [ogranicz(i.x, -POL + 0.3, POL - 0.3), i.z]);
        akcje.push({ t: czas() + t + (spozniony ? 0.35 : 0), typ: 'interwencja', kto: broniacy, strona: -i.strona, ku: [sx - tx + os.x[broniacy]!, sz - tz + os.z[broniacy]!], lapie: i.lapie, kat: i.kat, wys: hc });
      } else cel.set(broniacy, [plan, z0]);
    }
    const v = rzuc(tx, ty, tz, n, Math.abs(dlX) * luk);
    cel.delete(nr);
    tSkutku = czas();
    if (opis.wynik === 'gol') {
      nacisk = false;
      const mety: [number, number] = [bramka - 6 * ka, (Math.sign(sz) || stronaV) * (BOK - 6)];
      akcje.push({ t: czas() + 0.25, typ: 'radosc', kto: nr, strona: seria ? 0 : (nr * 7 + opis.nr) % 5 });
      cel.set(nr, mety);
      ludzie.filter((o) => !seria && o.druzyna === at && o.p !== 'BR' && o.nr !== nr).slice(-6).forEach((o, i) => {
        cel.set(o.nr, [mety[0] - ka * (2 + (i % 3) * 1.6), mety[1] - Math.sign(mety[1]) * (1.5 + Math.floor(i / 3) * 2)]);
        akcje.push({ t: czas() + 1, typ: 'radosc', kto: o.nr });
      });
      pusc(v, Math.ceil((seria ? OS.radoscSerii : OS.radosc) / DT));
      if (opis.cofniety) {
        // Gola nie ma, więc piłkę z siatki wyjmuje obrona i gra toczy się dalej.
        const zbiera = broniacy >= 0 ? broniacy : najblizszy(ob, os.pilka[0], os.pilka[2]);
        cel.clear();
        dobiegnij(zbiera);
        os.posiadacz = zbiera;
        if (zbiera === broniacy) trzyma(zbiera, 2);
        else for (let i = 0; i < 2; i++) krok(przyNodze(zbiera));
      } else os.posiadacz = -2;
    } else {
      os.posiadacz = -1;
      const bok = Math.sign(tz) || rog;
      if (opis.slupek) pusc([-v[0] * 0.45, opis.slupek === 'poprzeczka' ? losZakres(r, -2, 4) : v[1] * 0.5, (opis.slupek === 'poprzeczka' ? 0.6 : -0.6) * v[2] + losZakres(r, -3, 3)], OS.poStrzale);
      else if (opis.wynik === 'pudlo') pusc(v, OS.poStrzale);
      else if (dobitka) {
        const [bx, by, bz] = os.pilka;
        const [mx, mz] = [(POL + 3) * ka, bok * losZakres(r, 7, 11)];
        const naLinii = bz + ((mz - bz) * (bramka - bx)) / (mx - bx);
        rzuc(mx, Math.abs(naLinii) < BOISKO.bramka / 2 + 0.4 ? nadLinia(bx, by, mx, 1, 4 * DT, 2.9) : 1, mz, 4);
        pusc([4 * ka, -5, bok * 3], 2);
      }
      else if (opis.wynik === 'blok' || broniacy < 0) pusc([-v[0] * 0.25, 4, losZakres(r, -6, 6)], OS.poStrzale);
      else if (lapie || los(r) >= BRAMKARZ.odbija) {
        wRekach = os.posiadacz = broniacy;
        // Po rzucie leży z piłką, a potem wstaje.
        if (!lapie) for (let i = 0; i < 3; i++) krok(() => { os.pilka = [os.pilka[0], Math.max(0.5, os.pilka[1] - 0.7), os.pilka[2]]; });
        trzyma(broniacy, lapie ? 4 : 3);
      } else {
        pusc([-v[0] * 0.28, 3.5, bok * losZakres(r, 3, 6)], 3);
        cel.clear();
        nacisk = false;
        const zbiera = najblizszy(ob, os.pilka[0], os.pilka[2]);
        dobiegnij(zbiera);
        os.posiadacz = zbiera;
        if (zbiera === broniacy) trzyma(zbiera, 2);
        else for (let i = 0; i < 2; i++) krok(przyNodze(zbiera));
      }
    }
    cel.clear();
  }

  klatka();

  /** Ustawia piłkę na stałym fragmencie, a zawodnikom daje czas na dojście. */
  function przygotujStaly(wykonawca: number, x: number, z: number, za: readonly [number, number] = [x - ka * 1.2, z]): void {
    cel.set(wykonawca, [...za]);
    nacisk = false;
    // Sędzia nie poczeka wiecznie, ale bramkarz ma do przebiegnięcia całe boisko.
    const gotowe = () => odl(wykonawca, x, z) < 2.5 && Math.hypot(os.pilka[0] - x, os.pilka[2] - z) < 0.3 && (szturmowiec < 0 || odl(szturmowiec, (POL - 12) * ka, 0) < 14);
    for (let t = 0; t < (szturmowiec < 0 ? 10 : 15) && !gotowe(); t += DT) {
      krok(() => {
        const d = Math.hypot(x - os.pilka[0], z - os.pilka[2]);
        const m = Math.min(1, (OS.toczenie * DT) / Math.max(d, 1e-6));
        os.pilka = [os.pilka[0] + (x - os.pilka[0]) * m, 0.2, os.pilka[2] + (z - os.pilka[2]) * m];
      });
    }
    krok(() => undefined);
    cel.delete(wykonawca);
    os.posiadacz = wykonawca;
  }

  /** Wyrzut z autu: piłka w dłoniach nad głową i krótkie zagranie do kolegi. Zwraca tego, kto ją dostał. */
  function wyrzut(): number {
    const bok = Math.sign(os.pilka[2]);
    const x = ogranicz(os.pilka[0], -POL + 5, POL - 5);
    const rzuca = najblizszy(at, x, bok * BOK, wPolu);
    const [mx, mz] = [x + ka * losZakres(r, -2, 8), bok * (BOK - losZakres(r, 7, 12))];
    const dostaje = najblizszy(at, mx, mz, (o) => wPolu(o) && o.nr !== rzuca);
    if (dostaje < 0) return rzuca;
    cel.set(dostaje, [mx, mz]);
    const zaLinia: [number, number] = [x, bok * (BOK + 0.7)];
    przygotujStaly(rzuca, x, bok * (BOK + 0.4), zaLinia);
    cel.set(rzuca, zaLinia);
    cel.set(dostaje, [mx, mz]);
    for (let i = 0; i < OS.trzyma; i++) krok(() => { os.pilka = [os.x[rzuca]!, OS.wysokosc.dlonie, os.z[rzuca]! - bok * 0.1]; });
    podaj(rzuca, dostaje, mx, mz, 'aut');
    nacisk = true;
    return dostaje;
  }

  /** Zderzenie, leżący, kartka i czas na wstanie. */
  function poFaulu(kto: number, winny: number): void {
    akcje.push({ t: czas() + 0.15, typ: 'upadek', kto });
    tSkutku = czas();
    cel.clear();
    nacisk = false;
    cel.set(kto, [os.x[kto]!, os.z[kto]!]);
    const kartka = zdarzenia.find((q) => q.typ === 'zolta' || q.typ === 'czerwona');
    if (kartka && winny >= 0) akcje.push({ t: czas() + 0.7, typ: 'kartka', kto: winny, strona: zdarzenia.some((q) => q.typ === 'czerwona') ? 1 : 0 });
    const [bx, , bz] = os.pilka;
    // Tyle trwa upadek i wstanie.
    for (let i = 0; i < 8; i++) krok(() => { os.pilka = [bx, 0.2, bz]; });
    cel.clear();
    os.posiadacz = kto;
  }

  /** Ostatnie zagranie akcji z wyborem. Wcześniejsze podania i dryblingi widz już zobaczył. */
  function akcjaZWyborem({ akcja, ruchy }: NonNullable<OpisFazy['akcja']>): void {
    const w = rozegrajAkcje(akcja, ruchy, true);
    const x = w.wyniki.at(-1)!;
    const przed = w.uklady.at(-2)!;
    const ruch = ruchy[w.wyniki.length - 1];
    const nr = (id: number) => ludzie.find((o) => st.druzyny[o.druzyna].zawodnicy[o.idx]!.id === id)?.nr ?? -1;
    const stoj = () => { for (const o of [...przed.koledzy, ...przed.obroncy, ...(przed.bramkarz ? [przed.bramkarz] : [])]) if (nr(o.id) >= 0) cel.set(nr(o.id), pkt(o.u, o.v)); };
    nacisk = false;
    kadr = kadrAkcji(akcja.strona, przed, ka);
    let kto = nr(przed.kto.id);
    stoj();
    /** Nasz obrońca albo bramkarz rusza, a rywal prowadzi piłkę dalej. */
    const starcie = (nasz: number, u: number, v: number, dokad: readonly [number, number]) => {
      cel.set(nasz, pkt(u, v));
      cel.set(kto, pkt(...dokad));
      for (let t = 0; t < 1.5 && (odl(nasz, ...pkt(u, v)) > 0.9 || odl(kto, ...pkt(...dokad)) > 0.6); t += DT) krok(przyNodze(kto));
    };
    if (x.stan === 'strzal') {
      if (akcja.strona === 'obrona' && ruch) {
        const nasz = nr((ruch.typ === 'bramkarz' ? przed.bramkarz : broni(przed, ruch.typ))?.id ?? -1);
        const [u, v] = celObrony(ruch.typ === 'bramkarz' ? przed.bramkarz! : broni(przed, ruch.typ)!, ruch);
        const podaje = x.uklad.kto.id !== przed.kto.id;
        if (ruch.typ === 'wslizg') akcje.push({ t: czas() + 0.4, typ: 'wslizg', kto: nasz, ku: pkt(u, v) });
        starcie(nasz, u, v, podaje ? [przed.kto.u + przed.bieg[0] * 2, przed.kto.v + przed.bieg[1] * 2] : [x.uklad.kto.u, x.uklad.kto.v]);
        if (podaje) { const drugi = nr(x.uklad.kto.id); podaj(kto, drugi, ...pkt(x.uklad.kto.u, x.uklad.kto.v), 'podanie', 'noga'); kto = drugi; }
      } else if (x.uklad.kto.id !== przed.kto.id) kto = nr(x.uklad.kto.id);
      mierz = { z: x.ocena.cel[0], y: x.ocena.cel[1], moc: x.ruch.moc, jak: x.ruch.uderzenie ?? 'plasko' };
      if (!przed.zPowietrza) obroc(kto, ...pkt(POL, mierz.z));
      strzel(kto, przed.zPowietrza ? 'glowka' : 'strzal');
      return;
    }
    if (x.stan === 'dalej') return;
    if (x.stan === 'faul' || akcja.strona === 'obrona') {
      const nasz = nr(x.stan === 'faul' ? x.winny : x.zabral);
      const bramkarski = ruch?.typ === 'bramkarz';
      starcie(nasz, ...x.cel, x.cel);
      akcje.push({ t: czas(), typ: bramkarski && x.stan === 'strata' ? 'interwencja' : 'wslizg', kto: nasz, strona: 1, ku: [os.pilka[0], os.pilka[2]] });
      if (x.stan === 'faul') return poFaulu(kto, nasz);
      cel.clear();
      os.posiadacz = nasz;
      tSkutku = czas();
      for (let i = 0; i < 5; i++) krok(przyNodze(nasz));
      return;
    }
    const zabiera = nr(x.zabral);
    if (zabiera < 0) { wPuste(kto, ...pkt(...x.cel), 'podanie'); tSkutku = czas(); return; }
    if (ruch?.typ === 'drybling') {
      starcie(zabiera, ...x.cel, x.cel);
      akcje.push({ t: czas(), typ: 'wslizg', kto: zabiera, ku: [os.pilka[0], os.pilka[2]] });
    } else {
      // Przejmujący wchodzi na tor podania.
      const [sx, sz] = [os.pilka[0], os.pilka[2]];
      const [mx, mz] = pkt(...x.cel);
      const d = Math.max(1, Math.hypot(mx - sx, mz - sz));
      const u = ruch?.typ === 'dosrodkowanie' ? 1 : ogranicz(((os.x[zabiera]! - sx) * (mx - sx) + (os.z[zabiera]! - sz) * (mz - sz)) / (d * d), 0.25, 1);
      podaj(kto, zabiera, sx + (mx - sx) * u, sz + (mz - sz) * u, 'podanie', ruch?.typ === 'dosrodkowanie' ? 'glowa' : 'noga');
    }
    cel.clear();
    os.posiadacz = zabiera;
    tSkutku = czas();
    for (let i = 0; i < 4; i++) krok(przyNodze(zabiera));
  }

  const strzal = ['gol', 'obrona', 'pudlo', 'blok'].includes(opis.wynik);
  if (opis.akcja) akcjaZWyborem(opis.akcja);
  else if (opis.typ === 'karny') {
    const [x, z] = pkt(POL - BOISKO.karny, 0);
    if (!seria) for (const o of ludzie) if (o.p !== 'BR' && o.nr !== strzelec) cel.set(o.nr, pkt(POL - 19 - (o.idx % 3) * 1.5, ((o.idx + (o.druzyna === at ? 0.5 : 0)) / 11 - 0.5) * 34));
    if (bramkarz >= 0) cel.set(bramkarz, pkt(POL - 0.4, 0));
    zza = { x, z, ka };
    przygotujStaly(strzelec, x, z);
    strzel(strzelec, 'strzal');
  } else if (opis.typ === 'rozny' || opis.typ === 'wolny') {
    const rozny = opis.typ === 'rozny';
    const v = rozny ? stronaV * (BOK - 0.4) : ogranicz(os.pilka[2] * ka, -22, 22);
    const [x, z] = pkt(rozny ? POL - 0.4 : ogranicz(pilkaU(), 26, 33), v);
    const wyznaczony = nrZawodnika(at, opis.wykonawca);
    const wykonawca = wyznaczony >= 0 ? wyznaczony : najblizszy(at, x, z, (o) => wPolu(o) && o.nr !== strzelec);
    // Krótko rozegrany rożny: piłkę bierze najbliższy kolega i dopiero on dośrodkowuje.
    const bliski = opis.wariant === 'krotki' ? najblizszy(at, x, z, (o) => wPolu(o) && o.nr !== strzelec && o.nr !== wykonawca) : -1;
    let i = 0;
    const murarze = new Set<number>();
    for (const o of ludzie) {
      if (o.p === 'BR' || o.nr === wykonawca) continue;
      i++;
      if (!rozny && o.druzyna === ob && murarze.size < OS.wMurze) { cel.set(o.nr, miejsceWMurze(x, z, ka, murarze.size)); murarze.add(o.nr); continue; }
      if (o.druzyna === at && o.p !== 'OB') cel.set(o.nr, pkt(POL - 7 - (i % 4) * 2.4, ((i * 5) % 17) - 8));
      else if (o.druzyna === ob) cel.set(o.nr, pkt(POL - 5 - (i % 4) * 2.4, ((i * 7) % 19) - 9));
    }
    if (szturmowiec >= 0) cel.set(szturmowiec, pkt(POL - 9, stronaV * 2));
    // Staje za piłką, licząc od miejsca, w które dośrodkuje. Przy rożnym jest to już za linią.
    const [mx, mz] = rozny ? pkt(POL - 8, bliski >= 0 ? stronaV * 23 : 0) : pkt(POL, 0);
    const doMiejsca = Math.hypot(mx - x, mz - z);
    const za: [number, number] = [x - ((mx - x) / doMiejsca) * 1.2, z - ((mz - z) / doMiejsca) * 1.2];
    przygotujStaly(wykonawca, x, z, za);
    if (!rozny) {
      // Sędzia czeka z gwizdkiem, aż mur dojdzie na miejsce, ale nie dłużej niż kilka sekund.
      cel.set(wykonawca, [...za]);
      const stoiMur = () => ludzie.every((o) => { const c = cel.get(o.nr); return !murarze.has(o.nr) || !c || odl(o.nr, c[0], c[1]) < 1; });
      for (let t = 0; t < OS.czekaNaMur && !stoiMur(); t += DT) krok(() => { os.pilka = [x, 0.2, z]; });
      mur = { x, z, ka, od: Math.max(0, czas() - 0.6) };
    }
    // Do kopnięcia stoi przy piłce, nawet gdy koledzy dopiero dobiegają.
    const czeka = () => cel.set(wykonawca, [...za]);
    czeka();
    let podajacy = wykonawca;
    if (rozny && bliski >= 0) {
      podaj(wykonawca, bliski, ...pkt(POL - 8, stronaV * 23));
      podajacy = bliski;
    }
    /** Miejsce dośrodkowania: bliższy albo dalszy słupek, licząc od narożnika. */
    const slupek = (): [number, number] => (opis.wariant === 'bliski' ? pkt(POL - losZakres(r, 4, 6), stronaV * losZakres(r, 2.5, 5))
      : opis.wariant === 'daleki' ? pkt(POL - losZakres(r, 6, 9), -stronaV * losZakres(r, 3.5, 6.5)) : pkt(POL - losZakres(r, 6, 10), losZakres(r, -5, 5)));
    if (strzal && strzelec >= 0 && strzelec !== wykonawca) {
      const [sx, sz] = slupek();
      podaj(podajacy, strzelec, sx, sz, 'podanie', 'glowa');
      strzel(strzelec, 'glowka');
    } else if (strzal) {
      cel.delete(wykonawca);
      if (opis.rzut) zza = { x, z, ka };
      strzel(wykonawca, 'strzal');
    } else {
      const [sx, sz] = rozny ? slupek() : pkt(POL - 9, losZakres(r, -6, 6));
      const wychodzi = bramkarz >= 0 && los(r) < BRAMKARZ.dosrodkowanie;
      const obronca = wychodzi ? bramkarz : najblizszy(ob, sx, sz, wPolu);
      cel.clear();
      if (podajacy === wykonawca) czeka();
      nacisk = true;
      podaj(podajacy, obronca >= 0 ? obronca : podajacy, sx, sz, 'podanie', wychodzi ? 'dlonie' : undefined);
      tSkutku = czas();
      if (wychodzi) {
        akcje.push({ t: tSkutku, typ: 'interwencja', kto: bramkarz, ku: [os.pilka[0], os.pilka[2]], lapie: true, kat: 0, wys: OS.wysokosc.dlonie });
        trzyma(bramkarz, 3);
        cel.delete(bramkarz);
      }
    }
  } else {
    // Kto zaczyna: ten, kto ma piłkę, a po stracie ten, kto ją odebrał.
    let kto = os.posiadacz >= 0 && osoba.has(os.posiadacz) ? os.posiadacz : -1;
    const zaLinia = Math.abs(os.pilka[0]) > POL - 0.2;
    const naAucie = !zaLinia && Math.abs(os.pilka[2]) > BOK - 0.2;
    if (kto >= 0 && osoba.get(kto)!.druzyna === ob) {
      const bylBramkarz = osoba.get(kto)!.p === 'BR';
      const nowy = bylBramkarz ? najblizszy(at, pkt(8, 0)[0], 0, (o) => o.p === 'PO' || o.p === 'OB') : najblizszy(at, os.pilka[0], os.pilka[2], wPolu);
      if (bylBramkarz) podaj(kto, nowy, ...pkt(6, losZakres(r, -14, 14)));
      else {
        cel.set(nowy, [os.pilka[0], os.pilka[2]]);
        for (let t = 0; t < 1.6 && odl(nowy, os.pilka[0], os.pilka[2]) > 2; t += DT) {
          // Osłania piłkę w miejscu, więc rywal ma jak dobiec.
          cel.set(kto, [os.x[kto]!, os.z[kto]!]);
          cel.set(nowy, [os.pilka[0], os.pilka[2]]);
          krok(przyNodze(kto));
        }
        cel.delete(kto);
        akcje.push({ t: czas(), typ: 'wslizg', kto: nowy, ku: [os.pilka[0], os.pilka[2]] });
        cel.delete(nowy);
      }
      kto = nowy;
    } else if (kto < 0 && naAucie) kto = wyrzut();
    else if (kto < 0) {
      kto = zaLinia ? (ludzie.find((o) => o.druzyna === at && o.p === 'BR')?.nr ?? najblizszy(at, os.pilka[0], os.pilka[2])) : najblizszy(at, os.pilka[0], os.pilka[2], wPolu);
      if (zaLinia) {
        nacisk = false;
        const [x, z] = pkt(-POL + 6, stronaV * 5);
        przygotujStaly(kto, x, z);
        nacisk = true;
      } else prowadz(kto, os.pilka[0], os.pilka[2], 2.2, 1);
    }
    os.posiadacz = kto;
    const inny = (warunek: (o: Osoba) => boolean, x: number, z: number, bez: number[]) => {
      const n = najblizszy(at, x, z, (o) => warunek(o) && !bez.includes(o.nr));
      return n >= 0 ? n : najblizszy(at, x, z, (o) => !bez.includes(o.nr));
    };
    const naprzod = (u: number, v: number, p: Pozycja, bez: number[]) => {
      const [x, z] = pkt(u, v);
      const n = inny((o) => o.p === p, x, z, bez);
      if (n < 0) return;
      podaj(kto, n, x, z);
      kto = n;
    };
    const u0 = pilkaU();

    if (opis.wynik === 'strataRozegranie') {
      if (u0 < -8 && los(r) < OS.dluzszeRozegranie) naprzod(ogranicz(u0 + losZakres(r, 8, 18), -36, 6), losZakres(r, -20, 20), 'PO', [kto]);
      const [x, z] = pkt(ogranicz(pilkaU() + losZakres(r, 6, 14), -30, 20), losZakres(r, -18, 18));
      const zabiera = najblizszy(ob, x, z, wPolu);
      if (los(r) < OS.niecelne) wPuste(kto, x, (Math.sign(os.pilka[2]) || stronaV) * (BOK + 1.6), 'podanie');
      else if (zabiera >= 0) podaj(kto, zabiera, x, z);
      tSkutku = czas();
    } else if (opis.wynik === 'faul') {
      const ofiara = nrZawodnika(at, opis.faulowany);
      const winny = nrZawodnika(ob, opis.faulujacy);
      const wAtaku = zdarzenia.some((z) => z.typ === 'karny' || z.typ === 'wolny');
      const karny = zdarzenia.some((z) => z.typ === 'karny');
      const [x, z] = pkt(karny ? losZakres(r, 40, 47) : wAtaku ? losZakres(r, 26, 33) : ogranicz(u0 + losZakres(r, 4, 14), -30, 22), losZakres(r, -14, 14));
      // Winny rusza od razu w miejsce faulu, żeby zdążyć na starcie.
      if (winny >= 0) cel.set(winny, [x, z]);
      if (wAtaku && u0 < 5) naprzod(ogranicz(u0 + 18, 0, 16), losZakres(r, -20, 20), 'PO', [kto, ofiara]);
      if (ofiara >= 0 && ofiara !== kto) { podaj(kto, ofiara, x, z); kto = ofiara; }
      prowadz(kto, x, z, wAtaku ? 2.2 : 1);
      if (winny >= 0) {
        // Poszkodowany zwalnia i osłania piłkę, aż rywal naprawdę do niego dobiegnie.
        for (let t = 0; t < OS.dojscieFaul && odl(winny, os.x[kto]!, os.z[kto]!) > OS.zasiegFaul; t += DT) { cel.set(winny, [os.x[kto]!, os.z[kto]!]); cel.set(kto, [os.x[kto]! + ka * 0.5, os.z[kto]!]); krok(przyNodze(kto)); }
        akcje.push({ t: czas(), typ: 'wslizg', kto: winny, ku: [os.x[kto]!, os.z[kto]!] });
      }
      poFaulu(kto, winny);
    } else {
      // Atak: przez środek albo skrzydło pod pole karne.
      const skrzydlo = los(r) < 0.55 ? stronaV * losZakres(r, 16, 27) : losZakres(r, -10, 10);
      if (!opis.kontra && u0 < -10 && (strzal || los(r) < OS.dluzszeRozegranie)) naprzod(ogranicz(u0 + losZakres(r, 14, 24), -20, 6), losZakres(r, -18, 18), 'PO', [kto, strzelec, asysta]);
      if (strzal && strzelec >= 0) {
        const [sx, sz] = pkt(losZakres(r, 35, 43), losZakres(r, -11, 11));
        let odRazu: 'wolej' | 'glowka' | null = null;
        if (asysta >= 0 && asysta !== strzelec) {
          const [ax, az] = pkt(losZakres(r, 26, 36), skrzydlo);
          cel.set(strzelec, pkt(33, losZakres(r, -8, 8)));
          if (kto !== asysta) { podaj(kto, asysta, ax, az); kto = asysta; }
          prowadz(asysta, ax, az, 2.2, 3);
          // Dośrodkowanie można zamknąć z powietrza: wolejem albo głową.
          const z1 = los(r);
          const zPowietrza = Math.abs(skrzydlo) < 12 ? null : z1 < OS.zPowietrza.wolej ? 'wolej' : z1 < OS.zPowietrza.wolej + OS.zPowietrza.glowa ? 'glowa' : null;
          const [cx, cz] = zPowietrza ? pkt(losZakres(r, 41, 46), losZakres(r, -7, 7)) : [sx, sz];
          podaj(asysta, strzelec, cx, cz, 'podanie', zPowietrza ?? 'noga');
          if (zPowietrza && pilkaU() > OS.zPowietrza.od) odRazu = zPowietrza === 'glowa' ? 'glowka' : 'wolej';
        } else if (kto !== strzelec) podaj(kto, strzelec, ...pkt(ogranicz(pilkaU() + 14, 10, 32), skrzydlo * 0.6));
        // Strzał pada dopiero z zasięgu bramki.
        if (!odRazu) {
          prowadz(strzelec, sx, sz, 4.5, 1.6);
          obroc(strzelec, ...pkt(POL, 0));
        }
        strzel(strzelec, odRazu ?? 'strzal');
      } else if (naSpalonym >= 0) {
        const S = OS.spalony;
        naprzod(losZakres(r, 20, 30), skrzydlo * 0.6, 'PO', [kto, naSpalonym]);
        // Napastnik rusza za wcześnie i w chwili podania jest już za obrońcami.
        wolni.add(naSpalonym);
        const bok = ogranicz(os.z[naSpalonym]!, -14, 14);
        const za = () => os.x[naSpalonym]! * ka - liniaSpalonego();
        cel.set(kto, [os.x[kto]!, os.z[kto]!]);
        for (let t = 0; t < S.powrot * 2 && za() < S.za * 0.7; t += DT) { cel.set(naSpalonym, [Math.min(liniaSpalonego() + S.za, POL - 2) * ka, bok]); krok(przyNodze(kto)); }
        const [x, z]: [number, number] = [os.x[naSpalonym]!, os.z[naSpalonym]!];
        podaj(kto, naSpalonym, Math.min(x * ka + 4, POL - 2) * ka, z, 'podanie', 'noga', true);
        tSkutku = czas();
        akcje.push({ t: tSkutku, typ: 'spalony', kto: naSpalonym, ku: [x, z] });
        cel.clear();
        nacisk = false;
        // Wolny pośredni dla broniących z miejsca spalonego.
        const bierze = najblizszy(ob, x, z, wPolu);
        if (bierze >= 0) cel.set(bierze, [x + ka * 1.2, z]);
        for (let t = 0; t < S.stoi; t += DT) { cel.set(naSpalonym, [os.x[naSpalonym]!, os.z[naSpalonym]!]); krok(() => { os.pilka = [os.pilka[0], 0.2, os.pilka[2]]; }); }
        cel.clear();
        const dostaje = najblizszy(ob, x - ka * 12, z, (o) => wPolu(o) && o.nr !== bierze);
        if (bierze >= 0) przygotujStaly(bierze, x, z, [x + ka * 1.2, z]);
        if (bierze >= 0 && dostaje >= 0) podaj(bierze, dostaje, x - ka * 12, os.z[dostaje]!);
      } else {
        naprzod(losZakres(r, 24, 36), skrzydlo, los(r) < 0.6 ? 'NA' : 'PO', [kto]);
        const zabiera = najblizszy(ob, os.pilka[0], os.pilka[2], wPolu);
        if (zabiera >= 0) {
          cel.set(zabiera, [os.pilka[0], os.pilka[2]]);
          prowadz(kto, ...pkt(ogranicz(pilkaU() + 5, 0, 44), skrzydlo * 0.9), 1.2);
          for (let t = 0; t < 1.6 && odl(zabiera, os.pilka[0], os.pilka[2]) > 2; t += DT) { cel.set(zabiera, [os.pilka[0], os.pilka[2]]); krok(przyNodze(kto)); }
          akcje.push({ t: czas(), typ: 'wslizg', kto: zabiera, ku: [os.pilka[0], os.pilka[2]] });
          cel.clear();
          os.posiadacz = zabiera;
          krok(przyNodze(zabiera));
          // Pod własną bramką obrońca nie ryzykuje i wybija, gdzie popadnie, często na aut.
          if (pilkaU() > OS.wybicie.od && los(r) < OS.wybicie.szansa) {
            tSkutku = czas();
            const wBok = Math.sign(os.pilka[2] * ka) || stronaV;
            wPuste(zabiera, ...(los(r) < OS.wybicie.aut ? pkt(pilkaU() - losZakres(r, 6, 20), wBok * (BOK + 1.6)) : pkt(pilkaU() - losZakres(r, 26, 38), losZakres(r, -22, 22))), 'wybicie');
          }
        }
        if (tSkutku < 0) tSkutku = czas();
      }
    }
  }
  while (czas() < OS.minFaza) krok(os.posiadacz >= 0 && osoba.has(os.posiadacz) ? przyNodze(os.posiadacz, os.posiadacz === wRekach ? [0, os.z[os.posiadacz]!] : undefined) : () => undefined);

  const koniec = czas();
  const skutek = tSkutku >= 0 ? tSkutku : koniec;
  const znaczniki = zdarzenia.map((zdarzenie) => {
    const t = ((): number => {
      // Decyzje sprzed fazy i ich skutki widać od razu.
      if (!seria && zdarzenie.sekunda <= Math.round(opis.odSekundy)) return 0;
      switch (zdarzenie.typ) {
        case 'poczatek': case 'przerwa': case 'taktyka': case 'okrzyk': case 'rozmowa': case 'moment': return 0;
        case 'gol': case 'obrona': case 'pudlo': case 'blok': case 'faul': case 'spalony': case 'cofniety': case 'akcja': case 'karnyGol': case 'karnyPudlo': return skutek;
        case 'zolta': return Math.min(koniec, skutek + 0.7);
        case 'czerwona': return Math.min(koniec, skutek + 0.9);
        case 'reka': case 'rozny': case 'wolny': case 'karny': return Math.min(koniec, skutek + 0.5);
        default: return koniec;
      }
    })();
    return { t, zdarzenie };
  }).sort((a, b) => a.t - b.t || a.zdarzenie.sekunda - b.zdarzenie.sekunda);
  return { klatki, akcje: akcje.sort((a, b) => a.t - b.t), znaczniki, ciecie: odGwizdka, dlugosc: koniec, ...(mur && { mur }), ...(zza && { zza: { ...zza, do: tSkutku + 1.3 } }), ...(kadr && { kadr: { ...kadr, do: tSkutku + 0.8 } }) };
}

/** Pozycje w chwili `t` fazy, płynnie między klatkami. Wynik trafia do podanego bufora. */
export function interpoluj(f: OsFazy, t: number, cel: Float32Array): [number, number, number] {
  const k = ogranicz(t * OS.klatekNaSekunde, 0, f.klatki.length - 1);
  const i = Math.min(Math.floor(k), f.klatki.length - 1);
  const a = f.klatki[i]!;
  const b = f.klatki[Math.min(i + 1, f.klatki.length - 1)]!;
  const u = k - i;
  for (let j = 0; j < cel.length; j++) {
    const x = a.ludzie[j]!;
    const y = b.ludzie[j]!;
    cel[j] = Number.isNaN(y) ? x : Number.isNaN(x) ? y : x + (y - x) * u;
  }
  if (!b.tor || u <= 0) return [0, 1, 2].map((j) => a.pilka[j]! + (b.pilka[j]! - a.pilka[j]!) * u) as [number, number, number];
  // Między klatkami piłka idzie po swoim torze, a nie po prostej.
  const q = (u * b.tor.length) / 3;
  const m = Math.min(Math.floor(q), b.tor.length / 3 - 1);
  return [0, 1, 2].map((j) => { const p = m ? b.tor![(m - 1) * 3 + j]! : a.pilka[j]!; return p + (b.tor![m * 3 + j]! - p) * (q - m); }) as [number, number, number];
}

/**
 * Obraz tuż przed karnym albo wolnym, gdy trener jeszcze wybiera: piłka stoi, strzelec i bramkarz czekają na miejscach.
 * Następna faza rusza z tych samych pozycji, więc obraz nie przeskakuje.
 */
export function ustawkaRzutu(os: StanOsi, st: StanMeczu, strzelecId: number): OsFazy {
  const seria = st.seria !== null;
  const at: 0 | 1 = st.druzyny[0].zawodnicy.some((z) => z.id === strzelecId) ? 0 : 1;
  const ka = seria ? 1 : kierunek(at, st.poPrzerwie);
  const karny = seria || st.nastepna.typ === 'karny';
  const x = (karny ? POL - BOISKO.karny : ogranicz(os.pilka[0] * ka, 26, 33)) * ka;
  const z = karny ? 0 : ogranicz(os.pilka[2] * ka, -22, 22) * ka;
  let mur = 0;
  for (const o of obsada(st, { boisko: [st.druzyny[0].boisko, st.druzyny[1].boisko] })) {
    const nasz = o.druzyna === at;
    let cel: [number, number];
    if (st.druzyny[o.druzyna].zawodnicy[o.idx]!.id === strzelecId) cel = [x - ka * 2.4, z + 0.8];
    else if (o.p === 'BR') cel = nasz ? [seria ? POL - 14 : -(POL - 14) * ka, seria ? 24 : 0] : [(POL - 0.4) * ka, 0];
    else if (seria) cel = [(o.druzyna === 0 ? -1 : 1) * 2.5 + (o.idx % 2) * 0.9, (o.druzyna === 0 ? -1 : 1) * (2 + (o.idx % 11) * 1.4)];
    else if (karny) cel = [(POL - 19 - (o.idx % 3) * 1.5) * ka, ((o.idx + (nasz ? 0.5 : 0)) / 11 - 0.5) * 34 * ka];
    else if (!nasz && mur < OS.wMurze) cel = miejsceWMurze(x, z, ka, mur++);
    else cel = [(POL - 9 - (o.idx % 4) * 2.4) * ka, (((o.idx * 5 + o.druzyna * 3) % 17) - 8) * 1.3];
    os.x[o.nr] = cel[0]; os.z[o.nr] = cel[1]; os.vx[o.nr] = 0; os.vz[o.nr] = 0; os.naBoisku[o.nr] = 1;
  }
  os.pilka = [x, 0.2, z];
  os.posiadacz = -1;
  os.start = false;
  os.drugaPolowa = st.poPrzerwie;
  const ludzie = new Float32Array(LUDZI * 2);
  for (let i = 0; i < LUDZI; i++) { ludzie[i * 2] = os.x[i]!; ludzie[i * 2 + 1] = os.z[i]!; }
  return { klatki: [{ ludzie, pilka: [...os.pilka] }], akcje: [], znaczniki: [], ciecie: true, dlugosc: 1, czeka: true, zza: { x, z, ka, do: 99 }, ...(!karny && { mur: { x, z, ka, od: 0 } }) };
}

/** Wejście drużyn: dwa rzędy wychodzą zza dalszej linii i ustawiają się twarzą do kamery. Tylko obraz, przed pierwszą fazą. */
export function wejscieDruzyn(st: StanMeczu): OsFazy {
  const { szybkosc, odstep, linia, stanie } = OS.wejscie;
  const klatki: Klatka[] = [];
  const ludzie = obsada(st, { boisko: [st.druzyny[0].boisko, st.druzyny[1].boisko] });
  const kolejnosc = [0, 1].map((d) => ludzie.filter((o) => o.druzyna === d));
  const prosto = BOK + 1 + linia;
  const dlugosc = (prosto + 2 + 10 * odstep + 10 * odstep) / szybkosc + stanie;
  for (let k = 0; k <= dlugosc * OS.klatekNaSekunde; k++) {
    const l = new Float32Array(LUDZI * 2).fill(NaN);
    for (const d of [0, 1]) kolejnosc[d]!.forEach((o, i) => {
      const s = d ? 1 : -1;
      // Pierwszy w rzędzie idzie najdalej, żeby reszta nie musiała go mijać.
      const bok = 2 + (10 - i) * odstep;
      const droga = k * DT * szybkosc - i * odstep;
      if (droga < 0) return;
      l[o.nr * 2] = s * Math.min(bok, 1.4 + Math.max(0, droga - prosto));
      l[o.nr * 2 + 1] = -BOK - 1 + Math.min(prosto, droga);
    });
    klatki.push({ ludzie: l, pilka: [0, 0.2, linia + 6] });
  }
  return { klatki, akcje: [], znaczniki: [], ciecie: true, dlugosc, wejscie: true };
}

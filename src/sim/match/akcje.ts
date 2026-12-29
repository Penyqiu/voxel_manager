import { AKCJE as A } from '../../config/akcje.ts';
import { BOISKO } from '../../config/transmisja.ts';
import { logit, ogranicz, sigmoid } from '../liczby.ts';
import { los, losZakres, nowyRng, skrot, wybierz, wybierzWazony, type Rng } from '../rng/rng.ts';
import type { Akcja, CechyAkcji, OsobaAkcji, RodzajAkcji, RuchAkcji, TypRuchu, Uderzenie, Uklad } from '../model/typy.ts';

const POL = BOISKO.dlugosc / 2;
const SLUPEK = BOISKO.bramka / 2;
const BOK = BOISKO.szerokosc / 2;
type Pkt = readonly [u: number, v: number];

export const RUCHY_ATAKU: readonly TypRuchu[] = ['strzal', 'podanie', 'drybling', 'dosrodkowanie'];
export const RUCHY_OBRONY: readonly TypRuchu[] = ['wslizg', 'krycie', 'bramkarz'];
export const UDERZENIA: readonly Uderzenie[] = ['plasko', 'gora', 'rotacja'];

/** Dystrybuanta rozkładu normalnego (przybliżenie logistyczne wystarcza do gry). */
const phi = (x: number): number => sigmoid(1.702 * x);
const odl = (a: Pkt, b: Pkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pkt = (o: OsobaAkcji): Pkt => [o.u, o.v];
/** Odległość punktu od odcinka i miejsce na nim (0 początek, 1 koniec). */
function odOdcinka(p: Pkt, a: Pkt, b: Pkt): [d: number, t: number] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / Math.max(1e-6, dx * dx + dy * dy);
  const s = ogranicz(t, 0, 1);
  return [Math.hypot(p[0] - a[0] - dx * s, p[1] - a[1] - dy * s), t];
}
const wStrone = (o: OsobaAkcji, cel: Pkt, ile: number): OsobaAkcji => {
  const d = odl(pkt(o), cel);
  const m = d < 0.01 ? 0 : Math.min(1, ile / d);
  return { ...o, u: o.u + (cel[0] - o.u) * m, v: o.v + (cel[1] - o.v) * m };
};

/* ---------- Układ zawodników ---------- */

const USTAWIENIA: Record<RodzajAkcji, { kto: Pkt; bieg: Pkt; koledzy: Pkt[]; obroncy: Pkt[] }> = {
  sam: { kto: [34, 5], bieg: [1, -0.15], koledzy: [[34, -11], [26, 14]], obroncy: [[33.5, 0.5], [37, -8]] },
  przewaga: { kto: [31, 7], bieg: [1, -0.1], koledzy: [[34, -7], [25, 0]], obroncy: [[38, 2], [31, 1]] },
  szesnastka: { kto: [35, 3], bieg: [0.6, 0.6], koledzy: [[41, -8], [33, 14], [29, -5]], obroncy: [[41, 1], [43, -5], [38, 8]] },
  skrzydlo: { kto: [40, 21], bieg: [1, 0.1], koledzy: [[43.5, -4], [42, 5], [33, 8]], obroncy: [[43, 16], [45, 1.5], [44.5, -6]] },
};

/** Koledzy czekają na linii spalonego: nie dalej niż przedostatni rywal, a przy głębszej piłce nie dalej niż ona. */
export const liniaAkcji = (uk: Pick<Uklad, 'kto' | 'obroncy' | 'bramkarz'>): number =>
  Math.max(0, uk.kto.u, [...uk.obroncy, ...(uk.bramkarz ? [uk.bramkarz] : [])].map((o) => o.u).sort((a, b) => b - a)[1] ?? 0);
const bezSpalonego = (uk: Uklad): Uklad => {
  const linia = liniaAkcji(uk) - A.zapasSpalonego;
  return { ...uk, koledzy: uk.koledzy.map((k) => (k.u > linia ? { ...k, u: linia } : k)) };
};

/** Ustawia sytuację na boisku. Losy są osobne, więc podgląd i prawdziwa faza dają to samo. */
export function ulozAkcje(seed: number, strona: Akcja['strona'], kontra: boolean, p: number, kto: Ludz, koledzy: readonly Ludz[], obroncy: readonly Ludz[], bramkarz: Ludz | null): Akcja {
  const r = nowyRng(seed);
  const rodzaj: RodzajAkcji = kontra ? wybierz(r, ['sam', 'przewaga'] as const) : wybierzWazony(r, ['sam', 'przewaga', 'szesnastka', 'skrzydlo'] as const, (x) => ({ sam: 1, przewaga: 2, szesnastka: 4, skrzydlo: 3 })[x])!;
  const w = USTAWIENIA[rodzaj];
  const bok = los(r) < 0.5 ? -1 : 1;
  const osoba = (l: Ludz, [u, v]: Pkt, jak = 1.5): OsobaAkcji => ({ ...l, u: u + losZakres(r, -jak, jak), v: (v + losZakres(r, -jak, jak)) * bok });
  const z = osoba(kto, w.kto);
  const [bu, bv] = w.bieg;
  return {
    strona, rodzaj, p, seed,
    uklad: bezSpalonego({
      kto: z, bieg: [bu, bv * bok], zPowietrza: false,
      koledzy: koledzy.slice(0, w.koledzy.length).map((l, i) => osoba(l, w.koledzy[i]!)),
      obroncy: obroncy.slice(0, w.obroncy.length).map((l, i) => osoba(l, w.obroncy[i]!, 1.2)),
      // Bramkarz rzadko stoi idealnie. Kto to zauważy, ma łatwiej.
      bramkarz: bramkarz && { ...bramkarz, u: POL - losZakres(r, 0.8, 2.2), v: z.v * 0.1 + losZakres(r, -0.9, 0.9) },
    }),
  };
}
export type Ludz = Pick<OsobaAkcji, 'id' | 'c'>;

/* ---------- Strzał ---------- */

export interface OcenaStrzalu {
  /** Szansa gola, celnego strzału bez gola i zablokowania. Reszta to pudło. */
  gol: number; obrona: number; blok: number;
  /** Punkt celowania na linii bramkowej (metry od środka i od ziemi) i jego rozrzut. */
  cel: Pkt; rozrzut: number;
}

/** Miejsce na linii bramkowej, w które mierzy strzelec. */
export const celStrzalu = (o: { u: number; v: number }, kat: number): number => o.v + Math.tan(ogranicz(kat, -1.45, 1.45)) * (POL - o.u);
export const katDo = (o: { u: number; v: number }, u: number, v: number): number => Math.atan2(v - o.v, u - o.u);
export const katStrzalu = (o: { u: number; v: number }, z: number): number => katDo(o, POL, z);

const WEZLY = Array.from({ length: 21 }, (_, i) => (i - 10) / 4);
const WAGI = (() => { const w = WEZLY.map((x) => Math.exp((-x * x) / 2)); const s = w.reduce((a, b) => a + b); return w.map((x) => x / s); })();

export function ocenStrzal(uk: Uklad, r: Pick<RuchAkcji, 'kat' | 'moc' | 'uderzenie'>): OcenaStrzalu {
  const S = A.strzal;
  const { kto, bramkarz } = uk;
  const u = S.uderzenie[r.uderzenie ?? 'plasko'];
  const z = celStrzalu(kto, r.kat);
  const [zPilki, doBramki] = [kto.v, Math.max(0.5, POL - kto.u)];
  const dyst = Math.hypot(doBramki, z - zPilki);
  const moc = ogranicz(r.moc, 0.05, 1) * (uk.zPowietrza ? S.glowa.moc : 1);
  const cecha = r.uderzenie === 'rotacja' ? (kto.c.strzal + kto.c.technika) / 2 : kto.c.strzal;
  const nacisk = Math.max(0, ...uk.obroncy.map((o) => 1 - odl(pkt(o), pkt(kto)) / S.naciskZ));
  const rozrzut = dyst * S.rozrzut * ogranicz(1 - S.cecha * cecha, 0.55, 1.6) * (0.65 + S.moc * moc * moc) * u.rozrzut * (1 + S.nacisk * nacisk) * (uk.zPowietrza ? S.glowa.rozrzut : 1);
  // Obrońcy na torze lotu. Podkręcona piłka wychodzi na zewnątrz i wraca.
  const luk = r.uderzenie === 'rotacja' ? S.luk * (Math.sign(z) || 1) : 0;
  let wolna = 1;
  for (const o of uk.obroncy) {
    const t = (o.u - kto.u) / doBramki;
    if (t <= 0.02 || t >= 1) continue;
    const tor = zPilki + (z - zPilki) * t + luk * Math.sin(Math.PI * t);
    wolna *= 1 - S.blok * u.blok * (uk.zPowietrza ? S.glowa.blok : 1) * Math.exp(-(((o.v - tor) / S.blokSzer) ** 2));
  }
  const v = S.predkosc[0] + S.predkosc[1] * moc;
  let zasieg = -1;
  let zb = 0;
  if (bramkarz) {
    const przed = ogranicz(POL - bramkarz.u, 0, doBramki - 1);
    const doNiego = 1 - przed / doBramki;
    const B = S.bramkarz;
    const reka = (B.zasieg + B.naSekunde * Math.max(0, (dyst * doNiego) / v - B.reakcja)) * u.zasieg * ogranicz(1 + B.cecha * bramkarz.c.bramkarstwo, 0.6, 1.5);
    // Kto wyszedł, zasłania więcej bramki, ale można go przelobować.
    zasieg = (reka / Math.max(0.15, doNiego)) * (r.uderzenie === 'gora' ? Math.max(0.35, 1 - Math.max(0, przed - S.lob.od) * S.lob.ile) : 1);
    zb = zPilki + (bramkarz.v - zPilki) / Math.max(0.15, doNiego);
  }
  const wWysokosci = phi((BOISKO.wysokoscBramki - u.y) / Math.max(0.05, rozrzut * S.wPionie));
  let gol = 0;
  let celny = 0;
  WEZLY.forEach((x, i) => {
    const gdzie = z + x * rozrzut;
    const w = WAGI[i]! * wWysokosci * sigmoid((SLUPEK - Math.abs(gdzie)) / 0.12);
    celny += w;
    gol += w * (zasieg < 0 ? 1 : sigmoid((Math.abs(gdzie - zb) - zasieg) / S.bramkarz.miekko));
  });
  return { gol: gol * wolna, obrona: (celny - gol) * wolna, blok: 1 - wolna, cel: [z, u.y], rozrzut };
}

const PROBY: readonly { z: number; moc: number; uderzenie: Uderzenie }[] = [-2.5, 2.5].flatMap((z) => [{ z, moc: 0.65, uderzenie: 'plasko' as const }, { z, moc: 0.6, uderzenie: 'gora' as const }]);
/** Strzał, na który zawodnik zdecyduje się sam: rozsądny róg bez kombinowania. */
export function samStrzela(uk: Uklad): { ruch: RuchAkcji; ocena: OcenaStrzalu } {
  let naj: { ruch: RuchAkcji; ocena: OcenaStrzalu } | null = null;
  for (const x of PROBY) {
    const ruch: RuchAkcji = { typ: 'strzal', kat: katStrzalu(uk.kto, x.z), moc: x.moc, uderzenie: x.uderzenie };
    const ocena = ocenStrzal(uk, ruch);
    if (!naj || ocena.gol > naj.ocena.gol) naj = { ruch, ocena };
  }
  return naj!;
}

/* ---------- Podanie i drybling ---------- */

export const celPodania = (o: { u: number; v: number }, r: RuchAkcji): Pkt => {
  const d = ogranicz(r.moc, 0.05, 1) * A.podanie.zasieg;
  return [ogranicz(o.u + Math.cos(r.kat) * d, -10, POL - 1.5), ogranicz(o.v + Math.sin(r.kat) * d, -BOK + 1, BOK - 1)];
};
/** Do kogo trafi piłka zagrana w ten punkt. */
export const adresat = (uk: Uklad, cel: Pkt): number => uk.koledzy.reduce((a, k, i) => (a < 0 || odl(pkt(k), cel) < odl(pkt(uk.koledzy[a]!), cel) ? i : a), -1);
/** Zagranie prosto do kolegi, trochę przed niego. */
export function podanieDo(uk: Uklad, nr: number, typ: 'podanie' | 'dosrodkowanie' = 'podanie'): RuchAkcji {
  const k = uk.koledzy[nr]!;
  const [u, v] = [Math.min(POL - 4, k.u + A.podanie.przed), k.v];
  return { typ, kat: katDo(uk.kto, u, v), moc: ogranicz(Math.hypot(u - uk.kto.u, v - uk.kto.v) / A.podanie.zasieg, 0.05, 1) };
}

export function szansaPodania(uk: Uklad, r: RuchAkcji): { p: number; do: number; cel: Pkt } {
  const P = A.podanie;
  const gora = r.typ === 'dosrodkowanie';
  const cel = celPodania(uk.kto, r);
  const nr = adresat(uk, cel);
  if (nr < 0) return { p: 0, do: -1, cel };
  const k = uk.koledzy[nr]!;
  const d = odl(pkt(uk.kto), cel);
  const brak = Math.max(0, odl([k.u + P.przed, k.v], cel) - 0.5);
  let p = (gora ? P.dosrodkowanie.celne : P.celne) - P.dystans * Math.max(0, d - 10) + P.cecha * uk.kto.c.podania;
  p *= Math.exp(-((brak / (gora ? P.dosrodkowanie.dojscie : P.dojscie)) ** 2));
  for (const o of uk.obroncy) {
    const [bok, t] = odOdcinka(pkt(o), pkt(uk.kto), cel);
    if (t > 0.04 && t < 1 && (!gora || t > 0.85)) p *= 1 - P.przechwyt * (gora ? P.dosrodkowanie.ladowanie : 1) * Math.exp(-((bok / (P.szerokosc * (0.7 + 0.8 * t))) ** 2));
    // Kto jest bliżej miejsca spadania, ten pierwszy przy piłce.
    p *= 0.45 + 0.55 * sigmoid((odl(pkt(o), cel) - brak) / P.krycie);
  }
  if (uk.bramkarz && odl(pkt(uk.bramkarz), cel) < 4.5) p *= 0.45;
  return { p: ogranicz(p, 0.02, 0.97), do: nr, cel };
}

export const celDryblingu = (o: { u: number; v: number }, r: RuchAkcji): Pkt => {
  const d = A.drybling.droga[0] + A.drybling.droga[1] * ogranicz(r.moc, 0, 1);
  return [ogranicz(o.u + Math.cos(r.kat) * d, 5, POL - 3), ogranicz(o.v + Math.sin(r.kat) * d, -BOK + 1, BOK - 1)];
};
export function szansaDryblingu(uk: Uklad, r: RuchAkcji): { p: number; cel: Pkt; rywal: number } {
  const D = A.drybling;
  const cel = celDryblingu(uk.kto, r);
  let p = D.celne;
  let rywal = -1;
  let naj = 0;
  uk.obroncy.forEach((o, i) => {
    const [bok, t] = odOdcinka(pkt(o), pkt(uk.kto), cel);
    if (t < -0.1) return;
    const roznica = (uk.kto.c.szybkosc + uk.kto.c.technika - o.c.obrona - o.c.szybkosc) / 2;
    const groza = ogranicz(D.starcie * (1 - D.cecha * roznica), 0.2, 0.95) * Math.exp(-((bok / D.szerokosc) ** 2));
    p *= 1 - groza;
    if (groza > naj || rywal < 0) { naj = groza; rywal = i; }
  });
  if (uk.bramkarz && odl(pkt(uk.bramkarz), cel) < 2.5) p *= 0.5;
  return { p: ogranicz(p, 0.03, 0.97), cel, rywal };
}

/** Po każdym zagraniu obrona doskakuje do piłki, a bramkarz poprawia ustawienie. */
function poZagraniu(uk: Uklad, kto: OsobaAkcji, koledzy: OsobaAkcji[], zPowietrza: boolean, miniety?: number): Uklad {
  const R = A.reakcja;
  const ile = miniety === undefined ? R.podanie : R.drybling;
  // Obrońcy wracają między piłkę a bramkę, a nie do samej piłki.
  const doBramki = Math.max(1, odl(pkt(kto), [POL, 0]));
  const pilka: Pkt = [kto.u + ((POL - kto.u) / doBramki) * R.zaslona, kto.v - (kto.v / doBramki) * R.zaslona];
  return bezSpalonego({
    kto, koledzy, zPowietrza, bieg: [0.8, -Math.sign(kto.v) * 0.3],
    obroncy: uk.obroncy.map((o, i) => wStrone(o, pilka, Math.min(i === miniety ? R.miniety : ile, Math.max(0, odl(pkt(o), pilka) - 0.4 - i * 0.9)))),
    bramkarz: uk.bramkarz && { ...uk.bramkarz, u: Math.max(POL - 5, uk.bramkarz.u - R.wyjscie), v: uk.bramkarz.v + (kto.v * 0.12 - uk.bramkarz.v) * R.bramkarz },
  });
}

/* ---------- Rozstrzyganie ---------- */

export type WynikRuchu =
  | { stan: 'dalej'; uklad: Uklad; podal: number | null }
  | { stan: 'strzal'; uklad: Uklad; p: number; ocena: OcenaStrzalu; ruch: RuchAkcji }
  | { stan: 'strata'; uklad: Uklad; zabral: number; cel: Pkt }
  | { stan: 'faul'; uklad: Uklad; winny: number; karny: boolean; cel: Pkt };

export const szansaGola = (a: Akcja, wzor: number, w: number): number =>
  ogranicz(sigmoid(logit(a.p) + A.waga[a.strona] * (logit(ogranicz(w, 0.004, 0.95)) - logit(ogranicz(wzor, 0.004, 0.95))) + A.przesuniecie[a.strona]), ...A.granice);

/** Czy to zagranie wolno teraz wykonać. Po dośrodkowaniu i w ostatnim ruchu zostaje sam strzał. */
export function wolno(a: Akcja, uk: Uklad, nr: number, typ: TypRuchu): boolean {
  if (a.strona === 'obrona') return nr === 0 && RUCHY_OBRONY.includes(typ) && (typ === 'bramkarz' ? uk.bramkarz !== null : uk.obroncy.length > 0);
  if (typ === 'strzal') return true;
  if (!RUCHY_ATAKU.includes(typ) || uk.zPowietrza || nr >= A.ruchow - 1) return false;
  return typ === 'drybling' || (uk.koledzy.length > 0 && (typ === 'podanie' || (Math.abs(uk.kto.v) > 9 && uk.kto.u > 28)));
}
const poprawny = (r: RuchAkcji): boolean => Number.isFinite(r.kat) && Number.isFinite(r.moc) && (r.uderzenie === undefined || UDERZENIA.includes(r.uderzenie));

const oddaj = (a: Akcja, uk: Uklad, ruch: RuchAkcji, ocena = ocenStrzal(uk, ruch)): WynikRuchu => ({ stan: 'strzal', uklad: uk, p: szansaGola(a, samStrzela(a.uklad).ocena.gol, ocena.gol), ocena, ruch });

/** Układ po udanym podaniu, dośrodkowaniu albo dryblingu. */
export function poUdanym(uk: Uklad, r: RuchAkcji): Uklad {
  if (r.typ === 'drybling') {
    const { cel, rywal } = szansaDryblingu(uk, r);
    return poZagraniu(uk, { ...uk.kto, u: cel[0], v: cel[1] }, uk.koledzy.map((k) => ({ ...k, u: Math.min(k.u + 1.5, 46) })), false, rywal);
  }
  const { do: nr, cel } = szansaPodania(uk, r);
  return poZagraniu(uk, { ...uk.koledzy[nr]!, u: cel[0], v: cel[1] }, uk.koledzy.map((k, i) => (i === nr ? uk.kto : k)), r.typ === 'dosrodkowanie');
}

/** Jedno zagranie w ataku. Wynik zależy tylko od układu, wyboru i ziarna akcji. */
function ruchAtaku(a: Akcja, uk: Uklad, r: RuchAkcji, rng: Rng): WynikRuchu {
  if (r.typ === 'strzal') return oddaj(a, uk, r);
  if (r.typ === 'drybling') {
    const { p, cel, rywal } = szansaDryblingu(uk, r);
    if (los(rng) >= p) return { stan: 'strata', uklad: uk, zabral: uk.obroncy[rywal]?.id ?? uk.bramkarz?.id ?? -1, cel };
    return { stan: 'dalej', podal: null, uklad: poUdanym(uk, r) };
  }
  const { p, cel } = szansaPodania(uk, r);
  const blisko = uk.obroncy.reduce((n, o, i) => (n < 0 || odOdcinka(pkt(o), pkt(uk.kto), cel)[0] < odOdcinka(pkt(uk.obroncy[n]!), pkt(uk.kto), cel)[0] ? i : n), -1);
  if (los(rng) >= p) return { stan: 'strata', uklad: uk, zabral: uk.obroncy[blisko]?.id ?? uk.bramkarz?.id ?? -1, cel };
  return { stan: 'dalej', podal: uk.kto.id, uklad: poUdanym(uk, r) };
}

/** Dokąd dobiegnie nasz obrońca albo bramkarz. Kąt liczymy od linii prowadzącej na wprost przed nim, czyli od naszej bramki. */
export const celObrony = (o: { u: number; v: number }, r: RuchAkcji): Pkt => {
  const moc = ogranicz(r.moc, 0, 1);
  const d = r.typ === 'wslizg' ? A.wslizg.droga[0] + A.wslizg.droga[1] * moc : (r.typ === 'krycie' ? A.krycie.droga : A.bramkarz.droga) * moc;
  return [ogranicz(o.u - Math.cos(r.kat) * d, 10, POL - 0.3), ogranicz(o.v - Math.sin(r.kat) * d, -BOK + 1, BOK - 1)];
};
/** Kto wykonuje wybór w obronie: najbliższy obrońca albo bramkarz. */
export function broni(uk: Uklad, typ: TypRuchu): OsobaAkcji | null {
  if (typ === 'bramkarz') return uk.bramkarz;
  return uk.obroncy.reduce<OsobaAkcji | null>((a, o) => (!a || odl(pkt(o), pkt(uk.kto)) < odl(pkt(a), pkt(uk.kto)) ? o : a), null);
}
/** Gdzie będzie piłka, gdy obrońca przebiegnie tyle metrów. */
export const pilkaPo = (uk: Uklad, droga: number): Pkt => { const t = droga / A.doskok; return [uk.kto.u + uk.bieg[0] * A.bieg * t, uk.kto.v + uk.bieg[1] * A.bieg * t]; };

/** Najlepsze, co rywal może zrobić: uderzyć sam albo podać do lepiej ustawionego. */
function zamiarRywala(uk: Uklad): { wartosc: number; uklad: Uklad; podal: number | null } {
  let naj = { wartosc: samStrzela(uk).ocena.gol, uklad: uk, podal: null as number | null };
  uk.koledzy.forEach((k, i) => {
    const r = podanieDo(uk, i);
    const { p, cel } = szansaPodania(uk, r);
    const po = poZagraniu(uk, { ...k, u: cel[0], v: cel[1] }, uk.koledzy.map((x, j) => (j === i ? uk.kto : x)), false);
    const wartosc = p * samStrzela(po).ocena.gol;
    if (wartosc > naj.wartosc) naj = { wartosc, uklad: po, podal: uk.kto.id };
  });
  return naj;
}

/** Szanse odbioru i faulu oraz to, co zostaje rywalowi, gdy nie stanie się ani jedno, ani drugie. */
export function ocenObrone(a: Akcja, r: RuchAkcji): { odbior: number; faul: number; karny: boolean; gol: number; pilka: Pkt; kto: OsobaAkcji; zamiar: ReturnType<typeof zamiarRywala> } {
  const uk = a.uklad;
  const kto = broni(uk, r.typ)!;
  const cel = celObrony(kto, r);
  const droga = odl(pkt(kto), cel);
  const pilka = pilkaPo(uk, droga);
  const e = odl(cel, pilka);
  const wPolu = pilka[0] > POL - BOISKO.poleKarne && Math.abs(pilka[1]) < 20;
  const przeciw = (uk.kto.c.technika + uk.kto.c.szybkosc) / 2;
  let po: Uklad = uk;
  let odbior = 0;
  let faul = 0;
  if (r.typ === 'wslizg') {
    const W = A.wslizg;
    odbior = ogranicz(W.odbior * (1 + W.cecha * ((kto.c.obrona + kto.c.szybkosc) / 2 - przeciw)), 0.3, 0.95) * Math.exp(-((e / W.szerokosc) ** 2));
    faul = (1 - odbior) * W.faul * Math.exp(-((e / W.faulSzer) ** 2));
    // Obrońca leży i już nie pomoże.
    po = { ...uk, obroncy: uk.obroncy.filter((o) => o.id !== kto.id) };
  } else if (r.typ === 'bramkarz') {
    const B = A.bramkarz;
    if (e < B.zasieg * 1.5) odbior = ogranicz(B.odbior * (1 + B.cecha * (kto.c.bramkarstwo - przeciw)), 0.25, 0.92) * Math.exp(-((e / B.zasieg) ** 2));
    if (e < B.zasieg) faul = (1 - odbior) * B.faul;
    po = { ...uk, bramkarz: { ...uk.bramkarz!, u: cel[0], v: cel[1] } };
  } else po = { ...uk, obroncy: uk.obroncy.map((o) => (o.id === kto.id ? { ...o, u: cel[0], v: cel[1] } : o)) };
  // Rywal nie czeka: przez ten czas podchodzi bliżej.
  const blizej = r.typ === 'bramkarz' ? A.bramkarz.blizej : A.krycie.blizej;
  po = { ...po, kto: { ...uk.kto, u: Math.min(POL - 5, uk.kto.u + uk.bieg[0] * blizej), v: uk.kto.v + uk.bieg[1] * blizej } };
  const zamiar = zamiarRywala(po);
  return { odbior, faul, karny: wPolu, gol: szansaGola(a, zamiarRywala(uk).wartosc, zamiar.wartosc), pilka, kto, zamiar };
}

function ruchObrony(a: Akcja, r: RuchAkcji, rng: Rng): WynikRuchu {
  const o = ocenObrone(a, r);
  const x = los(rng);
  if (x < o.odbior) return { stan: 'strata', uklad: a.uklad, zabral: o.kto.id, cel: o.pilka };
  if (x < o.odbior + o.faul) return { stan: 'faul', uklad: a.uklad, winny: o.kto.id, karny: o.karny, cel: o.pilka };
  const s = samStrzela(o.zamiar.uklad);
  return { stan: 'strzal', uklad: o.zamiar.uklad, p: o.gol, ocena: s.ocena, ruch: s.ruch };
}

export interface PrzebiegAkcji { uklady: Uklad[]; wyniki: WynikRuchu[]; podal: number | null }

/**
 * Rozgrywa zagrania po kolei. Bez końcowego strzału akcja albo czeka na następny wybór, albo (`domknij`) zawodnik strzela sam.
 * Zagranie niedozwolone jest pomijane razem z resztą.
 */
export function rozegrajAkcje(a: Akcja, ruchy: readonly RuchAkcji[], domknij = false): PrzebiegAkcji {
  const w: PrzebiegAkcji = { uklady: [a.uklad], wyniki: [], podal: null };
  let uk = a.uklad;
  for (const [nr, r] of ruchy.slice(0, A.ruchow).entries()) {
    if (!poprawny(r) || !wolno(a, uk, nr, r.typ)) break;
    const rng = nowyRng(skrot(a.seed, 'ruch', nr));
    const x = a.strona === 'atak' ? ruchAtaku(a, uk, r, rng) : ruchObrony(a, r, rng);
    w.wyniki.push(x);
    uk = x.uklad;
    w.uklady.push(uk);
    if (x.stan === 'dalej') { if (x.podal !== null) w.podal = x.podal; } else return w;
  }
  if (domknij) { const s = samStrzela(uk); w.wyniki.push(oddaj(a, uk, s.ruch, s.ocena)); w.uklady.push(uk); }
  return w;
}

export const cechyAkcji = (c: CechyAkcji, forma: number, liga: number): CechyAkcji =>
  Object.fromEntries((['strzal', 'technika', 'podania', 'szybkosc', 'obrona', 'bramkarstwo'] as const).map((k) => [k, c[k] * forma - liga])) as unknown as CechyAkcji;

/** Odwrotność celowania: jaki kąt i moc prowadzą do wskazanego punktu murawy. */
export function ruchDo(uk: Uklad, typ: TypRuchu, u: number, v: number): Pick<RuchAkcji, 'kat' | 'moc'> {
  const nasz = RUCHY_OBRONY.includes(typ);
  const o = nasz ? broni(uk, typ) ?? uk.kto : uk.kto;
  const d = odl(pkt(o), [u, v]);
  const [od, ile] = typ === 'drybling' ? A.drybling.droga : typ === 'wslizg' ? A.wslizg.droga : [0, typ === 'krycie' ? A.krycie.droga : typ === 'bramkarz' ? A.bramkarz.droga : A.podanie.zasieg];
  return { kat: nasz ? Math.atan2(o.v - v, o.u - u) : katDo(o, u, v), moc: ogranicz((d - od) / ile, 0.05, 1) };
}

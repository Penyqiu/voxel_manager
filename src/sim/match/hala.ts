import { HALA as H } from '../../config/okolica.ts';
import { ogranicz } from '../liczby.ts';
import { los, losInt, nowyRng, szansa, wybierzWazony, type Rng } from '../rng/rng.ts';
import { mnoznikStanu } from '../model/zawodnik.ts';
import type { StylHali, Zagranie, Zawodnik } from '../model/typy.ts';

/** Krótki mecz pięciu na pięciu. Nie ma nic wspólnego z silnikiem ligowym: liczy się technika i szybkość. */

export interface GraczHali { id: number; atak: number; obrona: number; bramkarz: number }
/** Pierwszy na liście stoi w bramce, czterej następni zaczynają, reszta wchodzi w locie. */
export interface SkladHali { gracze: GraczHali[]; styl: StylHali }
export interface WynikHali { gole: [number, number]; karne?: [number, number]; strzelcy: number[]; zagrania: Zagranie[] }

export function graczHali(z: Zawodnik): GraczHali {
  const c = z.cechy;
  const m = mnoznikStanu(z);
  return {
    id: z.id, bramkarz: c.bramkarstwo * m,
    atak: (c.technika * 0.4 + c.szybkosc * 0.3 + c.strzal * 0.15 + c.podania * 0.15) * m,
    obrona: (c.szybkosc * 0.4 + c.obrona * 0.3 + c.wytrzymalosc * 0.15 + c.technika * 0.15) * m,
  };
}
/** Przydatność na parkiecie jedną liczbą. */
export const ocenaHali = (z: Zawodnik, wBramce = false): number => { const g = graczHali(z); return wBramce ? g.bramkarz : g.atak * 0.6 + g.obrona * 0.4; };

/** Ile punktów daje styl przeciwko stylowi rywala. */
export const przewagaStylu = (moj: StylHali, rywal: StylHali): number => (H.pokonuje[moj] === rywal ? H.przewaga : H.pokonuje[rywal] === moj ? -H.przewaga : 0);

interface Strona { gracze: GraczHali[]; sily: number[]; styl: number }

export function rozegrajHale(seed: number, a: SkladHali, b: SkladHali, pucharowy = false): WynikHali {
  const r: Rng = nowyRng(seed);
  const strony: [Strona, Strona] = [
    { gracze: [...a.gracze], sily: a.gracze.map(() => 100), styl: przewagaStylu(a.styl, b.styl) },
    { gracze: [...b.gracze], sily: b.gracze.map(() => 100), styl: przewagaStylu(b.styl, a.styl) },
  ];
  const gole: [number, number] = [0, 0];
  const strzelcy: number[] = [];
  const zagrania: Zagranie[] = [];
  const swiezosc = (t: Strona, i: number): number => H.najslabiej + ((1 - H.najslabiej) * t.sily[i]!) / 100;
  const pole = (t: Strona, co: 'atak' | 'obrona'): number => { let x = 0; for (let i = 1; i < 5; i++) x += (t.gracze[i]?.[co] ?? 20) * swiezosc(t, i); return x / 4; };
  let d = losInt(r, 0, 1) as 0 | 1;
  let kto = 4;
  let podan = 0;
  let s = 0;
  const start = (kogo: 0 | 1): void => { d = kogo; kto = 4; podan = 0; };
  const kolega = (bez: number): number => { const x = losInt(r, 1, 3); return x >= bez ? x + 1 : x; };
  zagrania.push({ typ: 'poczatek', s, d, kto });
  for (let polowa = 0; polowa < 2; polowa++) {
    if (polowa) { start((1 - zagrania[0]!.d) as 0 | 1); zagrania.push({ typ: 'przerwa', s: H.polowa, d, kto }); for (const t of strony) t.sily = t.sily.map((x) => Math.min(100, x + 15)); }
    s = polowa * H.polowa;
    while ((s += losInt(r, ...H.zagranie)) < (polowa + 1) * H.polowa) {
      const [my, oni] = [strony[d], strony[1 - d]!];
      zmeczenie(strony, zagrania, s);
      const g = my.gracze[kto]!;
      const roznica = g.atak * swiezosc(my, kto) * 0.5 + pole(my, 'atak') * 0.5 - pole(oni, 'obrona') + my.styl;
      if (podan > 0 && szansa(r, H.strzal + podan * 0.05)) {
        const br = oni.gracze[0]!.bramkarz;
        const p = ogranicz(H.gol + roznica * H.golZaPunkt + (g.atak - br) * H.bramkarz, 0.05, 0.6);
        if (szansa(r, p)) {
          gole[d]++;
          strzelcy.push(g.id);
          zagrania.push({ typ: 'gol', s, d, kto, z: g.id });
          start((1 - d) as 0 | 1);
        } else if (szansa(r, H.lapie)) {
          zagrania.push({ typ: 'obrona', s, d, kto, z: g.id });
          start((1 - d) as 0 | 1);
          kto = losInt(r, 1, 3);
        } else {
          // Odbicie od bandy: piłka wraca do gry i ktoś ją zgarnia.
          const nasza = szansa(r, H.zBandy);
          const dalej = losInt(r, 1, 4);
          zagrania.push({ typ: 'banda', s, d, kto, do: dalej, z: g.id, udany: nasza });
          if (!nasza) { d = (1 - d) as 0 | 1; podan = 0; }
          kto = dalej;
        }
        continue;
      }
      const komu = kolega(kto);
      if (szansa(r, ogranicz(H.podanie + roznica * H.podanieZaPunkt, 0.4, 0.95))) {
        zagrania.push({ typ: 'podanie', s, d, kto, do: komu });
        kto = komu;
        podan++;
      } else {
        zagrania.push({ typ: 'strata', s, d, kto, do: komu });
        d = (1 - d) as 0 | 1;
        kto = komu;
        podan = 0;
      }
    }
  }
  const w: WynikHali = { gole, strzelcy, zagrania };
  if (pucharowy && gole[0] === gole[1]) w.karne = karne(r, strony, zagrania);
  zagrania.push({ typ: 'koniec', s: H.polowa * 2, d, kto });
  return w;
}

/** Zmiany w locie: najbardziej zmęczony schodzi, gdy na ławce czeka ktoś wypoczęty. */
function zmeczenie(strony: [Strona, Strona], zagrania: Zagranie[], s: number): void {
  strony.forEach((t, d) => {
    t.sily = t.sily.map((x, i) => (i === 0 ? x : i < 5 ? Math.max(0, x - H.ubytek) : Math.min(100, x + H.odpoczynek)));
    const schodzi = [1, 2, 3, 4].filter((i) => t.gracze[i]).reduce((a, i) => (t.sily[i]! < t.sily[a]! ? i : a), 1);
    const wchodzi = t.sily.findIndex((x, i) => i >= 5 && x >= H.swiezy);
    if (t.sily[schodzi]! > H.zmiana || wchodzi < 0) return;
    [t.gracze[schodzi], t.gracze[wchodzi]] = [t.gracze[wchodzi]!, t.gracze[schodzi]!];
    [t.sily[schodzi], t.sily[wchodzi]] = [t.sily[wchodzi]!, t.sily[schodzi]!];
    zagrania.push({ typ: 'zmiana', s, d: d as 0 | 1, kto: schodzi, z: t.gracze[schodzi]!.id });
  });
}

/** Po trzy karne, a potem do pierwszej różnicy. */
function karne(r: Rng, strony: [Strona, Strona], zagrania: Zagranie[]): [number, number] {
  const w: [number, number] = [0, 0];
  for (let i = 0; i < 3 || w[0] === w[1]; i++) {
    for (const d of [0, 1] as const) {
      const g = strony[d].gracze[1 + (i % 4)]!;
      const udany = szansa(r, ogranicz(H.karne + (g.atak - strony[1 - d]!.gracze[0]!.bramkarz) * H.bramkarz, 0.3, 0.85));
      if (udany) w[d]++;
      zagrania.push({ typ: 'karny', s: H.polowa * 2, d, kto: 1 + (i % 4), z: g.id, udany });
    }
    if (i > 40) { w[los(r) < 0.5 ? 0 : 1]++; break; }
  }
  return w;
}

/** Najlepsza piątka z podanych: bramkarz i czterej najlepsi na parkiet. Gdy brakuje ludzi z pola, dobiera kolejnych bramkarzy. */
export function najlepszaPiatka(ludzie: readonly Zawodnik[]): number[] {
  const br = ludzie.reduce((a, z) => (ocenaHali(z, true) > ocenaHali(a, true) ? z : a));
  return [br.id, ...ludzie.filter((z) => z !== br).sort((a, b) => +(a.pozycja === 'BR') - +(b.pozycja === 'BR') || ocenaHali(b) - ocenaHali(a)).slice(0, 4).map((z) => z.id)];
}

export function skladHali(ludzie: readonly Zawodnik[], piatka: readonly number[], styl: StylHali): SkladHali {
  const lawka = ludzie.filter((z) => !piatka.includes(z.id) && z.pozycja !== 'BR').sort((a, b) => ocenaHali(b) - ocenaHali(a)).slice(0, H.lawka);
  return { styl, gracze: [...piatka.map((id) => ludzie.find((z) => z.id === id)!), ...lawka].map(graczHali) };
}

/** Losuje styl rywala z równymi szansami. */
export const losowyStyl = (r: Rng): StylHali => wybierzWazony(r, ['klepka', 'kontra', 'pressing'] as const, () => 1)!;

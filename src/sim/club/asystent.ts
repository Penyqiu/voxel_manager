import { MIEJSCA } from '../../config/mecz.ts';
import { ASYSTENT as A, DYSPOZYCJA } from '../../config/zycie.ts';
import { DOBRE_RADY, OPIS_WADY } from '../../content/zycie.ts';
import { przydatnosc } from '../ai/sklad.ts';
import { minuta, silaNaMiejscu } from '../match/silnik.ts';
import { ogranicz } from '../liczby.ts';
import { dostepny } from '../model/zawodnik.ts';
import { WADY_ASYSTENTA, type Cechy, type Mecz, type PracaAsystenta, type RadaAsystenta, type StanGry, type StanMeczu, type WadaAsystenta, type Zawodnik } from '../model/typy.ts';
import { skrot } from '../rng/rng.ts';
import { meczGracza } from '../season/tydzien.ts';
import { mojaKadra, mojKlub } from '../stan.ts';

export const nowyAsystent = (): PracaAsystenta => ({ mecze: 0, razem: 0, trafne: 0, posluchane: [], dziennik: [] });

/** Kto dziś jest w gazie (1), a kto nie w sosie (-1). Zależy od meczu, więc nikt nie ma tego na stałe. */
export function dyspozycja(s: StanGry, id: number, m: Pick<Mecz, 'id'>): -1 | 0 | 1 {
  const x = (skrot(s.seed, 'dyspozycja', s.sezon.rok, m.id, id) % 1000) / 1000;
  return x < DYSPOZYCJA.udzial ? -1 : x >= 1 - DYSPOZYCJA.udzial ? 1 : 0;
}
/** Zawodnik taki, jaki będzie w tym meczu: dyspozycja dnia podnosi albo obniża wszystkie cechy. */
export function wFormieDnia(s: StanGry, z: Zawodnik, m: Pick<Mecz, 'id'>): Zawodnik {
  const d = dyspozycja(s, z.id, m) * DYSPOZYCJA.cechy;
  return d ? { ...z, cechy: Object.fromEntries(Object.entries(z.cechy).map(([c, x]) => [c, ogranicz(x + d, 1, 99)])) as unknown as Cechy } : z;
}

export const imieAsystenta = (s: StanGry): string | null => s.sztab.find((x) => x.rola === 'asystent')?.nazwa ?? null;
export const wadaAsystenta = (s: StanGry): WadaAsystenta => WADY_ASYSTENTA[skrot(s.seed, 'wada', imieAsystenta(s) ?? '') % WADY_ASYSTENTA.length]!;
export const znamyWade = (s: StanGry): boolean => s.asystent.mecze >= A.poznany;
/** Znajomi asystenta. Wynika z nazwisk, więc są nimi zawsze ci sami ludzie. */
const kolega = (s: StanGry, id: number): boolean => skrot(s.seed, 'kolega', imieAsystenta(s) ?? '', id) % 5 === 0;

function sympatia(s: StanGry, wada: WadaAsystenta, z: Pick<Zawodnik, 'id' | 'wiek'>): number {
  const x = A.wady[wada];
  if (wada === 'koledzy') return kolega(s, z.id) ? x : 0;
  if (wada === 'weterani') return z.wiek >= 30 ? x : z.wiek <= 21 ? -x / 2 : 0;
  if (wada === 'mlodziez') return z.wiek <= 21 ? x : 0;
  const ostatnia = s.zawodnicy[z.id]?.oceny.at(-1);
  return wada === 'pamiec' && ostatnia !== undefined ? Math.max(-x, Math.min(x, (ostatnia - 6.3) * x * 0.8)) : 0;
}

const swiezy = (z: Zawodnik): Zawodnik => ({ ...z, kondycja: 95 });

function rada(s: StanGry, m: Mecz, miejsce: number, schodzi: Zawodnik, wchodzi: Zawodnik): RadaAsystenta {
  const wada = wadaAsystenta(s);
  const lubi = sympatia(s, wada, wchodzi) - sympatia(s, wada, schodzi) >= A.prog || (wada === 'twardziel' && wchodzi.kondycja < schodzi.kondycja - 12);
  const slowa = lubi ? OPIS_WADY[wada].mowi : dyspozycja(s, schodzi.id, m) < 0 ? DOBRE_RADY.dol : dyspozycja(s, wchodzi.id, m) > 0 ? DOBRE_RADY.gaz : schodzi.kondycja < wchodzi.kondycja - 12 ? DOBRE_RADY.zmeczenie : DOBRE_RADY.lepszy;
  return { miejsce, schodzi: schodzi.id, wchodzi: wchodzi.id, slowa: slowa.replace('{s}', schodzi.nazwisko) };
}

/** Co asystent poprawiłby w składzie na najbliższy mecz. Widzi dyspozycję dnia, ale patrzy przez swoją słabość. */
export function radyAsystenta(s: StanGry): RadaAsystenta[] {
  const m = imieAsystenta(s) && meczGracza(s);
  if (!m || m.europa) return [];
  const { sklad, formacja } = mojKlub(s).taktyka;
  const wada = wadaAsystenta(s);
  const ocena = (z: Zawodnik, p: Zawodnik['pozycja']): number => {
    const widzi = skrot(s.seed, 'oko', s.sezon.rok, m.id, z.id) % 100 < A.oko * 100;
    const dzis = widzi ? wFormieDnia(s, z, m) : z;
    return przydatnosc(wada === 'twardziel' ? swiezy(dzis) : dzis, p) + sympatia(s, wada, z);
  };
  const byli = new Set(s.asystent.posluchane.flatMap((x) => [x.schodzi, x.wchodzi]));
  const wolni = mojaKadra(s).filter((z) => dostepny(z) && !sklad.includes(z.id) && !byli.has(z.id));
  const pary = sklad.flatMap((id, miejsce) => {
    const stary = s.zawodnicy[id];
    if (!stary || byli.has(id)) return [];
    const p = MIEJSCA[formacja][miejsce]!;
    const teraz = ocena(stary, p);
    return wolni.filter((z) => (p === 'BR') === (z.pozycja === 'BR')).map((nowy) => ({ miejsce, stary, nowy, zysk: ocena(nowy, p) - teraz }));
  }).filter((x) => x.zysk > A.prog).sort((a, b) => b.zysk - a.zysk || a.nowy.id - b.nowy.id);
  const w: RadaAsystenta[] = [];
  for (const x of pary) {
    if (w.length + s.asystent.posluchane.length >= A.rad) break;
    if (!w.some((y) => y.miejsce === x.miejsce || y.wchodzi === x.nowy.id)) w.push(rada(s, m, x.miejsce, x.stary, x.nowy));
  }
  return w;
}

/** Zamienia dwóch zawodników w składzie. Jeśli nowy siedział na ławce, stary siada na jego miejscu. */
export function posluchaj(s: StanGry, nr: number): string | null {
  const r = radyAsystenta(s)[nr];
  if (!r) return 'Asystent nie ma już nic do powiedzenia.';
  const t = mojKlub(s).taktyka;
  mojKlub(s).taktyka = { ...t, sklad: t.sklad.map((id, i) => (i === r.miejsce ? r.wchodzi : id)), lawka: t.lawka.map((id) => (id === r.wchodzi ? r.schodzi : id)) };
  s.asystent.posluchane.push(r);
  return null;
}

/** Czy zmiana naprawdę wzmacniała skład na ten mecz. */
export function czySluszna(s: StanGry, m: Mecz, r: RadaAsystenta): boolean {
  const p = MIEJSCA[mojKlub(s).taktyka.formacja][r.miejsce]!;
  const ile = (id: number): number => { const z = s.zawodnicy[id]; return z ? przydatnosc(wFormieDnia(s, z, m), p) : 0; };
  return ile(r.wchodzi) > ile(r.schodzi);
}

/** Tuż przed meczem: rady trafiają do dziennika, a po meczu widać w nim, kto miał rację. */
export function rozliczRady(s: StanGry, m: Mecz): void {
  if (!imieAsystenta(s)) return;
  const a = s.asystent;
  const wpis = (r: RadaAsystenta, posluchana: boolean) => {
    const trafna = czySluszna(s, m, r);
    a.razem++;
    if (trafna) a.trafne++;
    return { wchodzi: s.zawodnicy[r.wchodzi]?.nazwisko ?? 'ktoś', schodzi: s.zawodnicy[r.schodzi]?.nazwisko ?? 'ktoś', trafna, posluchana };
  };
  a.dziennik = [...a.posluchane.map((r) => wpis(r, true)), ...radyAsystenta(s).map((r) => wpis(r, false)), ...a.dziennik].slice(0, A.dziennik);
  a.posluchane = [];
  a.mecze++;
}

/** Zmiana, którą asystent szepcze w trakcie meczu. */
export function radaZmiany(s: StanGry, st: StanMeczu, strona: 0 | 1): RadaAsystenta | null {
  const d = st.druzyny[strona];
  if (!imieAsystenta(s) || st.koniec || st.seria || d.zmiany <= 0 || minuta(st.sekunda) < A.zmiana.od) return null;
  const wada = wadaAsystenta(s);
  const prog = wada === 'twardziel' ? A.zmiana.twardziel : A.zmiana.kondycja;
  let naj: (RadaAsystenta & { zysk: number }) | null = null;
  d.boisko.forEach((i, miejsce) => {
    const stary = d.zawodnicy[i];
    if (!miejsce || !stary || stary.kondycja > prog) return;
    const p = MIEJSCA[d.taktyka.formacja][miejsce]!;
    for (const j of d.lawka) {
      const nowy = d.zawodnicy[j]!;
      if (nowy.pozycja === 'BR') continue;
      const lubi = sympatia(s, wada, nowy);
      const zysk = silaNaMiejscu(nowy, p) + lubi - silaNaMiejscu(stary, p) - sympatia(s, wada, stary);
      if (zysk > (naj?.zysk ?? 0)) naj = { miejsce, schodzi: stary.id, wchodzi: nowy.id, zysk, slowa: (lubi >= A.prog ? OPIS_WADY[wada].mowi : DOBRE_RADY.zmeczenie).replace('{s}', s.zawodnicy[stary.id]!.nazwisko) };
    }
  });
  return naj;
}

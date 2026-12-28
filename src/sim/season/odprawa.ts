import { NAUKA } from '../../config/warsztat.ts';
import { MIEJSCA } from '../../config/mecz.ts';
import { wybierzSklad } from '../ai/sklad.ts';
import { kandydaci, proponowaneZadania } from '../match/zadania.ts';
import { silaZawodnika } from '../model/zawodnik.ts';
import { TYPY_ODPRAW, type Klub, type Pozycja, type StanGry, type Taktyka, type TypOdprawy, type TypTrenera, type TypZadania } from '../model/typy.ts';
import { kadra, klub } from '../stan.ts';
import { kluczUstawienia, trenerRywala, znamyTrenera } from './trenerzy.ts';

/* ---------- Rywale, którzy się uczą ---------- */

export function zapamietajMecz(s: StanGry, t: Taktyka): void {
  s.pamiecRywali = [...s.pamiecRywali, { ustawienie: kluczUstawienia(t), ...(t.zadania && Object.keys(t.zadania).length && { zadania: { ...t.zadania } }) }].slice(-NAUKA.pamiec);
}

/** Nasz zawodnik, którego rywale już rozpracowali: ma to samo ważne zadanie w kilku ostatnich meczach. */
export function rozpracowany(s: StanGry): { id: number; zadanie: TypZadania } | null {
  for (const zadanie of NAUKA.gwiazdy) {
    const id = s.pamiecRywali.at(-1)?.zadania?.[zadanie];
    if (id && s.pamiecRywali.filter((x) => x.zadania?.[zadanie] === id).length >= NAUKA.odPowtorzen) return { id, zadanie };
  }
  return null;
}

/** Zadania, które trener rywala rozdaje na mecz z nami. */
export function zadaniaRywala(s: StanGry, k: Klub, typ: TypTrenera): NonNullable<Taktyka['zadania']> {
  const lubi = NAUKA.zadania[typ];
  const zadania = Object.fromEntries(Object.entries(proponowaneZadania(k.taktyka, s.zawodnicy)).filter(([t]) => lubi.includes(t as TypZadania))) as NonNullable<Taktyka['zadania']>;
  if (rozpracowany(s) && !zadania.plaster) {
    const kto = kandydaci(k.taktyka, s.zawodnicy, 'plaster').find((x) => !Object.values(zadania).includes(x.z.id));
    if (kto && kto.d >= NAUKA.plasterOd) zadania.plaster = kto.z.id;
  }
  return zadania;
}

/* ---------- Odprawa ---------- */

const PLAN_NA_LINIE = { BR: 'strzaly', OB: 'skrzydla', PO: 'srodek', NA: 'mur' } as const;

/** Plany od najlepszego. Pierwszy zawsze trafia, następny tylko wygląda rozsądnie. Kontra trafia przeciw drużynom, które pchają się do przodu. */
function plany(s: StanGry, id: number): { linie: TypOdprawy[]; kontra: boolean } {
  const k = klub(s, id);
  const { sklad } = wybierzSklad(kadra(s, k), '4-4-2');
  const suma: Record<Pozycja, number[]> = { BR: [], OB: [], PO: [], NA: [] };
  sklad.forEach((x, i) => { const z = s.zawodnicy[x]; if (z) suma[MIEJSCA['4-4-2'][i]!].push(silaZawodnika(z)); });
  const sr = (t: number[]) => t.reduce((a, b) => a + b, 0) / Math.max(1, t.length);
  const calosc = sr([suma.BR, suma.OB, suma.PO, suma.NA].map(sr));
  const waga = (p: Pozycja) => (p === 'NA' ? sr(suma.NA) - calosc : calosc - sr(suma[p])) * (p === 'BR' ? 0.8 : 1);
  const linie = (['BR', 'OB', 'PO', 'NA'] as const).map((p) => ({ plan: PLAN_NA_LINIE[p], w: waga(p) })).sort((a, b) => b.w - a.w).map((x) => x.plan);
  const { typ } = trenerRywala(s, id);
  return { linie, kontra: typ === 'hazardzista' || (typ !== 'murarz' && k.styl === 'ofensywny') };
}

export const czyTrafiona = (s: StanGry, rywal: number, o: TypOdprawy): boolean => {
  const p = plany(s, rywal);
  return o === 'kontra' ? p.kontra : o === p.linie[0];
};

/** Tropy po rozpoznaniu rywala: jeden z planów na liście jest dobry. Skaut w sztabie wie dokładnie, który. */
export function tropy(s: StanGry, rywal: number): TypOdprawy[] {
  if (!znamyTrenera(s, rywal)) return [];
  const { linie, kontra } = plany(s, rywal);
  const pewne = s.sztab.some((x) => x.rola === 'skaut');
  const t: TypOdprawy[] = [...linie.slice(0, pewne ? 1 : 2), ...(kontra ? (['kontra'] as const) : [])];
  return TYPY_ODPRAW.filter((x) => t.includes(x));
}

export function ustawOdprawe(s: StanGry, o: TypOdprawy | null): string | null {
  if (o !== null && !TYPY_ODPRAW.includes(o)) return 'Nie ma takiego planu.';
  s.odprawa = o;
  return null;
}


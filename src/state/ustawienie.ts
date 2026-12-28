import { MECZ, MIEJSCA } from '../config/mecz.ts';
import type { Formacja, Taktyka } from '../sim/model/typy.ts';

/** Gdzie na boisku stoi miejsce formacji, w procentach. Atak jest u góry. */
export function polozenie(f: Formacja, i: number): { x: number; y: number } {
  const m = MIEJSCA[f];
  const p = m[i]!;
  const linia = m.map((q, j) => (q === p ? j : -1)).filter((j) => j >= 0);
  const nr = linia.indexOf(i);
  return { x: (100 * (nr + 1)) / (linia.length + 1), y: { BR: 90, OB: 69, PO: 43, NA: 16 }[p] };
}

export type Miejsce = { typ: 'sklad' | 'lawka'; nr: number } | { typ: 'rezerwa'; id: number };

/** Zamienia zawartość dwóch miejsc. Zawodnik zawsze trafia dokładnie w jedno miejsce. */
export function zamien(t: Pick<Taktyka, 'sklad' | 'lawka'>, a: Miejsce, b: Miejsce): Pick<Taktyka, 'sklad' | 'lawka'> {
  const sklad = [...t.sklad];
  const lawka: number[] = Array.from({ length: MECZ.lawka }, (_, i) => t.lawka[i] ?? 0);
  const kto = (m: Miejsce): number => (m.typ === 'rezerwa' ? m.id : m.typ === 'sklad' ? sklad[m.nr]! : lawka[m.nr]!);
  const [x, y] = [kto(a), kto(b)];
  const wstaw = (m: Miejsce, id: number): void => { if (m.typ === 'sklad') sklad[m.nr] = id; else if (m.typ === 'lawka') lawka[m.nr] = id; };
  wstaw(a, y);
  wstaw(b, x);
  return { sklad, lawka: lawka.filter((id) => id > 0) };
}

import { LIGI } from '../src/config/ligi.ts';
import { silaKadry } from '../src/sim/model/generator.ts';
import { POZIOMY, type Poziom, type StanGry } from '../src/sim/model/typy.ts';
import { tydzienSwiata } from '../src/sim/season/tydzien.ts';
import { kadra, klubyLigi } from '../src/sim/stan.ts';
import { testowaGra } from './automat.ts';
import { obslugujZadania } from './rownolegle.ts';

export interface ZadanieSwiata { seed: string; sezony: number }
export interface WynikSwiata {
  start: Record<Poziom, number>;
  koniec: Record<Poziom, number>;
  najwiekszeOdchylenie: number;
  beniaminkowie: number;
  utrzymani: number;
  bledy: string[];
  /** Średni wynik finansowy klubu jako część przychodu ligi. */
  wynik: Record<Poziom, number>;
  /** Część klubów kończących tydzień na minusie przed działaniem ratunkowym. */
  ratunki: number;
  gole: Record<Poziom, number>;
  wynajem: Record<Poziom, number>;
  /** Sezony klubów B-klasy: widzowie na mecz, wygrane i wynik finansowy. */
  bklasa: { widzow: number; wygrane: number; wynik: number }[];
}

const srednieSily = (s: StanGry) => Object.fromEntries(POZIOMY.map((p) =>
  [p, klubyLigi(s, p).reduce((a, k) => a + silaKadry(kadra(s, k)), 0) / 10])) as Record<Poziom, number>;

/** Niezmienniki świata, sprawdzane po każdym sezonie. */
export function bledySwiata(s: StanGry): string[] {
  const b: string[] = [];
  if (new Set(s.kluby.map((k) => k.id)).size !== 80) b.push('kluby się powtarzają');
  const wKadrach = new Set<number>();
  for (const p of POZIOMY) {
    if (klubyLigi(s, p).length !== 10) b.push(`${LIGI[p].nazwa}: ${klubyLigi(s, p).length} klubów`);
    const m = s.sezon.mecze.filter((x) => x.poziom === p);
    if (m.length !== 90) b.push(`${LIGI[p].nazwa}: ${m.length} meczów`);
  }
  for (const k of s.kluby) {
    const z = kadra(s, k);
    if (z.some((x) => !x || x.klubId !== k.id)) b.push(`${k.nazwa}: błędna kadra`);
    for (const id of k.kadra) { if (wKadrach.has(id)) b.push(`${k.nazwa}: zawodnik ${id} w dwóch klubach`); wKadrach.add(id); }
    if (k.id === s.klubGracza) continue;
    if (z.length < 16 || z.length > 26) b.push(`${k.nazwa}: kadra ${z.length}`);
    if (z.filter((x) => x.pozycja === 'BR').length < 2) b.push(`${k.nazwa}: za mało bramkarzy`);
    if (k.saldo < 0) b.push(`${k.nazwa}: saldo ${k.saldo}`);
  }
  return b;
}

export function symulujSwiat({ seed, sezony }: ZadanieSwiata): WynikSwiata {
  const s = testowaGra(seed);
  s.klubGracza = 0;
  const zera = () => Object.fromEntries(POZIOMY.map((p) => [p, 0])) as Record<Poziom, number>;
  const w: WynikSwiata = { start: srednieSily(s), koniec: zera(), najwiekszeOdchylenie: 0, beniaminkowie: 0, utrzymani: 0, bledy: [], wynik: zera(), ratunki: 0, gole: zera(), wynajem: zera(), bklasa: [] };
  let nowi = new Set<number>();
  for (let i = 0; i < sezony; i++) {
    for (const k of s.kluby) if (k.stadion < 8 - k.poziom) w.wynajem[k.poziom] += 1 / 10 / sezony;
    const wynikSezonu = new Map<number, number>();
    const obserwuj = (k: { id: number; poziom: Poziom; saldo: number }, x: number) => {
      w.wynik[k.poziom] += x / LIGI[k.poziom].przychod / 10 / sezony;
      wynikSezonu.set(k.id, (wynikSezonu.get(k.id) ?? 0) + x);
      if (k.saldo < 0) w.ratunki++;
    };
    for (let t = 0; t < 25; t++) tydzienSwiata(s, obserwuj);
    // Ostatni tydzień kończy sezon, więc spadkowiczów odczytujemy po historii klubów.
    const przed = new Map(s.kluby.map((k) => [k.id, k.poziom]));
    const mecze = s.sezon.mecze;
    const sezon = new Map(klubyLigi(s, 8).map((k) => [k.id, { widzow: 0, wygrane: 0 }]));
    tydzienSwiata(s, obserwuj);
    for (const m of mecze) if (m.poziom === 8) {
      sezon.get(m.dom)!.widzow += m.widzow / 9;
      if (m.wynik![0] > m.wynik![1]) sezon.get(m.dom)!.wygrane++;
      if (m.wynik![1] > m.wynik![0]) sezon.get(m.gosc)!.wygrane++;
    }
    for (const [id, x] of sezon) w.bklasa.push({ ...x, wynik: wynikSezonu.get(id)! });
    for (const m of mecze) w.gole[m.poziom] += (m.wynik![0] + m.wynik![1]) / 90 / sezony;
    for (const id of nowi) { w.beniaminkowie++; if (s.kluby[id - 1]!.poziom <= przed.get(id)!) w.utrzymani++; }
    nowi = new Set(s.kluby.filter((k) => k.poziom < przed.get(k.id)!).map((k) => k.id));
    w.bledy.push(...bledySwiata(s).map((b) => `sezon ${i + 1}: ${b}`));
    const sily = srednieSily(s);
    for (const p of POZIOMY) w.najwiekszeOdchylenie = Math.max(w.najwiekszeOdchylenie, Math.abs(sily[p] - w.start[p]));
  }
  w.koniec = srednieSily(s);
  return w;
}

obslugujZadania(import.meta.url, symulujSwiat);

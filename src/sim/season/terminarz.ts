import { KOLEJEK } from '../../config/ligi.ts';
import { POZIOMY, type Klub, type Mecz, type Poziom } from '../model/typy.ts';
import { klubyLigi } from '../stan.ts';
import { potasuj, type Rng } from '../rng/rng.ts';

/** Metoda karuzeli: 9 kolejek każdy z każdym, potem rewanże z odwróconym gospodarzem. */
export function terminarzLigi(ids: readonly number[]): { kolejka: number; dom: number; gosc: number }[] {
  const n = ids.length;
  const pol = n - 1;
  const w: { kolejka: number; dom: number; gosc: number }[] = [];
  for (let k = 0; k < pol; k++) {
    for (let i = 0; i < n / 2; i++) {
      const a = i === 0 ? n - 1 : (k + i) % pol;
      const b = i === 0 ? k : (k + pol - i) % pol;
      const uSiebie = i === 0 ? k % 2 === 0 : i % 2 === 1;
      const [dom, gosc] = uSiebie ? [ids[a]!, ids[b]!] : [ids[b]!, ids[a]!];
      w.push({ kolejka: k + 1, dom, gosc }, { kolejka: k + 1 + KOLEJEK / 2, dom: gosc, gosc: dom });
    }
  }
  return w.sort((x, y) => x.kolejka - y.kolejka);
}

export function nowyTerminarz(kluby: Klub[], r: Rng): Mecz[] {
  const mecze: Mecz[] = [];
  for (const poziom of POZIOMY) {
    for (const m of terminarzLigi(potasuj(r, klubyLigi({ kluby }, poziom).map((k) => k.id)))) {
      mecze.push({
        id: mecze.length + 1, poziom, ...m, wynik: null, gole: [], strzaly: [0, 0], kartki: [], kontuzje: [], widzow: 0,
      });
    }
  }
  return mecze;
}

export const meczeKolejki = (mecze: readonly Mecz[], kolejka: number, poziom?: Poziom): Mecz[] =>
  mecze.filter((m) => m.kolejka === kolejka && (poziom === undefined || m.poziom === poziom));
export const meczKlubu = (mecze: readonly Mecz[], kolejka: number, id: number): Mecz | undefined =>
  mecze.find((m) => m.kolejka === kolejka && (m.dom === id || m.gosc === id));

import type { DecyzjaMeczu, StanGry } from '../sim/model/typy.ts';
import { wykonaj } from '../state/akcje.ts';
import type { Wynik, Zlecenie } from './symulacja.worker.ts';

let worker: Worker | null = null;
let licznik = 0;
const oczekujace = new Map<number, (w: Wynik) => void>();

function uruchom(): Worker | null {
  if (worker || typeof Worker === 'undefined') return worker;
  worker = new Worker(new URL('./symulacja.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<Wynik>) => {
    oczekujace.get(data.nr)?.(data);
    oczekujace.delete(data.nr);
  };
  worker.onerror = () => {
    worker = null;
    for (const [nr, f] of oczekujace) f({ nr, blad: 'Symulacja przerwała pracę. Spróbuj jeszcze raz.', stan: null, ms: 0 });
    oczekujace.clear();
  };
  return worker;
}

/** Rozgrywa kolejkę w tle. Bez obsługi workerów liczy na miejscu. */
export function rozegrajWTle(stan: StanGry, decyzje: DecyzjaMeczu[]): Promise<Wynik> {
  const w = uruchom();
  const nr = ++licznik;
  if (!w) {
    const r = wykonaj(stan, { typ: 'rozegrajKolejke', decyzje });
    return Promise.resolve({ nr, blad: r.blad, stan: r.blad ? null : r.stan, ms: 0 });
  }
  return new Promise((ok) => {
    oczekujace.set(nr, ok);
    w.postMessage({ nr, stan, decyzje } satisfies Zlecenie);
  });
}

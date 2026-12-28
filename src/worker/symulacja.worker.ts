import type { DecyzjaMeczu, StanGry } from '../sim/model/typy.ts';
import { zastosujAkcje } from '../state/akcje.ts';

export interface Zlecenie {
  nr: number;
  stan: StanGry;
  decyzje: DecyzjaMeczu[];
}
export interface Wynik {
  nr: number;
  blad: string | null;
  stan: StanGry | null;
  ms: number;
}

self.onmessage = ({ data }: MessageEvent<Zlecenie>) => {
  const start = performance.now();
  let w: Wynik;
  try {
    // Dane przyszły jako kopia, więc można je zmieniać bez obaw o stan w interfejsie.
    const { blad } = zastosujAkcje(data.stan, { typ: 'rozegrajKolejke', decyzje: data.decyzje });
    w = { nr: data.nr, blad, stan: blad ? null : data.stan, ms: performance.now() - start };
  } catch (e) {
    w = { nr: data.nr, blad: `Symulacja nie powiodła się: ${e instanceof Error ? e.message : String(e)}`, stan: null, ms: 0 };
  }
  self.postMessage(w);
};

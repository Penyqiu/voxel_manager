import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

/** Zostawia jeden wątek dla reszty komputera. */
export const WATKOW = Math.max(1, Math.min(8, availableParallelism() - 1));

/**
 * W wątku roboczym: odbiera zadania i odsyła wyniki. Podaj `import.meta.url`, bo moduły z zadaniami
 * importują się nawzajem, a odpowiadać ma tylko ten, który uruchomił wątek.
 */
export function obslugujZadania<Z, W>(modul: string, f: (z: Z) => W): void {
  if (isMainThread || (workerData as { modul?: string } | null)?.modul !== modul) return;
  parentPort!.on('message', ({ i, z }: { i: number; z: Z }) => parentPort!.postMessage({ i, w: f(z) }));
}

/** Rozdziela niezależne zadania między wątki. Wyniki wracają w kolejności zadań. */
export function rownolegle<Z, W>(modul: string | URL, zadania: readonly Z[], naWynik?: (w: W, i: number) => void): Promise<W[]> {
  return new Promise((ok, blad) => {
    const wyniki = Array<W>(zadania.length);
    let nastepne = 0;
    let gotowe = 0;
    if (!zadania.length) return ok(wyniki);
    const watki = Array.from({ length: Math.min(WATKOW, zadania.length) }, () => new Worker(modul, { workerData: { modul: String(modul) } }));
    const koniec = () => { for (const w of watki) void w.terminate(); };
    for (const w of watki) {
      const daj = () => { if (nastepne < zadania.length) { const i = nastepne++; w.postMessage({ i, z: zadania[i] }); } };
      w.on('message', ({ i, w: wynik }: { i: number; w: W }) => {
        wyniki[i] = wynik;
        naWynik?.(wynik, i);
        if (++gotowe === zadania.length) { koniec(); ok(wyniki); } else daj();
      });
      w.on('error', (e) => { koniec(); blad(e); });
      daj();
    }
  });
}

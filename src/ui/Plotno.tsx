import { useEffect, useRef, type RefObject } from 'react';
import { Scena, type KlatkaWidoku, type OpcjeSceny } from '../view3d/scena.ts';

export interface Pomiar { fps: number; najgorsza: number; wywolania: number; trojkaty: number }

interface Rysowana<K> { rozmiar(szer: number, wys: number): void; rysuj(dt: number, k: K | null): void; staty(): { wywolania: number; trojkaty: number }; zwolnij(): void }
interface Wlasciwosci<O, K, S extends Rysowana<K>> {
  opcje: O; klatka: (dt: number, s: S) => K | null; scenaRef?: RefObject<S | null>;
  naBlad: () => void; pomiar?: (p: Pomiar) => void; opis: string;
}

/**
 * Płótno dowolnej sceny 3D. Scena powstaje raz na zamontowanie i zwalnia pamięć przy wyjściu.
 * `klatka` dostaje czas od poprzedniej klatki i zwraca to, co ma być na boisku.
 */
export function PlotnoSceny<O, K, S extends Rysowana<K>>({ tworz, opcje, klatka, scenaRef, naBlad, pomiar, opis }: Wlasciwosci<O, K, S> & { tworz: (c: HTMLCanvasElement, o: O) => S }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const co = useRef({ klatka, naBlad, pomiar, tworz });
  useEffect(() => { co.current = { klatka, naBlad, pomiar, tworz }; });
  const klucz = JSON.stringify(opcje);
  useEffect(() => {
    const c = canvas.current!;
    let s: S;
    try {
      s = co.current.tworz(c, JSON.parse(klucz) as O);
    } catch (e) {
      console.warn('Widok 3D niedostępny:', e instanceof Error ? e.message : e);
      co.current.naBlad();
      return;
    }
    if (scenaRef) scenaRef.current = s;
    const rozmiar = () => s.rozmiar(c.clientWidth, c.clientHeight);
    const ro = new ResizeObserver(rozmiar);
    ro.observe(c);
    rozmiar();
    const utrata = (e: Event) => { e.preventDefault(); co.current.naBlad(); };
    c.addEventListener('webglcontextlost', utrata);
    let nr = 0;
    let ostatni = performance.now();
    let [okno, klatek, najgorsza] = [ostatni, 0, 0];
    const petla = (t: number) => {
      nr = requestAnimationFrame(petla);
      const ms = Math.max(0, t - ostatni);
      ostatni = t;
      // Po powrocie do karty nie nadrabiamy zaległych sekund.
      const dt = Math.min(0.1, ms / 1000);
      s.rysuj(dt, co.current.klatka(dt, s));
      klatek++;
      najgorsza = Math.max(najgorsza, ms);
      if (t - okno >= 1000) {
        const { wywolania, trojkaty } = s.staty();
        co.current.pomiar?.({ fps: (klatek * 1000) / (t - okno), najgorsza, wywolania, trojkaty });
        [okno, klatek, najgorsza] = [t, 0, 0];
      }
    };
    nr = requestAnimationFrame(petla);
    return () => {
      cancelAnimationFrame(nr);
      ro.disconnect();
      c.removeEventListener('webglcontextlost', utrata);
      if (scenaRef) scenaRef.current = null;
      s.zwolnij();
    };
    // `scenaRef` to stały uchwyt, a zmiana opcji ma przebudować scenę.
  }, [klucz, scenaRef]);
  return <canvas key={klucz} ref={canvas} role="img" aria-label={opis} />;
}

const boisko = (c: HTMLCanvasElement, o: OpcjeSceny): Scena => new Scena(c, o);
/** Mecz i stadion. */
export const Plotno = (p: Wlasciwosci<OpcjeSceny, KlatkaWidoku, Scena>) => <PlotnoSceny tworz={boisko} {...p} />;

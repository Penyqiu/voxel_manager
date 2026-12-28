import { useEffect, useRef, type RefObject } from 'react';
import { Scena, type KlatkaWidoku, type OpcjeSceny } from '../view3d/scena.ts';

export interface Pomiar { fps: number; najgorsza: number; wywolania: number; trojkaty: number }

/**
 * Płótno sceny 3D. Scena powstaje raz na zamontowanie i zwalnia pamięć przy wyjściu.
 * `klatka` dostaje czas od poprzedniej klatki i zwraca to, co ma być na boisku.
 */
export function Plotno({ opcje, klatka, scenaRef, naBlad, pomiar, opis }: {
  opcje: OpcjeSceny; klatka: (dt: number, s: Scena) => KlatkaWidoku | null; scenaRef?: RefObject<Scena | null>;
  naBlad: () => void; pomiar?: (p: Pomiar) => void; opis: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const co = useRef({ klatka, naBlad, pomiar });
  useEffect(() => { co.current = { klatka, naBlad, pomiar }; });
  const klucz = JSON.stringify(opcje);
  useEffect(() => {
    const c = canvas.current!;
    let s: Scena;
    try {
      s = new Scena(c, JSON.parse(klucz) as OpcjeSceny);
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

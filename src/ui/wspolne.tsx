import { useEffect, useId, useRef, type ReactNode } from 'react';
import type { Barwy, Klub, Pozycja, Zawodnik } from '../sim/model/typy.ts';
import { POZYCJA, przeszkoda } from './format.ts';
import { Herb } from './herb.tsx';
import { Zwijane } from './zwijane.tsx';

/** Koszulka w barwach klubu. */
export function Koszulka({ barwy: b, rozmiar = 28, nr }: { barwy: Barwy; rozmiar?: number; nr?: string | number }) {
  const id = useId();
  const ksztalt = 'M11 4 L4 8 L1 16 L7 19 L9 16 V36 H31 V16 L33 19 L39 16 L36 8 L29 4 Q20 11 11 4 Z';
  return (
    <svg className="koszulka" viewBox="0 0 40 40" width={rozmiar} height={rozmiar} aria-hidden="true">
      <clipPath id={id}><path d={ksztalt} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width="40" height="40" fill={b.koszulka} />
        {b.wzor === 'pasy' && [10, 18, 26].map((x) => <rect key={x} x={x} width="4" height="40" fill={b.dodatek} />)}
        {b.wzor === 'polowki' && <rect x="20" width="20" height="40" fill={b.dodatek} />}
        {b.wzor === 'szarfa' && <path d="M4 6 L12 2 L36 34 L28 38 Z" fill={b.dodatek} />}
        {b.wzor === 'gladkie' && <path d="M11 4 Q20 13 29 4 L31 5 Q20 17 9 5 Z M1 13 L8 17 L7 20 L0 17 Z M39 13 L32 17 L33 20 L40 17 Z" fill={b.dodatek} />}
      </g>
      <path d={ksztalt} fill="none" stroke="#17231d" strokeWidth="1.6" />
      {nr !== undefined && <text x="20" y="28" textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff" stroke="#17231d" strokeWidth="3" paintOrder="stroke">{nr}</text>}
    </svg>
  );
}

export const NazwaKlubu = ({ k, rozmiar = 22 }: { k: Klub; rozmiar?: number }) => (
  <span className="nazwa-klubu"><Herb k={k} barwy={k.barwy} rozmiar={rozmiar} />{k.nazwa} {k.miejscowosc}</span>
);

/** Pasek 0-100 z liczbą. Kolor tylko pomaga: wartość zawsze jest wypisana. */
export function Pasek({ x, opis, zle = 40, dobrze = 70 }: { x: number; opis: string; zle?: number; dobrze?: number }) {
  const n = Math.round(x);
  return (
    <span className="pasek" title={opis} aria-label={`${opis}: ${n}`}>
      <span className={n < zle ? 'zle' : n < dobrze ? 'srednio' : 'dobrze'} style={{ width: `${Math.max(3, n)}%` }} /><b>{n}</b>
    </span>
  );
}

/** Jak dobra jest liczba na tle ligi: 4 to wyraźnie lepiej, 1 wyraźnie gorzej. */
export const naTle = (x: number, liga: number): 1 | 2 | 3 | 4 => (x >= liga + 8 ? 4 : x >= liga + 2 ? 3 : x >= liga - 8 ? 2 : 1);
export const Wartosc = ({ x, liga, tekst }: { x: number; liga: number; tekst?: string }) => <span className={`wartosc w${naTle(x, liga)}`}>{tekst ?? Math.round(x)}</span>;

/** Pół gwiazdki za każde dwa punkty siły. Trzy gwiazdki to przeciętny zawodnik tej ligi. */
export function Gwiazdki({ x, liga }: { x: number; liga: number }) {
  const n = Math.min(5, Math.max(0.5, Math.round((3 + (x - liga) / 4) * 2) / 2));
  const opis = `${String(n).replace('.', ',')} z 5 gwiazdek na tle ligi`;
  return <span className="gwiazdki" role="img" aria-label={opis} title={opis}><i style={{ width: `${n * 20}%` }} /></span>;
}

export const ZnakPozycji = ({ p }: { p: Pozycja }) => <abbr className={`poz poz-${p}`} title={POZYCJA[p]}>{p}</abbr>;

export function Stan({ z }: { z: Zawodnik }) {
  const p = przeszkoda(z);
  if (p) return <span className="znacznik zly">{p}</span>;
  if (z.wypozyczenie) return <span className="znacznik">wypożyczony</span>;
  if (z.chceOdejsc) return <span className="znacznik uwaga">chce odejść</span>;
  if (z.zolte === 3) return <span className="znacznik uwaga">3 żółte, następna to pauza</span>;
  if (z.naSprzedaz) return <span className="znacznik">na sprzedaż</span>;
  return <span className="cichy">gotowy</span>;
}

/** Okno z przyciemnionym tłem. Natywny dialog pilnuje fokusu i klawisza Esc. */
export function Okno({ tytul, zamknij, children, szerokie, znak }: { tytul: string; znak?: ReactNode; zamknij: () => void; children: ReactNode; szerokie?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} className={szerokie ? 'okno szerokie' : 'okno'} aria-label={tytul}
      onCancel={(e) => { e.preventDefault(); zamknij(); }} onClick={(e) => { if (e.target === ref.current) zamknij(); }}>
      <div className="okno-srodek">
        <header><h2>{znak}{tytul}</h2><button type="button" className="zamknij" onClick={zamknij} aria-label="Zamknij">✕</button></header>
        {children}
      </div>
    </dialog>
  );
}

export function Potwierdz({ tytul, tekst, tak, naTak, naNie }: { tytul: string; tekst: ReactNode; tak: string; naTak: () => void; naNie: () => void }) {
  return (
    <Okno tytul={tytul} zamknij={naNie}>
      <div className="tresc">{tekst}</div>
      <div className="przyciski"><button type="button" onClick={naNie} autoFocus>Anuluj</button><button type="button" className="grozny" onClick={naTak}>{tak}</button></div>
    </Okno>
  );
}

/** Przycisk, który zablokowany mówi dlaczego, także czytnikom ekranu i klawiaturze. */
export function Przycisk({ powod, onClick, children, klasa }: { powod?: string | null; onClick: () => void; children: ReactNode; klasa?: string }) {
  const id = useId();
  return (
    <span className="z-powodem">
      <button type="button" className={klasa} aria-disabled={powod ? true : undefined} aria-describedby={powod ? id : undefined} onClick={() => { if (!powod) onClick(); }}>{children}</button>
      {powod && <small id={id}>{powod}</small>}
    </span>
  );
}

export function Zakladki<T extends string | number>({ opcje, wybrana, ustaw, nazwa }: { opcje: readonly (readonly [T, string])[]; wybrana: T; ustaw: (x: T) => void; nazwa: string }) {
  return (
    <div className="zakladki" role="group" aria-label={nazwa}>
      {opcje.map(([k, t]) => <button type="button" key={k} aria-pressed={k === wybrana} onClick={() => ustaw(k)}>{t}</button>)}
    </div>
  );
}

/** Z kluczem `zwijany` panel da się złożyć do samego nagłówka. */
export const Panel = ({ tytul, children, klasa = '', obok, zwijany }: { tytul?: string; children: ReactNode; klasa?: string; obok?: ReactNode; zwijany?: string }) => (zwijany
  ? <Zwijane klucz={zwijany} klasa={`panel zwijany ${klasa}`} tytul={<h2>{tytul}</h2>} skrot={obok}>{children}</Zwijane>
  : <section className={`panel ${klasa}`}>{tytul && <header><h2>{tytul}</h2>{obok}</header>}{children}</section>
);

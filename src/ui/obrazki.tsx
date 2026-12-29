import type { ReactNode } from 'react';
import type { Ekran } from '../state/krok.ts';
import type { Zawodnik } from '../sim/model/typy.ts';
import { SKORA, WLOSY } from '../config/ludzie.ts';

/** Rysunki do menu: ciepłe plamy koloru i jedna gruba kreska. */
const IKONY: Partial<Record<Ekran | 'wyjscie' | 'wiecej', ReactNode>> = {
  klub: <><path className="p" d="M5 11 12 5l7 6v8H5z" /><path d="M3 12 12 4l9 8M6 10v9h12v-9M10 19v-5h4v5" /></>,
  kadra: <><path className="p" d="m8 4-5 3 2 5 2-1v9h10v-9l2 1 2-5-5-3q-4 4-8 0" /><path d="m8 4-5 3 2 5 2-1v9h10v-9l2 1 2-5-5-3q-4 4-8 0Z" /></>,
  taktyka: <><rect className="p" x="3" y="4" width="18" height="15" rx="2" /><rect x="3" y="4" width="18" height="15" rx="2" /><path d="m7 8 3 3m0-3-3 3M14 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0M11 13q3-5 6-4" /></>,
  trening: <><path className="p" d="m9.5 4h5l4 15h-13z" /><path d="M9.5 4h5l4 15h-13zM3 20h18M8 10h8M7 15h10" /></>,
  juniorzy: <><path className="p" d="M12 12q-7 1-8-6 7-1 8 6Zm0-1q0-6 8-7 0 8-8 7" /><path d="M12 21v-9q-7 1-8-6 7-1 8 6 0-7 8-8 0 8-8 8M7 21h10" /></>,
  liga: <><rect className="p" x="3" y="8" width="18" height="11" rx="2" /><rect x="3" y="8" width="18" height="11" rx="2" /><path d="m8 3 4 5 4-5M6 12h8M6 15h5M18 12v.1M18 15v.1M6 21v-2M18 21v-2" /></>,
  transfery: <><rect className="p" x="3" y="8" width="18" height="11" rx="2" /><rect x="3" y="8" width="18" height="11" rx="2" /><path d="M9 8V5h6v3M3 13h18M12 12v3" /></>,
  finanse: <><path className="p" d="M4 12q0-6 8-6 7 0 8 5l1 1v3l-2 1-2 3h-3v-2h-4v2H7l-1-3q-2-1-2-4" /><path d="M4 12q0-6 8-6 7 0 8 5l1 1v3l-2 1-2 3h-3v-2h-4v2H7l-1-3q-2-1-2-4ZM10 9h4M17 11v.1" /></>,
  hala: <><path className="p" d="M3 10 12 4l9 6v10H3z" /><path d="M3 10 12 4l9 6v10H3zM8 20v-6h8v6M8 17h8" /></>,
  stadion: <><path className="p" d="M3 18V9l18-3v12z" /><path d="M3 18V9l18-3v12zM3 13l18-2M9 8v10M15 7v11M2 20h20" /></>,
  sztab: <><circle className="p" cx="9" cy="14" r="5.5" /><circle cx="9" cy="14" r="5.5" /><path d="m12 9 9-3v4l-6.5 2M9 14v.1M6 5V3M10 5l1-2" /></>,
  trener: <><path className="p" d="M4 14q0-8 8-8t8 8z" /><path d="M4 14q0-8 8-8t8 8zM2 14h20M12 6V4M8 18q4 3 8 0" /></>,
  historia: <><path className="p" d="M7 4h10v6q0 5-5 5t-5-5z" /><path d="M7 4h10v6q0 5-5 5t-5-5zM7 6H3q0 5 4 5M17 6h4q0 5-4 5M12 15v4M8 20h8" /></>,
  raport: <><path className="p" d="M5 3h14v18H5z" /><path d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h5" /></>,
  zapisy: <><path className="p" d="M4 4h13l3 3v13H4z" /><path d="M4 4h13l3 3v13H4zM8 4v5h7V4M8 20v-6h8v6" /></>,
  ustawienia: <><circle className="p" cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="6" /><path d="M12 12V8M12 3v1M12 20v1M3 12h1M20 12h1M5.5 5.500l.7.7M17.8 17.800l.7.7M18.5 5.500l-.7.7M6.2 17.800l-.7.7" /></>,
  wyjscie: <><path className="p" d="M6 3h9v18H6z" /><path d="M6 21V3h9v18M3 21h18M12 12v.1M18 8l3 3-3 3M17 11h4" /></>,
  wiecej: <><path className="p" d="M4 4h7v7H4zM13 13h7v7h-7z" /><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /></>,
};
export const Ikona = ({ co }: { co: Ekran | 'wyjscie' | 'wiecej' }) => <svg className="ikona" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{IKONY[co]}</svg>;

/** Twarz z klocków, taka sama jak na boisku. Mina zależy od morale. */
export function Buzia({ z, rozmiar = 28 }: { z: Pick<Zawodnik, 'wyglad' | 'morale' | 'pozycja'>; rozmiar?: number }) {
  const skora = SKORA[z.wyglad.skora % SKORA.length]!;
  const wlosy = WLOSY[z.wyglad.wlosy % WLOSY.length]!;
  const f = z.wyglad.fryzura % 4;
  const usta = z.morale >= 60 ? 'M3 7h1v1h2V7h1v2H3z' : z.morale < 35 ? 'M3 8h4v1H6.500V8.600h-3V9H3z' : 'M3 7.600h4v.8H3z';
  return (
    <svg className="buzia" viewBox="0 0 10 10" width={rozmiar} height={rozmiar} shapeRendering="crispEdges" aria-hidden="true">
      <path fill={skora} d="M1 1h8v9H1z" />
      {f > 0 && <path fill={wlosy} d="M1 0h8v2H1z" />}
      {f === 2 && <path fill={wlosy} d="M0 1h2v4H0zM8 1h2v4H8z" />}
      {f === 3 && <path fill={wlosy} d="M1 1h4v2H1zM1 3h1v2H1z" />}
      <path fill="#33241a" d="M3 4h1v1.500H3zM6 4h1v1.500H6z" /><path fill="#8c3b2a" d={usta} />
    </svg>
  );
}

/** Wielokąt cech zawodnika. Przerywana linia to przeciętna liga. */
export function Wielokat({ osie, liga }: { osie: readonly { nazwa: string; x: number }[]; liga: number }) {
  const [sr, r] = [110, 78];
  // Skala rośnie z ligą, żeby kształt był czytelny także w B-klasie.
  const maks = Math.max(liga + 22, ...osie.map((o) => o.x));
  const pkt = (i: number, x: number, skala = r) => {
    const kat = (Math.PI * 2 * i) / osie.length - Math.PI / 2;
    return [sr + Math.cos(kat) * skala * x, sr + Math.sin(kat) * skala * x] as const;
  };
  const obrys = (f: (i: number) => number) => osie.map((_, i) => pkt(i, f(i)).map((v) => v.toFixed(1)).join(',')).join(' ');
  return (
    <svg className="wielokat" viewBox="-45 0 310 216" role="img" aria-label={`Cechy: ${osie.map((o) => `${o.nazwa} ${Math.round(o.x)}`).join(', ')}`}>
      {[0.25, 0.5, 0.75, 1].map((x) => <polygon key={x} className="siec" points={obrys(() => x)} />)}
      {osie.map((o, i) => <line key={o.nazwa} className="siec" x1={sr} y1={sr} x2={pkt(i, 1)[0]} y2={pkt(i, 1)[1]} />)}
      <polygon className="pole" points={obrys((i) => osie[i]!.x / maks)} />
      <polygon className="liga-pole" points={obrys(() => liga / maks)} />
      {osie.map((o, i) => { const [x, y] = pkt(i, 1, r + 14); return <text key={o.nazwa} x={x} y={y + 3} textAnchor={Math.abs(x - sr) < 6 ? 'middle' : x > sr ? 'start' : 'end'}>{o.nazwa}</text>; })}
    </svg>
  );
}

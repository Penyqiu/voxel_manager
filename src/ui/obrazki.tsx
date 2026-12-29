import type { ReactNode } from 'react';
import type { Ekran } from '../state/krok.ts';
import type { Barwy } from '../sim/model/typy.ts';
import { epoka } from '../config/epoka.ts';
import { useGra } from '../state/gra.ts';
import { twarz, type Fryzura, type Osoba } from '../sim/model/twarz.ts';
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

/** Znaki na pasku meczu. */
const ZNAKI = {
  pauza: <><path d="M8 5v14M16 5v14" strokeWidth="3" /></>, graj: <path d="M7 4.500l12 7.500-12 7.500z" fill="currentColor" />, koniec: <><path d="M4 5l8 7-8 7zM12 5l8 7-8 7z" fill="currentColor" /></>,
  oko: <><path d="M2.500 12s3.500-6 9.500-6 9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z" /><circle cx="12" cy="12" r="2.600" /></>, gwiazda: <path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z" />,
  kamera: <><rect x="3" y="7" width="12" height="10" rx="1.500" /><path d="M15 11l6-3v8l-6-3z" /></>, zGory: <><rect x="3" y="5" width="18" height="14" rx="1" /><path d="M12 5v14" /><circle cx="12" cy="12" r="2.600" /></>,
  tuba: <><path d="M4 10v4h3l9 4.500v-13L7 10z" /><path d="M19 9.500a4 4 0 0 1 0 5M8 14l1.500 5" /></>, gwizdek: <><circle cx="9" cy="14" r="5" /><path d="M9 9h11v3.500h-6.300M9 14h.1M8 5V3M12 5l1-2" /></>,
  strzal: <><circle cx="6" cy="18" r="3" /><path d="M9 15l9-9M12 5.500h6.500V12" /></>, podanie: <><circle cx="5" cy="17" r="2.500" /><circle cx="19" cy="7" r="2.500" /><path d="M8 15l7-5M11.500 9.500l3.500.5-1 3.400" /></>,
  drybling: <path d="M3 19l5-4-2-4 7-1-1-5 8 0M16.500 2l3.500 3-3.500 3" />, dosrodkowanie: <><path d="M4 18C6 6 15 3 20 13M16.500 11.500l3.500 1.500 1.500-3.500" /><circle cx="4" cy="19" r="2" /></>,
  wslizg: <><path d="M3 20h18M4 16l8-3 5 3h4M12 13l-2-4 4-2" /><circle cx="15" cy="4.500" r="1.800" /></>, krycie: <path d="M12 3l7.500 3v5.500c0 5-3.500 8-7.500 9.500-4-1.500-7.500-4.500-7.500-9.500V6z" />,
  bramkarz: <path d="M7 20v-5L4.500 11.500 6 10.500l2 2V5.500a1.300 1.300 0 0 1 2.600 0V10 4a1.300 1.300 0 0 1 2.600 0v6-5a1.300 1.300 0 0 1 2.600 0v6-3.500a1.200 1.200 0 0 1 2.400 0V15l-1.700 5z" />,
  plasko: <><path d="M3 18h13M13 15l3.500 3L13 21" /><path d="M20 21V7h-3" /></>, gora: <><path d="M3 20C7 12 10 9 16 8M12.500 6L16.500 8l-2.500 3.500" /><path d="M20.500 21V5H17" /></>, rotacja: <path d="M4 20C2 10 9 4 19 7M15.500 3.500L19.500 7 15 10" />,
  pewnie: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></>, mocno: <path d="M13 2.500L5 13.500h6l-1 8 8-11h-6z" fill="currentColor" />, podcinka: <><path d="M3 19C6 7 15 5 20 17" strokeDasharray="3 3" /><circle cx="20" cy="18" r="2.500" /></>,
} as const;
export const Znak = ({ co }: { co: keyof typeof ZNAKI }) => <svg className="ikona" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{ZNAKI[co]}</svg>;

const WLOSY_NA: Record<Fryzura, string> = {
  lysy: '', zakola: 'M2.500 6V4H3.500V6zM12.500 4h1v2h-1zM3 3h2v1H3zM11 3h2v1h-2z', jez: 'M3 2h10v2H3zM3 4h1v1.500H3zM12 4h1v1.500h-1z',
  grzywka: 'M2.500 1.500h11V4H2.500zM3 4h10v1.500H3zM2.500 4h1.200v3.500H2.500zM12.300 4h1.200v3.500h-1.200z', przedzialek: 'M2.500 1.500h11V3.500H9V5H3v3H2.500zM12.500 3h1v5h-1z',
  loki: 'M2 2h2V1h2V.3h4V1h2v1h2v4h1v3h-2V5h-1.500V4h-2v1h-2V4h-2v1H4v4H1.500V6H2z', plereza: 'M3 1.500h10v2.300H3zM1.800 3h1.700v12H1.800zM12.500 3h1.700v12h-1.700z',
  dlugie: 'M2 1.500h12V4H9L7 5H4v9H1.500V3zM12.500 3h2v11h-2z', irokez: 'M6.500 0h3v4.200h-3z',
};
const BRODA = 'M3 9.500h1.200v1.500h7.600V9.500H13V14H3z';

/** Twarz z klocków, taka sama jak na boisku. Mina zależy od morale. */
export function Buzia({ z, rozmiar = 28, barwy }: { z: Osoba & { morale?: number }; rozmiar?: number; barwy?: Barwy }) {
  const rok = useGra((g) => g.stan?.sezon.rok);
  const t = twarz(z, rok === undefined ? undefined : epoka(rok));
  const skora = SKORA[t.skora]!;
  const wlosy = WLOSY[t.wlosy]!;
  const m = z.morale ?? 55;
  const usta = m >= 60 ? 'M5 11.500h1v.8h4v-.8h1v1.600H5z' : m < 35 ? 'M5 13v-1h6v1h-1v-.3H6V13z' : 'M5.500 12h5v.8h-5z';
  return (
    <svg className="buzia" viewBox="0 0 16 16" width={rozmiar} height={rozmiar} shapeRendering="crispEdges" aria-hidden="true">
      {barwy && <><path fill={barwy.koszulka} d="M1 14.500h14V16H1z" /><path fill={barwy.dodatek} d="M5.500 14h5v1h-5z" /></>}
      <path fill={skora} d="M3 2.500h10V14H3zM2 7h1v3H2zM13 7h1v3h-1z" />
      <path fill="#00000026" d="M7.500 8h1.500v2.200H7.500zM3 13h10v1H3z" />
      {t.piegi && <path fill="#a0522d66" d="M4 9.500h.7v.7H4zM5.500 10h.7v.7h-.7zM10.500 9.500h.7v.7h-.7zM11.500 10.300h.7v.7h-.7z" />}
      {t.zmarszczki && <path fill="#0000002b" d="M5 4.700h6v.5H5zM4 9h1.700v.5H4zM10.300 9H12v.5h-1.700z" />}
      {t.zarost === 'broda' && <path fill={wlosy} d={BRODA} />}
      {t.zarost === 'szczecina' && <path fill={wlosy} opacity=".32" d={BRODA} />}
      {t.zarost === 'kozia' && <path fill={wlosy} d="M5.500 10.800h5v.8h-5zM6.500 13h3v1.500h-3z" />}
      {t.zarost === 'bokobrody' && <path fill={wlosy} d="M3 4h1.300v7H3zM11.700 4H13v7h-1.300z" />}
      <path fill={wlosy} d={WLOSY_NA[t.fryzura]} />
      <path fill="#fff" d="M4.500 6.800h2v1.700h-2zM9.500 6.800h2v1.700h-2z" /><path fill="#33241a" d="M5.300 6.800h1.200v1.700H5.300zM9.500 6.800h1.200v1.700H9.500zM4.300 5.700h2.400v.6H4.300zM9.300 5.700h2.400v.6H9.300z" />
      <path fill="#8c3b2a" d={usta} />
      {t.zarost === 'wasy' && <path fill={wlosy} d="M5 10.500h6v1.200h1v1h-1.500v-.7h-5v.7H4v-1h1z" />}
      {t.okulary && <path fill="none" stroke="#1b1b1b" strokeWidth=".7" d="M3.900 6.300h3v2.600h-3zM9.100 6.300h3v2.600h-3zM6.900 7.300h2.200M2.500 7h1.400M12.100 7h1.400" />}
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

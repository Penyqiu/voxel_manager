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

/** Kantorek na ekranie tytułowym: serwetka i szklana ryba na telewizorze, obok puchar, herbata i paprotka. */
export const Pokoj = () => (
  <>
    <svg style={{ left: '50%', top: 0, marginLeft: '-10rem', zIndex: 1 }} width="20rem" height="8.6rem" viewBox="0 0 320 138" aria-hidden="true">
      <path fill="#d9782d" d="M92 74q30-46 92-30 26 8 42 26 20-24 40-24-10 22-6 36-4 14 8 32-26 0-42-20-22 18-60 18-50 0-74-38" /><path fill="#f6c667" d="M112 72q30-26 68-18-30 14-28 46-26-8-40-28" />
      <path fill="#2f8f8a" d="M150 42q20-26 54-20l-8 26zM168 110q8 14 28 10l-4-16z" /><circle cx="116" cy="70" r="6" fill="#fff" /><circle cx="115" cy="70" r="3" fill="#33241a" />
      <path fill="#fffaee" d="M10 114h300l-14 14-14-6-14 14-14-10-14 10-14-10-14 12-14-12-14 12-14-12-14 12-14-12-14 12-14-12-14 12-14-12-14 10-14-10-14 10-14-14-14 6z" />
      <path stroke="#d8c49b" strokeWidth="2" strokeDasharray="3 6" d="M24 119h272" />
    </svg>
    <svg style={{ left: 0, bottom: 0 }} width="7rem" height="17rem" viewBox="0 0 112 272" aria-hidden="true">
      <path fill="none" stroke="#4d7c43" strokeWidth="9" strokeLinecap="round" d="M56 190Q50 110 14 92M56 190Q54 90 40 50M56 190q4-90 24-128M56 190q6-70 44-84M56 190Q40 150 8 150M56 190q20-40 48-34" />
      <path fill="#b5623a" d="M20 190h72l-10 82H30z" /><path fill="#8f4a2a" d="M16 184h80v16H16z" />
    </svg>
    <svg style={{ right: 0, bottom: 0 }} width="8.6rem" height="8.6rem" viewBox="0 0 138 138" aria-hidden="true">
      <path fill="#f2bd4b" d="M34 20h50v34q0 30-19 34v18h14v12H39v-12h14V88q-19-4-19-34z" /><path fill="none" stroke="#f2bd4b" strokeWidth="6" d="M34 30H18q0 28 20 30M84 30h16q0 28-20 30" /><path fill="#fff6" d="M42 26h7v32h-7z" />
      <path fill="#4a2d1a" d="M28 118h62v20H28z" />
      <g transform="translate(64 -66) scale(.98)">      <path fill="#ffffff55" d="M36 146h46l-4 58H40z" /><path fill="#b5541c" d="M38 158h42l-3 42H41z" /><path fill="none" stroke="#d9dde0" strokeWidth="5" d="M38 176h42M39 200h40M80 168q20 0 16 14t-18 12" />
      <path className="para" fill="none" stroke="#fff8" strokeWidth="3" strokeLinecap="round" d="M52 142q-6-6 0-12M66 142q-6-6 0-12" /></g>
    </svg>
  </>
);

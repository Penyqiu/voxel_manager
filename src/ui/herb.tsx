import { useId } from 'react';
import { ZNAKI, ZNAKI_ID, ZNAKI_KLUBOW } from '../content/herby.ts';
import type { Barwy, Klub } from '../sim/model/typy.ts';
import { skrot } from '../sim/rng/rng.ts';

const TARCZE = [
  'M4 3H36V21Q36 32 20 38 4 32 4 21Z', 'M20 2A18 18 0 1 0 20 38 18 18 0 1 0 20 2Z', 'M4 5Q12 7 20 2 28 7 36 5 38 28 20 38 2 28 4 5Z',
  'M8 3H32L38 14 20 38 2 14Z', 'M4 4H36V32Q28 32 20 38 12 32 4 32Z', 'M11 2H29L38 11V29L29 38H11L2 29V11Z',
] as const;

const jasnosc = (h: string): number => [1, 3, 5].reduce((a, i, n) => a + parseInt(h.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][n]!, 0);

/** Herb klubu: tarcza w barwach i własny znak. Kształt wynika z numeru klubu, więc nie trzeba go zapisywać. */
export function Herb({ k, barwy, rozmiar = 28 }: { k: Pick<Klub, 'nazwa' | 'id' | 'herb'>; barwy: Barwy; rozmiar?: number }) {
  const id = useId();
  const h = skrot('herb', k.nazwa, k.id);
  const tarcza = TARCZE[k.id % TARCZE.length]!;
  const znak = ZNAKI[(k.herb as keyof typeof ZNAKI | undefined) ?? ZNAKI_KLUBOW[k.nazwa] ?? ZNAKI_ID[h % ZNAKI_ID.length]!] ?? ZNAKI.gwiazda;
  const { koszulka: tlo, dodatek } = barwy;
  const srodek = jasnosc(tlo) > 128 ? (jasnosc(dodatek) < 110 ? dodatek : '#1d2430') : jasnosc(dodatek) > 128 ? dodatek : '#ffffff';
  const podzial = (h >>> 8) % 4;
  return (
    <svg className="herb" viewBox="0 0 40 40" width={rozmiar} height={rozmiar} aria-hidden="true">
      <clipPath id={id}><path d={tarcza} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width="40" height="40" fill={tlo} />
        <g fill={dodatek} opacity=".32">
          {podzial === 1 && <path d="M0 0H40V8H0z" />}
          {podzial === 2 && <path d="M20 0H40V40H20z" />}
          {podzial === 3 && <path d="M0 30L30 0H40V8L8 40H0z" />}
        </g>
      </g>
      <path d={tarcza} fill="none" stroke={srodek} strokeWidth="2.200" transform="translate(2 2) scale(.9)" opacity=".85" />
      <path d={tarcza} fill="none" stroke="#120e19" strokeWidth="1.600" />
      <path d={znak} fill={srodek} fillRule="evenodd" transform="translate(9.200 8.200) scale(.9)" />
    </svg>
  );
}

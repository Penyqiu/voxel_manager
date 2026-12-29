import { ROZMOWA } from '../../config/mecz.ts';
import type { Charakter, DruzynaMeczu, Ton } from '../model/typy.ts';

/** Zmiana cech zawodnika w procentach po rozmowie w przerwie. `bilans` to różnica goli z naszej strony. */
export function reakcja(ton: Ton, bilans: number, charakter: Charakter, morale: number): number {
  const wynik = bilans >= 2 ? 0 : bilans === 1 ? 1 : bilans === 0 ? 2 : bilans === -1 ? 3 : 4;
  return ROZMOWA.wynik[ton][wynik] + (ROZMOWA.charakter[ton][charakter] ?? 0)
    + (morale < 40 ? ROZMOWA.slabeMorale[ton] : morale > 60 ? ROZMOWA.dobreMorale[ton] : 0);
}

/** Zmienia mnożniki zawodników z boiska i ławki i zapamiętuje, ilu zareagowało dobrze, a ilu źle. */
export function przeprowadzRozmowe(d: DruzynaMeczu, ton: Ton, bilans: number): void {
  const obecni = [...d.boisko, ...d.lawka].filter((i) => i >= 0).map((i) => d.zawodnicy[i]!);
  const lider = obecni.some((z) => z.charakter === 'lider');
  const znudzeni = d.tony.length >= 2 && d.tony.slice(-2).every((t) => t === ton);
  let wGore = 0;
  let wDol = 0;
  for (const z of obecni) {
    let x = reakcja(ton, bilans, z.charakter, z.morale);
    if (x > 0) x *= (znudzeni ? ROZMOWA.powtorka : 1) * (d.umiejetnosci.includes('motywator') ? ROZMOWA.motywator : 1) * (d.zrozumienie ?? 1);
    else if (lider) x *= ROZMOWA.lider;
    if (x > 0) wGore++;
    else if (x < 0) wDol++;
    z.mnoznik *= 1 + x / 100;
  }
  d.rozmowa = { ton, wGore, wDol };
}

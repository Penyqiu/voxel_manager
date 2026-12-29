import type { Trofeum } from '../content/szatnia.ts';
import { mojeGadzety } from '../sim/club/gadzety.ts';
import { barwyKlubu } from '../sim/club/sponsorzy.ts';
import type { EkranPrzelomowy, Poziom, StanGry, Zawodnik } from '../sim/model/typy.ts';
import { mojaKadra, mojKlub, pelnaNazwa } from '../sim/stan.ts';
import { silaZawodnika } from '../sim/model/zawodnik.ts';
import { skrot } from '../sim/rng/rng.ts';
import type { OpcjeCeremonii } from '../view3d/ceremonia.ts';
import type { OpcjeSzatni } from '../view3d/szatnia.ts';
import { wygladPilkarza } from './widokMeczu.ts';

/** Co dwie ligi lepiej: ligi 8 i 7 mają haczyki, Ekstraklasa i I liga szafki jak z telewizji. */
export const standardSzatni = (p: Poziom): OpcjeSzatni['standard'] => Math.floor((8 - p) / 2) as OpcjeSzatni['standard'];

/** Puchary zdobyte z obecnym klubem. Zostają w nim także po odejściu trenera. */
export function trofea(s: StanGry): Trofeum[] {
  const nazwa = pelnaNazwa(mojKlub(s));
  const nasze = (x: { klub: string }) => x.klub === nazwa;
  return [
    ...s.pucharyEuropy.filter(nasze).map(() => 'europa' as const), ...s.kariera.filter((x) => nasze(x) && x.miejsce === 1).map(() => 'liga' as const),
    ...s.puchary.filter(nasze).map(() => 'gmina' as const), ...s.pucharyHali.filter(nasze).map(() => 'hala' as const),
  ];
}

const pierwsza = (s: StanGry): Zawodnik[] => {
  const kadra = mojaKadra(s);
  const sklad = mojKlub(s).taktyka.sklad.map((id) => kadra.find((z) => z.id === id)).filter((z) => z !== undefined);
  return sklad.length === 11 ? sklad : [...kadra].sort((a, b) => silaZawodnika(b) - silaZawodnika(a)).slice(0, 11);
};

export function wygladSzatni(s: StanGry, ruch: boolean): OpcjeSzatni {
  const k = mojKlub(s);
  const barwy = barwyKlubu(s, k);
  const jedenastka = pierwsza(s);
  return {
    standard: standardSzatni(k.poziom), barwy, nazwiska: jedenastka.map((z) => z.nazwisko),
    ludzie: jedenastka.slice(-3).map((z) => wygladPilkarza(z, barwy, 0, false, s.sezon.rok)), gadzety: mojeGadzety(s), trofea: trofea(s), ruch,
  };
}

/** Powrót z pucharem przez wieś. Awans bez pierwszego miejsca też się świętuje, ale z mniejszym pucharem. */
export function wygladCeremonii(s: StanGry, e: EkranPrzelomowy, ruch: boolean): OpcjeCeremonii {
  const barwy = barwyKlubu(s, mojKlub(s));
  return {
    barwy, ludzie: pierwsza(s).slice(-8).map((z) => wygladPilkarza(z, barwy, 0, z.pozycja === 'BR', s.sezon.rok)), wies: s.wies, ziarno: skrot(s.seed, 'ceremonia', e.typ) % 100_000, ruch,
    puchar: e.typ === 'europa' ? 'europa' : e.typ === 'puchar' ? 'gmina' : e.typ === 'awans' && e.miejsce > 1 ? 'hala' : 'liga',
  };
}

import { REPREZENTACJA as R } from '../../config/kariera.ts';
import { LIGI } from '../../config/ligi.ts';
import { KADRY } from '../../content/kariera.ts';
import { ogranicz } from '../liczby.ts';
import { losInt, nowyRng, potasuj, skrot, szansa } from '../rng/rng.ts';
import { dostepny, nazwaZawodnika, silaZawodnika } from '../model/zawodnik.ts';
import type { StanGry, Zawodnik } from '../model/typy.ts';
import { mojaKadra, mojKlub, wiadomosc, zmienMorale } from '../stan.ts';
import { przyznaj } from './kronika.ts';

/** Do której kadry nadaje się zawodnik. W niższych ligach powołuje region. */
export function kadraDla(s: StanGry, z: Zawodnik): keyof typeof KADRY | null {
  const sila = silaZawodnika(z);
  const p = mojKlub(s).poziom;
  if (sila >= R.seniorzy) return 'seniorzy';
  if (z.wiek <= R.mlodziez.wiek && sila >= R.mlodziez.sila) return 'mlodziez';
  return p >= 4 && sila >= LIGI[p].sila + R.region ? 'region' : null;
}

/** Powołania cztery razy w sezonie. Zawodnik wraca szczęśliwy, droższy i zmęczony, czasem z urazem. */
export function powolania(s: StanGry): void {
  if (!R.tygodnie.includes(s.sezon.tydzien)) return;
  const r = nowyRng(skrot(s.seed, 'kadra', s.sezon.rok, s.sezon.tydzien));
  let ile = 0;
  const kadra = (g: keyof typeof KADRY): string => (mojKlub(s).zagranica && g !== 'region' ? (g === 'seniorzy' ? 'swojej reprezentacji' : 'swojej młodzieżowej reprezentacji') : KADRY[g]);
  for (const z of potasuj(r, mojaKadra(s).filter((x) => dostepny(x)))) {
    const gdzie = kadraDla(s, z);
    if (!gdzie || ile >= R.najwyzej || !szansa(r, R.szansa)) continue;
    ile++;
    z.powolania = (z.powolania ?? 0) + 1;
    z.kondycja = ogranicz(z.kondycja + R.kondycja, 5, 100);
    zmienMorale(z, R.morale);
    if (gdzie === 'seniorzy' && !mojKlub(s).zagranica) przyznaj(s, 'kadrowicz');
    if (szansa(r, R.uraz)) {
      z.kontuzja = losInt(r, 1, 3);
      wiadomosc(s, `${nazwaZawodnika(z)} wraca ze zgrupowania ${kadra(gdzie)} z urazem. Przerwa: ${z.kontuzja} tyg.`, 'zla');
    } else wiadomosc(s, `${nazwaZawodnika(z)} zagrał dla ${kadra(gdzie)}. Wraca dumny, droższy i zmęczony.`, 'dobra');
  }
}

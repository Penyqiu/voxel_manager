import { WIOSNA } from '../../config/ligi.ts';
import { DRENAZ, ODSNIEZANIE } from '../../config/sezon.ts';
import { OPIS_SEDZIEGO } from '../../content/sezon.ts';
import { pogodaMeczu, stadionMeczowy } from '../club/finanse.ts';
import { skrot } from '../rng/rng.ts';
import { SEDZIOWIE_ID, type Mecz, type Sedzia, type StanGry, type StanMurawy, type Suwak, type WarunkiMeczu } from '../model/typy.ts';
import { klub, miesiac } from '../stan.ts';

/** Kto gwiżdże ten mecz. Wynika z seeda, więc zapowiedź przed meczem zawsze się zgadza. */
export const sedziaMeczu = (s: Pick<StanGry, 'seed' | 'sezon'>, m: Pick<Mecz, 'id'>): Sedzia =>
  SEDZIOWIE_ID[skrot(s.seed, 'sedzia', s.sezon.rok, m.id) % SEDZIOWIE_ID.length]!;

/** Murawa gospodarza: jesienny deszcz i odwilż robią błoto, a lepszy stadion umie sobie z nimi radzić. */
export function stanMurawy(s: StanGry, tydzien: number, dom: number): StanMurawy {
  const pogoda = pogodaMeczu(s, tydzien, dom);
  const m = miesiac(tydzien);
  const poziom = stadionMeczowy(klub(s, dom));
  if (pogoda === 'snieg') return poziom >= ODSNIEZANIE ? 'mokra' : 'snieg';
  const mokro = pogoda === 'deszcz';
  const bloto = m === 'styczeń' || m === 'luty' || m === 'marzec' || tydzien === WIOSNA.od || (m === 'październik' && pogoda !== 'slonce') || (mokro && (m === 'wrzesień' || m === 'kwiecień'));
  if (bloto) return poziom >= DRENAZ ? 'mokra' : 'bloto';
  return mokro ? 'mokra' : 'sucha';
}

export const warunkiMeczu = (s: StanGry, m: Mecz): WarunkiMeczu => ({ sedzia: sedziaMeczu(s, m), murawa: stanMurawy(s, s.sezon.tydzien, m.dom) });

/** Ostrość, którą doradza asystent. Swojak pozwala na więcej tylko gospodarzom. */
export const radaOstrosci = (sedzia: Sedzia, uSiebie: boolean): Suwak => (sedzia === 'swojak' ? (uSiebie ? 1 : 0) : OPIS_SEDZIEGO[sedzia].ostrosc);

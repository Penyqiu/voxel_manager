import { ODWET, RYNEK_TRENEROW as R } from '../../config/kariera.ts';
import { LIGI } from '../../config/ligi.ts';
import { SWIAT } from '../../config/klub.ts';
import { ogranicz } from '../liczby.ts';
import { losZakres, nowyRng, skrot, szansa, wybierz } from '../rng/rng.ts';
import type { StanGry } from '../model/typy.ts';
import { klub, mojKlub, pelnaNazwa, wiadomosc } from '../stan.ts';
import { zmienNastroj, zmienZaufanie } from './otoczenie.ts';
import { silaKlubu } from './transfery.ts';

type Powod = 'spelniony' | 'niespelniony' | 'wyraznieNiespelniony' | 'awans' | 'mistrz' | 'spadek' | 'puchar' | 'europa' | 'zwolnienie';

export function zmienRenome(s: StanGry, za: Powod): void {
  s.renoma = ogranicz(s.renoma + R[za], 0, 100);
}

/** Kluby, które mogą chcieć naszego trenera: silniejsze z tej samej ligi albo z wyższej. */
function chetneKluby(s: StanGry): number[] {
  const moj = mojKlub(s);
  const moja = silaKlubu(s, moj);
  const wyzej = s.renoma >= R.dwieLigi ? 2 : 1;
  return s.kluby.filter((k) => k.id !== moj.id && k.poziom <= moj.poziom && k.poziom >= moj.poziom - wyzej && silaKlubu(s, k) > moja + 1).map((k) => k.id);
}

/** Latem i na początku zimy dzwonią prezesi. Im lepsza renoma, tym częściej. */
export function telefonPrezesa(s: StanGry): void {
  s.ofertaPracy = null;
  if (!R.tygodnie.includes(s.sezon.tydzien) || s.scenariusz?.stan === 'trwa' || s.ekrany.some((e) => e.typ === 'zwolnienie')) return;
  const r = nowyRng(skrot(s.seed, 'praca', s.sezon.rok, s.sezon.tydzien));
  if (!szansa(r, (R.szansa * s.renoma) / 100)) return;
  const kluby = chetneKluby(s);
  if (!kluby.length) return;
  const id = wybierz(r, kluby);
  s.ofertaPracy = { klub: id, mnoznik: Math.round(losZakres(r, R.mnoznik[0], R.mnoznik[1]) * 20) / 20 };
  const k = klub(s, id);
  wiadomosc(s, `Dzwoni prezes z klubu ${pelnaNazwa(k)} (${LIGI[k.poziom].nazwa}). Szuka trenera i pyta o Ciebie.`, 'dobra');
}

export function odrzucOfertePracy(s: StanGry): string | null {
  if (!s.ofertaPracy) return 'Telefon już zamilkł.';
  s.ofertaPracy = null;
  zmienZaufanie(s, R.lojalnosc.zaufanie);
  zmienNastroj(s, R.lojalnosc.kibice);
  wiadomosc(s, 'Zostajesz. Prezes postawił Ci herbatę z własnej kieszeni, a kibice skandują nazwisko.', 'dobra');
  return null;
}

/** Zostawiony klub gra dalej sam, na poziomie, na jakim go zostawiliśmy. */
export function porzucKlub(s: StanGry, dobrowolnie: boolean): void {
  const k = mojKlub(s);
  k.ambicja = ogranicz(silaKlubu(s, k) - LIGI[k.poziom].sila, -SWIAT.ambicjaMax, SWIAT.ambicjaMax);
  k.cenaBiletu = LIGI[k.poziom].bilet;
  k.budowa = null;
  delete k.taktyka.zadania;
  if (s.sezon.kara && s.sezon.karaKlub === undefined) s.sezon.karaKlub = k.id;
  s.dawneKluby = [...new Set([...s.dawneKluby, k.id])];
  delete s.odwet[k.id];
  if (dobrowolnie) s.odwet[k.id] = { zlosc: ODWET.odejscie, za: 'odejscie' };
}

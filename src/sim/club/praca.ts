import { ODWET, RYNEK_TRENEROW as R } from '../../config/kariera.ts';
import { OFERTY_PO_SEZONIE as O } from '../../config/zagranica.ts';
import { LIGI } from '../../config/ligi.ts';
import { SWIAT } from '../../config/klub.ts';
import { ogranicz } from '../liczby.ts';
import { los, losZakres, nowyRng, skrot, szansa, wybierz } from '../rng/rng.ts';
import type { Kraj, OfertaPoSezonie, StanGry } from '../model/typy.ts';
import { klub, mojKlub, nazwaLigi, pelnaNazwa, wiadomosc } from '../stan.ts';
import { zmienNastroj, zmienZaufanie } from './otoczenie.ts';
import { klubZagraniczny, krajeInneNiz, krajGracza, ligiKraju, poziomWTle, silaZagraniczna, tabelaWTle } from '../season/zagranica.ts';
import { silaKlubu } from './transfery.ts';

type Powod = 'spelniony' | 'niespelniony' | 'wyraznieNiespelniony' | 'awans' | 'mistrz' | 'spadek' | 'puchar' | 'europa' | 'zwolnienie';

export function zmienRenome(s: StanGry, za: Powod): void {
  s.renoma = ogranicz(s.renoma + R[za], 0, 100);
}

/** Kluby, które mogą chcieć naszego trenera: silniejsze z tej samej ligi albo z wyższej. Do kraju zapraszają też czołowe kluby słabsze od naszego, żeby zawsze było jak wrócić. */
function chetneKluby(s: StanGry): number[] {
  const moj = mojKlub(s);
  const moja = silaKlubu(s, moj);
  const wyzej = s.renoma >= R.dwieLigi ? 2 : 1;
  return s.kluby.filter((k) => k.id !== moj.id && k.poziom <= moj.poziom && k.poziom >= moj.poziom - wyzej
    && (silaKlubu(s, k) > moja + 1 || (!!moj.zagranica && !k.zagranica && (k.historia.at(-1)?.miejsce ?? 9) <= O.czolowka))).map((k) => k.id);
}

/** Propozycje na nowy sezon: z kraju i z zagranicy. Losy zależą tylko od sezonu, więc nie ruszają innych strumieni. */
export function ofertyPoSezonie(s: StanGry, ocena: 'spelniony' | 'niespelniony' | 'wyraznieNiespelniony'): OfertaPoSezonie[] {
  if (s.scenariusz?.stan === 'trwa' || !O.podstawa[ocena]) return [];
  const r = nowyRng(skrot(s.seed, 'propozycje', s.sezon.rok));
  const moj = mojKlub(s);
  const moja = silaKlubu(s, moj);
  const oferta = (klub: number, kraj: Kraj | undefined, dane: Pick<OfertaPoSezonie, 'nazwa' | 'poziom' | 'sila' | 'miejsce'>): OfertaPoSezonie =>
    ({ klub, ...(kraj && { kraj }), ...dane, sila: Math.round(dane.sila * 10) / 10, mnoznik: 0 });
  const swoje = chetneKluby(s).map((id) => {
    const k = klub(s, id);
    return oferta(id, k.zagranica, { nazwa: pelnaNazwa(k), poziom: k.poziom, sila: silaKlubu(s, k), miejsce: k.historia.at(-1)?.miejsce ?? 5 });
  });
  const wyzej = s.renoma >= R.dwieLigi ? 2 : 1;
  const obce = s.renoma < O.zagranicaOd ? [] : krajeInneNiz(krajGracza(s)).flatMap((kraj) => ligiKraju(kraj).flatMap((liga) => tabelaWTle(s, kraj, s.sezon.rok - 1, liga).flatMap((w, i) => {
      // Po awansach i spadkach klub może już grać w innej lidze niż w zeszłym sezonie.
      const poziom = poziomWTle(s, kraj, w.klub, s.sezon.rok);
      if (poziom > moj.poziom || poziom < moj.poziom - wyzej) return [];
      const sila = silaZagraniczna(s, kraj, w.klub, s.sezon.rok);
      const k = klubZagraniczny(s.seed, kraj, w.klub);
      return sila > moja - O.slabszyOd || i < O.czolowka ? [oferta(w.klub, kraj, { nazwa: `${k.nazwa} ${k.miejscowosc}`, poziom, sila, miejsce: i + 1 })] : [];
    })));
  const wynik: OfertaPoSezonie[] = [];
  while (wynik.length < O.najwyzej && szansa(r, (O.podstawa[ocena] + (O.renoma * s.renoma) / 100) * O.nastepna ** wynik.length)) {
    const pula = !swoje.length || (obce.length && szansa(r, O.zagranica)) ? obce : swoje;
    if (!pula.length) break;
    const [x] = pula.splice(Math.floor(los(r) * pula.length), 1);
    const [a, b] = O.mnoznik[x!.kraj ? 'zagranica' : 'kraj'];
    wynik.push({ ...x!, mnoznik: Math.round(losZakres(r, a, b) * 20) / 20 });
  }
  return wynik;
}

/** Na początku zimy dzwonią prezesi. Im lepsza renoma, tym częściej. */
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
  wiadomosc(s, `Dzwoni prezes z klubu ${pelnaNazwa(k)} (${nazwaLigi(k)}). Szuka trenera i pyta o Ciebie.`, 'dobra');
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

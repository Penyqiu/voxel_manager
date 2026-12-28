import { TRUDNOSC } from '../config/otoczenie.ts';
import { pustaKronika } from './club/kronika.ts';
import { noweOtoczenie } from './club/otoczenie.ts';
import { PIERWSZY_ROK } from '../config/ligi.ts';
import { wybierzSklad } from './ai/sklad.ts';
import { generujSwiat, type NowyKlubGracza } from './model/generator.ts';
import type { Klub, StanGry, Transakcja, Trudnosc } from './model/typy.ts';
import { noweStrumienie } from './rng/rng.ts';
import { nowyTerminarz } from './season/terminarz.ts';
import { wyznaczCel } from './season/koniec.ts';
import { pierwszaAkademia } from './club/juniorzy.ts';
import { pierwszeRelacje } from './club/relacje.ts';
import { wyznaczRywala } from './season/derby.ts';
import { nowyPuchar } from './season/puchar.ts';
import { odswiezListe } from './club/transfery.ts';
import { kadra, klub, mojaKadra, mojKlub, pelnaNazwa, wiadomosc } from './stan.ts';

export const WERSJA_ZAPISU = 4;

const otwarcie = (s: Pick<StanGry, 'sezon'>, k: Klub): Transakcja[] =>
  k.saldo ? [{ rok: s.sezon.rok, tydzien: s.sezon.tydzien, kwota: k.saldo, kategoria: 'saldo', opis: 'Saldo początkowe' }] : [];

export function nowaGra(seed: string, nowy: NowyKlubGracza, trudnosc: Trudnosc = 'zwykly'): StanGry {
  const strumienie = noweStrumienie(seed);
  const swiat = generujSwiat(strumienie.generator);
  // Gracz przejmuje miejsce przeciętnego klubu B-klasy, żeby start nie zależał od losu.
  const bklasa = swiat.kluby.filter((k) => k.poziom === 8).sort((a, b) => a.ambicja - b.ambicja);
  const moj = bklasa[5]!;
  Object.assign(moj, { ...nowy, saldo: TRUDNOSC[trudnosc].saldo, reputacja: 50 });
  const s: StanGry = {
    wersja: WERSJA_ZAPISU, seed, strumienie, ...swiat,
    sezon: { rok: PIERWSZY_ROK, tydzien: 0, mecze: nowyTerminarz(swiat.kluby, strumienie.generator), kara: 0 },
    klubGracza: moj.id, cel: { miejsce: 6, opis: '' }, niespelnione: 0, transakcje: [], wiadomosci: [],
    lista: [], oferty: [], historiaTransferow: [], wiedza: {}, zdarzenie: null, ostatnieZdarzenia: {},
    efekty: { frekwencja: 1, sila: 0, bezDomu: false }, tygodniePodProgiem: 0, pozyczka: null, pozyczkaUzyta: false,
    ekrany: [], raport: null, koniecGry: null, archiwum: [], kariera: [], samouczek: 0,
    puchar: null, puchary: [], derby: { rywal: 0, bilanse: {}, serie: {} }, relacje: [], poRozmowie: false, tony: [],
    akademia: [], podOpieka: [], trener: { punkty: 0, umiejetnosci: [] },
    trudnosc, portfel: { gotowka: 0, mnoznik: 1, zakupy: [], grill: 0, prosbaRok: 0 }, zaufanie: 50, umowa: null, sztab: [], stale: 0,
    kibice: { nastroj: 50, ulubieniec: 0 }, gazeta: null, znaniTrenerzy: [], ostatniaTaktyka: '', osiagniecia: [], kronika: pustaKronika(), afera: { slady: 0, zgloszenia: 0 },
  };
  s.transakcje = otwarcie(s, moj);
  przejmij(s);
  wiadomosc(s, `Witaj w klubie ${pelnaNazwa(moj)}. Cel zarządu: ${s.cel.opis}.`, 'dobra');
  return s;
}

function przejmij(s: StanGry): void {
  const k = mojKlub(s);
  s.derby = { rywal: 0, bilanse: {}, serie: {} };
  s.poRozmowie = false;
  noweOtoczenie(s);
  pierwszeRelacje(s);
  pierwszaAkademia(s);
  wyznaczRywala(s);
  s.puchar = nowyPuchar(s);
  for (const z of mojaKadra(s)) z.cechyStart = { ...z.cechy };
  k.taktyka = { ...k.taktyka, formacja: '4-4-2', pressing: 0, tempo: 0, nastawienie: 0, ...wybierzSklad(kadra(s, k), '4-4-2'), autoZmiany: true };
  s.cel = wyznaczCel(s);
  odswiezListe(s);
}

/** Po zwolnieniu: gracz obejmuje jeden z trzech zaproponowanych klubów. */
export function wybierzKlub(s: StanGry, id: number): string | null {
  const e = s.ekrany.find((x) => x.typ === 'zwolnienie');
  if (!e || e.typ !== 'zwolnienie') return 'Nie szukasz teraz pracy.';
  if (!e.propozycje.includes(id)) return 'Ten klub nie złożył propozycji.';
  for (const z of mojaKadra(s)) { delete z.trend; delete z.cechyStart; delete z.obietnica; }
  mojKlub(s).budowa = null;
  s.klubGracza = id;
  const k = klub(s, id);
  s.transakcje = otwarcie(s, k);
  s.niespelnione = 0;
  s.tygodniePodProgiem = 0;
  s.pozyczka = null;
  s.oferty = [];
  s.zdarzenie = null;
  s.efekty = { frekwencja: 1, sila: 0, bezDomu: false };
  s.ekrany = [];
  przejmij(s);
  wiadomosc(s, `Nowa praca: ${pelnaNazwa(k)}. Cel zarządu: ${s.cel.opis}.`, 'dobra');
  return null;
}

import { TRUDNOSC } from '../config/otoczenie.ts';
import { pustaKronika } from './club/kronika.ts';
import { noweOtoczenie } from './club/otoczenie.ts';
import { PIERWSZY_ROK } from '../config/ligi.ts';
import { wybierzSklad } from './ai/sklad.ts';
import { generujSwiat, type NowyKlubGracza } from './model/generator.ts';
import { POZYCJE, type Klub, type Kraj, type Scenariusz, type StanGry, type Transakcja, type Trudnosc } from './model/typy.ts';
import { noweStrumienie } from './rng/rng.ts';
import { nowyTerminarz } from './season/terminarz.ts';
import { uzupelnijDoMinimum, wyznaczCel } from './season/koniec.ts';
import { tydzienSwiata } from './season/tydzien.ts';
import { tabelaLigi } from './season/tabela.ts';
import { posprzatajEurope, przepustka, zacznijEurope } from './season/europa.ts';
import { krajGracza, otworzLige, zamknijLige } from './season/zagranica.ts';
import { porzucKlub } from './club/praca.ts';
import { przyznaj } from './club/kronika.ts';
import { zrobMiejsce, zwrocWypozyczonych } from './club/wypozyczenia.ts';
import { progBankructwa } from './club/finanse.ts';
import { BANKRUT, KARA, RYNEK_TRENEROW, SCENARIUSZE, WYCHOWANKOWIE } from '../config/kariera.ts';
import { LIGI } from '../config/ligi.ts';
import { KADRA } from '../config/zawodnicy.ts';
import { losInt, losNormalny, nowyRng, skrot } from './rng/rng.ts';
import { nowyZawodnik } from './model/zawodnik.ts';
import { pierwszaAkademia } from './club/juniorzy.ts';
import { nowyAsystent } from './club/asystent.ts';
import { zwyklaOrganizacja } from './club/organizacja.ts';
import { noweRezerwy } from './club/rezerwy.ts';
import { wyznaczKapitana } from './club/kapitan.ts';
import { nowiSponsorzy } from './club/sponsorzy.ts';
import { pierwszeRelacje } from './club/relacje.ts';
import { wyznaczRywala } from './season/derby.ts';
import { pilnujNemezisa } from './season/nemezis.ts';
import { dotrzymajUmowy, propozycja, zwyklyCel } from './club/negocjacje.ts';
import { nowyPuchar } from './season/puchar.ts';
import { odswiezListe } from './club/transfery.ts';
import { dodajDoKadry, kadra, klub, klubyLigi, mojaKadra, mojKlub, pelnaNazwa, wiadomosc } from './stan.ts';

export const WERSJA_ZAPISU = 17;

const otwarcie = (s: Pick<StanGry, 'sezon'>, k: Klub): Transakcja[] =>
  k.saldo ? [{ rok: s.sezon.rok, tydzien: s.sezon.tydzien, kwota: k.saldo, kategoria: 'saldo', opis: 'Saldo początkowe' }] : [];

export function nowaGra(seed: string, nowy: NowyKlubGracza, trudnosc: Trudnosc = 'zwykly', scenariusz?: Scenariusz): StanGry {
  const strumienie = noweStrumienie(seed);
  const swiat = generujSwiat(strumienie.generator);
  const s: StanGry = {
    wersja: WERSJA_ZAPISU, seed, strumienie, ...swiat,
    sezon: { rok: PIERWSZY_ROK, tydzien: 0, mecze: nowyTerminarz(swiat.kluby, strumienie.generator), kara: 0 },
    klubGracza: 0, cel: { miejsce: 6, opis: '' }, niespelnione: 0, transakcje: [], wiadomosci: [],
    lista: [], oferty: [], historiaTransferow: [], wiedza: {}, zdarzenie: null, ostatnieZdarzenia: {},
    efekty: { frekwencja: 1, sila: 0, bezDomu: false }, tygodniePodProgiem: 0, pozyczka: null, pozyczkaUzyta: false,
    ekrany: [], raport: null, koniecGry: null, archiwum: [], kariera: [], samouczek: 0, odsloniete: scenariusz !== undefined,
    puchar: null, puchary: [], jezyki: {}, lekcje: false, derby: { rywal: 0, bilanse: {}, serie: {} }, relacje: [], poRozmowie: false, tony: [],
    akademia: [], podOpieka: [], trener: { punkty: 0, umiejetnosci: [] },
    trudnosc, portfel: { gotowka: 0, mnoznik: 1, zakupy: [], grill: 0, prosbaRok: 0 }, zaufanie: 50, umowa: null, sztab: [], stale: 0,
    kibice: { nastroj: 50, ulubieniec: 0 }, gazeta: null, znaniTrenerzy: [], ostatniaTaktyka: '', osiagniecia: [], kronika: pustaKronika(), afera: { slady: 0, zgloszenia: 0 },
    pamiecRywali: [], odprawa: null, kapitan: 0, watek: null, wyprawa: null, nemezis: null, oboz: null, gadzety: {}, ostatniGadzet: 0, wies: { stopien: 0, gasnie: false }, hala: null, pucharyHali: [], umowaSponsora: null, ofertySponsorow: [], turniej: null, turnieje: [],
    prezes: { nazwa: '', typ: 'wujek', od: PIERWSZY_ROK }, wybory: null, stoly: {}, rezerwy: noweRezerwy(), organizacja: zwyklaOrganizacja(), analiza: null,
    konferencja: null, prasa: { tydzien: 0, pytania: [] }, prosba: null, prosbyByly: [], transport: 'busy', asystent: nowyAsystent(),
    europa: null, pucharyEuropy: [], renoma: RYNEK_TRENEROW.start, ofertaPracy: null, mistrzowieZagranicy: [], skladyLig: [], pieczatki: [], dawni: [], pozegnanie: null, skrot: null, dawneKluby: [], odwet: {}, scenariusz: scenariusz ? { typ: scenariusz, stan: 'trwa' } : null,
  };
  const moj = scenariusz ? klubScenariusza(s, scenariusz) : przecietny(s, 8);
  Object.assign(moj, { ...nowy, saldo: scenariusz === 'bankrut' ? Math.round(progBankructwa(moj.poziom) * BANKRUT.dlug) : scenariusz === 'kara' ? moj.saldo : TRUDNOSC[trudnosc].saldo, reputacja: 50 });
  s.klubGracza = moj.id;
  s.transakcje = otwarcie(s, moj);
  przejmij(s);
  wiadomosc(s, `Witaj w klubie ${pelnaNazwa(moj)}. Cel zarządu: ${s.cel.opis}.`, 'dobra');
  return s;
}

/** Klub ze środka stawki, żeby start nie zależał od losu. */
const przecietny = (s: StanGry, poziom: 7 | 8): Klub => klubyLigi(s, poziom).sort((a, b) => a.ambicja - b.ambicja)[5]!;

/** Przygotowuje świat pod wyzwanie i wskazuje klub, który dostanie gracz. */
function klubScenariusza(s: StanGry, typ: Scenariusz): Klub {
  const { poziom, tydzien } = SCENARIUSZE[typ];
  if (typ === 'bankrut') {
    // Pół sezonu rozgrywa się bez nas, a my bierzemy klub tuż nad strefą spadku.
    while (s.sezon.tydzien < tydzien) tydzienSwiata(s);
    s.pozyczkaUzyta = true;
    return klub(s, tabelaLigi(s, poziom)[7]!.klub);
  }
  const k = przecietny(s, poziom);
  if (typ === 'kara') {
    s.sezon.kara = KARA;
    return k;
  }
  const r = nowyRng(skrot(s.seed, 'wychowankowie'));
  for (const id of k.kadra) delete s.zawodnicy[id];
  k.kadra = [];
  for (const pozycja of POZYCJE) for (let i = 0; i < KADRA.uklad[pozycja]; i++) {
    const sila = LIGI[poziom].sila + WYCHOWANKOWIE.sila + losNormalny(r, 0, 2.5);
    const z = nowyZawodnik(r, s.nastepnyId++, { pozycja, sila, potencjal: sila + WYCHOWANKOWIE.zapas + losNormalny(r, 0, 3), wiek: losInt(r, ...WYCHOWANKOWIE.wiek), poziom, rok: s.sezon.rok });
    z.wychowanek = true;
    s.zawodnicy[z.id] = z;
    dodajDoKadry(s, z, k);
  }
  return k;
}

function przejmij(s: StanGry): void {
  const k = mojKlub(s);
  s.derby = { rywal: 0, bilanse: {}, serie: {} };
  s.poRozmowie = false;
  noweOtoczenie(s);
  wyznaczKapitana(s, true);
  nowiSponsorzy(s);
  pierwszeRelacje(s);
  pierwszaAkademia(s);
  wyznaczRywala(s);
  s.oboz = null;
  pilnujNemezisa(s);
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
  zmienKlub(s, id, false);
  return null;
}

/** Odejście na własną prośbę do klubu, który zadzwonił. */
export function przyjmijPrace(s: StanGry): string | null {
  const o = s.ofertaPracy;
  if (!o) return 'Telefon już zamilkł.';
  const p = propozycja(s, null)!;
  const cel = zwyklyCel(s, p);
  zmienKlub(s, o.klub, true, klub(s, o.klub).zagranica);
  dotrzymajUmowy(s, p, cel);
  przyznaj(s, 'walizka');
  return null;
}

/** Wybór jednej z propozycji po sezonie. */
export function przyjmijPropozycje(s: StanGry, nr: number): string | null {
  const e = s.ekrany[0];
  const o = e?.typ === 'propozycje' ? e.oferty[nr] : undefined;
  if (!o) return 'Nie ma takiej propozycji.';
  if (o.rozmowa?.odpowiedz === 'koniec') return 'Ten klub wycofał propozycję.';
  const cel = zwyklyCel(s, o);
  zmienKlub(s, o.klub, true, o.kraj);
  dotrzymajUmowy(s, o, cel);
  przyznaj(s, 'walizka');
  if (o.kraj) przyznaj(s, 'paszport');
  return null;
}

function zmienKlub(s: StanGry, id: number, dobrowolnie: boolean, kraj?: Kraj): void {
  const stary = mojKlub(s);
  zwrocWypozyczonych(s, true);
  posprzatajEurope(s);
  porzucKlub(s, dobrowolnie);
  delete s.odwet[id];
  for (const z of mojaKadra(s)) { delete z.trend; delete z.cechyStart; delete z.obietnica; delete z.nauka; }
  if (kraj !== krajGracza(s)) {
    if (krajGracza(s)) zamknijLige(s);
    if (kraj) otworzLige(s, kraj);
    s.lekcje = false;
    // Trener, który wciąż wraca, też umie kupić bilet: siądzie na ławce w nowej lidze.
    if (s.nemezis) s.nemezis.klub = id;
  }
  s.klubGracza = id;
  // Powroty z wypożyczeń mogły przepełnić kadrę, którą przejmuje teraz komputer.
  if (s.kluby.includes(stary)) while (stary.kadra.length > KADRA.maksimum) zrobMiejsce(s, stary);
  if (s.kluby.includes(stary)) uzupelnijDoMinimum(s, stary, nowyRng(skrot(s.seed, 'braki', s.sezon.rok, stary.id)), s.sezon.rok);
  const k = klub(s, id);
  s.transakcje = otwarcie(s, k);
  s.niespelnione = 0;
  s.tygodniePodProgiem = 0;
  s.pozyczka = null;
  s.oferty = [];
  s.zdarzenie = null;
  s.efekty = { frekwencja: 1, sila: 0, bezDomu: false };
  s.ekrany = [];
  s.raport = null;
  s.skrot = null;
  s.ofertaPracy = null;
  przejmij(s);
  // Klub, który obejmujemy latem, zachowuje przepustkę do Europy z zeszłego sezonu.
  const zeszly = k.historia.at(-1);
  const europa = s.sezon.tydzien === 0 && zeszly?.rok === s.sezon.rok - 1 && zeszly.poziom === 1 ? przepustka(zeszly.miejsce) : null;
  if (europa) zacznijEurope(s, europa);
  wiadomosc(s, `Nowa praca: ${pelnaNazwa(k)}. Cel zarządu: ${s.cel.opis}.`, 'dobra');
}

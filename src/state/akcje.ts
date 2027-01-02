import { namow, pozegnajSkromnie, zagrajPozegnanie } from '../sim/club/pozegnanie.ts';
import type { GoscPozegnania, PrezentPozegnania } from '../sim/model/typy.ts';
import { grill, kup, poprosOPodwyzke, wplacDoKlubu, zatrudnij, zwolnijZeSztabu } from '../sim/club/otoczenie.ts';
import { odpowiedzPrasie } from '../sim/events/gazeta.ts';
import { odpowiedzNaKonferencji } from '../sim/events/konferencja.ts';
import { ustawOdprawe } from '../sim/season/odprawa.ts';
import { mianujKapitana } from '../sim/club/kapitan.ts';
import { przerwijNauke, zacznijNauke, type CelNauki } from '../sim/club/nauka.ts';
import { wyslijSkauta } from '../sim/club/wyprawy.ts';
import { podpiszSponsora } from '../sim/club/sponsorzy.ts';
import { typujTurniej } from '../sim/season/turniej.ts';
import { podejrzyj } from '../sim/season/trenerzy.ts';
import { UMIEJETNOSCI, WARIANTY_ROZNEGO, WARIANTY_WOLNEGO, type Region, type Rola, type TypOdprawy, type Umiejetnosc, type Zakup } from '../sim/model/typy.ts';
import { opiekaNadJuniorem, sprzedajJuniora, wezDoKadry } from '../sim/club/juniorzy.ts';
import { pogodz, porozmawiaj } from '../sim/club/relacje.ts';
import { TRENING } from '../config/zawodnicy.ts';
import { ZADANIA } from '../config/zadania.ts';
import { zacznijBudowe } from '../sim/club/stadion.ts';
import { zakresCeny } from '../sim/club/finanse.ts';
import { odpowiedzNaOferteZa, przedluzKontrakt, WYPOZYCZONY, zakazTransferow, zlozOferte, zwolnij, type Klauzula, type Odpowiedz, type WarunkiOferty } from '../sim/club/transfery.ts';
import { wybierzSklad } from '../sim/ai/sklad.ts';
import { rozstrzygnij } from '../sim/events/zdarzenia.ts';
import { przyjmijPrace, przyjmijPropozycje, wybierzKlub } from '../sim/gra.ts';
import { odrzucOfertePracy } from '../sim/club/praca.ts';
import { negocjujPrace } from '../sim/club/negocjacje.ts';
import { ustawLekcje } from '../sim/club/jezyk.ts';
import { oddajNaOgranie, wypozycz } from '../sim/club/wypozyczenia.ts';
import { jedzNaOboz } from '../sim/club/oboz.ts';
import { kupGadzet, naprawGadzet } from '../sim/club/gadzety.ts';
import { postawDiagnoze } from '../sim/club/analiza.ts';
import { posluchaj } from '../sim/club/asystent.ts';
import { wybierzTransport } from '../sim/club/podroz.ts';
import { odpowiedzNaProsbe } from '../sim/club/prosby.ts';
import { ustawOrganizacje } from '../sim/club/organizacja.ts';
import { poprzyjKandydata } from '../sim/club/prezes.ts';
import { objawienieDoKadry, ustawRezerwy } from '../sim/club/rezerwy.ts';
import { ruchPrzyStole } from '../sim/club/stol.ts';
import { meczHali, zapiszNaHale } from '../sim/season/hala.ts';
import { FORMACJE, type WarunkiPracy, type Gadzet, type StylHali, type PlanObozu, type Diagnoza, type OdpowiedzNaProsbe, type Transport, type KtoWRezerwach, type Organizacja, type RuchPrzyStole, type DecyzjaMeczu, type RodzajTreningu, type StanGry, type Taktyka } from '../sim/model/typy.ts';
import { rozegrajTydzien, wezPozyczke } from '../sim/season/tydzien.ts';
import { mojaKadra, mojKlub } from '../sim/stan.ts';

/** Jedyny sposób zmiany stanu gry. */
export type Akcja =
  | { typ: 'ustawTaktyke'; taktyka: Partial<Taktyka> }
  | { typ: 'automatycznySklad' }
  | { typ: 'ustawTrening'; trening: RodzajTreningu }
  | { typ: 'ustawCeneBiletu'; cena: number }
  | { typ: 'zlozOferte'; oferta: WarunkiOferty }
  /** `procent` od następnej sprzedaży w zamian za niższą kwotę teraz. */
  | { typ: 'odpowiedzNaOferte'; oferta: number; zgoda: boolean; procent?: Klauzula }
  | { typ: 'wypozycz' | 'oddajNaOgranie'; zawodnik: number }
  | { typ: 'przyjmijPrace' | 'odrzucPrace' }
  | { typ: 'przyjmijPropozycje'; nr: number }
  | { typ: 'przedluzKontrakt'; zawodnik: number; sezony: 1 | 2 | 3 }
  | { typ: 'zwolnijZawodnika'; zawodnik: number }
  | { typ: 'wystawNaSprzedaz'; zawodnik: number; naSprzedaz: boolean }
  | { typ: 'porozmawiaj'; zawodnik: number }
  | { typ: 'pogodz'; a: number; b: number }
  | { typ: 'juniorDoKadry' | 'sprzedajJuniora'; junior: number }
  | { typ: 'opiekaNadJuniorem'; junior: number; wlacz: boolean }
  | { typ: 'nauczTrenera'; umiejetnosc: Umiejetnosc }
  | { typ: 'kup'; zakup: Zakup }
  | { typ: 'wplacDoKlubu'; kwota: number }
  | { typ: 'grill' | 'poprosOPodwyzke' }
  | { typ: 'zatrudnij' | 'zwolnijZeSztabu'; rola: Rola }
  | { typ: 'podejrzyjRywala'; klub: number }
  | { typ: 'odpowiedzPrasie' | 'odpowiedzNaKonferencji'; wybor: number }
  | { typ: 'ustawOdprawe'; plan: TypOdprawy | null }
  | { typ: 'mianujKapitana' | 'przerwijNauke'; zawodnik: number }
  | { typ: 'zacznijNauke'; zawodnik: number; cel: CelNauki }
  | { typ: 'wyslijSkauta'; region: Region }
  | { typ: 'podpiszSponsora'; oferta: number }
  | { typ: 'typujTurniej'; typy: [number, number, number] }
  | { typ: 'jedzNaOboz'; plan: PlanObozu }
  | { typ: 'kupGadzet' | 'naprawGadzet'; gadzet: Gadzet }
  | { typ: 'zapiszNaHale' }
  | { typ: 'poprzyjKandydata'; kandydat: number | null }
  | { typ: 'ruchPrzyStole'; zawodnik: number; ruch: RuchPrzyStole | 'wstan' }
  | { typ: 'ustawRezerwy'; aktywne: boolean; kto: KtoWRezerwach }
  | { typ: 'objawienieDoKadry'; biore: boolean }
  | { typ: 'ustawOrganizacje'; zmiana: Partial<Pick<Organizacja, 'catering' | 'ochrona' | 'atrakcja'>> }
  | { typ: 'odpowiedzNaProsbe'; odpowiedz: OdpowiedzNaProsbe }
  | { typ: 'wybierzTransport'; transport: Transport }
  | { typ: 'posluchajAsystenta'; nr: number }
  | { typ: 'postawDiagnoze'; diagnoza: Diagnoza }
  | { typ: 'meczHali'; piatka: number[]; styl: StylHali }
  | { typ: 'rozbudujStadion' }
  | { typ: 'wezPozyczke' }
  | { typ: 'rozstrzygnijZdarzenie'; wybor: number }
  | { typ: 'zagrajPozegnanie'; gosc: GoscPozegnania; prezent: PrezentPozegnania }
  | { typ: 'namowWeterana' | 'pozegnajSkromnie' }
  | { typ: 'zamknijEkran' }
  | { typ: 'wybierzKlub'; klub: number }
  | { typ: 'negocjujPrace'; nr: number | null; warunki: WarunkiPracy }
  | { typ: 'ustawLekcje'; tak: boolean }
  | { typ: 'ustawSamouczek'; krok: number }
  | { typ: 'pokazWszystko' }
  | { typ: 'rozegrajKolejke'; decyzje?: DecyzjaMeczu[] };

export interface WynikAkcji {
  blad: string | null;
  odpowiedz?: Odpowiedz;
  /** Czy skłóceni się pogodzili albo zarząd zgodził się na podwyżkę. */
  zgoda?: boolean;
}

const ok: WynikAkcji = { blad: null };
const jako = (blad: string | null): WynikAkcji => ({ blad });

/** Wykonuje akcję na podanym stanie. Przy błędzie stan może być częściowo zmieniony, więc wywołujący odrzuca kopię. */
export function zastosujAkcje(s: StanGry, a: Akcja): WynikAkcji {
  if (s.koniecGry && a.typ !== 'zamknijEkran') return jako('Ta kariera się skończyła.');
  const k = mojKlub(s);
  switch (a.typ) {
    case 'ustawTaktyke': {
      const t = { ...k.taktyka, ...a.taktyka };
      if (!FORMACJE.includes(t.formacja) || t.sklad.length !== 11) return jako('Nieprawidłowe ustawienie.');
      if (![t.pressing, t.tempo, t.nastawienie, t.ostrosc ?? 0, t.linia ?? 0].every((x) => [-1, 0, 1].includes(x))) return jako('Nieprawidłowy suwak.');
      if (!WARIANTY_ROZNEGO.includes(t.wariantRoznego) || !WARIANTY_WOLNEGO.includes(t.wariantWolnego)) return jako('Nieprawidłowy wariant stałego fragmentu.');
      if (t.zadania) {
        const ludzie = Object.values(t.zadania);
        if (Object.keys(t.zadania).some((x) => !(x in ZADANIA)) || ludzie.some((id) => !k.kadra.includes(id))) return jako('Nieprawidłowe zadanie.');
        if (new Set(ludzie).size !== ludzie.length) return jako('Jeden zawodnik może mieć tylko jedno zadanie.');
      }
      k.taktyka = t;
      return ok;
    }
    case 'automatycznySklad':
      k.taktyka = { ...k.taktyka, ...wybierzSklad(mojaKadra(s), k.taktyka.formacja) };
      return ok;
    case 'ustawTrening':
      if (!(a.trening in TRENING)) return jako('Nie ma takiego treningu.');
      k.trening = a.trening;
      return ok;
    case 'ustawCeneBiletu': {
      const [min, max] = zakresCeny(k.poziom);
      if (!Number.isInteger(a.cena) || a.cena < min || a.cena > max) return jako(`Cena biletu musi być od ${min} do ${max} zł.`);
      k.cenaBiletu = a.cena;
      return ok;
    }
    case 'zlozOferte': {
      const w = zlozOferte(s, a.oferta);
      return 'blad' in w ? jako(w.blad) : { blad: null, odpowiedz: w };
    }
    case 'odpowiedzNaOferte': return jako(odpowiedzNaOferteZa(s, a.oferta, a.zgoda, a.procent));
    case 'wypozycz': return jako(wypozycz(s, a.zawodnik));
    case 'oddajNaOgranie': return jako(oddajNaOgranie(s, a.zawodnik));
    case 'przyjmijPrace': return jako(przyjmijPrace(s));
    case 'przyjmijPropozycje': return jako(przyjmijPropozycje(s, a.nr));
    case 'odrzucPrace': return jako(odrzucOfertePracy(s));
    case 'przedluzKontrakt': return jako(przedluzKontrakt(s, a.zawodnik, a.sezony));
    case 'zwolnijZawodnika': return jako(zwolnij(s, a.zawodnik));
    case 'wystawNaSprzedaz': {
      const z = s.zawodnicy[a.zawodnik];
      if (!z || z.klubId !== k.id) return jako('To nie jest zawodnik klubu.');
      if (z.wypozyczenie) return jako(WYPOZYCZONY);
      z.naSprzedaz = a.naSprzedaz;
      return ok;
    }
    case 'porozmawiaj': return jako(porozmawiaj(s, a.zawodnik));
    case 'pogodz': {
      const w = pogodz(s, a.a, a.b);
      return 'blad' in w ? jako(w.blad) : { blad: null, zgoda: w.zgoda };
    }
    case 'juniorDoKadry': return jako(wezDoKadry(s, a.junior));
    case 'sprzedajJuniora': return jako(sprzedajJuniora(s, a.junior));
    case 'opiekaNadJuniorem': return jako(opiekaNadJuniorem(s, a.junior, a.wlacz));
    case 'nauczTrenera':
      if (!UMIEJETNOSCI.includes(a.umiejetnosc)) return jako('Nie ma takiej umiejętności.');
      if (s.trener.umiejetnosci.includes(a.umiejetnosc)) return jako('Już to umiesz.');
      if (s.trener.punkty < 1) return jako('Punkt nauki dostaniesz po zakończonym sezonie.');
      s.trener.punkty--;
      s.trener.umiejetnosci.push(a.umiejetnosc);
      return ok;
    case 'kup': return jako(kup(s, a.zakup));
    case 'wplacDoKlubu': return jako(wplacDoKlubu(s, a.kwota));
    case 'grill': return jako(grill(s));
    case 'poprosOPodwyzke': {
      const w = poprosOPodwyzke(s);
      return 'blad' in w ? jako(w.blad) : { blad: null, zgoda: w.zgoda };
    }
    case 'zatrudnij': return jako(zatrudnij(s, a.rola));
    case 'zwolnijZeSztabu': return jako(zwolnijZeSztabu(s, a.rola));
    case 'podejrzyjRywala': return jako(podejrzyj(s, a.klub));
    case 'ustawOdprawe': return jako(ustawOdprawe(s, a.plan));
    case 'mianujKapitana': return jako(mianujKapitana(s, a.zawodnik));
    case 'zacznijNauke': return jako(zacznijNauke(s, a.zawodnik, a.cel));
    case 'przerwijNauke': return jako(przerwijNauke(s, a.zawodnik));
    case 'wyslijSkauta': return jako(wyslijSkauta(s, a.region));
    case 'typujTurniej': return jako(typujTurniej(s, a.typy));
    case 'podpiszSponsora': return jako(podpiszSponsora(s, a.oferta));
    case 'jedzNaOboz': return jako(jedzNaOboz(s, a.plan));
    case 'kupGadzet': return jako(kupGadzet(s, a.gadzet));
    case 'naprawGadzet': return jako(naprawGadzet(s, a.gadzet));
    case 'poprzyjKandydata': return jako(poprzyjKandydata(s, a.kandydat));
    case 'ruchPrzyStole': return zakazTransferow(s) ? jako('W tym wyzwaniu grasz samymi wychowankami.') : jako(ruchPrzyStole(s, a.zawodnik, a.ruch));
    case 'ustawRezerwy': return jako(ustawRezerwy(s, a.aktywne, a.kto));
    case 'objawienieDoKadry': return jako(objawienieDoKadry(s, a.biore));
    case 'ustawOrganizacje': return jako(ustawOrganizacje(s, a.zmiana));
    case 'odpowiedzNaProsbe': return jako(odpowiedzNaProsbe(s, a.odpowiedz));
    case 'wybierzTransport': return jako(wybierzTransport(s, a.transport));
    case 'posluchajAsystenta': return jako(posluchaj(s, a.nr));
    case 'postawDiagnoze': return jako(postawDiagnoze(s, a.diagnoza));
    case 'zapiszNaHale': return jako(zapiszNaHale(s));
    case 'meczHali': return jako(meczHali(s, a.piatka, a.styl));
    case 'odpowiedzNaKonferencji': return jako(odpowiedzNaKonferencji(s, a.wybor));
    case 'odpowiedzPrasie': return jako(odpowiedzPrasie(s, a.wybor));
    case 'rozbudujStadion': return jako(zacznijBudowe(s, k));
    case 'wezPozyczke': return jako(wezPozyczke(s));
    case 'rozstrzygnijZdarzenie': return jako(rozstrzygnij(s, a.wybor));
    case 'zagrajPozegnanie': return jako(zagrajPozegnanie(s, a.gosc, a.prezent));
    case 'pozegnajSkromnie': return jako(pozegnajSkromnie(s));
    case 'namowWeterana': return namow(s);
    case 'zamknijEkran':
      if (s.ekrany[0]?.typ === 'zwolnienie') return jako('Najpierw wybierz nowy klub.');
      if (!s.koniecGry) s.ekrany.shift();
      return ok;
    case 'negocjujPrace': return jako(negocjujPrace(s, a.nr, a.warunki));
    case 'ustawLekcje': return jako(ustawLekcje(s, a.tak));
    case 'wybierzKlub': return jako(wybierzKlub(s, a.klub));
    case 'ustawSamouczek': s.samouczek = a.krok; return ok;
    case 'pokazWszystko': s.odsloniete = true; return ok;
    case 'rozegrajKolejke': return jako(rozegrajTydzien(s, a.decyzje));
  }
}

/** Wersja bez mutacji: zwraca nowy stan albo błąd i nietknięty stary stan. */
export function wykonaj(stan: StanGry, a: Akcja): WynikAkcji & { stan: StanGry } {
  const kopia = structuredClone(stan);
  const w = zastosujAkcje(kopia, a);
  return w.blad ? { ...w, stan } : { ...w, stan: kopia };
}


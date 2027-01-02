import { POZIOM_KRAJU } from '../../config/zagranica.ts';
import { krajGracza, ligiKraju } from './zagranica.ts';
import { zapamietaj } from '../club/dawni.ts';
import { odejdzPoPozegnaniu } from '../club/pozegnanie.ts';
import { FINANSE, REPUTACJA, ROZBUDOWY, SWIAT, TRENER, ZARZAD } from '../../config/klub.ts';
import { AWANSUJE, KLUBOW_W_LIDZE, LIGI, SPADA } from '../../config/ligi.ts';
import { KADRA, ODEJSCIA } from '../../config/zawodnicy.ts';
import { ZAWOD_ZAWODOWIEC } from '../../content/ludzie.ts';
import { ogranicz } from '../liczby.ts';
import { los, losInt, losNormalny, szansa, wybierz, type Rng } from '../rng/rng.ts';
import { jestZawodowa, nowaKadra, silaKadry } from '../model/generator.ts';
import { miejscowy, nazwaZawodnika, nowyZawodnik, pensjaRynkowa, pusteStaty, silaZawodnika } from '../model/zawodnik.ts';
import { POZIOMY, POZYCJE, type ArchiwumLigi, type CelZarzadu, type EkranPrzelomowy, type Klub, type PodsumowanieSezonu, type Poziom, type Pozycja, type StanGry, type Zawodnik } from '../model/typy.ts';
import { sponsorZaMiejsce, wymaganyStadion } from '../club/finanse.ts';
import { latoAkademii, nowyJunior } from '../club/juniorzy.ts';
import { silaKlubu } from '../club/transfery.ts';
import { nowiSponsorzy } from '../club/sponsorzy.ts';
import { oglosWybory } from '../club/prezes.ts';
import { latoRezerw } from '../club/rezerwy.ts';
import { latoOdwetu } from '../club/odwet.ts';
import { celZRankingu, opiszCel } from '../club/negocjacje.ts';
import { ofertyPoSezonie, zmienRenome } from '../club/praca.ts';
import { odsprzedaze, zwrocWypozyczonych } from '../club/wypozyczenia.ts';
import { posprzatajEurope, przepustka, zacznijEurope } from './europa.ts';
import { celScenariusza, rozliczScenariusz } from './scenariusze.ts';
import { cierpliwosc, poAwansie, sezonOtoczenia } from '../club/otoczenie.ts';
import { osiagnieciaSezonu, przejrzyjKronike } from '../club/kronika.ts';
import { zapomnijZwolnionych } from './trenerzy.ts';
import { jegoMiejsce, latoNemezisa } from './nemezis.ts';
import { dodajDoKadry, kadra, klub, KLUBOW_W_POLSCE, klubyLigi, ksieguj, mojKlub, mojaKadra, najwyzszaLiga, pelnaNazwa, usunZKadry, wiadomosc, zmienMorale } from '../stan.ts';
import { wyznaczRywala } from './derby.ts';
import { nowyPuchar } from './puchar.ts';
import { nowyTerminarz } from './terminarz.ts';
import { strzelcy, tabelaKlubu, tabelaLigi, type WierszTabeli } from './tabela.ts';

export function wyznaczCel(s: StanGry): CelZarzadu {
  const wyzwanie = celScenariusza(s);
  if (wyzwanie) return wyzwanie;
  const k = mojKlub(s);
  const moja = silaKlubu(s, k);
  const ranking = 1 + klubyLigi(s, k.poziom, k.zagranica).filter((x) => x.id !== k.id && silaKlubu(s, x) > moja).length;
  return opiszCel(k.poziom, k.zagranica, celZRankingu(ranking));
}

export function ocenaCelu(cel: CelZarzadu, miejsce: number): PodsumowanieSezonu['ocenaZarzadu'] {
  if (miejsce <= cel.miejsce) return 'spelniony';
  const granica = Math.min(cel.miejsce + ZARZAD.wyraznie, KLUBOW_W_LIDZE - SPADA + 1);
  return miejsce >= granica ? 'wyraznieNiespelniony' : 'niespelniony';
}

/** Trzy kluby słabsze od obecnego: najchętniej z tej samej ligi lub niższej o jedną. */
export function propozycjePracy(s: StanGry, r: Rng): number[] {
  const k = mojKlub(s);
  const moja = silaKlubu(s, k);
  // Po zwolnieniu dzwonią tylko z kraju, także gdy pracowaliśmy za granicą.
  const krajowe = s.kluby.filter((x) => !x.zagranica);
  const slabsze = krajowe
    .filter((x) => x.id !== k.id && x.poziom >= k.poziom)
    .map((x) => ({ id: x.id, poziom: x.poziom, sila: silaKlubu(s, x) }))
    .filter((x) => x.sila < moja)
    .sort((a, b) => a.poziom - b.poziom || b.sila - a.sila);
  let pula = slabsze.filter((x) => x.poziom <= k.poziom + 1);
  if (pula.length < 3) pula = slabsze;
  const wybrane: number[] = [];
  while (wybrane.length < 3 && pula.length) wybrane.push(pula.splice(Math.floor(los(r) * pula.length), 1)[0]!.id);
  // Najsłabszy klub w kraju: zostają trzy najsłabsze pozostałe.
  if (wybrane.length < 3) {
    const reszta = krajowe.filter((x) => x.id !== k.id && !wybrane.includes(x.id)).sort((a, b) => silaKlubu(s, a) - silaKlubu(s, b));
    wybrane.push(...reszta.slice(0, 3 - wybrane.length).map((x) => x.id));
  }
  return wybrane;
}

function archiwizuj(s: StanGry, tabele: Map<Poziom, WierszTabeli[]>): void {
  const ligi: ArchiwumLigi[] = POZIOMY.map((poziom) => {
    const [k] = strzelcy(s, poziom, 1);
    return {
      poziom,
      tabela: tabele.get(poziom)!.map((w) => [w.klub, w.punkty, w.goleZa, w.golePrzeciw]),
      krol: k ? { nazwa: nazwaZawodnika(s.zawodnicy[k.zawodnik]!), klub: k.klub, gole: k.gole } : null,
    };
  });
  s.archiwum.push({ rok: s.sezon.rok, ligi });
}

function nowaUmowa(z: Zawodnik, stary: Poziom, nowy: Poziom, rok: number, r: Rng): void {
  const dlugosc = losInt(r, 0, 2);
  if (!jestZawodowa(nowy)) z.kontrakt.pensja = 0;
  else if (!jestZawodowa(stary)) {
    z.kontrakt = { pensja: pensjaRynkowa(silaZawodnika(z), nowy), doSezonu: rok + dlugosc };
    if (z.wiek >= 19) z.zawod = ZAWOD_ZAWODOWIEC;
  } else {
    // Klauzula w umowie: awans podnosi pensję, spadek ją obniża.
    const st = pensjaRynkowa(silaZawodnika(z), nowy) / pensjaRynkowa(silaZawodnika(z), stary);
    z.kontrakt.pensja = Math.round(z.kontrakt.pensja * st ** FINANSE.klauzula);
  }
}

/** Zmienia ligę klubu wraz ze skutkami dla umów, cen, reputacji i nastrojów. */
function przenies(s: StanGry, k: Klub, nowy: Poziom, r: Rng): void {
  const stary = k.poziom;
  const wGore = nowy < stary;
  k.poziom = nowy;
  k.cenaBiletu = Math.max(1, Math.round((k.cenaBiletu / LIGI[stary].bilet) * LIGI[nowy].bilet));
  // Reputacja jest względem ligi: awansujący zaczyna wyżej jako nowinka, ale niżej w hierarchii.
  k.reputacja = ogranicz(50 + (k.reputacja - 50) * 0.5 + (wGore ? REPUTACJA.awans : REPUTACJA.spadek), 5, 95);
  k.ambicja = (wGore ? SWIAT.beniaminek : SWIAT.spadkowicz) + losNormalny(r, 0, 0.8);
  const zespol = kadra(s, k);
  const prog = LIGI[nowy].sila + 4;
  for (const z of zespol) {
    nowaUmowa(z, stary, nowy, s.sezon.rok + 1, r);
    zmienMorale(z, wGore ? 12 : -14);
    if (!wGore && silaZawodnika(z) > prog && szansa(r, 0.5)) {
      z.chceOdejsc = true;
      if (k.id === s.klubGracza) wiadomosc(s, `${nazwaZawodnika(z)} nie chce grać w niższej lidze i prosi o transfer.`, 'zla');
    } else if (wGore) z.chceOdejsc = false;
  }
}

const konczyKariere = (z: Zawodnik, r: Rng): boolean => {
  const x = los(r);
  return z.wiek >= ODEJSCIA.najpozniej || (z.wiek >= ODEJSCIA.odWieku && x < ODEJSCIA.szansa + (z.wiek - ODEJSCIA.odWieku) * ODEJSCIA.naRok);
};

function usunZGry(s: StanGry, z: Zawodnik): void {
  usunZKadry(s, z);
  delete s.zawodnicy[z.id];
  delete s.wiedza[z.id];
}

/** Lato w klubie gracza: 1-3 odejścia (plus wygasłe umowy) i 2-4 nowych juniorów w akademii. */
function latoGracza(s: StanGry, k: Klub, r: Rng): { odeszli: string[]; juniorzy: string[] } {
  const odeszli: string[] = [];
  // Pożegnany odchodzi na pewno, a namówiony na jeszcze jeden sezon na pewno zostaje.
  const p = s.pozegnanie;
  const weteran = p && s.zawodnicy[p.zawodnik];
  if (weteran && p.stan !== 'zostaje') {
    odeszli.push(`${nazwaZawodnika(weteran)} (${p.stan === 'bylo' ? 'pożegnanie przy pełnych trybunach' : 'koniec kariery'})`);
    odejdzPoPozegnaniu(s, weteran);
    usunZGry(s, weteran);
  }
  s.pozegnanie = null;
  for (const z of kadra(s, k)) {
    if (odeszli.length < 3 && konczyKariere(z, r) && z.id !== p?.zawodnik) {
      odeszli.push(`${nazwaZawodnika(z)} (koniec kariery)`);
      zapamietaj(s, z, 'koniec');
      usunZGry(s, z);
    }
  }
  if (jestZawodowa(k.poziom)) {
    for (const z of kadra(s, k)) if (z.kontrakt.doSezonu <= s.sezon.rok) {
      odeszli.push(`${nazwaZawodnika(z)} (koniec umowy)`);
      zapamietaj(s, z, 'umowa');
      usunZKadry(s, z);
      z.kontrakt.pensja = 0;
    }
  }
  if (!odeszli.length) {
    // Ktoś zawsze się przeprowadza. Zwykle z drugiego szeregu.
    const slabsi = kadra(s, k).filter((z) => z.pozycja !== 'BR' && z.id !== p?.zawodnik).sort((a, b) => silaZawodnika(a) - silaZawodnika(b)).slice(0, 7);
    const z = wybierz(r, slabsi);
    odeszli.push(`${nazwaZawodnika(z)} (przeprowadzka)`);
    zapamietaj(s, z, 'odszedl');
    usunZGry(s, z);
  }
  const akademia = latoAkademii(s, k, r);
  uzupelnijDoMinimum(s, k, r);
  return { odeszli: [...odeszli, ...akademia.odeszli], juniorzy: akademia.juniorzy };
}

/** Kadra gracza nie może spaść poniżej 14 ani zostać bez bramkarza. Zgłasza się ktoś z okolicy. */
export function uzupelnijDoMinimum(s: StanGry, k: Klub, r: Rng, rok = s.sezon.rok + 1): void {
  const dodaj = (p: Pozycja) => {
    const z = nowyZawodnik(r, s.nastepnyId++, { pozycja: p, sila: losNormalny(r, LIGI[k.poziom].sila - 7, 2), poziom: k.poziom, rok });
    z.kontrakt.pensja = pensjaRynkowa(silaZawodnika(z), k.poziom);
    miejscowy(k, z);
    s.zawodnicy[z.id] = z;
    dodajDoKadry(s, z, k);
    if (k.id === s.klubGracza) wiadomosc(s, `Do klubu zgłosił się ${nazwaZawodnika(z)}, bo brakowało ludzi.`);
  };
  const ile = (p: Pozycja) => kadra(s, k).filter((z) => z.pozycja === p).length;
  while (ile('BR') < 1) dodaj('BR');
  while (k.kadra.length < KADRA.minimum) dodaj(ile('OB') < 5 ? 'OB' : ile('PO') < 5 ? 'PO' : 'NA');
}

/** Lato w klubie AI: odejścia, uzupełnienia i powolne dążenie do ambicji klubu. */
function latoAI(s: StanGry, k: Klub, r: Rng): void {
  for (const z of kadra(s, k)) if (konczyKariere(z, r)) usunZGry(s, z);
  const poz = LIGI[k.poziom];
  const cel = poz.sila + k.ambicja;
  // Zbyt dobrzy odchodzą, na przykład po spadku. Trafiają na rynek.
  for (let i = 0; i < 5 && silaKadry(kadra(s, k)) > cel + 1; i++) {
    const naj = kadra(s, k).filter((z) => z.pozycja !== 'BR' || i === 4).sort((a, b) => silaZawodnika(b) - silaZawodnika(a))[0]!;
    usunZKadry(s, naj);
    naj.kontrakt.pensja = 0;
  }
  while (k.kadra.length > KADRA.docelowa - 2) {
    const zb = kadra(s, k).filter((z) => kadra(s, k).filter((x) => x.pozycja === z.pozycja).length > KADRA.uklad[z.pozycja]);
    if (!zb.length) break;
    usunZGry(s, zb.reduce((a, z) => (silaZawodnika(z) + z.potencjal < silaZawodnika(a) + a.potencjal ? z : a)));
  }
  const dodaj = (p: Pozycja, sila: number) => {
    const wolny = Object.values(s.zawodnicy).find((z) => z.klubId === null && z.pozycja === p && z.wiek < 32 && Math.abs(silaZawodnika(z) - sila) < 1.2);
    const z = wolny ?? miejscowy(k, nowyZawodnik(r, s.nastepnyId++, { pozycja: p, sila, poziom: k.poziom, rok: s.sezon.rok + 1, wiek: losInt(r, 19, 28) }));
    z.kontrakt = { pensja: pensjaRynkowa(silaZawodnika(z), k.poziom), doSezonu: s.sezon.rok + 1 + losInt(r, 0, 2) };
    s.zawodnicy[z.id] = z;
    dodajDoKadry(s, z, k);
  };
  const junior = nowyJunior(s, k, r);
  s.zawodnicy[junior.id] = junior;
  dodajDoKadry(s, junior, k);
  for (const p of POZYCJE) {
    while (kadra(s, k).filter((z) => z.pozycja === p).length < KADRA.uklad[p]) dodaj(p, losNormalny(r, cel - 1.5, 2.6));
  }
  // Za słaby klub wymienia najsłabsze ogniwa jedenastki.
  for (let i = 0; i < 9 && silaKadry(kadra(s, k)) < cel - 0.6; i++) {
    const jedenastka = POZYCJE.flatMap((p) => kadra(s, k).filter((z) => z.pozycja === p).sort((a, b) => silaZawodnika(b) - silaZawodnika(a)).slice(0, { BR: 1, OB: 4, PO: 4, NA: 2 }[p]));
    const slaby = jedenastka.reduce((a, z) => (silaZawodnika(z) < silaZawodnika(a) ? z : a));
    const p = slaby.pozycja;
    const rez = kadra(s, k).filter((z) => z.pozycja === p).reduce((a, z) => (silaZawodnika(z) < silaZawodnika(a) ? z : a));
    usunZGry(s, rez);
    dodaj(p, losNormalny(r, cel + 1, 1.5));
  }
  for (const z of kadra(s, k)) {
    if (z.kontrakt.doSezonu <= s.sezon.rok) z.kontrakt = { pensja: pensjaRynkowa(silaZawodnika(z), k.poziom), doSezonu: s.sezon.rok + 1 + losInt(r, 0, 2) };
    z.chceOdejsc = false;
    z.naSprzedaz = false;
  }
  // Fundusz płac mieści się w przychodach ligi.
  const fundusz = kadra(s, k).reduce((a, z) => a + z.kontrakt.pensja, 0);
  const limit = poz.przychod * 0.56;
  if (fundusz > limit) for (const z of kadra(s, k)) z.kontrakt.pensja = Math.round((z.kontrakt.pensja * limit) / fundusz);
  if (k.stadion < wymaganyStadion(k.poziom) && k.saldo >= ROZBUDOWY[k.stadion]!.koszt * 1.1) {
    k.saldo -= ROZBUDOWY[k.stadion]!.koszt;
    k.stadion++;
  }
  k.saldo = Math.min(k.saldo, Math.round(poz.przychod * SWIAT.rezerwa));
}

function reaktywuj(s: StanGry, k: Klub, r: Rng): void {
  for (const z of kadra(s, k)) usunZGry(s, z);
  for (const z of nowaKadra(r, () => s.nastepnyId++, LIGI[8].sila - 2, 8, s.sezon.rok + 1)) {
    s.zawodnicy[z.id] = z;
    dodajDoKadry(s, z, k);
  }
  Object.assign(k, { saldo: FINANSE.saldoStartowe, reputacja: 40, ambicja: -1, ostatniWBKlasie: false, sponsor: 1 });
}

/** Reputacja, sponsorzy, nagrody i historia każdego klubu. Zwraca kluby rozwiązane po drugim ostatnim miejscu w B-klasie. */
function podsumujKluby(s: StanGry, tabele: Iterable<readonly [Poziom, WierszTabeli[]]>): Set<number> {
  const rozwiazane = new Set<number>();
  for (const [poziom, t] of tabele) {
    t.forEach((w, i) => {
      const k = s.kluby[w.klub - 1]!;
      // Kary za ostatnie miejsce dotyczą tylko polskiej B-klasy.
      const bKlasa = poziom === 8 && !k.zagranica;
      k.historia.push({ rok: s.sezon.rok, poziom, miejsce: i + 1, punkty: w.punkty });
      if (k.historia.length > 30) k.historia.shift();
      const nagroda = FINANSE.nagrody[i];
      if (nagroda) ksieguj(s, k, LIGI[poziom].przychod * nagroda, 'nagroda', `Nagroda za ${i + 1}. miejsce`);
      k.reputacja = ogranicz(k.reputacja + (50 - k.reputacja) * REPUTACJA.powrot + (5.5 - (i + 1)) * REPUTACJA.naMiejsce, 5, 95);
      // Sponsor, który porzucił ostatni klub B-klasy, nie znika: połowę jego pieniędzy dzielą między siebie pozostali.
      k.sponsor = sponsorZaMiejsce(i + 1) + (bKlasa ? sponsorZaMiejsce(KLUBOW_W_LIDZE) / 2 / (KLUBOW_W_LIDZE - 1) : 0);
      if (najwyzszaLiga(k) && i === 0) {
        k.tytuly++;
        k.reputacja = Math.min(95, k.reputacja + REPUTACJA.mistrz);
      }
      if (bKlasa && i === KLUBOW_W_LIDZE - 1) {
        if (k.ostatniWBKlasie) rozwiazane.add(k.id);
        k.ostatniWBKlasie = true;
        k.sponsor = 0;
        k.reputacja = ogranicz(k.reputacja + REPUTACJA.ostatniWBKlasie, 5, 95);
      } else k.ostatniWBKlasie = false;
    });
  }
  return rozwiazane;
}

/** Awanse i spadki liczone ze starych tabel, zanim ktokolwiek zmieni ligę. Poza najwyższą ligę nikt nie awansuje, a z najniższej nikt nie spada. */
export function ruchyMiedzyLigami(tabele: ReadonlyMap<Poziom, WierszTabeli[]>): Map<number, Poziom> {
  const ruchy = new Map<number, Poziom>();
  for (const [poziom, t] of tabele) {
    if (tabele.has((poziom - 1) as Poziom)) for (const w of t.slice(0, AWANSUJE)) ruchy.set(w.klub, (poziom - 1) as Poziom);
    if (tabele.has((poziom + 1) as Poziom)) for (const w of t.slice(-SPADA)) ruchy.set(w.klub, (poziom + 1) as Poziom);
  }
  return ruchy;
}

function noweStatystyki(s: StanGry): void {
  for (const z of Object.values(s.zawodnicy)) {
    z.wiek++;
    z.goleKariera += z.stat.gole;
    z.meczeKariera += z.stat.mecze;
    z.stat = pusteStaty();
    z.zolte = 0;
    z.zawieszenie = 0;
    z.kontuzja = Math.max(0, z.kontuzja - 6);
    z.nieobecny = Math.max(0, z.nieobecny - 6);
    z.kondycja = Math.max(z.kondycja, 85);
    z.morale += (50 - z.morale) * 0.4;
    if (z.klubId === null && z.wiek > 34) delete s.zawodnicy[z.id];
  }
}

type Lato = { odeszli: string[]; juniorzy: string[] };

/** Od najniższej ligi w górę: wyższe kluby mogą zabrać tych, którzy przerośli niższe. */
function latoKlubow(s: StanGry, ruszeni: ReadonlyMap<number, Poziom>, reaktywowane: ReadonlySet<number>, r: Rng): Lato {
  let lato: Lato = { odeszli: [], juniorzy: [] };
  for (const poziom of [...POZIOMY].reverse()) {
    for (const k of klubyLigi(s, poziom)) {
      if (k.id === s.klubGracza) { lato = latoGracza(s, k, r); continue; }
      if (reaktywowane.has(k.id)) reaktywuj(s, k, r);
      if (!ruszeni.has(k.id)) k.ambicja = ogranicz(k.ambicja * SWIAT.ambicjaPamiec + losNormalny(r, 0, SWIAT.ambicjaSzum), -SWIAT.ambicjaMax, SWIAT.ambicjaMax);
      latoAI(s, k, r);
    }
  }
  for (const k of s.kluby.slice(KLUBOW_W_POLSCE).sort((a, b) => b.poziom - a.poziom || a.id - b.id)) {
    if (k.id === s.klubGracza) { lato = latoGracza(s, k, r); continue; }
    if (!ruszeni.has(k.id)) k.ambicja = ogranicz(k.ambicja * SWIAT.ambicjaPamiec + losNormalny(r, 0, SWIAT.ambicjaSzum), -SWIAT.ambicjaMax, SWIAT.ambicjaMax);
    latoAI(s, k, r);
  }
  return lato;
}

export function zakonczSezon(s: StanGry): void {
  const r = s.strumienie.rozwoj;
  const rok = s.sezon.rok;
  const tabele = new Map(POZIOMY.map((p) => [p, tabelaLigi(s, p)]));
  archiwizuj(s, tabele);
  const kraj = krajGracza(s);
  const zagraniczne = new Map(kraj ? ligiKraju(kraj).map((p) => [p, tabelaLigi(s, p, kraj)]) : []);
  if (kraj) s.mistrzowieZagranicy.push({ rok, kraj, klub: pelnaNazwa(klub(s, zagraniczne.get(POZIOM_KRAJU[kraj])![0]!.klub)) });
  const gracz = s.klubGracza ? ocenSezonGracza(s) : null;
  const jego = gracz ? jegoMiejsce(s) : null;
  const rozwiazane = podsumujKluby(s, [...tabele, ...zagraniczne]);
  const ruchy = new Map([...ruchyMiedzyLigami(tabele), ...ruchyMiedzyLigami(zagraniczne)]);

  const naSzczycie = !!gracz && najwyzszaLiga(gracz.moj);
  let zwolniony = false;
  if (gracz) {
    const { moj, wiersz, miejsce, ocena } = gracz;
    const rozwiazany = rozwiazane.has(moj.id);
    const cel = ruchy.get(moj.id);
    s.niespelnione = ocena === 'wyraznieNiespelniony' ? s.niespelnione + 1 : 0;
    latoRezerw(s);
    sezonOtoczenia(s, ocena);
    zmienRenome(s, ocena);
    zwolniony = !rozwiazany && s.niespelnione > 0 && s.niespelnione >= cierpliwosc(s);
    przejrzyjKronike(s);
    osiagnieciaSezonu(s, !!cel && cel < moj.poziom);
    const wydarzenie = rozwiazany ? 'rozwiazanie' : zwolniony ? 'zwolnienie' : naSzczycie && miejsce === 1 ? 'mistrzostwo'
      : cel ? (cel < moj.poziom ? 'awans' : 'spadek') : '';
    s.kariera.push({ rok, klub: pelnaNazwa(moj), poziom: moj.poziom, miejsce, punkty: wiersz.punkty, wydarzenie, ...(moj.zagranica && { kraj: moj.zagranica }) });
    if (wydarzenie === 'mistrzostwo') zmienRenome(s, 'mistrz');
    else if (wydarzenie === 'awans' || wydarzenie === 'spadek' || wydarzenie === 'zwolnienie') zmienRenome(s, wydarzenie);
    if (rozwiazany) {
      s.koniecGry = 'rozwiazanie';
      s.ekrany = [{ typ: 'rozwiazanie', rok, klub: pelnaNazwa(moj), poziom: moj.poziom, saldo: moj.saldo }];
      return;
    }
  }
  // Po podsumowaniach, żeby statystyki i kronika widziały kadrę z końca sezonu.
  zwrocWypozyczonych(s, true);
  posprzatajEurope(s);
  const mojPoziom = gracz?.moj.poziom;
  for (const [id, nowy] of ruchy) przenies(s, s.kluby[id - 1]!, nowy, r);
  noweStatystyki(s);
  odsprzedaze(s);
  const lato = latoKlubow(s, ruchy, rozwiazane, r);
  s.sezon = { rok: rok + 1, tydzien: 0, mecze: nowyTerminarz(s.kluby, s.strumienie.generator), kara: 0 };
  s.oferty = [];
  s.raport = null;
  s.stoly = {};
  s.analiza = null;
  if (!gracz) return;

  const { moj, wiersz, miejsce } = gracz;
  const wspolne = { rok, klub: pelnaNazwa(moj), miejsce, punkty: wiersz.punkty };
  const ekrany: EkranPrzelomowy[] = [{
    typ: 'koniecSezonu',
    dane: { rok, poziom: mojPoziom!, ...(moj.zagranica && { kraj: moj.zagranica }), miejsce, punkty: wiersz.punkty, cel: s.cel, ocenaZarzadu: gracz.ocena, bilans: gracz.bilans(), krolStrzelcow: gracz.krolStrzelcow, najlepszy: gracz.najlepszy, ...lato },
  }];
  if (naSzczycie && miejsce === 1) ekrany.push({ typ: 'mistrzostwo', ...wspolne, poziom: mojPoziom!, ...(moj.zagranica && { kraj: moj.zagranica }) });
  if (ruchy.has(moj.id)) ekrany.push({ typ: moj.poziom < mojPoziom! ? 'awans' : 'spadek', ...wspolne, poziom: moj.poziom, ...(moj.zagranica && { kraj: moj.zagranica }) });
  const wyzwanie = rozliczScenariusz(s, miejsce);
  if (wyzwanie) ekrany.push({ typ: 'scenariusz', rok, klub: pelnaNazwa(moj), poziom: mojPoziom!, ...wyzwanie });
  s.transakcje = streszczTransakcje(s);
  for (const z of mojaKadra(s)) z.cechyStart = { ...z.cechy };
  s.cel = wyznaczCel(s);
  nowiSponsorzy(s);
  oglosWybory(s);
  s.trener.punkty += TRENER.naSezon;
  if (moj.poziom < mojPoziom!) poAwansie(s);
  zapomnijZwolnionych(s);
  latoOdwetu(s);
  wyznaczRywala(s);
  latoNemezisa(s, miejsce, mojPoziom!, jego);
  s.puchar = nowyPuchar(s);
  const europa = mojPoziom === 1 && !zwolniony ? przepustka(miejsce) : null;
  if (europa) zacznijEurope(s, europa);
  if (zwolniony) ekrany.push({ typ: 'zwolnienie', rok, klub: pelnaNazwa(moj), poziom: moj.poziom, propozycje: propozycjePracy(s, r) });
  const oferty = zwolniony ? [] : ofertyPoSezonie(s, gracz.ocena);
  if (oferty.length) ekrany.push({ typ: 'propozycje', rok, klub: pelnaNazwa(moj), poziom: moj.poziom, oferty });
  s.ekrany = ekrany;
}

/** Dane do podsumowania, zebrane zanim statystyki sezonu zostaną wyzerowane. */
function ocenSezonGracza(s: StanGry) {
  const rok = s.sezon.rok;
  const moj = mojKlub(s);
  const t = tabelaKlubu(s, moj.id);
  const wiersz = t.find((w) => w.klub === moj.id)!;
  const miejsce = t.indexOf(wiersz) + 1;
  const [krol] = strzelcy(s, moj.poziom, 1, moj.zagranica);
  const srednia = (z: Zawodnik) => z.stat.sumaOcen / z.stat.mecze;
  const naj = mojaKadra(s).filter((z) => z.stat.mecze >= 6).sort((a, b) => srednia(b) - srednia(a))[0];
  return {
    moj, wiersz, miejsce,
    ocena: ocenaCelu(s.cel, miejsce),
    krolStrzelcow: krol ? { nazwa: nazwaZawodnika(s.zawodnicy[krol.zawodnik]!), klub: pelnaNazwa(s.kluby[krol.klub - 1]!), gole: krol.gole } : null,
    najlepszy: naj ? { nazwa: nazwaZawodnika(naj), ocena: Math.round(srednia(naj) * 10) / 10 } : null,
    // Liczone na końcu, żeby objęło też nagrodę za miejsce.
    bilans: () => s.transakcje.filter((x) => x.rok === rok && x.kategoria !== 'saldo').reduce((a, x) => a + x.kwota, 0),
  };
}

/** Zostawia transakcje z dwóch ostatnich sezonów, starsze zamienia w jedną pozycję. Suma się nie zmienia. */
export function streszczTransakcje(s: StanGry): StanGry['transakcje'] {
  const od = s.sezon.rok - 2;
  const stare = s.transakcje.filter((t) => t.rok < od);
  if (!stare.length) return s.transakcje;
  const kwota = stare.reduce((a, t) => a + t.kwota, 0);
  return [{ rok: od - 1, tydzien: 25, kwota, kategoria: 'saldo', opis: 'Saldo z wcześniejszych sezonów' }, ...s.transakcje.filter((t) => t.rok >= od)];
}

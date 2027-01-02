import { LIGI } from '../../config/ligi.ts';
import { KADRA } from '../../config/zawodnicy.ts';
import { KIBICE, PORTFEL, STALE, SZTAB, TRUDNOSC, ZADANIA_ZARZADU as Z, ZAUFANIE } from '../../config/otoczenie.ts';
import { osoba } from '../model/osoba.ts';
import { OPIS_ROLI, OPIS_ZAKUPU } from '../../content/otoczenie.ts';
import { ogranicz, okraglaKwota } from '../liczby.ts';
import { losNormalny, nowyRng, skrot, szansa, wybierz } from '../rng/rng.ts';
import { nazwaZawodnika, nowyZawodnik, pensjaRynkowa, silaZawodnika } from '../model/zawodnik.ts';
import type { Mecz, Poziom, Rola, StanGry, Umowa, Zakup, Zawodnik } from '../model/typy.ts';
import { dodajDoKadry, ksieguj, mojaKadra, mojKlub, tydzienBezwzgledny, wiadomosc, zmienMorale } from '../stan.ts';
import { jestDerby } from '../season/derby.ts';
import { nowaWies, premiaWsi } from './wies.ts';
import { nowyAsystent } from './asystent.ts';
import { zwyklaOrganizacja } from './organizacja.ts';
import { zastanyPrezes } from './prezes.ts';
import { noweRezerwy } from './rezerwy.ts';
import { odejscieLidera } from './kapitan.ts';
import { skalujKwote } from './finanse.ts';

export const ma = (s: StanGry, z: Zakup): boolean => s.portfel.zakupy.includes(z);
export const maWSztabie = (s: StanGry, r: Rola): boolean => s.sztab.some((x) => x.rola === r);

/** Wszystko, co należy do klubu, a nie do trenera. Wołane na starcie gry i po zmianie pracy. */
export function noweOtoczenie(s: StanGry): void {
  s.zaufanie = TRUDNOSC[s.trudnosc].zaufanie;
  s.portfel.mnoznik = 1;
  s.umowa = null;
  s.sztab = [];
  s.stale = STALE.start;
  s.kibice = { nastroj: KIBICE.start, ulubieniec: 0 };
  s.gazeta = null;
  s.znaniTrenerzy = [];
  s.ostatniaTaktyka = '';
  s.pamiecRywali = [];
  s.odprawa = null;
  s.kapitan = 0;
  s.watek = null;
  s.wyprawa = null;
  s.wies = nowaWies(s);
  s.hala = null;
  s.prezes = zastanyPrezes(s.seed, s.klubGracza, s.sezon.rok, mojKlub(s).zagranica);
  s.wybory = null;
  s.stoly = {};
  s.rezerwy = noweRezerwy();
  s.organizacja = zwyklaOrganizacja();
  s.analiza = null;
  s.konferencja = null;
  s.pozegnanie = null;
  s.prosba = null;
  s.prosbyByly = [];
  s.transport = 'busy';
  s.asystent = nowyAsystent();
}

/* ---------- Zaufanie zarządu ---------- */

export function zmienZaufanie(s: StanGry, ile: number): void {
  s.zaufanie = ogranicz(s.zaufanie + ile * (ile < 0 && ma(s, 'garnitur') ? 0.8 : 1), 0, 100);
}

/** Ile wyraźnie nieudanych sezonów z rzędu kończy się zwolnieniem. */
export const cierpliwosc = (s: StanGry): number => (s.zaufanie < ZAUFANIE.prog ? 1 : TRUDNOSC[s.trudnosc].cierpliwosc);

/* ---------- Portfel trenera ---------- */

export const pensjaPodstawowa = (poziom: Poziom): number => LIGI[poziom].przychod * PORTFEL.udzial;
/** Roczna pensja trenera. Płaci ją klub. */
export const pensjaTrenera = (s: StanGry): number => Math.round(pensjaPodstawowa(mojKlub(s).poziom) * s.portfel.mnoznik);
export const kosztGrilla = (s: StanGry): number => okraglaKwota(pensjaPodstawowa(mojKlub(s).poziom) * PORTFEL.grill.koszt);
export const szansaPodwyzki = (s: StanGry): number =>
  ogranicz(s.zaufanie / 100 - 0.1 + (ma(s, 'garnitur') ? PORTFEL.garnitur : 0), 0.05, 0.9);

export const powodBrakuPodwyzki = (s: StanGry): string | null =>
  s.portfel.mnoznik >= PORTFEL.najwyzej ? 'Więcej w tym klubie nie dostaniesz.'
    : s.portfel.prosbaRok === s.sezon.rok ? 'O podwyżkę możesz prosić raz w sezonie.' : null;

export function poprosOPodwyzke(s: StanGry): { blad: string } | { zgoda: boolean } {
  const powod = powodBrakuPodwyzki(s);
  if (powod) return { blad: powod };
  const zgoda = szansa(nowyRng(skrot(s.seed, 'podwyzka', s.sezon.rok, s.sezon.tydzien)), szansaPodwyzki(s));
  s.portfel.prosbaRok = s.sezon.rok;
  if (zgoda) s.portfel.mnoznik = Math.min(PORTFEL.najwyzej, s.portfel.mnoznik + PORTFEL.podwyzka);
  else zmienZaufanie(s, PORTFEL.odmowa);
  wiadomosc(s, zgoda ? 'Zarząd zgodził się na podwyżkę dla trenera.' : 'Zarząd odmówił podwyżki. Prezes długo oglądał buty trenera.', zgoda ? 'dobra' : 'zla');
  return { zgoda };
}

export function kup(s: StanGry, z: Zakup): string | null {
  const o = OPIS_ZAKUPU[z];
  if (!o) return 'Tego nie ma w sprzedaży.';
  if (ma(s, z)) return 'Już to masz.';
  if (s.portfel.gotowka < o.cena) return 'Nie masz tylu prywatnych pieniędzy.';
  s.portfel.gotowka -= o.cena;
  s.portfel.zakupy.push(z);
  if (z === 'licencja2' || z === 'licencja1' || z === 'licencjaPro') s.trener.punkty++;
  return null;
}

export const powodBrakuGrilla = (s: StanGry): string | null =>
  tydzienBezwzgledny(s) - s.portfel.grill < PORTFEL.grill.coTygodni ? 'Drużyna jeszcze trawi poprzedniego grilla.'
    : s.portfel.gotowka < kosztGrilla(s) ? 'Nie masz tylu prywatnych pieniędzy.' : null;

export function grill(s: StanGry): string | null {
  const powod = powodBrakuGrilla(s);
  if (powod) return powod;
  s.portfel.gotowka -= kosztGrilla(s);
  s.portfel.grill = tydzienBezwzgledny(s);
  for (const z of mojaKadra(s)) zmienMorale(z, PORTFEL.grill.morale);
  return null;
}

export function wplacDoKlubu(s: StanGry, kwota: number): string | null {
  if (!Number.isInteger(kwota) || kwota <= 0) return 'Kwota musi być liczbą całkowitą.';
  if (kwota > s.portfel.gotowka) return 'Nie masz tylu prywatnych pieniędzy.';
  s.portfel.gotowka -= kwota;
  ksieguj(s, mojKlub(s), kwota, 'trener', 'Wpłata od trenera');
  return null;
}

/* ---------- Sztab ---------- */

/** Roczna pensja członka sztabu. */
export const pensjaRoli = (r: Rola, poziom: Poziom): number => Math.round(LIGI[poziom].przychod * SZTAB.role[r].pensja);
export const kosztSztabu = (s: StanGry): number => s.sztab.reduce((a, x) => a + pensjaRoli(x.rola, mojKlub(s).poziom), 0);
export const odprawaRoli = (s: StanGry, r: Rola): number => Math.round((pensjaRoli(r, mojKlub(s).poziom) * SZTAB.odprawa) / 26);

/** Kandydat na dane miejsce. Co sezon zgłasza się ktoś inny. */
export function kandydat(s: StanGry, r: Rola): string {
  const rng = nowyRng(skrot(s.seed, 'sztab', r, s.klubGracza, s.sezon.rok));
  return osoba(rng, mojKlub(s).zagranica);
}

export function zatrudnij(s: StanGry, r: Rola): string | null {
  if (!(r in SZTAB.role)) return 'Nie ma takiej roli.';
  if (maWSztabie(s, r)) return 'To miejsce jest już zajęte.';
  if (s.sztab.length >= SZTAB.miejsc) return `Klub stać najwyżej na ${SZTAB.miejsc} osoby w sztabie.`;
  if (mojKlub(s).saldo < 0) return 'Klub jest pod kreską i nikogo nie zatrudni.';
  s.sztab.push({ rola: r, nazwa: kandydat(s, r) });
  if (r === 'asystent') s.asystent = nowyAsystent();
  return null;
}

export function zwolnijZeSztabu(s: StanGry, r: Rola): string | null {
  if (!maWSztabie(s, r)) return 'Nikt nie zajmuje tego miejsca.';
  ksieguj(s, mojKlub(s), -odprawaRoli(s, r), 'sztab', `Odprawa: ${OPIS_ROLI[r].nazwa.toLowerCase()}`);
  s.sztab = s.sztab.filter((x) => x.rola !== r);
  if (r === 'asystent') s.asystent = nowyAsystent();
  return null;
}

/* ---------- Kibice ---------- */

export function zmienNastroj(s: StanGry, ile: number): void {
  s.kibice.nastroj = ogranicz(s.kibice.nastroj + ile, 0, 100);
}
export const mnoznikKibicow = (s: StanGry): number =>
  (KIBICE.frekwencja.od + ((KIBICE.frekwencja.do - KIBICE.frekwencja.od) * s.kibice.nastroj) / 100) * premiaWsi(s, 'kibice');
/** Punkty siły u siebie: śpiew niesie, gwizdy ciążą. */
export const doping = (s: StanGry): number =>
  s.kibice.nastroj >= KIBICE.doping.od ? KIBICE.doping.sila : s.kibice.nastroj <= KIBICE.gwizdy.od ? KIBICE.gwizdy.sila : 0;

function sympatia(z: Zawodnik): number {
  const ocena = z.stat.mecze ? z.stat.sumaOcen / z.stat.mecze - 6 : 0;
  return z.stat.gole * 1.5 + z.stat.asysty * 0.8 + z.stat.mecze * 0.3 + ocena * 3 + (z.wychowanek ? 4 : 0) + Math.min(6, z.goleKariera / 10);
}

function wybierzIdola(s: StanGry): void {
  const obecny = s.zawodnicy[s.kibice.ulubieniec];
  const naj = mojaKadra(s).reduce((a, z) => (sympatia(z) > sympatia(a) ? z : a));
  if (obecny?.klubId === s.klubGracza && sympatia(naj) < sympatia(obecny) + KIBICE.idolPrzewaga) return;
  const nowy = sympatia(naj) >= KIBICE.idolMinimum ? naj.id : 0;
  if (nowy && nowy !== s.kibice.ulubieniec) wiadomosc(s, `Kibice mają nowego ulubieńca: ${nazwaZawodnika(naj)}. Dzieci noszą jego numer na plecach.`, 'dobra');
  s.kibice.ulubieniec = nowy;
}

/** Klub sam pozbył się zawodnika. Jeśli był ulubieńcem kibiców, będzie protest. */
export function pozegnanie(s: StanGry, z: Zawodnik): void {
  odejscieLidera(s, z);
  if (s.umowa?.typ === 'siostrzeniec' && s.umowa.zawodnik === z.id) rozliczUmowe(s, false);
  if (!z.id || z.id !== s.kibice.ulubieniec) return;
  const k = mojKlub(s);
  s.kibice.ulubieniec = 0;
  zmienNastroj(s, KIBICE.sprzedazIdola);
  k.reputacja = ogranicz(k.reputacja + KIBICE.sprzedazIdolaReputacja, 0, 100);
  wiadomosc(s, `Protest pod remizą: kibice nie wybaczą, że odszedł ${nazwaZawodnika(z)}. Na mecze przyjdzie mniej ludzi.`, 'zla');
}

/* ---------- Umowy z prezesem i sponsorem ---------- */

export const derbyPrzedNami = (s: StanGry): boolean => s.sezon.mecze.some((m) => !m.wynik && jestDerby(s, m));

export function dodajSiostrzenca(s: StanGry, wystepy: number): void {
  const k = mojKlub(s);
  if (k.kadra.length >= KADRA.maksimum) return;
  const r = nowyRng(skrot(s.seed, 'siostrzeniec', s.sezon.rok, s.sezon.tydzien));
  const z = nowyZawodnik(r, s.nastepnyId++, {
    pozycja: wybierz(r, ['OB', 'PO', 'NA'] as const), sila: losNormalny(r, LIGI[k.poziom].sila - 7, 1.5), wiek: 19, poziom: k.poziom, rok: s.sezon.rok,
  });
  z.kontrakt = { pensja: Math.round(pensjaRynkowa(silaZawodnika(z), k.poziom)), doSezonu: s.sezon.rok + 1 };
  s.zawodnicy[z.id] = z;
  dodajDoKadry(s, z, k);
  s.umowa = { typ: 'siostrzeniec', zawodnik: z.id, cel: wystepy, licznik: 0, zostalo: Z.siostrzeniec.mecze };
}

export function podpiszUmowe(s: StanGry, typ: 'derby' | 'gole'): void {
  s.umowa = typ === 'derby' ? { typ, cel: 1, licznik: 0, zostalo: 1 } : { typ, cel: Z.gole.cel, licznik: 0, zostalo: Z.gole.mecze };
}

export function opisUmowy(s: StanGry, u: Umowa): string {
  if (u.typ === 'derby') return 'Obietnica dla sponsora: wygrać najbliższe derby w lidze.';
  if (u.typ === 'gole') return `Obietnica dla sponsora: ${u.cel} goli. Jest ${u.licznik}, zostało meczów ligowych: ${u.zostalo}.`;
  const z = s.zawodnicy[u.zawodnik!];
  return `Obietnica dla prezesa: ${z ? nazwaZawodnika(z) : 'siostrzeniec'} wyjdzie od początku ${u.cel} razy. Było ${u.licznik}, zostało meczów ligowych: ${u.zostalo}.`;
}

function rozliczUmowe(s: StanGry, udana: boolean): void {
  const u = s.umowa!;
  const k = mojKlub(s);
  s.umowa = null;
  if (udana) {
    s.kronika.slowa++;
    zmienZaufanie(s, Z.spelnione);
    if (u.typ !== 'siostrzeniec') ksieguj(s, k, skalujKwote(Z.nagroda, k.poziom), 'sponsor', 'Premia od sponsora za dotrzymane słowo');
    wiadomosc(s, u.typ === 'siostrzeniec' ? 'Prezes dziękuje: siostrzeniec grał, jak było umówione.' : 'Sponsor zachwycony. Obietnica spełniona, premia jest na koncie.', 'dobra');
    return;
  }
  zmienZaufanie(s, u.typ === 'siostrzeniec' ? Z.zerwane : Z.zerwane / 2);
  if (u.typ !== 'siostrzeniec') k.sponsor = Math.max(0, k.sponsor + Z.karaSponsora);
  wiadomosc(s, u.typ === 'siostrzeniec' ? 'Prezes jest wściekły: siostrzeniec miał grać, a nie gra.' : 'Obietnica dla sponsora przepadła. Rata będzie mniejsza do końca sezonu.', 'zla');
}

/** Po meczu ligowym gracza. `odPoczatku` to id zawodników z podstawowego składu. */
export function umowaPoMeczu(s: StanGry, m: Mecz, gole: number, bilans: number, odPoczatku: ReadonlySet<number>): void {
  const u = s.umowa;
  if (!u) return;
  if (u.typ === 'derby') {
    if (jestDerby(s, m)) rozliczUmowe(s, bilans > 0);
    return;
  }
  u.zostalo--;
  u.licznik += u.typ === 'gole' ? gole : odPoczatku.has(u.zawodnik!) ? 1 : 0;
  if (u.licznik >= u.cel) rozliczUmowe(s, true);
  else if (u.zostalo <= 0 || (u.typ === 'siostrzeniec' && u.licznik + u.zostalo < u.cel)) rozliczUmowe(s, false);
}

/* ---------- Co tydzień i po sezonie ---------- */

export function tydzienOtoczenia(s: StanGry, m: Mecz | null): void {
  const k = mojKlub(s);
  s.zaufanie += (TRUDNOSC[s.trudnosc].zaufanie + (ma(s, 'mieszkanie') ? PORTFEL.mieszkanie : 0) - s.zaufanie) * ZAUFANIE.powrot;
  s.kibice.nastroj += (KIBICE.start - s.kibice.nastroj) * KIBICE.powrot;
  if (m?.wynik) {
    const ja = m.dom === k.id ? 0 : 1;
    const w = m.karne ?? m.wynik;
    const bilans = Math.sign(w[ja]! - w[1 - ja]!);
    zmienNastroj(s, (bilans > 0 ? KIBICE.wygrana : bilans < 0 ? KIBICE.porazka : KIBICE.remis) * (jestDerby(s, m) ? KIBICE.derby : 1));
    if (ja === 0 && k.cenaBiletu > LIGI[k.poziom].bilet * KIBICE.drogo) zmienNastroj(s, KIBICE.zaDrogo);
  }
  if (s.sezon.tydzien % 4 === 0) wybierzIdola(s);
  const przyrost = (k.trening === 'stale' ? STALE.trening : 0) + (maWSztabie(s, 'asystent') ? SZTAB.role.asystent.stale : 0) - STALE.spadek;
  s.stale = ogranicz(s.stale + przyrost, Math.min(s.stale, STALE.minimum), 100);
}

export function sezonOtoczenia(s: StanGry, ocena: 'spelniony' | 'niespelniony' | 'wyraznieNiespelniony'): void {
  zmienZaufanie(s, ZAUFANIE[ocena]);
  s.umowa = null;
}

/** Po awansie: premia do prywatnej kieszeni i wdzięczność zarządu. */
export function poAwansie(s: StanGry): void {
  const premia = okraglaKwota(pensjaTrenera(s) * PORTFEL.premiaAwans);
  s.portfel.gotowka += premia;
  zmienZaufanie(s, ZAUFANIE.awans);
  wiadomosc(s, `Prezes wręczył Ci premię za awans: ${premia.toLocaleString('pl-PL')} zł do własnej kieszeni.`, 'dobra');
}

export const mnoznikSponsora = (s: StanGry): number => TRUDNOSC[s.trudnosc].sponsor;

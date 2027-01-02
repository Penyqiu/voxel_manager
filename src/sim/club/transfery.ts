import { zapamietaj } from './dawni.ts';
import { SZATNIA, TRANSFERY as T, SWIAT, TRENER } from '../../config/klub.ts';
import { PORTFEL } from '../../config/otoczenie.ts';
import { KLAUZULE, ODWET, REPREZENTACJA } from '../../config/kariera.ts';
import { rozzlosc } from './odwet.ts';
import { poOfercie } from '../season/nemezis.ts';
import { rozliczKlauzule, zrobMiejsce } from './wypozyczenia.ts';
import { ma, maWSztabie, pozegnanie } from './otoczenie.ts';
import { LIGI } from '../../config/ligi.ts';
import { STOL } from '../../config/zarzad.ts';
import { mnoznikStolu } from './stol.ts';
import { KADRA } from '../../config/zawodnicy.ts';
import { ogranicz, okraglaKwota } from '../liczby.ts';
import { los, losInt, losNormalny, losZakres, nowyRng, potasuj, skrot, szansa, wybierz, type Rng } from '../rng/rng.ts';
import { jestZawodowa, silaKadry } from '../model/generator.ts';
import { miejscowy, nazwaZawodnika, nowyZawodnik, pensjaRynkowa, przychodDlaSily, silaZawodnika } from '../model/zawodnik.ts';
import type { Klub, OfertaZaZawodnika, Poziom, Pozycja, StanGry, Zawodnik } from '../model/typy.ts';
import { dodajDoKadry, kadra, klub, ksieguj, mojKlub, mojaKadra, nazwaLigi, oknoTransferowe, pelnaNazwa, usunZKadry, wiadomosc, zmienMorale } from '../stan.ts';

/** Wartość rynkowa: rośnie wykładniczo z siłą, zależy od wieku, potencjału, kontraktu i ligi. */
export function wartosc(z: Zawodnik, poziom: Poziom, rok: number): number {
  const s = silaZawodnika(z);
  const zapas = z.wiek <= 24 ? Math.max(0, z.potencjal - s) * T.udzialPotencjalu : 0;
  const rynek = przychodDlaSily(s + zapas);
  const liga = (LIGI[poziom].przychod / rynek) ** T.wplywLigi;
  const wiek = T.wiek.find((w) => z.wiek <= w.do)!.x;
  const umowa = jestZawodowa(poziom) ? T.kontrakt[ogranicz(z.kontrakt.doSezonu - rok, 0, 2)]! : T.amator;
  const kadra = 1 + REPREZENTACJA.wartosc * Math.min(REPREZENTACJA.liczySie, z.powolania ?? 0);
  return okraglaKwota(rynek * T.wartosc * liga * wiek * umowa * kadra);
}

const ilePozycji = (kz: readonly Zawodnik[], p: Pozycja): number => kz.reduce((n, z) => n + (z.pozycja === p ? 1 : 0), 0);

/** Czy klub AI może oddać zawodnika i nadal mieć poprawną kadrę. */
export function mozeSprzedac(s: StanGry, k: Klub, z: Zawodnik, minimum = KADRA.minimumAI): boolean {
  if (z.wypozyczenie || k.kadra.length <= minimum) return false;
  return z.pozycja !== 'BR' || ilePozycji(kadra(s, k), 'BR') > KADRA.minBramkarzy;
}

/** Cena, której oczekuje klub. Stała dla zawodnika w danym sezonie, żeby oferty nie były loterią. */
export function cenaKlubu(s: StanGry, z: Zawodnik): number {
  if (z.klubId === null) return 0;
  const k = klub(s, z.klubId);
  const x = skrot(s.seed, 'cena', z.id, s.sezon.rok) / 4294967296;
  const kluczowy = silaZawodnika(z) > LIGI[k.poziom].sila + 5 ? T.chciwoscKluczowy : 1;
  return okraglaKwota(wartosc(z, k.poziom, s.sezon.rok) * (T.chciwosc[0] + (T.chciwosc[1] - T.chciwosc[0]) * x) * kluczowy * mnoznikStolu(s, z.id));
}

/** Wyzwanie z samymi wychowankami zamyka drogę do klubu wszystkim obcym. */
export const zakazTransferow = (s: StanGry): boolean => s.scenariusz?.typ === 'wychowankowie' && s.scenariusz.stan === 'trwa';

export interface WarunkiOferty {
  zawodnik: number;
  /** Kwota dla klubu; 0 za wolnego zawodnika. */
  kwota: number;
  /** W ligach amatorskich premia za podpis, od IV ligi pensja za sezon. */
  zaplata: number;
  sezony: 1 | 2 | 3;
  obietnica: boolean;
}

const negocjator = (s: StanGry): number => (s.trener.umiejetnosci.includes('negocjator') ? TRENER.negocjator : 1) * (ma(s, 'telefon') ? PORTFEL.telefon : 1);

/** Czego zażąda zawodnik, żeby do nas przyjść. */
export function oczekiwania(s: StanGry, z: Zawodnik, obietnica: boolean): number {
  const k = mojKlub(s);
  const sila = silaZawodnika(z);
  const gwiazda = 1 + Math.max(0, sila - LIGI[k.poziom].sila) * T.dodatekZaGwiazde;
  const ulga = (obietnica ? T.obietnica : 1) * (k.stadion >= SZATNIA ? T.szatnia : 1) * negocjator(s);
  const baza = jestZawodowa(k.poziom) ? pensjaRynkowa(sila, k.poziom) : wartosc(z, k.poziom, s.sezon.rok) * T.podpis;
  // W ligach z kontraktami przy stole siedzi też agent, więc część ustaleń dotyczy pensji.
  const agent = jestZawodowa(k.poziom) ? 1 - Math.max(0, 1 - mnoznikStolu(s, z.id)) * STOL.agent : 1;
  return okraglaKwota(baza * gwiazda * ulga * agent);
}

export interface Odpowiedz {
  zgoda: boolean;
  klub: string;
  zawodnik: string;
}

const zl = (x: number) => `${x.toLocaleString('pl-PL')} zł`;

/** Sprawdza ofertę bez jej wykonania. Klub i zawodnik odpowiadają osobno. */
export function odpowiedzNaOferte(s: StanGry, o: WarunkiOferty): Odpowiedz {
  const z = s.zawodnicy[o.zawodnik]!;
  const k = mojKlub(s);
  let klubTak = true;
  let odpKlubu = 'Zawodnik jest wolny, nie trzeba pytać klubu.';
  if (z.klubId !== null) {
    const stary = klub(s, z.klubId);
    const cena = cenaKlubu(s, z);
    if (!mozeSprzedac(s, stary, z)) [klubTak, odpKlubu] = [false, `${stary.nazwa}: „Mamy za krótką kadrę, nie puścimy go”.`];
    else if (o.kwota < cena) [klubTak, odpKlubu] = [false, `${stary.nazwa}: „Za mało. Porozmawiamy od ${zl(cena)}”.`];
    else odpKlubu = `${stary.nazwa}: „Umowa stoi”.`;
  }
  const gap = silaZawodnika(z) - LIGI[k.poziom].sila;
  const granica = T.zaSlabaLiga + (k.reputacja - 50) / 12 + (k.stadion >= SZATNIA ? 0.5 : 0);
  const chce = oczekiwania(s, z, o.obietnica);
  const zl2 = jestZawodowa(k.poziom) ? `${zl(chce)} za sezon` : `${zl(chce)} za podpis`;
  let zawTak = true;
  let odpZaw = `${nazwaZawodnika(z)}: „Biorę torbę i przyjeżdżam”.`;
  if (gap > granica) [zawTak, odpZaw] = [false, `${nazwaZawodnika(z)}: „${nazwaLigi(k)} to dla mnie za niski poziom”.`];
  else if (o.zaplata < chce) [zawTak, odpZaw] = [false, `${nazwaZawodnika(z)}: „Oczekuję ${zl2}”.`];
  return { zgoda: klubTak && zawTak, klub: odpKlubu, zawodnik: odpZaw };
}

export function wpis(s: StanGry, z: Zawodnik, od: string, dokad: string, kwota: number): void {
  s.historiaTransferow.unshift({ rok: s.sezon.rok, tydzien: s.sezon.tydzien, zawodnik: nazwaZawodnika(z), z: od, do: dokad, kwota });
  if (s.historiaTransferow.length > 80) s.historiaTransferow.length = 80;
}

/** Składa ofertę. Przy zgodzie obu stron od razu przeprowadza transfer. */
export function zlozOferte(s: StanGry, o: WarunkiOferty): { blad: string } | Odpowiedz {
  const z = s.zawodnicy[o.zawodnik];
  const k = mojKlub(s);
  if (!z || z.klubId === k.id) return { blad: 'Tego zawodnika nie można kupić.' };
  if (zakazTransferow(s)) return { blad: 'W tym wyzwaniu grasz samymi wychowankami.' };
  if (![o.kwota, o.zaplata].every((x) => Number.isInteger(x) && x >= 0)) return { blad: 'Kwoty muszą być liczbami całkowitymi.' };
  if (!s.lista.includes(z.id)) return { blad: 'Zawodnik nie jest już dostępny.' };
  if (z.klubId !== null && !oknoTransferowe(s.sezon.tydzien)) return { blad: 'Okno transferowe jest zamknięte. Można brać tylko wolnych zawodników.' };
  if (k.kadra.length >= KADRA.maksimum) return { blad: `Kadra jest pełna (${KADRA.maksimum}).` };
  const zawodowa = jestZawodowa(k.poziom);
  if (o.kwota + (zawodowa ? 0 : o.zaplata) > k.saldo) return { blad: 'Na koncie nie ma tylu pieniędzy.' };
  const odp = odpowiedzNaOferte(s, o);
  if (!odp.zgoda) return odp;
  const stary = z.klubId === null ? null : klub(s, z.klubId);
  if (stary) {
    ksieguj(s, k, -o.kwota, 'transfer', `Transfer: ${nazwaZawodnika(z)}`);
    stary.saldo += o.kwota;
    rozliczKlauzule(s, z, stary, o.kwota);
    if (silaZawodnika(z) >= silaKlubu(s, stary)) rozzlosc(s, stary.id, ODWET.transfer, 'transfer');
    usunZKadry(s, z);
  }
  if (!zawodowa) ksieguj(s, k, -o.zaplata, 'transfer', `Premia za podpis: ${nazwaZawodnika(z)}`);
  dodajDoKadry(s, z, k);
  z.kontrakt = { pensja: zawodowa ? o.zaplata : 0, doSezonu: s.sezon.rok + o.sezony - 1 };
  if (o.obietnica) z.obietnica = { typ: 'sklad', mecze: 0, wystepy: 0 };
  zmienMorale(z, 60 - z.morale);
  s.lista = s.lista.filter((id) => id !== z.id);
  delete s.wiedza[z.id];
  delete s.stoly[z.id];
  wpis(s, z, stary ? pelnaNazwa(stary) : 'wolny', pelnaNazwa(k), o.kwota);
  return odp;
}

/** Kwota, za którą zawodnik przedłuży umowę. */
export const zadaniePrzedluzenia = (s: StanGry, z: Zawodnik): number =>
  okraglaKwota(pensjaRynkowa(silaZawodnika(z), mojKlub(s).poziom) * (z.chceOdejsc ? 1.25 : 1) * (z.morale < 40 ? 1.1 : 1) * negocjator(s));

export const WYPOZYCZONY = 'To zawodnik wypożyczony. O nim decyduje jego klub.';

/** Nowa umowa nie może być krótsza od obecnej. */
export const powodBezPrzedluzenia = (s: StanGry, z: Zawodnik, sezony: number): string | null =>
  z.kontrakt.doSezonu > s.sezon.rok + sezony ? 'Obecna umowa trwa dłużej niż ta nowa.' : null;

export function przedluzKontrakt(s: StanGry, id: number, sezony: 1 | 2 | 3): string | null {
  const z = s.zawodnicy[id];
  const k = mojKlub(s);
  if (!z || z.klubId !== k.id) return 'To nie jest zawodnik klubu.';
  if (z.wypozyczenie) return WYPOZYCZONY;
  if (!jestZawodowa(k.poziom)) return 'W tej lidze zawodnicy grają bez kontraktów.';
  if (![1, 2, 3].includes(sezony)) return 'Kontrakt trwa od 1 do 3 sezonów.';
  const powod = powodBezPrzedluzenia(s, z, sezony);
  if (powod) return powod;
  // Cieszy dłuższa umowa. Podpisanie jeszcze raz tej samej już nie.
  const dluzsza = s.sezon.rok + sezony > z.kontrakt.doSezonu;
  z.kontrakt = { pensja: zadaniePrzedluzenia(s, z), doSezonu: s.sezon.rok + sezony };
  z.chceOdejsc = false;
  if (dluzsza) zmienMorale(z, 5);
  return null;
}

/** Rozwiązanie umowy kosztuje ćwierć pensji za każdy pozostały sezon. */
export const odprawaZawodnika = (s: StanGry, z: Zawodnik): number =>
  Math.round((z.kontrakt.pensja * Math.max(1, z.kontrakt.doSezonu - s.sezon.rok + 1)) / 4);

export function zwolnij(s: StanGry, id: number): string | null {
  const z = s.zawodnicy[id];
  const k = mojKlub(s);
  if (!z || z.klubId !== k.id) return 'To nie jest zawodnik klubu.';
  if (z.wypozyczenie) return WYPOZYCZONY;
  if (k.kadra.length <= KADRA.minimum) return `Kadra nie może spaść poniżej ${KADRA.minimum} zawodników.`;
  if (z.pozycja === 'BR' && ilePozycji(mojaKadra(s), 'BR') <= 1) return 'To jedyny bramkarz w kadrze.';
  ksieguj(s, k, -odprawaZawodnika(s, z), 'pensje', `Odprawa: ${nazwaZawodnika(z)}`);
  zapamietaj(s, z, 'zwolniony');
  pozegnanie(s, z);
  usunZKadry(s, z);
  z.kontrakt.pensja = 0;
  s.oferty = s.oferty.filter((o) => o.zawodnik !== id);
  wpis(s, z, pelnaNazwa(k), 'wolny', 0);
  return null;
}

/* ---------- Oferty za zawodników gracza ---------- */

export type Klauzula = keyof typeof KLAUZULE;
/** Kwota od razu, gdy w zamian zatrzymujemy procent od następnej sprzedaży. */
export const kwotaZKlauzula = (kwota: number, procent: Klauzula): number => (procent ? okraglaKwota(kwota * (1 - KLAUZULE[procent])) : kwota);

export function odpowiedzNaOferteZa(s: StanGry, idOferty: number, zgoda: boolean, procent: Klauzula = 0): string | null {
  const o = s.oferty.find((x) => x.id === idOferty);
  if (!o) return 'Oferta wygasła.';
  if (!(procent in KLAUZULE)) return 'Kupujący nie zgodzi się na taki procent.';
  const z = s.zawodnicy[o.zawodnik]!;
  const k = mojKlub(s);
  const kupiec = klub(s, o.klub);
  if (zgoda) {
    if (k.kadra.length <= KADRA.minimum) return `Kadra nie może spaść poniżej ${KADRA.minimum} zawodników.`;
    if (z.pozycja === 'BR' && ilePozycji(mojaKadra(s), 'BR') <= 1) return 'To jedyny bramkarz w kadrze.';
    const kwota = kwotaZKlauzula(o.kwota, procent);
    ksieguj(s, k, kwota, 'transfer', `Sprzedaż: ${nazwaZawodnika(z)}`);
    kupiec.saldo -= kwota;
    delete z.klauzula;
    if (procent) z.klauzula = { klub: k.id, procent };
    zapamietaj(s, z, 'sprzedany');
    pozegnanie(s, z);
    usunZKadry(s, z);
    dodajDoKadry(s, z, kupiec);
    z.kontrakt = { pensja: pensjaRynkowa(silaZawodnika(z), kupiec.poziom), doSezonu: s.sezon.rok + 2 };
    zrobMiejsce(s, kupiec, z);
    wpis(s, z, pelnaNazwa(k), pelnaNazwa(kupiec), kwota);
    s.oferty = s.oferty.filter((x) => x.zawodnik !== z.id);
  } else {
    s.oferty = s.oferty.filter((x) => x.id !== idOferty);
    if (o.odwet) {
      zmienMorale(z, ODWET.podbiera.morale);
      if (szansa(nowyRng(skrot(s.seed, 'namowa', o.id)), ODWET.podbiera.chceOdejsc)) {
        z.chceOdejsc = true;
        wiadomosc(s, `${pelnaNazwa(kupiec)} zamieszał w głowie: ${nazwaZawodnika(z)} chce odejść.`, 'zla');
      }
    } else if (kupiec.poziom < k.poziom) {
      zmienMorale(z, -8);
      if (szansa(s.strumienie.transfery, 0.25)) {
        z.chceOdejsc = true;
        wiadomosc(s, `${nazwaZawodnika(z)} liczył na przeprowadzkę do klubu ${pelnaNazwa(kupiec)} i chce odejść.`, 'zla');
      }
    }
  }
  poOfercie(s, o, z, zgoda);
  return null;
}

/** Najwyżej jedna nowa oferta tygodniowo, tylko w oknie. Bez decyzji gracza nic się nie dzieje. */
export function noweOferty(s: StanGry): void {
  const r = s.strumienie.transfery;
  s.oferty = [];
  const rzut = los(r);
  const ktory = los(r);
  if (!oknoTransferowe(s.sezon.tydzien)) return;
  const k = mojKlub(s);
  const moi = mojaKadra(s).filter((z) => !z.wypozyczenie);
  const chetni = moi.filter((z) => z.naSprzedaz || z.chceOdejsc);
  const wystawiony = chetni.length > 0 && rzut < T.ofertyZaWystawionych;
  if (!wystawiony && rzut > T.ofertyNaTydzien) return;
  const pula = wystawiony ? chetni : moi.filter((z) => silaZawodnika(z) + (z.potencjal - silaZawodnika(z)) * 0.4 > LIGI[k.poziom].sila + 1.5 && z.wiek < 31);
  const z = pula[Math.floor(ktory * pula.length)];
  if (!z) return;
  const sila = silaZawodnika(z);
  const kupcy = s.kluby.filter((x) => x.id !== k.id && x.kadra.length < KADRA.maksimum - 1
    && (wystawiony ? Math.abs(LIGI[x.poziom].sila - sila) <= 8 : x.poziom < k.poziom && x.poziom >= k.poziom - 2 && sila > LIGI[x.poziom].sila - 7));
  if (!kupcy.length) return;
  const kupiec = wybierz(r, kupcy);
  const w = wartosc(z, Math.min(k.poziom, kupiec.poziom + 1) as Poziom, s.sezon.rok);
  const mnoz = wystawiony ? losZakres(r, 0.75, 1.1) : losZakres(r, T.ofertaKwota[0], T.ofertaKwota[1]);
  const kwota = okraglaKwota(w * mnoz);
  if (kwota <= 0 || kwota > kupiec.saldo * 0.8) return;
  const o: OfertaZaZawodnika = { id: s.nastepnyId++, zawodnik: z.id, klub: kupiec.id, kwota };
  s.oferty.push(o);
}

/* ---------- Lista transferowa i AI ---------- */

export function odswiezListe(s: StanGry): void {
  const r = s.strumienie.transfery;
  const k = mojKlub(s);
  const cel = LIGI[k.poziom].sila;
  const okno = oknoTransferowe(s.sezon.tydzien);
  const wolni = Object.values(s.zawodnicy).filter((z) => z.klubId === null);
  let pasujacy = wolni.filter((z) => Math.abs(silaZawodnika(z) - cel) <= 8);
  while (pasujacy.length < T.lista.wolnych) {
    const z = nowyZawodnik(r, s.nastepnyId++, {
      pozycja: wybierz(r, ['BR', 'OB', 'OB', 'PO', 'PO', 'NA'] as const), sila: losNormalny(r, cel - 3.5, 2.6), poziom: k.poziom, rok: s.sezon.rok,
    });
    // Za granicą co drugi wolny jest stamtąd, reszta to nasi na emigracji.
    if (z.id % 2) miejscowy(k, z);
    s.zawodnicy[z.id] = z;
    pasujacy.push(z);
  }
  pasujacy = potasuj(r, pasujacy).slice(0, T.lista.wolnych);
  // Pula wolnych nie rośnie bez końca: odchodzą najdawniejsi spoza listy.
  const naLiscie = new Set(pasujacy.map((z) => z.id));
  const zbedni = wolni.filter((z) => !naLiscie.has(z.id)).sort((a, b) => b.id - a.id).slice(SWIAT.wolnych);
  for (const z of zbedni) { delete s.zawodnicy[z.id]; delete s.wiedza[z.id]; }
  const lista = pasujacy.map((z) => z.id);
  if (okno) {
    const ile = losInt(r, T.lista.min, T.lista.max) - lista.length;
    const kluby = s.kluby.filter((x) => x.id !== k.id && x.poziom >= k.poziom - 1 && x.poziom <= k.poziom + 2);
    for (let proba = 0; proba < 200 && lista.length < ile + T.lista.wolnych; proba++) {
      const kl = wybierz(r, kluby);
      const z = s.zawodnicy[wybierz(r, kl.kadra)]!;
      if (lista.includes(z.id) || Math.abs(silaZawodnika(z) - cel - 1) > 8 || !mozeSprzedac(s, kl, z)) continue;
      lista.push(z.id);
    }
  }
  s.lista = lista;
}

/** Klub AI wzmacnia najsłabsze miejsce, jeśli znajdzie kogoś lepszego i go stać. */
export function transferyAI(s: StanGry, r: Rng): void {
  if (!oknoTransferowe(s.sezon.tydzien)) return;
  for (const k of s.kluby) {
    const kupuje = szansa(r, T.aiKupuje);
    if (!kupuje || k.id === s.klubGracza || k.kadra.length >= SWIAT.maksKadra) continue;
    const moi = kadra(s, k);
    const p = wybierz(r, ['BR', 'OB', 'OB', 'PO', 'PO', 'NA'] as const);
    const ile = { BR: 1, OB: 4, PO: 4, NA: 2 }[p];
    const slaby = moi.filter((z) => z.pozycja === p).map(silaZawodnika).sort((a, b) => b - a)[ile - 1] ?? 0;
    for (let i = 0; i < 12; i++) {
      const od = wybierz(r, s.kluby);
      if (od.id === k.id || od.id === s.klubGracza || od.poziom < k.poziom) continue;
      const z = s.zawodnicy[wybierz(r, od.kadra)]!;
      const sila = silaZawodnika(z);
      if (z.pozycja !== p || sila < slaby + 1 || sila > LIGI[k.poziom].sila + 6 || !mozeSprzedac(s, od, z, KADRA.minimumAI + 1)) continue;
      const kwota = okraglaKwota(wartosc(z, od.poziom, s.sezon.rok) * 1.1);
      if (kwota > k.saldo * T.aiWydaje) continue;
      k.saldo -= kwota;
      od.saldo += kwota;
      rozliczKlauzule(s, z, od, kwota);
      usunZKadry(s, z);
      dodajDoKadry(s, z, k);
      z.kontrakt = { pensja: pensjaRynkowa(sila, k.poziom), doSezonu: s.sezon.rok + losInt(r, 0, 2) };
      s.lista = s.lista.filter((id) => id !== z.id);
      if (k.poziom === mojKlub(s)?.poziom) wpis(s, z, pelnaNazwa(od), pelnaNazwa(k), kwota);
      break;
    }
  }
}

/** Przedział, w jakim widzimy cechę obcego zawodnika. Zawsze zawiera prawdziwą wartość. */
export function przedzial(s: StanGry, z: Zawodnik, wartoscCechy: number, klucz: string): [number, number] {
  if (z.klubId === s.klubGracza) return [Math.round(wartoscCechy), Math.round(wartoscCechy)];
  const w = T.niepewnosc[Math.min(2, (s.wiedza[z.id] ?? 0) + (s.trener.umiejetnosci.includes('oko') ? 1 : 0) + (maWSztabie(s, 'skaut') ? 1 : 0))]!;
  const przesuniecie = ((skrot(s.seed, z.id, klucz) / 4294967296) * 2 - 1) * w * 0.8;
  return [Math.max(1, Math.round(wartoscCechy + przesuniecie - w)), Math.min(99, Math.round(wartoscCechy + przesuniecie + w))];
}

export const silaKlubu = (s: Pick<StanGry, 'zawodnicy'>, k: Klub): number => silaKadry(kadra(s, k));

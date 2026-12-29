import { DERBY, FINANSE, ROZBUDOWY, TRYBUNA, CZTERY_TRYBUNY, ZADASZENIE } from '../../config/klub.ts';
import { JESIEN, LIGI, TYGODNI, WIOSNA } from '../../config/ligi.ts';
import { KLIMAT } from '../../config/zagranica.ts';
import { MECZ } from '../../config/mecz.ts';
import { ogranicz, okraglaKwota, rata } from '../liczby.ts';
import { losZakres, nowyRng, skrot } from '../rng/rng.ts';
import type { Klub, Mecz, Poziom, StanGry } from '../model/typy.ts';
import { kadra, KLUBOW_W_POLSCE, ksieguj, kolejkaTygodnia, miesiac } from '../stan.ts';
import { jestDerby } from '../season/derby.ts';
import { miejsceKlubu } from '../season/tabela.ts';
import { kosztSztabu, mnoznikKibicow, pensjaTrenera } from './otoczenie.ts';
import { kosztPrzejazdu } from './podroz.ts';
import { frekwencjaAtrakcji } from './organizacja.ts';
import { premiaZaWygrana, rocznaRata, udzialWKielbaskach } from './sponsorzy.ts';

export type Pogoda = keyof typeof FINANSE.pogoda;

/** Kwota podana dla B-klasy przeliczona na realia danej ligi. */
export const skalujKwote = (kwota: number, poziom: Poziom): number =>
  poziom === 8 ? kwota : Math.sign(kwota) * okraglaKwota((Math.abs(kwota) * LIGI[poziom].przychod) / LIGI[8].przychod);
export const progBankructwa = (poziom: Poziom): number => skalujKwote(FINANSE.prog, poziom);

export const wymaganyStadion = (poziom: Poziom): number => 8 - poziom;
export const naWynajetym = (k: Klub): boolean => k.stadion < wymaganyStadion(k.poziom);
/** Poziom obiektu, na którym klub faktycznie gra u siebie. */
export const stadionMeczowy = (k: Klub): number => Math.max(k.stadion, wymaganyStadion(k.poziom));
export const przewagaGospodarza = (k: Klub): number =>
  naWynajetym(k) ? 0 : MECZ.gospodarz + (k.stadion >= TRYBUNA ? 1 : 0) + (k.stadion >= CZTERY_TRYBUNY ? 1 : 0);

const mnoznikStadionu = (n: number): number => ROZBUDOWY.slice(0, n).reduce((a, r) => a + r.frekwencja, 1);

export function zakresCeny(poziom: Poziom): [number, number] {
  const b = LIGI[poziom].bilet;
  return [Math.round(b * FINANSE.cenaMin), Math.round(b * FINANSE.cenaMax)];
}
export const popyt = (cena: number, poziom: Poziom): number => {
  const { a, b, c, min } = FINANSE.popyt;
  return Math.max(min, a - b * (cena / LIGI[poziom].bilet) ** c);
};

/** Pogoda zależy tylko od seeda, tygodnia i gospodarza, więc widok 3D i kasa widzą to samo. */
export function pogodaMeczu(s: Pick<StanGry, 'seed' | 'sezon' | 'kluby'>, tydzien: number, dom: number): Pogoda {
  const x = skrot(s.seed, 'pogoda', s.sezon.rok, tydzien, dom) / 4294967296;
  const m = miesiac(tydzien);
  const kraj = dom > KLUBOW_W_POLSCE ? s.kluby[dom - 1]?.zagranica : undefined;
  if (kraj) {
    const kl = KLIMAT[kraj];
    if ((m === 'styczeń' || m === 'luty') && x > kl.zima) return 'snieg';
    if ((tydzien === JESIEN.do || tydzien === WIOSNA.od) && x > kl.pozny) return 'snieg';
    return x < kl.slonce ? 'slonce' : x < kl.chmury ? 'chmury' : 'deszcz';
  }
  // Pierwszy śnieg zaskakuje na koniec jesieni, a ostatni na start wiosny.
  if (m === 'kwiecień' && x > (tydzien === WIOSNA.od ? 0.82 : 0.95)) return 'snieg';
  if (tydzien === JESIEN.do && x > 0.85) return 'snieg';
  if (m === 'październik' && x > 0.82) return 'mgla';
  if ((m === 'styczeń' || m === 'luty') && x > 0.5) return 'snieg';
  return x < 0.4 ? 'slonce' : x < 0.75 ? 'chmury' : 'deszcz';
}

export interface OpcjeFrekwencji {
  miejsce: number;
  miejsceRywala: number;
  pogoda: Pogoda;
  mnoznik?: number;
}
export function frekwencja(k: Klub, o: OpcjeFrekwencji): number {
  const f = FINANSE;
  const m = f.miejsce.pierwsze + ((f.miejsce.ostatnie - f.miejsce.pierwsze) * (o.miejsce - 1)) / 9;
  const rep = f.reputacja.od + ((f.reputacja.do - f.reputacja.od) * k.reputacja) / 100;
  let pogoda = f.pogoda[o.pogoda];
  if (pogoda < 1 && stadionMeczowy(k) >= ZADASZENIE) pogoda = (1 + pogoda) / 2;
  const wymagany = mnoznikStadionu(wymaganyStadion(k.poziom));
  const stadion = naWynajetym(k) ? f.frekwencjaNaWynajetym : mnoznikStadionu(k.stadion) / wymagany;
  const rywal = o.miejsceRywala <= 3 ? f.rywalCzolowy : f.rywalZwykly;
  return Math.max(5, Math.round(LIGI[k.poziom].widzow * m * rep * pogoda * stadion * rywal * popyt(k.cenaBiletu, k.poziom) * (o.mnoznik ?? 1)));
}

export function widzowieMeczu(s: StanGry, k: Klub, m: Mecz, miejsca: Map<number, number>): number {
  const r = nowyRng(skrot(s.seed, 'widzowie', s.sezon.rok, m.id));
  // Na starcie sezonu tabela nic nie znaczy, więc jej wpływ rośnie przez pierwsze 5 kolejek.
  const waga = Math.min(1, (m.kolejka - 1) / 5);
  const miejsce = 5.5 + ((miejsca.get(k.id) ?? 5.5) - 5.5) * waga;
  return Math.max(5, Math.round(frekwencja(k, {
    miejsce,
    miejsceRywala: m.kolejka > 3 ? miejsca.get(m.gosc) ?? 5 : 5,
    pogoda: pogodaMeczu(s, s.sezon.tydzien, k.id),
    mnoznik: (k.id === s.klubGracza ? s.efekty.frekwencja * mnoznikKibicow(s) * frekwencjaAtrakcji(s) : 1) * (jestDerby(s, m) ? DERBY.frekwencja : 1),
  }) * losZakres(r, 1 - FINANSE.szum, 1 + FINANSE.szum)));
}

export const funduszPlac = (s: Pick<StanGry, 'zawodnicy'>, k: Klub): number =>
  kadra(s, k).reduce((a, z) => a + z.kontrakt.pensja, 0);

/** Wszystkie stałe i meczowe wpływy oraz koszty klubu w bieżącym tygodniu. */
export function rozliczTydzien(s: StanGry, k: Klub, m: Mecz | null): void {
  const l = LIGI[k.poziom];
  const t = s.sezon.tydzien;
  const r = (x: number) => rata(Math.round(x), t, TYGODNI);
  if (m) {
    if (m.dom === k.id) {
      ksieguj(s, k, m.widzow * k.cenaBiletu, 'bilety', `Bilety: ${m.widzow} widzów`);
      ksieguj(s, k, m.widzow * l.kielbaski * (k.id === s.klubGracza ? udzialWKielbaskach(s) : 1), 'kielbaski', 'Kiełbaski i napoje');
      ksieguj(s, k, -l.sedziowie, 'sedziowie', 'Sędziowie i ochrona');
      if (naWynajetym(k)) ksieguj(s, k, -(l.przychod * FINANSE.czynsz) / 9, 'czynsz', 'Czynsz za wynajęty stadion');
    } else ksieguj(s, k, -l.wyjazd * (k.id === s.klubGracza && !m.europa ? kosztPrzejazdu(s) : 1), 'wyjazd', 'Wyjazd na mecz');
    const [za, przeciw] = m.dom === k.id ? m.wynik! : [m.wynik![1], m.wynik![0]];
    const [karneZa, karnePrzeciw] = m.dom === k.id ? m.karne ?? [0, 0] : [m.karne?.[1] ?? 0, m.karne?.[0] ?? 0];
    if (za > przeciw || karneZa > karnePrzeciw) ksieguj(s, k, -l.premia * FINANSE.premiowanych, 'premie', 'Premie za wygraną');
    if (k.id === s.klubGracza && !m.puchar && za > przeciw) ksieguj(s, k, premiaZaWygrana(s), 'sponsor', 'Premie od sponsora za wygrane');
  }
  ksieguj(s, k, r(k.id === s.klubGracza ? rocznaRata(s) : l.sponsor * k.sponsor), 'sponsor', 'Rata od sponsora');
  ksieguj(s, k, r(l.dotacja), 'dotacja', 'Dotacja gminy');
  ksieguj(s, k, r(l.telewizja), 'telewizja', 'Prawa telewizyjne');
  ksieguj(s, k, -r(l.utrzymanie), 'utrzymanie', 'Utrzymanie boiska');
  ksieguj(s, k, -r(l.sprzet), 'sprzet', 'Sprzęt i leczenie');
  ksieguj(s, k, -r(funduszPlac(s, k)), 'pensje', 'Pensje zawodników');
  if (k.id === s.klubGracza) {
    const pensja = r(pensjaTrenera(s));
    ksieguj(s, k, -pensja, 'trener', 'Pensja trenera');
    s.portfel.gotowka += pensja;
    ksieguj(s, k, -r(kosztSztabu(s)), 'sztab', 'Pensje sztabu');
  }
  if (k.id === s.klubGracza && s.pozyczka && s.pozyczka.splataW === s.sezon.rok) {
    ksieguj(s, k, -r(s.pozyczka.kwota), 'pozyczka', 'Spłata pożyczki prezesa');
    if (t === TYGODNI - 1) s.pozyczka = null;
  }
}


/** Prognoza salda na koniec sezonu przy obecnych cenach, miejscu i przeciętnej liczbie wygranych. */
/** Stan kasy na koniec każdego tygodnia bieżącego sezonu, policzony wstecz z operacji. */
export function przebiegKasy(s: StanGry): { tydzien: number; saldo: number }[] {
  const tego = s.transakcje.filter((t) => t.rok === s.sezon.rok);
  const suma = (od: number) => tego.filter((t) => t.tydzien > od).reduce((a, t) => a + t.kwota, 0);
  const saldo = s.kluby[s.klubGracza - 1]!.saldo;
  const start = Math.min(s.sezon.tydzien, ...tego.map((t) => t.tydzien));
  return Array.from({ length: s.sezon.tydzien - start + 1 }, (_, i) => ({ tydzien: start + i, saldo: saldo - suma(start + i) }));
}

export function prognoza(s: StanGry, k: Klub): { saldo: number; pozycje: { opis: string; kwota: number }[] } {
  const l = LIGI[k.poziom];
  const moje = s.sezon.mecze.filter((m) => m.dom === k.id || m.gosc === k.id);
  const zostalo = moje.filter((m) => !m.wynik);
  const domowe = zostalo.filter((m) => m.dom === k.id).length;
  const rozegrane = moje.length - zostalo.length;
  const wygrane = moje.filter((m) => m.wynik && (m.dom === k.id ? m.wynik[0] > m.wynik[1] : m.wynik[1] > m.wynik[0])).length;
  const szansa = (wygrane + 2) / (rozegrane + 5);
  const widzow = frekwencja(k, { miejsce: rozegrane > 2 ? miejsceKlubu(s, k.id) : 5.5, miejsceRywala: 5, pogoda: 'chmury', mnoznik: mnoznikKibicow(s) });
  const czesc = (TYGODNI - s.sezon.tydzien) / TYGODNI;
  const splata = s.pozyczka?.splataW === s.sezon.rok ? s.pozyczka.kwota : 0;
  const pozycje = [
    { opis: `Bilety i kiełbaski (${domowe} meczów u siebie, około ${widzow} widzów)`, kwota: domowe * widzow * (k.cenaBiletu + l.kielbaski * udzialWKielbaskach(s)) },
    { opis: 'Sponsor, dotacja i telewizja', kwota: (rocznaRata(s) + l.dotacja + l.telewizja) * czesc },
    { opis: 'Premie od sponsora za wygrane', kwota: Math.round(szansa * zostalo.length) * premiaZaWygrana(s) },
    { opis: 'Sędziowie i wyjazdy', kwota: -(domowe * l.sedziowie + (zostalo.length - domowe) * l.wyjazd * kosztPrzejazdu(s)) },
    { opis: 'Utrzymanie boiska, sprzęt i leczenie', kwota: -(l.utrzymanie + l.sprzet) * czesc },
    { opis: `Premie za około ${Math.round(szansa * zostalo.length)} wygranych`, kwota: -Math.round(szansa * zostalo.length) * l.premia * FINANSE.premiowanych },
    { opis: 'Pensje zawodników', kwota: -funduszPlac(s, k) * czesc },
    { opis: 'Pensja trenera i sztab', kwota: -(pensjaTrenera(s) + kosztSztabu(s)) * czesc },
    { opis: 'Czynsz za wynajęty stadion', kwota: naWynajetym(k) ? -(l.przychod * FINANSE.czynsz * domowe) / 9 : 0 },
    { opis: 'Spłata pożyczki', kwota: -splata * czesc },
  ].map((p) => ({ ...p, kwota: Math.round(p.kwota) })).filter((p) => p.kwota !== 0);
  return { saldo: k.saldo + pozycje.reduce((a, p) => a + p.kwota, 0), pozycje };
}

export const sponsorZaMiejsce = (miejsce: number): number =>
  ogranicz(FINANSE.sponsorPierwszy + ((FINANSE.sponsorOstatni - FINANSE.sponsorPierwszy) * (miejsce - 1)) / 9, 0, 2);

export const wTygodniuMeczowym = (s: StanGry): boolean => kolejkaTygodnia(s.sezon.tydzien) > 0;

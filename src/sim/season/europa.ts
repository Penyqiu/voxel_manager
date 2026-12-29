import { EUROPA as E } from '../../config/kariera.ts';
import { LIGI } from '../../config/ligi.ts';
import { FINANSE } from '../../config/klub.ts';
import { BARWY } from '../../content/kluby.ts';
import { KLUBY_EUROPY, PUCHARY_EUROPY, RUNDY_EUROPY } from '../../content/kariera.ts';
import { KRAJE } from '../../content/zagranica.ts';
import { ogranicz } from '../liczby.ts';
import { losZakres, nowyRng, skrot, szansa, wybierz } from '../rng/rng.ts';
import { nowaKadra, pustaTaktyka } from '../model/generator.ts';
import type { Mecz, StanGry, TypEuropy } from '../model/typy.ts';
import { frekwencja, pogodaMeczu } from '../club/finanse.ts';
import { zmienRenome } from '../club/praca.ts';
import { klub, ksieguj, mojaKadra, mojKlub, pelnaNazwa, wiadomosc, zmienMorale } from '../stan.ts';

/** Kluby zagraniczne mają numery od tego w górę, a mecze od następnego. */
export const ID_ZAGRANICY = 1000;
const ID_MECZU = 2000;
export const FINAL = E.tygodnie.length;
export const wGrupie = (runda: number): boolean => runda <= E.grupa;

const stawka = (typ: TypEuropy): number => LIGI[1].przychod * E.stawka[typ];

/** Dokłada rywala i mecz następnej rundy. W grupie dwa mecze są u siebie, dalej decyduje los, a finał jest na neutralnym boisku. */
function dodajRunde(s: StanGry, runda: number): void {
  const e = s.europa!;
  const r = nowyRng(skrot(s.seed, 'europa', s.sezon.rok, runda));
  const nasz = mojKlub(s).zagranica;
  const wolne = KLUBY_EUROPY.filter((x) => !(nasz && x.endsWith(`|${KRAJE[nasz].nazwa}`)) && !e.kluby.some((k) => x.startsWith(`${k.nazwa}|`)));
  const [nazwa, miejscowosc, kraj] = wybierz(r, wolne).split('|') as [string, string, string];
  const id = ID_ZAGRANICY + runda;
  const kadra = nowaKadra(r, () => s.nastepnyId++, E.sila[e.typ][runda - 1]! + losZakres(r, -1, 1), 1, s.sezon.rok);
  for (const z of kadra) { z.klubId = id; s.zawodnicy[z.id] = z; }
  e.kluby.push({
    id, nazwa, miejscowosc, kraj, poziom: 1, barwy: wybierz(r, BARWY), kadra: kadra.map((z) => z.id), taktyka: pustaTaktyka(),
    saldo: 0, reputacja: 75, stadion: 7, budowa: null, cenaBiletu: LIGI[1].bilet, trening: 'technika', zgranie: 0,
    styl: wybierz(r, ['wyrownany', 'ofensywny', 'defensywny', 'pressing'] as const), ambicja: 0, ostatniWBKlasie: false, sponsor: 1, historia: [], tytuly: 0,
  });
  const odwrotnie = skrot(s.seed, 'europa', s.sezon.rok, 'dom') % 2;
  const uSiebie = wGrupie(runda) ? (runda + odwrotnie) % 2 === 0 : runda < FINAL && szansa(r, 0.5);
  const [dom, gosc] = uSiebie ? [s.klubGracza, id] : [id, s.klubGracza];
  e.mecze.push({ id: ID_MECZU + runda, poziom: 1, kolejka: runda, dom, gosc, puchar: true, europa: true, wynik: null, gole: [], strzaly: [0, 0], kartki: [], kontuzje: [], widzow: 0 });
}

/** Zgłasza klub do pucharu na nowy sezon. */
export function zacznijEurope(s: StanGry, typ: TypEuropy): void {
  s.europa = { typ, runda: 1, punkty: 0, stan: 'trwa', mecze: [], kluby: [] };
  for (let i = 1; i <= E.grupa; i++) dodajRunde(s, i);
  ksieguj(s, mojKlub(s), stawka(typ) * E.start, 'nagroda', `Start w ${typ === 'mistrzow' ? 'Pucharze Mistrzów' : 'Pucharze Kontynentu'}`);
  wiadomosc(s, `Gramy w Europie! Jesienią cztery mecze: ${PUCHARY_EUROPY[typ].nazwa}. Kierowca autokaru kupił atlas.`, 'dobra');
}

/** Miejsce w Ekstraklasie daje przepustkę do jednego z pucharów. */
export const przepustka = (miejsce: number): TypEuropy | null => (miejsce === 1 ? 'mistrzow' : miejsce <= E.miejsca ? 'kontynentu' : null);

/** Mecz do rozegrania w środku tego tygodnia, przed ligą. */
export function meczEuropy(s: StanGry): Mecz | undefined {
  const e = s.europa;
  if (!e || e.stan !== 'trwa' || !s.klubGracza || E.tygodnie[e.runda - 1] !== s.sezon.tydzien) return undefined;
  return e.mecze.find((m) => m.kolejka === e.runda && !m.wynik);
}

export function widzowieEuropy(s: StanGry, m: Mecz): number {
  const k = klub(s, m.dom);
  const r = nowyRng(skrot(s.seed, 'widzowie', s.sezon.rok, m.id));
  if (m.dom !== s.klubGracza) return Math.round(LIGI[1].widzow * 2.2 * losZakres(r, 0.7, 1.3));
  return Math.round(frekwencja(k, { miejsce: 2, miejsceRywala: 1, pogoda: pogodaMeczu(s, s.sezon.tydzien, k.id), mnoznik: E.frekwencja }) * losZakres(r, 0.93, 1.07));
}

/** Kasa, zmęczenie, nagrody i następna runda po meczu z klubem zagranicznym. */
export function poMeczuEuropy(s: StanGry, m: Mecz, grali: ReadonlySet<number>): void {
  const e = s.europa!;
  const k = mojKlub(s);
  const l = LIGI[k.poziom];
  const ja = m.dom === k.id ? 0 : 1;
  const w = m.karne ?? m.wynik!;
  const bilans = Math.sign(w[ja]! - w[1 - ja]!);
  const rywal = pelnaNazwa(klub(s, ja ? m.dom : m.gosc));
  const kwota = stawka(e.typ);
  if (ja === 0) {
    ksieguj(s, k, m.widzow * k.cenaBiletu, 'bilety', `Bilety: ${m.widzow} widzów`);
    ksieguj(s, k, m.widzow * l.kielbaski, 'kielbaski', 'Kiełbaski i napoje');
    ksieguj(s, k, -l.sedziowie, 'sedziowie', 'Sędziowie i ochrona');
  } else ksieguj(s, k, -l.wyjazd * E.wyjazd, 'wyjazd', 'Daleki wyjazd za granicę');
  if (bilans > 0) {
    ksieguj(s, k, -l.premia * FINANSE.premiowanych, 'premie', 'Premie za wygraną');
    ksieguj(s, k, kwota * E.wygrana, 'nagroda', 'Premia za wygraną w Europie');
  } else if (bilans === 0) ksieguj(s, k, kwota * E.remis, 'nagroda', 'Premia za remis w Europie');
  for (const z of mojaKadra(s)) z.kondycja = ogranicz(z.kondycja + E.odpoczynek + (ja === 1 && grali.has(z.id) ? E.podroz : 0), 5, 100);

  const runda = e.runda++;
  if (wGrupie(runda)) {
    e.punkty += bilans > 0 ? 3 : bilans === 0 ? 1 : 0;
    if (runda < E.grupa) return;
    if (e.punkty < E.awansOd) return odpadamy(s, `Faza grupowa skończona z dorobkiem ${e.punkty} pkt. Do awansu trzeba było ${E.awansOd}.`);
  } else if (bilans < 0) return odpadamy(s, `Odpadamy z ${PUCHARY_EUROPY[e.typ].dopelniacz}, ${RUNDY_EUROPY[runda]}. Dalej gra ${rywal}.`);

  // Jesteśmy dalej: awans z grupy, kolejna runda albo cały puchar.
  ksieguj(s, k, kwota * E.dalej[runda - E.grupa]!, 'nagroda', `${PUCHARY_EUROPY[e.typ].nazwa}: ${runda === FINAL ? 'zwycięstwo' : 'awans dalej'}`);
  k.reputacja = ogranicz(k.reputacja + (runda === FINAL ? E.reputacja.tytul : E.reputacja.dalej), 0, 100);
  for (const z of mojaKadra(s)) zmienMorale(z, E.morale);
  if (runda < FINAL) {
    dodajRunde(s, runda + 1);
    const nast = e.kluby.at(-1)!;
    return wiadomosc(s, `Gramy dalej! ${PUCHARY_EUROPY[e.typ].nazwa}, ${RUNDY_EUROPY[runda + 1]}: czeka ${pelnaNazwa(nast)} (${nast.kraj}).`, 'dobra');
  }
  e.stan = 'wygrany';
  zmienRenome(s, 'europa');
  s.pucharyEuropy.push({ rok: s.sezon.rok, klub: pelnaNazwa(k), typ: e.typ });
  s.ekrany.push({
    typ: 'europa', rok: s.sezon.rok, klub: pelnaNazwa(k), poziom: k.poziom, rywal, rozgrywki: e.typ,
    wynik: `${m.wynik!.join(':')}${m.karne ? `, karne ${m.karne.join(':')}` : ''}`,
  });
}

function odpadamy(s: StanGry, tekst: string): void {
  s.europa!.stan = 'odpadl';
  wiadomosc(s, tekst, 'zla');
}

/** Usuwa zagraniczne kluby z całą pamięcią o nich. Woła to koniec sezonu i zmiana pracy. */
export function posprzatajEurope(s: StanGry): void {
  if (!s.europa) return;
  for (const k of s.europa.kluby) for (const id of k.kadra) { delete s.zawodnicy[id]; delete s.wiedza[id]; }
  s.znaniTrenerzy = s.znaniTrenerzy.filter((id) => id < ID_ZAGRANICY);
  s.europa = null;
}

import { LIGI, TYGODNI, ZIMA } from '../../config/ligi.ts';
import { SZATNIA, TRANSFERY } from '../../config/klub.ts';
import { ODSPRZEDAZ, WYPOZYCZENIA as W } from '../../config/kariera.ts';
import { KADRA } from '../../config/zawodnicy.ts';
import { ile, okraglaKwota } from '../liczby.ts';
import { nowyRng, skrot, szansa } from '../rng/rng.ts';
import { jestZawodowa } from '../model/generator.ts';
import { nazwaZawodnika, pusteStaty, silaZawodnika } from '../model/zawodnik.ts';
import type { Klub, Pozycja, StanGry, Zawodnik } from '../model/typy.ts';
import { dodajDoKadry, kadra, klub, ksieguj, mojaKadra, mojKlub, oknoTransferowe, pelnaNazwa, tydzienBezwzgledny, usunZKadry, wiadomosc, zmienMorale } from '../stan.ts';
import { mozeSprzedac, wartosc, wpis, zakazTransferow } from './transfery.ts';

export const wypozyczeniDoNas = (s: StanGry): Zawodnik[] => mojaKadra(s).filter((z) => z.wypozyczenie);
export const naszychNaWypozyczeniu = (s: StanGry): Zawodnik[] =>
  Object.values(s.zawodnicy).filter((z) => z.wypozyczenie?.klub === s.klubGracza && z.klubId !== s.klubGracza);

const JEDENASTKA: Record<Pozycja, number> = { BR: 1, OB: 4, PO: 4, NA: 2 };

/* ---------- Bierzemy kogoś na pół sezonu ---------- */

export const oplataWypozyczenia = (s: StanGry, z: Zawodnik): number =>
  z.klubId === null ? 0 : okraglaKwota(wartosc(z, klub(s, z.klubId).poziom, s.sezon.rok) * W.oplata);

/** Dlaczego nie da się wypożyczyć tego zawodnika. Null, gdy wszystko gra. */
export function powodBezWypozyczenia(s: StanGry, z: Zawodnik): string | null {
  const k = mojKlub(s);
  if (z.klubId === null) return 'To wolny zawodnik, nie ma go od kogo wypożyczyć.';
  if (zakazTransferow(s)) return 'W tym wyzwaniu grasz samymi wychowankami.';
  if (!oknoTransferowe(s.sezon.tydzien)) return 'Okno transferowe jest zamknięte.';
  if (k.kadra.length >= KADRA.maksimum) return `Kadra jest pełna (${KADRA.maksimum}).`;
  if (wypozyczeniDoNas(s).length >= W.wzietych) return `Możesz mieć najwyżej ${W.wzietych} wypożyczonych naraz.`;
  const od = klub(s, z.klubId);
  const lepsi = kadra(s, od).filter((x) => x.pozycja === z.pozycja && silaZawodnika(x) > silaZawodnika(z)).length;
  if (!mozeSprzedac(s, od, z)) return `${od.nazwa} ma za krótką kadrę.`;
  if (z.wiek > W.wiek && lepsi < JEDENASTKA[z.pozycja]) return `${od.nazwa} nie wypożycza podstawowych zawodników.`;
  const granica = TRANSFERY.zaSlabaLiga + (k.reputacja - 50) / 12 + (k.stadion >= SZATNIA ? 0.5 : 0) + W.namowa;
  if (silaZawodnika(z) - LIGI[k.poziom].sila > granica) return 'Zawodnik nie chce grać w tak niskiej lidze.';
  if (oplataWypozyczenia(s, z) > k.saldo) return 'Na koncie nie ma tylu pieniędzy.';
  return null;
}

/** Latem do końca jesieni, zimą do końca sezonu. */
export const powrotZWypozyczenia = (s: StanGry): number => s.sezon.rok * TYGODNI + (s.sezon.tydzien < ZIMA.od ? ZIMA.od : TYGODNI);

export function wypozycz(s: StanGry, id: number): string | null {
  const z = s.zawodnicy[id];
  if (!z || z.klubId === s.klubGracza || !s.lista.includes(id)) return 'Zawodnik nie jest już dostępny.';
  const powod = powodBezWypozyczenia(s, z);
  if (powod) return powod;
  const k = mojKlub(s);
  const od = klub(s, z.klubId!);
  const oplata = oplataWypozyczenia(s, z);
  ksieguj(s, k, -oplata, 'transfer', `Wypożyczenie: ${nazwaZawodnika(z)}`);
  od.saldo += oplata;
  usunZKadry(s, z);
  dodajDoKadry(s, z, k);
  z.wypozyczenie = { klub: od.id, powrot: powrotZWypozyczenia(s) };
  zmienMorale(z, 58 - z.morale);
  s.lista = s.lista.filter((x) => x !== id);
  wpis(s, z, pelnaNazwa(od), `${pelnaNazwa(k)} (wypożyczenie)`, oplata);
  return null;
}

/* ---------- Oddajemy swojego na ogranie ---------- */

/** Klub, w którym zawodnik najpewniej będzie grał: najbliższy siłą, z naszej ligi albo niższej, ale nie rywal zza miedzy. */
export function klubNaOgranie(s: StanGry, z: Zawodnik): Klub | undefined {
  const sila = silaZawodnika(z);
  const p = mojKlub(s).poziom;
  return s.kluby.filter((k) => k.id !== s.klubGracza && k.id !== s.derby.rywal && k.poziom >= p && k.kadra.length < KADRA.maksimum)
    .sort((a, b) => Math.abs(LIGI[a.poziom].sila - 2 - sila) - Math.abs(LIGI[b.poziom].sila - 2 - sila) || skrot(s.seed, 'ogranie', z.id, a.id) - skrot(s.seed, 'ogranie', z.id, b.id))[0];
}

export function powodBezOddania(s: StanGry, z: Zawodnik): string | null {
  const wKadrze = z.klubId === s.klubGracza;
  if (z.wypozyczenie) return 'Ten zawodnik sam jest wypożyczony.';
  if (!oknoTransferowe(s.sezon.tydzien)) return 'Okno transferowe jest zamknięte.';
  if (naszychNaWypozyczeniu(s).length >= W.oddanych) return `Na wypożyczeniu może być najwyżej ${W.oddanych} naszych.`;
  if (wKadrze && mojKlub(s).kadra.length <= KADRA.minimum) return `Kadra nie może spaść poniżej ${KADRA.minimum} zawodników.`;
  if (wKadrze && z.pozycja === 'BR' && mojaKadra(s).filter((x) => x.pozycja === 'BR').length <= 1) return 'To jedyny bramkarz w kadrze.';
  if (wKadrze && jestZawodowa(mojKlub(s).poziom) && z.kontrakt.doSezonu <= s.sezon.rok) return 'Umowa kończy się po tym sezonie. Najpierw ją przedłuż, bo z wypożyczenia odejdzie za darmo.';
  if (s.umowa?.zawodnik === z.id) return 'Prezes chce widzieć siostrzeńca u nas.';
  return klubNaOgranie(s, z) ? null : 'Nikt go teraz nie weźmie.';
}

/** Oddaje zawodnika z kadry albo juniora do końca sezonu. Pensję płaci nowy klub, który obiecuje mu grę. */
export function oddajNaOgranie(s: StanGry, id: number): string | null {
  const junior = s.akademia.find((x) => x.id === id);
  const z = junior ?? s.zawodnicy[id];
  if (!z || (!junior && z.klubId !== s.klubGracza)) return 'To nie jest zawodnik klubu.';
  const powod = powodBezOddania(s, z);
  if (powod) return powod;
  const k = klubNaOgranie(s, z)!;
  if (junior) {
    s.akademia = s.akademia.filter((x) => x.id !== id);
    s.podOpieka = s.podOpieka.filter((x) => x !== id);
    s.zawodnicy[id] = z;
  } else usunZKadry(s, z);
  s.oferty = s.oferty.filter((o) => o.zawodnik !== id);
  dodajDoKadry(s, z, k);
  z.wypozyczenie = { klub: s.klubGracza, powrot: (s.sezon.rok + 1) * TYGODNI, ...(junior && { junior: true }) };
  wpis(s, z, pelnaNazwa(mojKlub(s)), `${pelnaNazwa(k)} (wypożyczenie)`, 0);
  wiadomosc(s, `${nazwaZawodnika(z)} idzie na ogranie. Do końca sezonu gra w klubie ${pelnaNazwa(k)}.`);
  return null;
}

/* ---------- Powroty i procent od sprzedaży ---------- */

function zwroc(s: StanGry, z: Zawodnik): void {
  const { klub: id, junior } = z.wypozyczenie!;
  const wlasciciel = klub(s, id);
  const nasz = id === s.klubGracza;
  const byl = z.klubId!;
  usunZKadry(s, z);
  delete z.wypozyczenie;
  if (junior && nasz) {
    delete s.zawodnicy[z.id];
    s.akademia.push(z);
  } else {
    dodajDoKadry(s, z, wlasciciel);
    zrobMiejsce(s, wlasciciel, z);
  }
  if (nasz) wiadomosc(s, `${nazwaZawodnika(z)} wraca z wypożyczenia${z.stat.mecze ? `. ${ile(z.stat.mecze, 'mecz', 'mecze', 'meczów')} i ${ile(z.stat.gole, 'gol', 'gole', 'goli')}` : ''}. Siła: ${Math.round(silaZawodnika(z))}.`, 'dobra');
  if (junior && nasz) {
    // W akademii nikt nie prowadzi statystyk ani leczenia, więc sezon na wypożyczeniu zamykamy od razu.
    z.goleKariera += z.stat.gole;
    z.meczeKariera += z.stat.mecze;
    Object.assign(z, { stat: pusteStaty(), zolte: 0, zawieszenie: 0, kontuzja: 0, nieobecny: 0 });
  }
  if (!nasz && byl === s.klubGracza) wiadomosc(s, `Koniec wypożyczenia: ${nazwaZawodnika(z)} wraca do klubu ${pelnaNazwa(wlasciciel)}.`);
}

/** Klub komputera, któremu przybył ktoś ponad limit, oddaje najsłabszego z dawnych zawodników z pola. */
export function zrobMiejsce(s: StanGry, k: Klub, nowy?: Zawodnik): void {
  if (k.id === s.klubGracza || k.kadra.length <= KADRA.maksimum) return;
  const z = k.kadra.map((id) => s.zawodnicy[id]!).filter((x) => x.pozycja !== 'BR' && !x.wypozyczenie && x.id !== nowy?.id).sort((a, b) => silaZawodnika(a) - silaZawodnika(b) || a.id - b.id)[0];
  if (!z) return;
  usunZKadry(s, z);
  z.kontrakt.pensja = 0;
}

/** Odsyła tych, którym skończył się czas. Z `wszyscy` odsyła każdego, na przykład przy zmianie pracy. */
export function zwrocWypozyczonych(s: StanGry, wszyscy = false): void {
  const t = tydzienBezwzgledny(s);
  for (const z of Object.values(s.zawodnicy)) if (z.wypozyczenie && (wszyscy || z.wypozyczenie.powrot <= t)) zwroc(s, z);
}

/** Dawny klub dostaje swój procent, gdy zawodnik zmienia barwy za pieniądze. */
export function rozliczKlauzule(s: StanGry, z: Zawodnik, od: Klub, kwota: number): void {
  const c = z.klauzula;
  if (!c) return;
  delete z.klauzula;
  if (c.klub === od.id || kwota <= 0) return;
  const udzial = Math.round((kwota * c.procent) / 100);
  od.saldo -= udzial;
  ksieguj(s, klub(s, c.klub), udzial, 'transfer', `Procent od sprzedaży: ${nazwaZawodnika(z)}`);
  if (c.klub === s.klubGracza) wiadomosc(s, `${pelnaNazwa(od)} sprzedaje dalej: ${nazwaZawodnika(z)}. Nasz procent od transferu: ${udzial.toLocaleString('pl-PL')} zł.`, 'dobra');
}

/** Latem część zawodników z klauzulą wyjeżdża za granicę, a my dostajemy udział. */
export function odsprzedaze(s: StanGry): void {
  for (const z of Object.values(s.zawodnicy)) {
    const c = z.klauzula;
    // Naszego zawodnika nikt nie sprzeda bez pytania, nawet gdy procent należy się innemu klubowi.
    if (!c || z.klubId === null || z.klubId === c.klub || z.klubId === s.klubGracza) continue;
    if (!szansa(nowyRng(skrot(s.seed, 'odsprzedaz', s.sezon.rok, z.id)), ODSPRZEDAZ)) continue;
    const od = klub(s, z.klubId);
    if (!mozeSprzedac(s, od, z)) continue;
    const kwota = okraglaKwota(wartosc(z, od.poziom, s.sezon.rok) * 1.1);
    od.saldo += kwota;
    rozliczKlauzule(s, z, od, kwota);
    usunZKadry(s, z);
    delete s.zawodnicy[z.id];
    delete s.wiedza[z.id];
  }
}

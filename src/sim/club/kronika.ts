import { krajeZPieczatka, pelnyKraj, wbijPieczatki } from './paszport.ts';
import { OSIAGNIECIA, type Osiagniecie } from '../../content/osiagniecia.ts';
import { KALENDARZ, NAWIAZANIA, WIESCI } from '../../content/nawiazania.ts';
import { TYGODNI } from '../../config/ligi.ts';
import { NEMEZIS } from '../../config/sezon.ts';
import { nazwaZawodnika } from '../model/zawodnik.ts';
import { KRAJE_ID, type Kronika, type Mecz, type RekordMeczu, type StanGry, type Zawodnik } from '../model/typy.ts';
import { klub, mojKlub, pelnaNazwa, tydzienBezwzgledny, wiadomosc } from '../stan.ts';

export const pustaKronika = (): Kronika => ({ zwyciestwo: null, porazka: null, widownia: null, seria: 0, najSeria: 0, slowa: 0, ludzie: {} });

/** Rekordy liczymy z meczów ligowych. */
export function wpiszMecz(s: StanGry, m: Mecz): void {
  const kr = s.kronika;
  const ja = m.dom === s.klubGracza ? 0 : 1;
  const w = m.wynik!;
  const roznica = w[ja]! - w[1 - ja]!;
  kr.seria = roznica < 0 ? 0 : kr.seria + 1;
  kr.najSeria = Math.max(kr.najSeria, kr.seria);
  const wpis = (liczba: number): RekordMeczu => ({
    rok: s.sezon.rok, klub: pelnaNazwa(mojKlub(s)), rywal: pelnaNazwa(klub(s, ja === 0 ? m.gosc : m.dom)), wynik: `${w[ja]}:${w[1 - ja]}`, liczba,
  });
  if (roznica > (kr.zwyciestwo?.liczba ?? 0)) kr.zwyciestwo = wpis(roznica);
  if (-roznica > (kr.porazka?.liczba ?? 0)) kr.porazka = wpis(-roznica);
  if (ja === 0 && m.widzow > (kr.widownia?.liczba ?? 0)) kr.widownia = wpis(m.widzow);
}

/** Dorobek rośnie po każdym meczu ligowym, więc nie wlicza goli dla innych klubów ani nie gubi tych, którzy odejdą w trakcie sezonu. */
export function dopiszWystep(s: StanGry, z: Zawodnik, gole: number): void {
  const w = (s.kronika.ludzie[z.id] ??= { nazwa: nazwaZawodnika(z), klub: pelnaNazwa(mojKlub(s)), mecze: 0, gole: 0 });
  w.mecze++;
  w.gole += gole;
}

/** Raz na sezon kronika zapomina przeciętnych, którzy odeszli. */
export function przejrzyjKronike(s: StanGry): void {
  const l = s.kronika.ludzie;
  // Zostają obecni zawodnicy i najwięksi z dawnych lat.
  const ids = Object.keys(l).map(Number);
  const legendy = new Set([...ids.sort((a, b) => l[b]!.mecze - l[a]!.mecze).slice(0, 12), ...[...ids].sort((a, b) => l[b]!.gole - l[a]!.gole).slice(0, 12), ...mojKlub(s).kadra]);
  for (const id of ids) if (!legendy.has(id)) delete l[id];
}

export function przyznaj(s: StanGry, id: Osiagniecie, rok = s.sezon.rok): void {
  if (s.osiagniecia.some((o) => o.id === id)) return;
  s.osiagniecia.push({ id, rok });
  wiadomosc(s, `Osiągnięcie: ${OSIAGNIECIA[id].nazwa}. ${OSIAGNIECIA[id].opis}`, 'dobra');
}

/** Osiągnięcia wynikające wprost ze stanu gry. */
export function sprawdzOsiagniecia(s: StanGry): void {
  wbijPieczatki(s);
  const kr = s.kronika;
  const w = Object.values(kr.ludzie);
  const mistrzostwa = s.kariera.filter((x) => x.wydarzenie === 'mistrzostwo' && !x.kraj).map((x) => x.rok);
  const warunki: Partial<Record<Osiagniecie, boolean>> = {
    pierwsza: !!kr.zwyciestwo,
    pogrom: (kr.zwyciestwo?.liczba ?? 0) >= 5,
    seria: kr.najSeria >= 10,
    derby: Object.values(s.derby.serie).some((x) => x >= 3),
    nemezis: (s.nemezis?.bilans[0] ?? 0) >= NEMEZIS.pokonany,
    puchar: s.puchary.some((p) => !p.kraj),
    obcyPuchar: s.puchary.some((p) => !!p.kraj),
    awans: s.kariera.some((x) => x.wydarzenie === 'awans'),
    legenda: w.some((x) => x.mecze >= 100),
    strzelec: w.some((x) => x.gole >= 50),
    tlum: (kr.widownia?.liczba ?? 0) >= 5000,
    stadion: mojKlub(s).stadion >= 7,
    slowo: kr.slowa >= 3,
    czysteRece: s.afera.zgloszenia > 0,
    epoka: NAWIAZANIA.filter((z) => s.ostatnieZdarzenia[z.id] !== undefined).length >= 20,
    dom: s.portfel.zakupy.includes('dom'),
    ekstraklasa: mojKlub(s).poziom === 1 && !mojKlub(s).zagranica,
    mistrz: mistrzostwa.length > 0,
    dublet: s.puchary.some((p) => !p.kraj && mistrzostwa.includes(p.rok)),
    paszport: !!mojKlub(s).zagranica,
    obcyMistrz: s.kariera.some((x) => x.wydarzenie === 'mistrzostwo' && !!x.kraj),
    obcyAwans: s.kariera.some((x) => x.wydarzenie === 'awans' && !!x.kraj),
    pozegnanie: s.pozegnanie?.stan === 'bylo',
    trzyKraje: krajeZPieczatka(s) >= 3,
    obiezyswiat: krajeZPieczatka(s) === KRAJE_ID.length,
    pelnyKraj: pelnyKraj(s),
    europa: s.pucharyEuropy.length > 0,
    wyzwanie: s.scenariusz?.stan === 'udany',
    twardziel: s.trudnosc === 'twardy' && mojKlub(s).poziom === 1 && !mojKlub(s).zagranica,
  };
  for (const [id, spelniony] of Object.entries(warunki)) if (spelniony) przyznaj(s, id as Osiagniecie);
}

/** Osiągnięcia, które widać tylko w chwili końca sezonu. Wołane przed letnimi zmianami w kadrze. */
export function osiagnieciaSezonu(s: StanGry, awans: boolean): void {
  const k = mojKlub(s);
  const moje = s.sezon.mecze.filter((m) => m.wynik && (m.dom === k.id || m.gosc === k.id));
  // Kto przyszedł w trakcie sezonu, ten nie zbiera pochwał za mecze poprzednika.
  const odPoczatku = !s.transakcje.length || s.transakcje[0]!.rok < s.sezon.rok || s.transakcje[0]!.tydzien === 0;
  if (odPoczatku && moje.length && moje.every((m) => (m.dom === k.id ? m.wynik![0] >= m.wynik![1] : m.wynik![1] >= m.wynik![0]))) przyznaj(s, 'niepokonani');
  if (!awans) return;
  const nasi = k.taktyka.sklad.filter((id) => s.zawodnicy[id]?.wychowanek).length;
  if (nasi >= 5) przyznaj(s, 'piecioro');
  if (nasi >= 11) przyznaj(s, 'wychowankowie');
  if (!s.historiaTransferow.some((t) => t.rok === s.sezon.rok && t.do.startsWith(pelnaNazwa(k)))) przyznaj(s, 'oszczedny');
}

export interface Kartka { tydzien: number; tekst: string; nasze: boolean }

/** Wieści ze świata i nasze przygody z epoki, od najnowszego sezonu. */
export function kartki(s: StanGry): { rok: number; wpisy: Kartka[] }[] {
  const teraz = tydzienBezwzgledny(s);
  const sezony = new Map<number, Kartka[]>();
  const dodaj = (kiedy: number, tekst: string, nasze: boolean) => {
    if (kiedy > teraz) return;
    const rok = Math.floor(kiedy / TYGODNI);
    sezony.set(rok, [...(sezony.get(rok) ?? []), { tydzien: kiedy % TYGODNI, tekst, nasze }]);
  };
  for (const w of WIESCI) dodaj(w.rok * TYGODNI + w.tydzien, w.tekst, false);
  for (const z of KALENDARZ) { const kiedy = s.ostatnieZdarzenia[z.id]; if (kiedy !== undefined) dodaj(kiedy, z.tytul, true); }
  return [...sezony].sort((a, b) => b[0] - a[0]).map(([rok, wpisy]) => ({ rok, wpisy: wpisy.sort((a, b) => a.tydzien - b.tydzien) }));
}

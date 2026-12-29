import { LIGI, TYGODNI } from '../../config/ligi.ts';
import { PREZES, WPLYW_PREZESA } from '../../config/zarzad.ts';
import { IMIONA, NAZWISKA } from '../../content/ludzie.ts';
import { ogranicz, rata } from '../liczby.ts';
import { losInt, nowyRng, skrot, szansa, wybierz, wybierzWazony, type Rng } from '../rng/rng.ts';
import { TYPY_PREZESOW, type Mecz, type Prezes, type StanGry, type TypPrezesa } from '../model/typy.ts';
import { ksieguj, mojaKadra, mojKlub, wiadomosc, zmienMorale } from '../stan.ts';
import { zmienNastroj, zmienZaufanie } from './otoczenie.ts';
import { rocznaRata } from './sponsorzy.ts';

const nazwisko = (r: Rng) => `${wybierz(r, IMIONA)} ${wybierz(r, NAZWISKA)}`;

/** Prezes zastany w klubie. Zależy tylko od świata, klubu i roku, więc starszy zapis dostanie tego samego. */
export function zastanyPrezes(seed: string, klub: number, rok: number): Prezes {
  const r = nowyRng(skrot(seed, 'prezes', klub, rok));
  return { nazwa: nazwisko(r), typ: wybierz(r, TYPY_PREZESOW), od: rok - (skrot(seed, 'kadencja', klub) % PREZES.kadencja) };
}

export const wyborySezon = (p: Prezes): number => p.od + PREZES.kadencja;

/** Latem po upływie kadencji zgłasza się urzędujący i dwoje nowych kandydatów. */
export function oglosWybory(s: StanGry): void {
  s.wybory = null;
  if (s.sezon.rok < wyborySezon(s.prezes)) return;
  const r = nowyRng(skrot(s.seed, 'wybory', s.klubGracza, s.sezon.rok));
  const inne = TYPY_PREZESOW.filter((t) => t !== s.prezes.typ);
  const kandydat = (): { nazwa: string; typ: TypPrezesa } => ({ nazwa: nazwisko(r), typ: inne.splice(losInt(r, 0, inne.length - 1), 1)[0]! });
  s.wybory = { kandydaci: [{ nazwa: s.prezes.nazwa, typ: s.prezes.typ }, kandydat(), kandydat()], poparcie: null };
  wiadomosc(s, `Prezes kończy kadencję. Za ${PREZES.glosowanie} tygodnie członkowie klubu wybiorą zarząd. Możesz kogoś poprzeć.`);
}

export function poprzyjKandydata(s: StanGry, nr: number | null): string | null {
  if (!s.wybory) return 'Nie ma teraz wyborów.';
  if (nr !== null && !s.wybory.kandydaci[nr]) return 'Nie ma takiego kandydata.';
  s.wybory.poparcie = nr;
  return null;
}

/** Szansa kandydata, z uwzględnieniem słowa trenera. */
export function szansaKandydata(s: StanGry, nr: number): number {
  const w = s.wybory!;
  const waga = (i: number) => (i === 0 ? PREZES.urzedujacy : 1) + (w.poparcie === i ? PREZES.poparcie : 0);
  return waga(nr) / w.kandydaci.reduce((a, _, i) => a + waga(i), 0);
}

function glosowanie(s: StanGry): void {
  const w = s.wybory!;
  const r = nowyRng(skrot(s.seed, 'glosy', s.klubGracza, s.sezon.rok));
  const wygral = wybierzWazony(r, w.kandydaci.map((_, i) => i), (i) => szansaKandydata(s, i))!;
  const { nazwa, typ } = w.kandydaci[wygral]!;
  s.prezes = { nazwa, typ, od: s.sezon.rok };
  s.wybory = null;
  const slowo = w.poparcie === null ? 0 : w.poparcie === wygral ? PREZES.trafione : PREZES.chybione;
  if (slowo) zmienZaufanie(s, slowo);
  wiadomosc(s, `${wygral ? 'Nowy prezes' : 'Prezes zostaje'}: ${nazwa}. ${slowo > 0 ? 'Pamięta, kto trzymał za niego kciuki.' : slowo < 0 ? 'Pamięta też, kogo poparł trener.' : 'Pierwsze zebranie trwało do rana.'}`, slowo < 0 ? 'zla' : slowo > 0 ? 'dobra' : 'info');
}

/** Bilans meczu gracza: 1, 0 albo -1, z karnymi. */
export function bilansGracza(s: StanGry, m: Mecz): number {
  const [a, b] = m.karne ?? m.wynik!;
  return Math.sign(a - b) * (m.dom === s.klubGracza ? 1 : -1);
}

export function tydzienPrezesa(s: StanGry, m: Mecz | null): void {
  const k = mojKlub(s);
  const w = WPLYW_PREZESA[s.prezes.typ];
  if (w.zaufanie && (w.zaufanie < 0 || s.zaufanie < (w.doZaufania ?? 100))) zmienZaufanie(s, w.zaufanie);
  if (w.morale) for (const z of mojaKadra(s)) zmienMorale(z, w.morale);
  if (w.kibice) zmienNastroj(s, w.kibice);
  if (w.reputacja) k.reputacja = ogranicz(k.reputacja + w.reputacja, 0, 100);
  if (w.utrzymanie) ksieguj(s, k, rata(Math.round(LIGI[k.poziom].utrzymanie * w.utrzymanie), s.sezon.tydzien, TYGODNI), 'utrzymanie', 'Oszczędności prezesa');
  if (w.sponsor) ksieguj(s, k, rata(Math.round(rocznaRata(s) * w.sponsor), s.sezon.tydzien, TYGODNI), 'sponsor', 'Kontakty prezesa');
  if (w.poMeczu && m?.wynik) { const b = bilansGracza(s, m); if (b) zmienZaufanie(s, b * w.poMeczu); }
  if (s.wybory && s.sezon.tydzien >= PREZES.glosowanie) glosowanie(s);
}

/** Czy w tym tygodniu zamiast zwykłego zdarzenia prezes ma pomysł. */
export const pomyslPrezesa = (s: StanGry): boolean => szansa(nowyRng(skrot(s.seed, 'pomysl', s.sezon.rok, s.sezon.tydzien)), PREZES.zdarzenie);

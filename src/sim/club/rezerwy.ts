import { LIGI } from '../../config/ligi.ts';
import { KADRA } from '../../config/zawodnicy.ts';
import { REZERWY as R } from '../../config/zarzad.ts';
import { LIGA_REZERW } from '../../content/zarzad.ts';
import { KRAJE } from '../../content/zagranica.ts';
import { ogranicz } from '../liczby.ts';
import { los, losInt, losNormalny, nowyRng, skrot, szansa, wybierz, type Rng } from '../rng/rng.ts';
import { nazwaZawodnika, nowyZawodnik, pensjaRynkowa, silaZawodnika } from '../model/zawodnik.ts';
import { KTO_W_REZERWACH, type KtoWRezerwach, type Rezerwy, type StanGry, type Zawodnik } from '../model/typy.ts';
import { dodajDoKadry, ksieguj, kolejkaTygodnia, mojaKadra, mojKlub, wiadomosc, zmienMorale } from '../stan.ts';
import { skalujKwote } from './finanse.ts';
import { zmienNastroj } from './otoczenie.ts';

const pustaTabela = (): Rezerwy['tabela'] => Array.from({ length: R.druzyn }, () => [0, 0, 0, 0]);
export const noweRezerwy = (): Rezerwy => ({ aktywne: false, kto: 'mlodzi', tabela: pustaTabela(), ostatni: null, objawienie: null });
export const nazwaRezerw = (s: StanGry, nr: number): string => {
  const { nazwa, zagranica: kraj } = mojKlub(s);
  if (!nr) return `${nazwa} II`;
  // Za granicą z rezerwami grają rezerwy miejscowych klubów.
  return kraj ? `${KRAJE[kraj].kluby.map((k) => k.split('|')[0]!).filter((k) => k !== nazwa)[nr - 1]} II` : LIGA_REZERW[nr - 1]!;
};
export const kosztRezerw = (s: StanGry): number => skalujKwote(R.koszt, mojKlub(s).poziom);

/** Runda ligi rezerw w danej kolejce, od 1, albo 0. Czternaście rund: siedem jesienią i siedem wiosną. */
export const rundaRezerw = (kolejka: number): number => (kolejka >= 1 && kolejka <= 7 ? kolejka : kolejka >= 10 && kolejka <= 16 ? kolejka - 2 : 0);

/** Pary rundy metodą karuzeli. Rewanże mają odwróconych gospodarzy. */
export function paryRezerw(runda: number): [number, number][] {
  const n = R.druzyn;
  const t = (runda - 1) % (n - 1);
  const krzeslo = (i: number) => (i === 0 ? 0 : 1 + ((i - 1 + t) % (n - 1)));
  return Array.from({ length: n / 2 }, (_, i) => {
    const para: [number, number] = [krzeslo(i), krzeslo(n - 1 - i)];
    return runda > n - 1 === (i + t) % 2 > 0 ? para : [para[1], para[0]];
  });
}

const silaRywala = (s: StanGry, nr: number): number =>
  LIGI[mojKlub(s).poziom].sila + R.rywale + losNormalny(nowyRng(skrot(s.seed, 'rezerwy', s.klubGracza, s.sezon.rok, nr)), 0, R.rozrzut);

/** Gole z rozkładu Poissona. Każdy punkt przewagi podnosi średnią o kilka procent. */
function gole(r: Rng, przewaga: number): number {
  const srednia = R.gole * Math.exp(ogranicz(przewaga * R.golNaPunkt, -1.4, 1.4));
  let p = Math.exp(-srednia);
  let n = 0;
  for (let x = los(r) - p; x > 0 && n < 9; x -= p) p *= srednia / ++n;
  return n;
}

/** Rozgrywa całą rundę ligi rezerw i zwraca nasz mecz. */
function rozegrajRunde(s: StanGry, runda: number, moja: number): { rywal: number; wynik: [number, number] } {
  const r = nowyRng(skrot(s.seed, 'runda-rezerw', s.klubGracza, s.sezon.rok, runda));
  let nasz = { rywal: 1, wynik: [0, 0] as [number, number] };
  for (const [a, b] of paryRezerw(runda)) {
    const roznica = (a ? silaRywala(s, a) : moja) - (b ? silaRywala(s, b) : moja) + 1.5;
    const w: [number, number] = [gole(r, roznica), gole(r, -roznica)];
    for (const [nr, za, przeciw] of [[a, w[0], w[1]], [b, w[1], w[0]]] as const) {
      const x = s.rezerwy.tabela[nr]!;
      x[0]++; x[1] += za > przeciw ? 3 : za === przeciw ? 1 : 0; x[2] += za; x[3] += przeciw;
    }
    if (a === 0) nasz = { rywal: b, wynik: w };
    if (b === 0) nasz = { rywal: a, wynik: [w[1], w[0]] };
  }
  return nasz;
}

export function tabelaRezerw(s: StanGry): { nr: number; mecze: number; punkty: number; za: number; przeciw: number }[] {
  return s.rezerwy.tabela.map(([mecze, punkty, za, przeciw], nr) => ({ nr, mecze, punkty, za, przeciw }))
    .sort((a, b) => b.punkty - a.punkty || b.za - b.przeciw - (a.za - a.przeciw) || b.za - a.za || a.nr - b.nr);
}

const miejscowi = (s: StanGry): number => LIGI[mojKlub(s).poziom].sila + R.miejscowi;

export function ustawRezerwy(s: StanGry, aktywne: boolean, kto: KtoWRezerwach): string | null {
  const t = s.rezerwy;
  if (!KTO_W_REZERWACH.includes(kto)) return 'Nie ma takiego planu na rezerwy.';
  if (aktywne && !t.aktywne) {
    if (mojKlub(s).saldo < 0) return 'Klub jest pod kreską i nie wystawi rezerw.';
    // Kto wchodzi w trakcie sezonu, przejmuje wyniki, które miejscowi zrobili bez naszej opieki.
    const kolejka = kolejkaTygodnia(s.sezon.tydzien);
    const doTej = s.sezon.tydzien < 3 ? 0 : kolejka ? kolejka - 1 : s.sezon.tydzien <= 16 ? 9 : 18;
    for (let k = 1; k <= doTej; k++) { const r = rundaRezerw(k); if (r && t.tabela[0]![0] < r) rozegrajRunde(s, r, miejscowi(s)); }
  }
  t.aktywne = aktywne;
  t.kto = kto;
  return null;
}

/** Kto z pierwszej kadry zagra w rezerwach, jeśli w pierwszej drużynie dostał mało minut. */
export function kadraRezerw(s: StanGry, minuty: ReadonlyMap<number, number>): Zawodnik[] {
  const wolni = mojaKadra(s).filter((z) => z.kontuzja === 0 && z.nieobecny === 0 && z.zawieszenie === 0 && (minuty.get(z.id) ?? 0) < R.malo);
  return wolni.sort((a, b) => (s.rezerwy.kto === 'mlodzi' ? a.wiek - b.wiek : 0) || silaZawodnika(b) - silaZawodnika(a) || a.id - b.id).slice(0, R.zKadry);
}

/** Mecz rezerw w tygodniu ligowym. Dopisuje minuty, więc trening liczy je tak samo jak w pierwszej drużynie. */
export function meczRezerw(s: StanGry, minuty: Map<number, number>): void {
  const t = s.rezerwy;
  const runda = rundaRezerw(kolejkaTygodnia(s.sezon.tydzien));
  if (!t.aktywne || !runda) return;
  const k = mojKlub(s);
  const r = nowyRng(skrot(s.seed, 'mecz-rezerw', s.klubGracza, s.sezon.rok, runda));
  const nasi = kadraRezerw(s, minuty);
  const juniorzy = s.akademia.filter((z) => z.wiek >= R.juniorOd).sort((a, b) => silaZawodnika(b) - silaZawodnika(a)).slice(0, 3);
  const sily = [...nasi, ...juniorzy].map((z) => Math.max(silaZawodnika(z), miejscowi(s)));
  while (sily.length < 11) sily.push(miejscowi(s));
  const nasz = rozegrajRunde(s, runda, sily.reduce((a, x) => a + x, 0) / sily.length);
  const strzelajacy = [...nasi, ...juniorzy].filter((z) => z.pozycja !== 'BR');
  t.ostatni = { ...nasz, strzelcy: Array.from({ length: nasz.wynik[0] }, () => (strzelajacy.length && szansa(r, 0.7) ? wybierz(r, strzelajacy).nazwisko : 'ktoś z okolicy')) };
  for (const z of nasi) {
    minuty.set(z.id, Math.max(R.minuty, minuty.get(z.id) ?? 0));
    z.kondycja = ogranicz(z.kondycja + R.kondycja, 5, 100);
    zmienMorale(z, R.morale[t.kto]);
  }
  // Licznik kontuzji spada jeszcze w tym tygodniu, więc dwójka to ostatni tydzień przerwy.
  if (t.kto === 'wracajacy') for (const z of mojaKadra(s)) if (z.kontuzja === 2 && !minuty.has(z.id)) {
    z.kontuzja = 1;
    wiadomosc(s, `${nazwaZawodnika(z)} łapie rytm w rezerwach i wraca tydzień wcześniej.`, 'dobra');
  }
  ksieguj(s, k, -kosztRezerw(s), 'sedziowie', 'Mecz rezerw');
  if (!t.objawienie && szansa(r, R.objawienie)) {
    const sila = LIGI[k.poziom].sila + losNormalny(r, ...R.sila);
    t.objawienie = nowyZawodnik(r, s.nastepnyId++, { pozycja: wybierz(r, ['OB', 'PO', 'PO', 'NA'] as const), sila, potencjal: sila + Math.max(2, losNormalny(r, ...R.zapas)), wiek: losInt(r, 18, 23), poziom: k.poziom, rok: s.sezon.rok });
    wiadomosc(s, `W rezerwach wyróżnia się ${nazwaZawodnika(t.objawienie)}. Kierownik mówi, że pora dać mu szansę w pierwszej drużynie.`, 'dobra');
  }
}

export function objawienieDoKadry(s: StanGry, biore: boolean): string | null {
  const z = s.rezerwy.objawienie;
  const k = mojKlub(s);
  if (!z) return 'Nikt się teraz nie dobija do kadry.';
  if (biore) {
    if (k.kadra.length >= KADRA.maksimum) return `Kadra jest pełna (${KADRA.maksimum}).`;
    z.kontrakt = { pensja: Math.round(pensjaRynkowa(silaZawodnika(z), k.poziom) * 0.7), doSezonu: s.sezon.rok + 2 };
    s.zawodnicy[z.id] = z;
    dodajDoKadry(s, z, k);
    zmienMorale(z, 75 - z.morale);
    wiadomosc(s, `${nazwaZawodnika(z)} przechodzi z rezerw do pierwszej drużyny.`, 'dobra');
  }
  s.rezerwy.objawienie = null;
  return null;
}

/** Koniec sezonu rezerw: nagroda za wygraną ligę i czysta tabela. */
export function latoRezerw(s: StanGry): void {
  const t = s.rezerwy;
  if (t.aktywne && t.tabela[0]![0] && tabelaRezerw(s)[0]!.nr === 0) {
    ksieguj(s, mojKlub(s), skalujKwote(R.nagroda, mojKlub(s).poziom), 'nagroda', 'Nagroda za wygraną ligę rezerw');
    zmienNastroj(s, R.kibice);
    wiadomosc(s, 'Rezerwy wygrały swoją ligę. Puchar stoi na lodówce w klubie.', 'dobra');
  }
  Object.assign(t, { tabela: pustaTabela(), ostatni: null, objawienie: null });
}

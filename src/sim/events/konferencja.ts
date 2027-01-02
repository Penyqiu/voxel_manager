import { poMiejscowemu } from '../club/miejscowe.ts';
import { KONFERENCJA as K } from '../../config/zycie.ts';
import { KLUBOW_W_LIDZE } from '../../config/ligi.ts';
import { ECHO, PYTANIA_KONFERENCJI, REAKCJA_TRENERA, type OdpowiedzNaKonferencji, type PytanieKonferencji } from '../../content/konferencja.ts';
import type { Mecz, OkazjaKonferencji, StanGry, TonKonferencji } from '../model/typy.ts';
import { skrot } from '../rng/rng.ts';
import { jestDerby } from '../season/derby.ts';
import { zNemezisem } from '../season/nemezis.ts';
import { miejsceKlubu } from '../season/tabela.ts';
import { trenerRywala } from '../season/trenerzy.ts';
import { klub, mojKlub, tydzienBezwzgledny, wiadomosc } from '../stan.ts';
import { gazetaKlubu } from '../club/jezyk.ts';
import { zastosuj } from './zdarzenia.ts';

/** Od najgłośniejszych słów: gazeta wraca do pierwszych z brzegu. */
const GLOSNOSC: readonly TonKonferencji[] = ['zaczepka', 'obietnica', 'zart', 'skromnie'];

/** Na te mecze prasa przychodzi zawsze, także tydzień po poprzedniej konferencji. */
const ZAWSZE: readonly OkazjaKonferencji[] = ['europa', 'derby', 'puchar'];

export const pytanieKonferencji = (id: string): PytanieKonferencji | undefined => PYTANIA_KONFERENCJI.find((p) => p.id === id);

/** Dlaczego ten mecz jest ważny. Null oznacza zwykłą kolejkę, na którą prasa nie przychodzi. */
export function okazjaKonferencji(s: StanGry, m: Mecz): OkazjaKonferencji | null {
  if (m.europa) return 'europa';
  if (jestDerby(s, m)) return 'derby';
  if (zNemezisem(s, m)) return 'nemezis';
  if (m.puchar) return m.kolejka >= K.puchar ? 'puchar' : null;
  if (m.kolejka === 1) return 'inauguracja';
  const [a, b] = [miejsceKlubu(s, m.dom), miejsceKlubu(s, m.gosc)];
  if (m.kolejka >= K.szczyt.od && Math.max(a, b) <= K.szczyt.miejsca) return 'szczyt';
  // Z najniższej ligi i z ligi zagranicznej nie da się spaść.
  return mojKlub(s).poziom < 8 && !mojKlub(s).zagranica && m.kolejka >= K.utrzymanie.od && Math.min(a, b) > KLUBOW_W_LIDZE - K.utrzymanie.miejsca ? 'utrzymanie' : null;
}

/** Zaprasza prasę przed ważnym meczem. Pytania wynikają z meczu, więc nie ruszają innych losów. */
export function zwolajKonferencje(s: StanGry, m: Mecz | undefined): void {
  s.konferencja = null;
  const okazja = m && okazjaKonferencji(s, m);
  const teraz = tydzienBezwzgledny(s);
  if (!okazja || (!ZAWSZE.includes(okazja) && s.prasa.tydzien > 0 && teraz - s.prasa.tydzien < K.odstep)) return;
  // Najpierw pytania, których dawno nie było. Gdy padły wszystkie, wraca najstarsze.
  const nowe = (o?: OkazjaKonferencji): string => {
    const pula = PYTANIA_KONFERENCJI.filter((p) => p.okazja === o).map((p) => p.id);
    const swieze = pula.filter((id) => !s.prasa.pytania.includes(id));
    return swieze.length ? swieze[skrot(s.seed, 'konferencja', o ?? '', s.sezon.rok, m.id) % swieze.length]! : s.prasa.pytania.find((id) => pula.includes(id))!;
  };
  const pytania = [nowe(okazja), nowe()];
  s.konferencja = { mecz: m.id, okazja, pytania, odpowiedzi: [] };
  s.prasa = { tydzien: teraz, pytania: [...s.prasa.pytania.filter((id) => !pytania.includes(id)), ...pytania].slice(-K.pamiec) };
}

const wypowiedzi = (s: StanGry): OdpowiedzNaKonferencji[] =>
  s.konferencja?.odpowiedzi.map((o, i) => pytanieKonferencji(s.konferencja!.pytania[i]!)!.odpowiedzi[o]!) ?? [];

/** Następne pytanie albo null, gdy konferencji nie ma lub się skończyła. */
export const biezacePytanie = (s: StanGry): PytanieKonferencji | null =>
  (s.konferencja && s.konferencja.odpowiedzi.length < s.konferencja.pytania.length && pytanieKonferencji(s.konferencja.pytania[s.konferencja.odpowiedzi.length]!)) || null;

/** O ile zaczepka zmienia siłę rywala w tym meczu. */
export function silaZaczepki(s: StanGry, rywal: number, m: Mecz): number {
  return s.konferencja?.mecz === m.id && wypowiedzi(s).some((o) => o.ton === 'zaczepka') ? K.reakcja[trenerRywala(s, rywal).typ] : 0;
}

export function odpowiedzNaKonferencji(s: StanGry, nr: number): string | null {
  const o = biezacePytanie(s)?.odpowiedzi[nr];
  if (!s.konferencja || !o) return 'Dziennikarze już się rozeszli.';
  const bylaZaczepka = wypowiedzi(s).some((x) => x.ton === 'zaczepka');
  s.konferencja.odpowiedzi.push(nr);
  for (const x of o.skutki) zastosuj(s, x, null, 'Konferencja prasowa');
  if (o.ton === 'zaczepka' && !bylaZaczepka) {
    const m = [...s.sezon.mecze, ...(s.puchar?.mecze ?? []), ...(s.europa?.mecze ?? [])].find((x) => x.id === s.konferencja!.mecz);
    if (m) {
      const t = trenerRywala(s, m.dom === s.klubGracza ? m.gosc : m.dom);
      wiadomosc(s, REAKCJA_TRENERA[t.typ].replace('{t}', t.nazwa), K.reakcja[t.typ] < 0 ? 'dobra' : K.reakcja[t.typ] > 0 ? 'zla' : 'info');
    }
  }
  return null;
}

/** Kto wychodzi w połowie, ten nic nie traci: gazeta wraca tylko do tego, co padło. */
export function echoKonferencji(s: StanGry, m: Mecz): void {
  if (s.konferencja?.mecz !== m.id || !m.wynik) return;
  const slowa = wypowiedzi(s).sort((a, b) => GLOSNOSC.indexOf(a.ton) - GLOSNOSC.indexOf(b.ton))[0];
  const klucz = skrot(s.seed, 'echo', s.sezon.rok, m.id) % 2;
  s.konferencja = null;
  if (!slowa) return;
  const ja = m.dom === s.klubGracza ? 0 : 1;
  const [my, oni] = [ja, 1 - ja].map((i) => m.wynik![i]! * 100 + (m.karne?.[i] ?? 0)) as [number, number];
  const jak = my > oni ? 'wygrana' : my < oni ? 'porazka' : 'remis';
  const skutki = K.po[slowa.ton][jak];
  for (const typ of ['kibice', 'zaufanie', 'morale'] as const) if (skutki[typ]) zastosuj(s, { typ, ile: skutki[typ] }, null, 'Gazeta');
  const naglowek = poMiejscowemu(mojKlub(s).zagranica, ECHO[slowa.ton][jak][klucz]!.replace('{c}', slowa.tekst));
  wiadomosc(s, `${gazetaKlubu(s)}: ${naglowek}`, jak === 'wygrana' ? 'dobra' : jak === 'porazka' && slowa.ton !== 'skromnie' ? 'zla' : 'info');
  if (s.raport?.meczId === m.id) s.raport.konferencja = { naglowek, ton: slowa.ton, ...(Object.keys(skutki).length > 0 && { skutki }) };
}

export const nazwaRywalaKonferencji = (s: StanGry): string | null => {
  const m = s.konferencja && [...s.sezon.mecze, ...(s.puchar?.mecze ?? []), ...(s.europa?.mecze ?? [])].find((x) => x.id === s.konferencja!.mecz);
  return m ? klub(s, m.dom === s.klubGracza ? m.gosc : m.dom).nazwa : null;
};

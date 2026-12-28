/** Pomiary chwil meczowych, wyzwań i pucharów zagranicznych: `node scripts/balans-kariery.ts [momenty|wyzwania|europa]`. */
import { isMainThread } from 'node:worker_threads';
import { LIGI } from '../src/config/ligi.ts';
import { silaKlubu } from '../src/sim/club/transfery.ts';
import { WYBOROW } from '../src/sim/match/momenty.ts';
import { krokMeczu, nowyMecz } from '../src/sim/match/silnik.ts';
import { SCENARIUSZE_ID, TRUDNOSCI, TYPY_MOMENTOW, type Scenariusz, type Trudnosc, type TypEuropy, type TypMomentu } from '../src/sim/model/typy.ts';
import { nowyRng } from '../src/sim/rng/rng.ts';
import { zacznijEurope } from '../src/sim/season/europa.ts';
import { miejsceKlubu } from '../src/sim/season/tabela.ts';
import { rozegrajTydzien } from '../src/sim/season/tydzien.ts';
import { klubyLigi, ksieguj, mojaKadra, mojKlub } from '../src/sim/stan.ts';
import { zastosujAkcje } from '../src/state/akcje.ts';
import { klubTestowy, strona } from '../tests/pomoc/druzyny.ts';
import { kariera, losowy, rozsadny, testowaGra } from './automat.ts';
import { obslugujZadania, rownolegle } from './rownolegle.ts';

type Zadanie =
  | { co: 'momenty'; od: number; n: number; typ: TypMomentu; wybor: number }
  | { co: 'wyzwania'; i: number; scenariusz: Scenariusz; trudnosc: Trudnosc; losowy: boolean }
  | { co: 'europa'; i: number; typ: TypEuropy | null; lepsi: number };
type Wynik = number[];

function policz(z: Zadanie): Wynik {
  if (z.co === 'momenty') {
    // Liczą się tylko mecze, w których ta chwila się zdarzyła. Te same seedy dla każdej odpowiedzi.
    const w = [0, 0, 0, 0];
    for (let i = z.od; i < z.od + z.n; i++) {
      const st = nowyMecz(i * 7 + 1, 8, { ...strona(klubTestowy(i, 40), true), momenty: true }, strona(klubTestowy(i + 50_000, 40, 8, {}, 2)));
      let byl = false;
      while (!st.koniec) {
        const ten = st.moment?.typ === z.typ;
        if (st.moment) w[3]!++;
        byl ||= ten;
        krokMeczu(st, st.moment ? [{ faza: st.faza, moment: ten ? z.wybor : 0 }] : []);
      }
      if (!byl) continue;
      const [a, b] = st.druzyny.map((d) => d.staty.gole) as [number, number];
      w[0]!++;
      w[1]! += a > b ? 1 : a === b ? 0.5 : 0;
      w[2]! += a - b;
    }
    return w;
  }
  if (z.co === 'wyzwania') {
    const s = kariera({ seed: `sc${z.i}`, gracz: z.losowy ? losowy : rozsadny, losowo: z.losowy, sezony: 1, trudnosc: z.trudnosc, scenariusz: z.scenariusz });
    return [+(s.scenariusz!.stan === 'udany'), s.kariera[0]?.miejsce ?? 10];
  }
  // Najlepszy klub Ekstraklasy, ewentualnie wzmocniony, rozgrywa jeden sezon.
  const s = testowaGra(`eu${z.i}`);
  s.klubGracza = klubyLigi(s, 1).sort((a, b) => silaKlubu(s, b) - silaKlubu(s, a))[0]!.id;
  s.relacje = [];
  s.podOpieka = [];
  const k = mojKlub(s);
  k.saldo = 0;
  ksieguj(s, k, LIGI[1].przychod * 0.2, 'saldo', 'Start');
  for (const x of mojaKadra(s)) for (const c of Object.keys(x.cechy) as (keyof typeof x.cechy)[]) x.cechy[c] += z.lepsi;
  const saldo = k.saldo;
  if (z.typ) zacznijEurope(s, z.typ);
  const r = nowyRng(z.i);
  while (s.sezon.tydzien < 25) {
    s.ofertaPracy = null;
    rozsadny(s, r);
    while (s.oferty.length) zastosujAkcje(s, { typ: 'odpowiedzNaOferte', oferta: s.oferty[0]!.id, zgoda: false });
    if (s.zdarzenie) zastosujAkcje(s, { typ: 'rozstrzygnijZdarzenie', wybor: 0 });
    const blad = rozegrajTydzien(s);
    if (blad) throw new Error(blad);
    s.ekrany = [];
  }
  const nagrody = s.transakcje.filter((t) => t.kategoria === 'nagroda').reduce((a, t) => a + t.kwota, 0);
  return [+((s.europa?.runda ?? 0) > 5 || s.europa?.stan === 'wygrany'), +(s.europa?.stan === 'wygrany'), miejsceKlubu(s, k.id), nagrody / LIGI[1].przychod, (k.saldo - saldo) / LIGI[1].przychod];
}
obslugujZadania(import.meta.url, policz);

if (isMainThread) {
  const co = process.argv[2] ?? 'momenty';
  const start = performance.now();
  const grupy: [string, Zadanie[]][] = co === 'wyzwania'
    ? SCENARIUSZE_ID.flatMap((scenariusz) => [...TRUDNOSCI, 'losowy' as const].map((t): [string, Zadanie[]] => [`${scenariusz} ${t}`,
      Array.from({ length: 40 }, (_, i) => ({ co: 'wyzwania', i, scenariusz, trudnosc: t === 'losowy' ? 'zwykly' : t, losowy: t === 'losowy' }))]))
    : co === 'europa'
      ? ([['mistrzow', 0], ['mistrzow', 4], ['kontynentu', 0], ['kontynentu', 4], [null, 0]] as const).map(([typ, lepsi]): [string, Zadanie[]] => [`${typ ?? 'bez pucharu'} +${lepsi}`, Array.from({ length: 40 }, (_, i) => ({ co: 'europa', i, typ, lepsi }))])
      : TYPY_MOMENTOW.flatMap((typ) => Array.from({ length: WYBOROW[typ] }, (_, wybor): [string, Zadanie[]] => [`${typ} ${wybor + 1}`, [0, 1].map((c) => ({ co: 'momenty', od: c * 3000, n: 3000, typ, wybor }))]));
  const w = await rownolegle<Zadanie, Wynik>(new URL(import.meta.url), grupy.flatMap((g) => g[1]));
  let od = 0;
  for (const [nazwa, zad] of grupy) {
    const moje = w.slice(od, od += zad.length);
    const suma = (j: number) => moje.reduce((a, x) => a + x[j]!, 0);
    const sr = (j: number) => (suma(j) / moje.length).toFixed(2);
    console.log(nazwa.padEnd(24), co === 'wyzwania' ? `udane ${suma(0)}/${moje.length}, średnie miejsce ${sr(1)}`
      : co === 'europa' ? `z grupy ${suma(0)}/${moje.length}, puchar ${suma(1)}/${moje.length}, miejsce w lidze ${sr(2)}, nagrody ${sr(3)} przychodu, zmiana kasy ${sr(4)}`
        : `mecze ${String(suma(0)).padStart(5)}  punkty ${((100 * suma(1)) / suma(0)).toFixed(1)}%  bilans ${(suma(2) / suma(0)).toFixed(3)}  chwil na mecz ${(suma(3) / 6000).toFixed(2)}`);
  }
  console.log(`${((performance.now() - start) / 1000).toFixed(0)} s`);
}

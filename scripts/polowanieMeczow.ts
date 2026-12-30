/**
 * Polowanie na błędy w meczach: losowe klikanie w transmisji, a potem porównanie z tym, co zapisze liga.
 * Każdy tydzień liczy się dwa razy, ze stanu w pamięci i ze stanu po zapisie i wczytaniu. Oba muszą dać to samo.
 * `node scripts/polowanieMeczow.ts [karier] [sezonów]`
 */
import { isMainThread } from 'node:worker_threads';
import { OKRZYKI, TONY, type StanGry } from '../src/sim/model/typy.ts';
import { ROZMOWY_LAWKI } from '../src/config/zarzad.ts';
import { los, losInt, nowyRng, skrot, szansa, wybierz, type Rng } from '../src/sim/rng/rng.ts';
import { RUCHY_ATAKU, RUCHY_OBRONY, UDERZENIA } from '../src/sim/match/akcje.ts';
import { meczGracza, przygotujMeczGracza } from '../src/sim/season/tydzien.ts';
import { mojKlub } from '../src/sim/stan.ts';
import { zastosujAkcje } from '../src/state/akcje.ts';
import { Transmisja } from '../src/state/transmisja.ts';
import { PRZYJMUJE, rozsadny, testowaGra, zamknijEkrany } from './automat.ts';
import { bledyStanu } from './polowanie.ts';
import { obslugujZadania, rownolegle } from './rownolegle.ts';

export interface Zadanie { seed: string; sezony: number }
export interface Wynik { bledy: string[]; meczow: number; zKarnymi: number; akcji: number; rzutow: number; wEuropie: number; walkowerow: number }

/** Gracz, który klika we wszystko, co akurat da się kliknąć. */
function klikaj(t: Transmisja, r: Rng, w: Wynik): void {
  for (let i = 0; i < 20_000 && !t.koniec; i++) {
    if (t.szatnia) t.wyjdzZSzatni(szansa(r, 0.2) ? null : wybierz(r, TONY));
    else if (t.moment) t.wybierzWMomencie(losInt(r, 0, 2));
    else if (t.rzut) { t.wybierzRzut(losInt(r, 0, 12)); w.rzutow++; }
    else if (t.akcja && !t.akcja.trwa) {
      w.akcji++;
      t.zagraj(szansa(r, 0.1) ? null : { typ: wybierz(r, t.akcja.a.strona === 'atak' ? RUCHY_ATAKU : RUCHY_OBRONY), kat: (los(r) - 0.5) * 2.5, moc: los(r), uderzenie: wybierz(r, UDERZENIA) });
    }
    const d = t.stan.druzyny[t.strona];
    const x = los(r);
    if (x < 0.01) t.zdecyduj({ okrzyk: wybierz(r, OKRZYKI) });
    else if (x < 0.015) t.zdecyduj({ lawka: wybierz(r, ROZMOWY_LAWKI) });
    else if (x < 0.025 && d.lawka.length) t.zdecyduj({ zmiana: { schodzi: d.zawodnicy[wybierz(r, d.boisko)]?.id ?? 0, wchodzi: d.zawodnicy[wybierz(r, d.lawka)]!.id } });
    else if (x < 0.03) t.zdecyduj({ taktyka: { formacja: wybierz(r, ['4-4-2', '4-3-3', '5-3-2'] as const), pressing: losInt(r, -1, 1) as 0, tempo: losInt(r, -1, 1) as 0, autoZmiany: szansa(r, 0.5) } });
    else if (x < 0.05) t.pomin();
    else if (x < 0.0503) return t.doKonca();
    t.tik(los(r) * 6);
    t.widok();
  }
}

export function polujWMeczach({ seed, sezony }: Zadanie): Wynik {
  const w: Wynik = { bledy: [], meczow: 0, zKarnymi: 0, akcji: 0, rzutow: 0, wEuropie: 0, walkowerow: 0 };
  const s: StanGry = testowaGra(seed);
  const r = nowyRng(skrot(seed, 'mecze'));
  PRZYJMUJE.praca = true;
  const blad = (co: string) => { if (w.bledy.length < 8) w.bledy.push(`${seed} ${s.sezon.rok}/${s.sezon.tydzien} (${mojKlub(s).zagranica ?? 'kraj'}, liga ${mojKlub(s).poziom}): ${co}`); };
  // Wzięty trener szybciej trafia do lepszych lig, więc widać też puchary i zagranicę.
  for (let i = 0; i < sezony * 27 && !s.koniecGry; i++) {
    try {
      s.renoma = 90;
      rozsadny(s, r);
      const p = przygotujMeczGracza(s);
      const m = meczGracza(s);
      let decyzje: Transmisja['decyzje'] = [];
      let t: Transmisja | null = null;
      if (p && m) {
        t = new Transmisja(p.stan, p.strona, skrot(seed, i), szansa(r, 0.7));
        Object.assign(t, { zSzatnia: true, zMomentami: true, zRzutami: true, zAkcjami: true, waznyTryb: szansa(r, 0.7), powtorki: szansa(r, 0.5) });
        klikaj(t, r, w);
        if (!t.koniec) blad('mecz się nie skończył');
        decyzje = [...t.decyzje];
        w.meczow++;
        if (m.europa) w.wEuropie++;
      }
      const kopia = JSON.parse(JSON.stringify(s)) as StanGry;
      const [a, b] = [s, kopia].map((x) => zastosujAkcje(x, { typ: 'rozegrajKolejke', decyzje: JSON.parse(JSON.stringify(decyzje)) as typeof decyzje }).blad);
      if (a || b) { blad(`tydzień nie ruszył: ${a ?? b}`); break; }
      if (JSON.stringify(s) !== JSON.stringify(kopia)) blad('po wczytaniu zapisu tydzień wyszedł inaczej');
      if (t && m) {
        // Mecz jest ten sam obiekt, więc wynik jest już w nim, o ile sezon się nie skończył.
        if (m.wynik && m.wynik.join() !== t.wynik.join()) blad(`obejrzany ${t.wynik.join(':')}, zapisany ${m.wynik.join(':')}`);
        if (m.karne) { w.zKarnymi++; if (m.karne.join() !== t.karne?.join()) blad(`karne: obejrzane ${t.karne?.join(':')}, zapisane ${m.karne.join(':')}`); }
        if (m.walkower) w.walkowerow++;
        const zGol = t.zdarzenia.filter((z) => z.typ === 'gol').length;
        if (!m.walkower && m.wynik && zGol !== m.wynik[0] + m.wynik[1]) blad(`goli na ekranie ${zGol}, w wyniku ${m.wynik.join(':')}`);
      }
      for (const x of bledyStanu(s)) blad(x);
      zamknijEkrany(s, r);
    } catch (e) { blad(`wyjątek: ${(e as Error).stack?.split('\n').slice(0, 4).join(' | ')}`); break; }
  }
  return w;
}

obslugujZadania(import.meta.url, polujWMeczach);

if (isMainThread && process.argv[1]?.endsWith('polowanieMeczow.ts')) {
  const [karier, sezony] = [Number(process.argv[2] ?? 14), Number(process.argv[3] ?? 6)];
  const t = performance.now();
  const w = await rownolegle<Zadanie, Wynik>(new URL(import.meta.url), Array.from({ length: karier }, (_, i) => ({ seed: `mecze${i}`, sezony })));
  const suma = (f: (x: Wynik) => number) => w.reduce((a, x) => a + f(x), 0);
  console.log(`${suma((x) => x.meczow)} meczów, karne ${suma((x) => x.zKarnymi)}, akcje ${suma((x) => x.akcji)}, rzuty ${suma((x) => x.rzutow)}, Europa ${suma((x) => x.wEuropie)}, walkowery ${suma((x) => x.walkowerow)}, ${((performance.now() - t) / 1000).toFixed(0)} s`);
  for (const x of w.flatMap((y) => y.bledy)) console.log('-', x);
}

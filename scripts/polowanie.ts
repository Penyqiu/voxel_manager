/**
 * Polowanie na błędy: gracz losowy i złośliwy, a po każdym tygodniu sprawdzenie spójności całego stanu.
 * `node scripts/polowanie.ts [karier] [sezonów]`
 */
import { KADRA } from '../src/config/zawodnicy.ts';
import { niespojnosc, schematStanu } from '../src/save/schemat.ts';
import { silaZawodnika } from '../src/sim/model/zawodnik.ts';
import type { StanGry } from '../src/sim/model/typy.ts';
import { losInt, los, nowyRng, skrot, szansa, wybierz, type Rng } from '../src/sim/rng/rng.ts';
import { ID_ZAGRANICY } from '../src/sim/season/europa.ts';
import { mojaKadra, mojKlub } from '../src/sim/stan.ts';
import { wykonaj, zastosujAkcje, type Akcja } from '../src/state/akcje.ts';
import { kariera, losowy, PRZYJMUJE, rozsadny } from './automat.ts';
import { obslugujZadania, rownolegle } from './rownolegle.ts';
import { isMainThread } from 'node:worker_threads';

/** Losowy zwiedza dół drabinki, a rozsądny awansuje, gra w Europie i jeździ za granicę. */
export interface Zadanie { seed: string; sezony: number; rozsadnie: boolean }
export interface Wynik { bledy: string[]; sezonow: number; zaGranica: number; wEuropie: number; najwyzej: number }

/** Wszystko, co powinno się zgadzać w dowolnym tygodniu. */
export function bledyStanu(s: StanGry): string[] {
  const b: string[] = [];
  const k = mojKlub(s);
  const jest = (id: number | undefined, co: string) => { if (id && !s.zawodnicy[id]) b.push(`${co}: nie ma zawodnika`); };
  const nasz = (id: number | undefined, co: string) => { if (id && !k.kadra.includes(id)) b.push(`${co}: nie nasz zawodnik`); };
  const jestKlub = (id: number | undefined, co: string) => { if (id && !s.kluby[id - 1] && !s.europa?.kluby.some((x) => x.id === id)) b.push(`${co}: nie ma klubu`); };
  const gdzie = new Map<number, number>();
  for (const x of s.kluby) {
    for (const id of x.kadra) {
      if (gdzie.has(id)) b.push('zawodnik w dwóch kadrach');
      gdzie.set(id, x.id);
      if (s.zawodnicy[id]?.klubId !== x.id) b.push('kadra i klubId się różnią');
    }
    if (!Number.isInteger(x.saldo)) b.push('saldo niecałkowite');
    if (x.reputacja < 0 || x.reputacja > 100) b.push('reputacja poza skalą');
    if (x.id !== k.id && (x.kadra.length < 14 || x.kadra.length > KADRA.maksimum)) b.push(`kadra AI: ${x.kadra.length}`);
  }
  for (const z of Object.values(s.zawodnicy)) {
    if (z.klubId !== null && z.klubId < ID_ZAGRANICY && gdzie.get(z.id) !== z.klubId) b.push('klubId bez kadry');
    if (![z.kondycja, z.morale, ...Object.values(z.cechy)].every((x) => x >= 0 && x <= 100)) b.push('cecha poza skalą');
    if (z.kontuzja < 0 || z.zawieszenie < 0 || z.nieobecny < 0) b.push('ujemna przerwa');
    if (z.klauzula) jestKlub(z.klauzula.klub, 'klauzula');
    if (z.wypozyczenie) jestKlub(z.wypozyczenie.klub, 'wypożyczenie');
    if (z.klubId !== k.id && z.nauka) b.push('nauka poza klubem');
    if (z.poboczne.includes(z.pozycja) || new Set(z.poboczne).size < z.poboczne.length) b.push('pozycja poboczna powtórzona');
    if (Number.isNaN(silaZawodnika(z))) b.push('siła NaN');
  }
  if (k.kadra.length < KADRA.minimum || !mojaKadra(s).some((z) => z.pozycja === 'BR')) b.push(`za mała nasza kadra: ${k.kadra.length}`);
  for (const z of s.akademia) if (s.zawodnicy[z.id]) b.push('junior jest też zawodnikiem');
  for (const id of s.podOpieka) if (!s.akademia.some((z) => z.id === id)) b.push('opieka nad kimś spoza akademii');
  for (const r of s.relacje) { nasz(r.a, 'relacja'); nasz(r.b, 'relacja'); }
  for (const id of s.lista) { jest(id, 'lista'); if (k.kadra.includes(id)) b.push('nasz na liście transferowej'); }
  for (const o of s.oferty) { nasz(o.zawodnik, 'oferta'); jestKlub(o.klub, 'oferta'); }
  for (const [co, id] of Object.entries({ kapitan: s.kapitan, karny: k.taktyka.karny, rożny: k.taktyka.rozny, wolny: k.taktyka.wolny, prośba: s.prosba?.zawodnik, ulubieniec: s.kibice.ulubieniec, umowa: s.umowa?.zawodnik/* Reprezentant może odejść przed turniejem i gra to znosi. */ })) nasz(id, co);
  for (const id of [...k.taktyka.sklad, ...k.taktyka.lawka, ...Object.values(k.taktyka.zadania ?? {})]) nasz(id, 'taktyka');
  for (const id of Object.keys(s.odwet)) jestKlub(Number(id), 'odwet');
  for (const id of Object.keys(s.stoly)) jest(Number(id), 'stół');
  for (const id of [...s.znaniTrenerzy, ...s.dawneKluby, s.derby.rywal, s.nemezis?.klub, s.ofertaPracy?.klub]) jestKlub(id, 'numer klubu');
  if (s.nemezis?.klub === k.id) b.push('nemezis prowadzi nasz klub');
  if (s.derby.rywal === k.id) b.push('derby z samym sobą');
  if (s.portfel.gotowka < 0 || !Number.isInteger(s.portfel.gotowka)) b.push(`portfel ${s.portfel.gotowka}`);
  for (const [co, x] of Object.entries({ zaufanie: s.zaufanie, renoma: s.renoma, stałe: s.stale, kibice: s.kibice.nastroj, ...s.jezyki })) if (!(x >= 0 && x <= 100)) b.push(`${co} poza skalą`);
  const suma = s.transakcje.reduce((a, t) => a + t.kwota, 0);
  if (suma !== k.saldo) b.push('transakcje nie dają salda');
  const napisy = [...s.wiadomosci.map((w) => w.tekst), ...s.transakcje.map((t) => t.opis), s.cel.opis, JSON.stringify(s.kronika), JSON.stringify(s.ekrany)];
  for (const n of napisy) if (/undefined|NaN|\[object|Infinity/.test(n)) b.push(`napis: ${n.slice(0, 120)}`);
  if (s.puchar && !s.puchar.zwyciezca && s.sezon.tydzien > 18) b.push('puchar nie skończył się zimą');
  const w = schematStanu.safeParse(s);
  const schemat = w.success ? niespojnosc(s) : `${w.error.issues[0]!.path.join('.')} ${w.error.issues[0]!.message}`;
  if (schemat) b.push(`schemat: ${schemat}`);
  return b;
}

/** Bezsensowne parametry. Gra ma odmówić albo zrobić coś dozwolonego, nigdy się nie wywrócić. */
function zlosliwa(s: StanGry, r: Rng): Akcja {
  const ludzie = Object.keys(s.zawodnicy);
  const id = wybierz(r, [0, -1, 999999, NaN, Number(wybierz(r, ludzie)), wybierz(r, mojKlub(s).kadra), wybierz(r, mojKlub(s).kadra), s.akademia[0]?.id ?? 0, s.lista[0] ?? 0]);
  const x = wybierz(r, [-1, 0, 1, 2, 3, 7, 99, 0.5, NaN, Infinity, -100000, losInt(r, 0, 5000)]);
  return wybierz(r, [
    { typ: 'zwolnijZawodnika', zawodnik: id }, { typ: 'mianujKapitana', zawodnik: id }, { typ: 'przerwijNauke', zawodnik: id }, { typ: 'porozmawiaj', zawodnik: id },
    { typ: 'wypozycz', zawodnik: id }, { typ: 'oddajNaOgranie', zawodnik: id }, { typ: 'juniorDoKadry', junior: id }, { typ: 'sprzedajJuniora', junior: id }, { typ: 'opiekaNadJuniorem', junior: id, wlacz: true },
    { typ: 'przedluzKontrakt', zawodnik: id, sezony: x as 1 }, { typ: 'wystawNaSprzedaz', zawodnik: id, naSprzedaz: true }, { typ: 'zacznijNauke', zawodnik: id, cel: { pozycja: 'NA' } },
    { typ: 'zlozOferte', oferta: { zawodnik: id, kwota: x, zaplata: x, sezony: x as 1, obietnica: true } }, { typ: 'odpowiedzNaOferte', oferta: s.oferty[0]?.id ?? 1, zgoda: true, procent: x as 0 },
    { typ: 'ustawCeneBiletu', cena: x }, { typ: 'wplacDoKlubu', kwota: x }, { typ: 'podejrzyjRywala', klub: x }, { typ: 'pogodz', a: id, b: id }, { typ: 'podpiszSponsora', oferta: x },
    { typ: 'odpowiedzPrasie', wybor: x }, { typ: 'odpowiedzNaKonferencji', wybor: x }, { typ: 'rozstrzygnijZdarzenie', wybor: x }, { typ: 'posluchajAsystenta', nr: x }, { typ: 'typujTurniej', typy: [x, x, x] },
    { typ: 'poprzyjKandydata', kandydat: x }, { typ: 'ruchPrzyStole', zawodnik: id, ruch: 'dodatek' }, { typ: 'przyjmijPropozycje', nr: x }, { typ: 'wybierzKlub', klub: x },
    { typ: 'negocjujPrace', nr: x, warunki: { pensja: x, budzet: x, cel: 1 } }, { typ: 'meczHali', piatka: [id, id, id, id, id], styl: 'klepka' },
    { typ: 'ustawTaktyke', taktyka: { pressing: x as 0 } }, { typ: 'zagrajPozegnanie', gosc: wybierz(r, ['dawni', 'rywal', 'nikt' as 'rywal']), prezent: wybierz(r, ['posada', 'x' as 'numer']) }, { typ: 'namowWeterana' },
  ] satisfies Akcja[] as Akcja[]);
}

export function poluj({ seed, sezony, rozsadnie }: Zadanie): Wynik {
  const bledy = new Map<string, string>();
  const r = nowyRng(skrot(seed, 'polowanie'));
  const zapisz = (s: StanGry, co: string, lista: string[]) => { for (const x of lista) if (!bledy.has(x)) bledy.set(x, `${seed} ${s.sezon.rok}/${s.sezon.tydzien} po „${co}”: ${x}`); };
  let [sezonow, zaGranica, wEuropie, najwyzej] = [0, 0, 0, 8];
  PRZYJMUJE.praca = rozsadnie;
  let ostatni: StanGry | null = null;
  try {
    kariera({
      seed, sezony, losowo: !rozsadnie || szansa(r, 0.5),
      gracz: (s, q) => {
        ostatni = s;
        if (szansa(r, 0.15)) for (let i = 0; i < 6; i++) {
          const a = zlosliwa(s, r);
          try {
            const w = wykonaj(s, a);
            if (!w.blad) { const n = bledyStanu(w.stan).filter((x) => !bledyStanu(s).includes(x)); zapisz(s, JSON.stringify(a), n); if (!n.length) zastosujAkcje(s, a); }
          } catch (e) { zapisz(s, JSON.stringify(a), [`wyjątek ${a.typ}: ${(e as Error).message}`]); }
        }
        // Bogaty i wzięty trener zobaczy więcej gry niż wieczny bankrut.
        if (szansa(r, 0.1)) s.renoma = Math.max(s.renoma, 70);
        if (mojKlub(s).saldo < 0) { const ile = 5000 - mojKlub(s).saldo; mojKlub(s).saldo += ile; s.transakcje.push({ rok: s.sezon.rok, tydzien: s.sezon.tydzien, kwota: ile, kategoria: 'dotacja', opis: 'Polowanie' }); }
        if (los(r) < 0.05) s.portfel.gotowka += 5000;
        zapisz(s, 'tydzień', bledyStanu(s));
        if (rozsadnie) {
          rozsadny(s, q);
          for (const o of [...s.oferty]) zastosujAkcje(s, { typ: 'odpowiedzNaOferte', oferta: o.id, zgoda: szansa(r, 0.5), procent: 20 });
        } else losowy(s, q);
        zapisz(s, 'gracz', bledyStanu(s));
      },
      poSezonie: (s) => {
        sezonow++;
        if (mojKlub(s).zagranica) zaGranica++;
        if (s.europa) wEuropie++;
        najwyzej = Math.min(najwyzej, mojKlub(s).poziom);
      },
    });
  } catch (e) { const s = ostatni as StanGry | null; bledy.set('wyjątek', `${seed} ${s?.sezon.rok}/${s?.sezon.tydzien}: ${(e as Error).stack?.split('\n').slice(0, 5).join(' | ')}`); }
  return { bledy: [...bledy.values()], sezonow, zaGranica, wEuropie, najwyzej };
}

obslugujZadania(import.meta.url, poluj);

if (isMainThread && process.argv[1]?.endsWith('polowanie.ts')) {
  const [karier, sezony] = [Number(process.argv[2] ?? 14), Number(process.argv[3] ?? 8)];
  const t = performance.now();
  const w = await rownolegle<Zadanie, Wynik>(new URL(import.meta.url), Array.from({ length: karier }, (_, i) => ({ seed: `polowanie${i}`, sezony, rozsadnie: i % 2 > 0 })));
  const suma = (f: (x: Wynik) => number) => w.reduce((a, x) => a + f(x), 0);
  console.log(`Za granicą ${suma((x) => x.zaGranica)}, w Europie ${suma((x) => x.wEuropie)}, najwyższe ligi ${w.map((x) => x.najwyzej).join(' ')}`);
  const wszystkie = w.flatMap((x) => x.bledy);
  console.log(`${karier} karier, ${w.reduce((a, x) => a + x.sezonow, 0)} sezonów, ${((performance.now() - t) / 1000).toFixed(0)} s. Błędów: ${wszystkie.length}`);
  for (const x of wszystkie.slice(0, 60)) console.log('-', x);
}

import { PUCHAR } from '../../config/klub.ts';
import { LIGI } from '../../config/ligi.ts';
import { ogranicz } from '../liczby.ts';
import { losZakres, nowyRng, potasuj, skrot, type Rng } from '../rng/rng.ts';
import type { Klub, Mecz, Poziom, Puchar, StanGry } from '../model/typy.ts';
import { frekwencja, pogodaMeczu } from '../club/finanse.ts';
import { zmienRenome } from '../club/praca.ts';
import { klub, klubyLigi, ksieguj, mojaKadra, mojKlub, pelnaNazwa, wiadomosc, zmienMorale } from '../stan.ts';
import { jestDerby } from './derby.ts';

export const RUNDY = ['', '1/8 finału', 'ćwierćfinał', 'półfinał', 'finał'] as const;
/** Numery meczów pucharowych leżą za ligowymi, więc każdy mecz ma własne losy. */
const ID_PUCHARU = 1000;

/** Runda pucharu w danym tygodniu, 1-4, albo 0. */
export const rundaTygodnia = (t: number): number => PUCHAR.tygodnie.indexOf(t as 12) + 1;

/** Gospodarzem jest klub z niższej ligi, a w parze z jednej ligi pierwszy wylosowany. */
function mecz(s: StanGry, runda: number, nr: number, a: number, b: number): Mecz {
  const [x, y] = [klub(s, a), klub(s, b)];
  const [dom, gosc] = y.poziom > x.poziom ? [y, x] : [x, y];
  return {
    id: ID_PUCHARU + runda * 10 + nr, poziom: dom.poziom, kolejka: runda, dom: dom.id, gosc: gosc.id, puchar: true,
    wynik: null, gole: [], strzaly: [0, 0], kartki: [], kontuzje: [], widzow: 0,
  };
}

/** Cztery sąsiednie ligi: dwie wyżej od naszej i jedna niżej, o ile istnieją. */
export function ligiPucharu(p: Poziom): Poziom[] {
  const od = ogranicz(p - 2, 1, 5);
  return [od + 3, od + 2, od + 1, od] as Poziom[];
}

/** Losuje 16 klubów. W pierwszej rundzie każdy z niższej ligi trafia na kogoś z ligi o szczebel wyżej. */
export function nowyPuchar(s: StanGry): Puchar | null {
  // Puchar gminny jest tylko w kraju.
  if (mojKlub(s).zagranica) return null;
  const r = nowyRng(skrot(s.seed, 'puchar', s.sezon.rok, s.klubGracza));
  const koszyki = ligiPucharu(mojKlub(s).poziom).map((p) => {
    const ids = potasuj(r, klubyLigi(s, p).map((k) => k.id));
    return [...ids.filter((id) => id === s.klubGracza), ...ids.filter((id) => id !== s.klubGracza)].slice(0, PUCHAR.poKlubow);
  });
  const mecze: Mecz[] = [];
  for (const [nizszy, wyzszy] of [[0, 1], [2, 3]] as const) {
    const rywale = potasuj(r, koszyki[wyzszy]!);
    koszyki[nizszy]!.forEach((id, i) => mecze.push(mecz(s, 1, mecze.length, id, rywale[i]!)));
  }
  return { runda: 1, mecze, zwyciezca: null };
}

export const meczeRundy = (p: Puchar | null, runda: number): Mecz[] => p?.mecze.filter((m) => m.kolejka === runda) ?? [];

/** Mecze pucharu w bieżącym tygodniu. Puste poza zimą i w świecie bez gracza. */
export function rundaDoRozegrania(s: StanGry): Mecz[] {
  const runda = rundaTygodnia(s.sezon.tydzien);
  return runda && s.klubGracza && s.puchar?.runda === runda ? meczeRundy(s.puchar, runda) : [];
}

export function zwyciezca(m: Mecz): number {
  const [a, b] = m.karne ?? m.wynik!;
  return a > b ? m.dom : m.gosc;
}

export function widzowiePucharu(s: StanGry, m: Mecz): number {
  const k = klub(s, m.dom);
  const r: Rng = nowyRng(skrot(s.seed, 'widzowie', s.sezon.rok, m.id));
  return Math.max(5, Math.round(frekwencja(k, {
    miejsce: 5, miejsceRywala: klub(s, m.gosc).poziom < k.poziom ? 1 : 5, pogoda: pogodaMeczu(s, s.sezon.tydzien, k.id),
    mnoznik: PUCHAR.frekwencja[m.kolejka - 1]! * (k.id === s.klubGracza ? s.efekty.frekwencja : 1),
  }) * (jestDerby(s, m) ? 1.2 : 1) * losZakres(r, 0.93, 1.07)));
}

/** Po rundzie: nagrody, sensacje i losowanie następnych par. */
export function zamknijRunde(s: StanGry): void {
  const p = s.puchar!;
  const mecze = meczeRundy(p, p.runda);
  const dalej = mecze.map(zwyciezca);
  for (const id of dalej) {
    const k = klub(s, id);
    ksieguj(s, k, LIGI[k.poziom].przychod * PUCHAR.nagrody[p.runda - 1]!, 'nagroda', `Puchar gminny: wygrany ${RUNDY[p.runda]}`);
  }
  const moj = mecze.find((m) => m.dom === s.klubGracza || m.gosc === s.klubGracza);
  if (moj) poMoim(s, moj, p.runda);
  p.runda++;
  if (dalej.length === 1) {
    p.zwyciezca = dalej[0]!;
    if (p.zwyciezca !== s.klubGracza) wiadomosc(s, `Puchar gminny zdobywa ${pelnaNazwa(klub(s, p.zwyciezca))}.`);
    return;
  }
  const pary = potasuj(nowyRng(skrot(s.seed, 'losowanie', s.sezon.rok, p.runda)), dalej);
  for (let i = 0; i < pary.length; i += 2) p.mecze.push(mecz(s, p.runda, i / 2, pary[i]!, pary[i + 1]!));
  const nastepny = meczeRundy(p, p.runda).find((m) => m.dom === s.klubGracza || m.gosc === s.klubGracza);
  if (nastepny) wiadomosc(s, `Puchar gminny, ${RUNDY[p.runda]}: zagramy z klubem ${pelnaNazwa(klub(s, nastepny.dom === s.klubGracza ? nastepny.gosc : nastepny.dom))}.`);
}

function poMoim(s: StanGry, m: Mecz, runda: number): void {
  const k = mojKlub(s);
  const rywal: Klub = klub(s, m.dom === k.id ? m.gosc : m.dom);
  if (zwyciezca(m) !== k.id) return wiadomosc(s, `Odpadamy z pucharu gminnego. Dalej gra ${pelnaNazwa(rywal)}.`, 'zla');
  if (rywal.poziom < k.poziom) {
    k.reputacja = ogranicz(k.reputacja + PUCHAR.sensacjaReputacja, 0, 100);
    for (const z of mojaKadra(s)) zmienMorale(z, PUCHAR.sensacjaMorale);
    wiadomosc(s, `Sensacja w pucharze! ${pelnaNazwa(rywal)} gra wyżej (${LIGI[rywal.poziom].nazwa}), a dalej idziemy my.`, 'dobra');
  } else wiadomosc(s, `Puchar gminny: wygrany ${RUNDY[runda]}, rywalem był ${pelnaNazwa(rywal)}.`, 'dobra');
  if (runda < PUCHAR.tygodnie.length) return;
  k.reputacja = ogranicz(k.reputacja + PUCHAR.zwyciestwoReputacja, 0, 100);
  zmienRenome(s, 'puchar');
  s.puchary.push({ rok: s.sezon.rok, klub: pelnaNazwa(k) });
  s.ekrany.push({
    typ: 'puchar', rok: s.sezon.rok, klub: pelnaNazwa(k), poziom: k.poziom, rywal: pelnaNazwa(rywal),
    wynik: `${m.wynik!.join(':')}${m.karne ? `, karne ${m.karne.join(':')}` : ''}`,
  });
}

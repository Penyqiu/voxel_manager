import { skrot } from '../rng/rng.ts';
import type { Kraj, Mecz, Poziom, StanGry } from '../model/typy.ts';
import { klub, klubyLigi, zLigi } from '../stan.ts';

export interface WierszTabeli {
  klub: number;
  mecze: number;
  wygrane: number;
  remisy: number;
  porazki: number;
  goleZa: number;
  golePrzeciw: number;
  punkty: number;
}

const pusty = (klub: number): WierszTabeli => ({ klub, mecze: 0, wygrane: 0, remisy: 0, porazki: 0, goleZa: 0, golePrzeciw: 0, punkty: 0 });

function zlicz(ids: readonly number[], mecze: readonly Mecz[]): Map<number, WierszTabeli> {
  const t = new Map(ids.map((id) => [id, pusty(id)]));
  for (const m of mecze) {
    if (!m.wynik) continue;
    const d = t.get(m.dom);
    const g = t.get(m.gosc);
    if (!d || !g) continue;
    const [a, b] = m.wynik;
    d.mecze++; g.mecze++;
    d.goleZa += a; d.golePrzeciw += b;
    g.goleZa += b; g.golePrzeciw += a;
    if (a > b) { d.wygrane++; g.porazki++; d.punkty += 3; }
    else if (a < b) { g.wygrane++; d.porazki++; g.punkty += 3; }
    else { d.remisy++; g.remisy++; d.punkty++; g.punkty++; }
  }
  return t;
}

/** Kolejność: punkty, punkty w meczach bezpośrednich, różnica goli, gole strzelone, losowanie z seedem. */
export function tabela(ids: readonly number[], mecze: readonly Mecz[], seed: string | number, kara?: { klub: number; punkty: number }): WierszTabeli[] {
  const wiersze = [...zlicz(ids, mecze).values()];
  for (const w of wiersze) if (w.klub === kara?.klub) w.punkty -= kara.punkty;
  const grupy = new Map<number, WierszTabeli[]>();
  for (const w of wiersze) grupy.set(w.punkty, [...(grupy.get(w.punkty) ?? []), w]);
  const wynik: WierszTabeli[] = [];
  for (const p of [...grupy.keys()].sort((a, b) => b - a)) {
    const g = grupy.get(p)!;
    const mini = g.length > 1 ? zlicz(g.map((w) => w.klub), mecze) : null;
    wynik.push(...g.sort((a, b) =>
      (mini ? mini.get(b.klub)!.punkty - mini.get(a.klub)!.punkty : 0)
      || (b.goleZa - b.golePrzeciw) - (a.goleZa - a.golePrzeciw)
      || b.goleZa - a.goleZa
      || skrot(seed, a.klub) - skrot(seed, b.klub)));
  }
  return wynik;
}

export const tabelaLigi = (s: StanGry, poziom: Poziom, kraj?: Kraj): WierszTabeli[] =>
  tabela(klubyLigi(s, poziom, kraj).map((k) => k.id), s.sezon.mecze.filter((m) => zLigi(m, poziom, kraj)), `${s.seed}|${s.sezon.rok}`, { klub: s.sezon.karaKlub ?? s.klubGracza, punkty: s.sezon.kara });

/** Miejsca sprzed ostatniej rozegranej kolejki. Pusta mapa, gdy nie ma z czym porównać. */
export function poprzednieMiejsca(s: StanGry, poziom: Poziom, kraj?: Kraj): Map<number, number> {
  const mecze = s.sezon.mecze.filter((m) => zLigi(m, poziom, kraj) && m.wynik);
  const ostatnia = Math.max(0, ...mecze.map((m) => m.kolejka));
  if (ostatnia < 2) return new Map();
  return new Map(tabela(klubyLigi(s, poziom, kraj).map((k) => k.id), mecze.filter((m) => m.kolejka < ostatnia), `${s.seed}|${s.sezon.rok}`, { klub: s.sezon.karaKlub ?? s.klubGracza, punkty: s.sezon.kara }).map((w, i) => [w.klub, i + 1]));
}

/** Tabela ligi, w której gra klub, także zagranicznej. */
export const tabelaKlubu = (s: StanGry, id: number): WierszTabeli[] => { const k = klub(s, id); return tabelaLigi(s, k.poziom, k.zagranica); };

export const miejsceKlubu = (s: StanGry, id: number): number =>
  tabelaKlubu(s, id).findIndex((w) => w.klub === id) + 1;

/** Miejsce klubu po każdej rozegranej kolejce tego sezonu. */
export function miejscaPoKolejkach(s: StanGry, id: number): { kolejka: number; miejsce: number }[] {
  const { poziom, zagranica: kraj } = klub(s, id);
  const ids = klubyLigi(s, poziom, kraj).map((k) => k.id);
  const mecze = s.sezon.mecze.filter((m) => zLigi(m, poziom, kraj) && m.wynik);
  const kolejki = [...new Set(mecze.map((m) => m.kolejka))].sort((a, b) => a - b);
  return kolejki.map((kolejka) => ({
    kolejka, miejsce: tabela(ids, mecze.filter((m) => m.kolejka <= kolejka), `${s.seed}|${s.sezon.rok}`, { klub: s.sezon.karaKlub ?? s.klubGracza, punkty: s.sezon.kara }).findIndex((w) => w.klub === id) + 1,
  }));
}

/** Liczy się z meczów tej ligi, więc gole przywiezione z innej nie dają korony. Klub to ten, dla którego strzelił ostatnio. */
export function strzelcy(s: StanGry, poziom: Poziom, ile = 10, kraj?: Kraj): { zawodnik: number; klub: number; gole: number }[] {
  const w = new Map<number, { zawodnik: number; klub: number; gole: number }>();
  for (const m of s.sezon.mecze) if (zLigi(m, poziom, kraj)) for (const g of m.gole) {
    const x = w.get(g.zawodnik) ?? { zawodnik: g.zawodnik, klub: 0, gole: 0 };
    w.set(g.zawodnik, { ...x, klub: g.druzyna ? m.gosc : m.dom, gole: x.gole + 1 });
  }
  return [...w.values()].filter((x) => s.zawodnicy[x.zawodnik]).sort((a, b) => b.gole - a.gole || a.zawodnik - b.zawodnik).slice(0, ile);
}

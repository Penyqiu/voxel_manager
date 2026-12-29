import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { MIEJSCA } from '../config/mecz.ts';
import type { Pozycja, PrzebiegMeczu, StanGry, Zawodnik } from '../sim/model/typy.ts';
import { nazwaZawodnika } from '../sim/model/zawodnik.ts';
import { skrot } from '../sim/rng/rng.ts';
import { bezRuchu } from '../state/ustawienia.ts';
import { x1 } from './format.ts';

export interface Punkt { x: number; y: number; opis: string }
const [SZER, WYS] = [560, 190];

/** Równe działki osi: 1, 2 albo 5 razy potęga dziesiątki. */
function dzialki(min: number, maks: number, ile: number): number[] {
  const surowy = Math.max(1, (maks - min) / ile);
  const rzad = 10 ** Math.floor(Math.log10(surowy));
  const krok = Math.max(1, [1, 2, 5, 10].find((k) => k * rzad >= surowy)! * rzad);
  const w: number[] = [];
  for (let x = Math.ceil(min / krok) * krok; x <= maks + 1e-9; x += krok) w.push(x);
  return w;
}

/** Jedna linia w czasie. Dymek pokazuje dokładną wartość, a tabela pod spodem wszystkie. */
export function WykresLinii({ punkty, nazwa, os, etykietaX, odwrocona, od, doo, zero, podpis }: {
  punkty: readonly Punkt[]; nazwa: string; os: (y: number) => string; etykietaX: (x: number) => string; odwrocona?: boolean; od?: number; doo?: number; zero?: boolean; podpis: string;
}) {
  const [wybrany, setWybrany] = useState<number | null>(null);
  if (punkty.length < 2) return <p className="cichy">Wykres pojawi się po następnym tygodniu.</p>;
  const y = punkty.map((p) => p.y);
  const surowyMin = od ?? Math.min(...y, zero ? 0 : Infinity);
  const surowyMaks = doo ?? Math.max(...y, zero ? 0 : -Infinity);
  const zapas = od === undefined ? Math.max(1, (surowyMaks - surowyMin) * 0.08) : 0.4;
  const [min, maks] = [surowyMin - zapas, surowyMaks + zapas];
  const [x0, xn] = [punkty[0]!.x, punkty.at(-1)!.x];
  const [L, P, G, D] = [62, 20, 12, 26];
  const px = (x: number) => L + ((x - x0) / Math.max(1, xn - x0)) * (SZER - L - P);
  const py = (v: number) => { const u = (v - min) / (maks - min); return G + (odwrocona ? u : 1 - u) * (WYS - G - D); };
  const linia = punkty.map((p, i) => `${i ? 'L' : 'M'}${px(p.x).toFixed(1)} ${py(p.y).toFixed(1)}`).join('');
  const dolna = py(zero ? Math.max(min, Math.min(maks, 0)) : odwrocona ? maks : min);
  const ruch = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * SZER;
    let naj = 0;
    punkty.forEach((p, i) => { if (Math.abs(px(p.x) - x) < Math.abs(px(punkty[naj]!.x) - x)) naj = i; });
    setWybrany(naj);
  };
  const w = wybrany === null ? null : punkty[wybrany] ?? null;
  const ost = punkty.at(-1)!;
  const osX = dzialki(x0, xn, 7).filter(Number.isInteger);
  return (
    <figure className="wykres">
      <div className="pole-wykresu">
        <svg viewBox={`0 0 ${SZER} ${WYS}`} role="img" aria-label={`${nazwa}. ${podpis}`} onPointerMove={ruch} onPointerDown={ruch} onPointerLeave={() => setWybrany(null)}>
          {dzialki(Math.ceil(surowyMin), surowyMaks, 4).map((v) => <g key={v}><line className="siatka-w" x1={L} x2={SZER - P} y1={py(v)} y2={py(v)} /><text x={L - 7} y={py(v) + 4} textAnchor="end">{os(v)}</text></g>)}
          {osX.map((v) => <text key={v} x={px(v)} y={WYS - 7} textAnchor="middle">{etykietaX(v)}</text>)}
          {zero && min < 0 && maks > 0 && <line className="os-zero" x1={L} x2={SZER - P} y1={py(0)} y2={py(0)} />}
          {!odwrocona && <path className="pole-linii" d={`${linia}L${px(xn)} ${dolna}L${px(x0)} ${dolna}Z`} />}
          <path className="linia" d={linia} pathLength={1} />
          <circle className="punkt" cx={px(ost.x)} cy={py(ost.y)} r="4.500" />
          {w && <><line className="celownik" x1={px(w.x)} x2={px(w.x)} y1={G} y2={WYS - D} /><circle className="punkt" cx={px(w.x)} cy={py(w.y)} r="5" /></>}
        </svg>
        {w && <div className="dymek" style={{ left: `${(px(w.x) / SZER) * 100}%`, top: `${(py(w.y) / WYS) * 100}%`, transform: `translate(${px(w.x) > SZER * 0.7 ? '-105%' : '12px'}, -50%)` }}>{w.opis}</div>}
      </div>
      <figcaption>{podpis}</figcaption>
      <details><summary>Liczby</summary><ul className="liczby">{punkty.map((p) => <li key={p.x}>{p.opis}</li>)}</ul></details>
    </figure>
  );
}

const Legenda = ({ kto }: { kto: readonly [string, string] }) => (
  <p className="legenda"><span><i className="s-a" />{kto[0]}</span><span><i className="s-b" />{kto[1]}</span></p>
);

/** Przebieg przewagi: słupki w górę to gospodarze, w dół goście. Każdy to pięć minut gry. */
export function PrzebiegPrzewagi({ p, kto, gole }: { p: PrzebiegMeczu; kto: readonly [string, string]; gole: readonly { minuta: number; druzyna: 0 | 1; nazwa?: string }[] }) {
  const [wybrany, setWybrany] = useState<number | null>(null);
  const maks = Math.max(4, ...p.przewaga.map(Math.abs));
  const [w, h] = [SZER / 18, 62];
  const opis = (i: number) => { const x = p.przewaga[i] ?? 0; return `${i * 5 + 1}–${i * 5 + 5} min: ${Math.abs(x) < 0.5 ? 'gra wyrównana' : `${Math.abs(x) > maks * 0.6 ? 'wyraźna przewaga' : 'lekka przewaga'}, ${kto[x > 0 ? 0 : 1]}`}`; };
  const gora = p.przewaga.filter((x) => x > 0.5).length;
  const dol = p.przewaga.filter((x) => x < -0.5).length;
  return (
    <figure className="wykres przewaga">
      <Legenda kto={kto} />
      <div className="pole-wykresu">
        <svg viewBox={`0 0 ${SZER} 160`} role="img" aria-label={`Przebieg przewagi. ${kto[0]} lepsi przez ${gora * 5} minut, ${kto[1]} przez ${dol * 5}.`} onPointerLeave={() => setWybrany(null)}>
          <line className="os-zero" x1="0" x2={SZER} y1="80" y2="80" />
          {p.przewaga.map((x, i) => {
            const s = Math.max(1, (Math.abs(x) / maks) * h);
            return <g key={i} onPointerEnter={() => setWybrany(i)} onPointerDown={() => setWybrany(i)}><rect x={i * w} y="0" width={w} height="160" fill="transparent" /><rect className={x >= 0 ? 's-a' : 's-b'} x={i * w + 2} y={x >= 0 ? 79 - s : 81} width={w - 4} height={s} rx="3" opacity={wybrany === null || wybrany === i ? 1 : 0.55} /></g>;
          })}
          <line className="celownik" x1={SZER / 2} x2={SZER / 2} y1="6" y2="154" />
          {gole.map((g, i) => <g key={i} className="gol-na-osi"><circle cx={(Math.min(89.5, g.minuta - 0.5) / 90) * SZER} cy={g.druzyna ? 152 : 8} r="6.500" /><text x={(Math.min(89.5, g.minuta - 0.5) / 90) * SZER} y={g.druzyna ? 155.500 : 11.500} textAnchor="middle">{g.minuta}</text></g>)}
        </svg>
        {wybrany !== null && <div className="dymek" style={{ left: `${((wybrany + 0.5) / 18) * 100}%`, top: '50%', transform: `translate(${wybrany > 11 ? '-105%' : '12px'}, -50%)` }}>{opis(wybrany)}</div>}
      </div>
      <figcaption>Każdy słupek to pięć minut: podania w ataku i okazje. Kółka to minuty goli.</figcaption>
    </figure>
  );
}

const WYNIK_STRZALU = { gol: 'gol', obrona: 'obrona bramkarza', pudlo: 'niecelny', blok: 'zablokowany' } as const;
/** Miejsce strzału na rysunku: im lepsza okazja, tym bliżej bramki. Silnik zna szansę, a nie metry. */
function miejsceStrzalu(z: PrzebiegMeczu['strzaly'][number], i: number): [number, number] {
  if (z.karny) return [11, 0];
  const h = skrot('strzal', i, z.minuta, z.zawodnik);
  const odl = 5 + 23 * (1 - Math.min(1, Math.sqrt(z.xg / 0.45))) + (h % 30) / 10;
  const bok = (((h >>> 8) % 200) / 100 - 1) * (7 + odl * 0.45);
  return [odl, bok];
}

/** Mapa strzałów. Gospodarze atakują w prawo. Pełne koło to gol, obwódka to strzał bez gola. */
export function MapaStrzalow({ p, kto, s }: { p: PrzebiegMeczu; kto: readonly [string, string]; s: StanGry }) {
  const [wybrany, setWybrany] = useState<number | null>(null);
  const punkty = p.strzaly.map((z, i) => { const [odl, bok] = miejsceStrzalu(z, i); return { z, x: z.druzyna === 0 ? 105 - odl : odl, y: 34 + bok, r: 1.1 + Math.sqrt(z.xg) * 3.4 }; });
  const opis = (z: PrzebiegMeczu['strzaly'][number]) => `${z.minuta}' ${s.zawodnicy[z.zawodnik] ? nazwaZawodnika(s.zawodnicy[z.zawodnik]!) : 'zawodnik'}: ${WYNIK_STRZALU[z.wynik]}, szansa ${Math.round(z.xg * 100)}%`;
  const w = wybrany === null ? null : punkty[wybrany]!;
  return (
    <figure className="wykres mapa-strzalow">
      <Legenda kto={kto} />
      <div className="pole-wykresu">
        <svg viewBox="-1 -1 107 70" role="img" aria-label={`Mapa strzałów: ${kto[0]} ${punkty.filter((q) => q.z.druzyna === 0).length}, ${kto[1]} ${punkty.filter((q) => q.z.druzyna === 1).length}`} onPointerLeave={() => setWybrany(null)}>
          <path className="linie-boiska" d="M0 0H105V68H0zM52.500 0V68M0 13.800H16.500V54.200H0M105 13.800H88.500V54.200H105M0 24.800H5.500V43.200H0M105 24.800H99.500V43.200H105M43.400 34a9.100 9.100 0 1 0 18.200 0 9.100 9.100 0 1 0-18.200 0" />
          {punkty.map((q, i) => <g key={i} onPointerEnter={() => setWybrany(i)} onPointerDown={() => setWybrany(i)}><circle cx={q.x} cy={q.y} r={Math.max(2.6, q.r)} fill="transparent" /><circle className={`strzal ${q.z.druzyna ? 's-b' : 's-a'} ${q.z.wynik === 'gol' ? 'gol' : ''}`} cx={q.x} cy={q.y} r={q.r} /></g>)}
        </svg>
        {w && <div className="dymek" style={{ left: `${((w.x + 1) / 107) * 100}%`, top: `${((w.y + 1) / 70) * 100}%`, transform: `translate(${w.x > 60 ? '-105%' : '12px'}, -50%)` }}>{opis(w.z)}</div>}
      </div>
      <figcaption>Pełne koło to gol, obwódka to strzał bez gola. Większe koło oznacza lepszą okazję. Miejsca są przybliżone.</figcaption>
      <details><summary>Lista strzałów</summary><ul className="liczby">{p.strzaly.map((z, i) => <li key={i}>{kto[z.druzyna]}, {opis(z)}</li>)}</ul></details>
    </figure>
  );
}

/** Oceny z ostatnich meczów jako słupki z liczbą nad każdym. */
export function Forma({ oceny }: { oceny: readonly number[] }) {
  if (!oceny.length) return <p className="cichy">Nie ma jeszcze ocen z tego sezonu.</p>;
  return (
    <div className="forma" role="img" aria-label={`Oceny z ostatnich meczów: ${oceny.map(x1).join(', ')}`}>
      {oceny.map((o, i) => <span key={i}><b>{x1(o)}</b><i className={o >= 7 ? 'dobra' : o < 5.5 ? 'zla' : ''} style={{ height: `${Math.max(6, (Math.min(10, o) - 3) * 8)}px` }} /></span>)}
    </div>
  );
}

/** Miejsca, na których zawodnik umie grać: główne mocno, poboczne blado. */
export function MiejsceNaBoisku({ z }: { z: Pick<Zawodnik, 'pozycja' | 'poboczne'> }) {
  const rzad: Record<Pozycja, number> = { BR: 94, OB: 74, PO: 46, NA: 18 };
  const grupy = new Map<Pozycja, number>();
  MIEJSCA['4-4-2'].forEach((p) => grupy.set(p, (grupy.get(p) ?? 0) + 1));
  return (
    <svg className="male-boisko" viewBox="0 0 70 104" role="img" aria-label={`Gra na pozycji ${z.pozycja}${z.poboczne.length ? `, umie też ${z.poboczne.join(' i ')}` : ''}`}>
      <rect className="trawa" x="0" y="0" width="70" height="104" rx="4" />
      <path className="linie-boiska" d="M3 3H67V101H3zM3 52H67M20 3V15H50V3M20 101V89H50V101M26 52a9 9 0 1 0 18 0 9 9 0 1 0-18 0" />
      {[...grupy].flatMap(([p, n]) => Array.from({ length: n }, (_, i) => (
        <circle key={`${p}${i}`} className={p === z.pozycja ? 'glowna' : z.poboczne.includes(p) ? 'poboczna' : 'inna'} cx={n === 1 ? 35 : 10 + (i * 50) / (n - 1) - (n === 2 ? 0 : 0) + (n === 2 ? (i ? -12 : 12) : 0)} cy={rzad[p]} r={p === z.pozycja ? 5 : 3.6} />
      )))}
    </svg>
  );
}

/** Liczba, która dobiega do nowej wartości. Czytnik ekranu dostaje od razu wynik. */
export function Licznik({ x, format, odZera }: { x: number; format: (n: number) => string; odZera?: boolean }): ReactNode {
  const [widoczna, setWidoczna] = useState(() => (odZera && !bezRuchu() ? 0 : x));
  const teraz = useRef(widoczna);
  useEffect(() => {
    const start = teraz.current;
    if (start === x) return;
    const t0 = performance.now();
    const czas = bezRuchu() ? 0 : 650;
    let nr = requestAnimationFrame(function krok(t) {
      const u = czas ? Math.min(1, Math.max(0, (t - t0) / czas)) : 1;
      teraz.current = u === 1 ? x : Math.round(start + (x - start) * (1 - (1 - u) ** 3));
      setWidoczna(teraz.current);
      if (u < 1) nr = requestAnimationFrame(krok);
    });
    return () => cancelAnimationFrame(nr);
  }, [x]);
  return <span className="licznik" aria-label={format(x)}>{format(widoczna)}</span>;
}

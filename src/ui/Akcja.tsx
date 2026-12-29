import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { AKCJE } from '../config/akcje.ts';
import { BOISKO } from '../config/transmisja.ts';
import { OPIS_RUCHU, OPIS_UDERZENIA, TYTUL_AKCJI } from '../content/akcje.ts';
import { adresat, broni, celDryblingu, celObrony, celPodania, celStrzalu, katStrzalu, ocenStrzal, podanieDo, ruchDo, RUCHY_ATAKU, RUCHY_OBRONY, UDERZENIA, wolno } from '../sim/match/akcje.ts';
import { minuta } from '../sim/match/silnik.ts';
import type { RuchAkcji, StanGry, TypRuchu, Uderzenie, Uklad } from '../sim/model/typy.ts';
import type { Transmisja } from '../state/transmisja.ts';
import type { Scena } from '../view3d/scena.ts';
import { Zakladki } from './wspolne.tsx';

type P2 = [number, number];
/** Zamiana punktów boiska na piksele i z powrotem. W trybie tekstowym robi to schemat z góry. */
interface Rzutnik { szer: number; wys: number; naEkran(u: number, v: number, y?: number): P2 | null; naBoisko(px: number, py: number): P2 | null }

const POL = BOISKO.dlugosc / 2;
const SCHEMAT = { szer: 640, wys: 400, metr: 8.6 };
const schemat = (obrona: boolean): Rzutnik => {
  const { szer, wys, metr } = SCHEMAT;
  const k = obrona ? -1 : 1;
  const linia = obrona ? wys - 26 : 26;
  return { szer, wys, naEkran: (u, v) => [szer / 2 + v * k * metr, linia + (POL - u) * k * metr], naBoisko: (px, py) => [POL - ((py - linia) / metr) * k, ((px - szer / 2) / metr) * k] };
};

function zeSceny(c: Scena, canvas: HTMLCanvasElement, ka: number): Rzutnik {
  return {
    szer: canvas.clientWidth, wys: canvas.clientHeight,
    naEkran: (u, v, y = 0.1) => c.naEkran(u * ka, y, v * ka),
    naBoisko: (px, py) => { const p = c.naBoisko(px, py); return p && [p[0] * ka, p[1] * ka]; },
  };
}

function domyslny(uk: Uklad, typ: TypRuchu): RuchAkcji {
  if (typ === 'strzal') return { typ, kat: katStrzalu(uk.kto, 0), moc: 0.6, uderzenie: 'plasko' };
  if (typ === 'podanie' || typ === 'dosrodkowanie') return podanieDo(uk, 0, typ);
  if (typ === 'drybling') return { typ, ...ruchDo(uk, typ, uk.kto.u + 5, uk.kto.v * 0.9) };
  return { typ, ...ruchDo(uk, typ, uk.kto.u, uk.kto.v), ...(typ === 'bramkarz' && { moc: 0.3 }) };
}

/** Punkt na linii bramkowej, w który idzie prosta od piłki przez palec, i moc z długości pociągnięcia. */
function strzalDo(R: Rzutnik, uk: Uklad, x: number, y: number): Pick<RuchAkcji, 'kat' | 'moc'> | null {
  const [o, a, b] = [R.naEkran(uk.kto.u, uk.kto.v), R.naEkran(POL, -6), R.naEkran(POL, 6)];
  if (!o || !a || !b) return null;
  const [dx, dy, gx, gy] = [x - o[0], y - o[1], b[0] - a[0], b[1] - a[1]];
  const w = dx * gy - dy * gx;
  if (Math.abs(w) < 1e-6) return null;
  const s = ((a[0] - o[0]) * gy - (a[1] - o[1]) * gx) / w;
  if (s <= 0) return null;
  const p = R.naBoisko(o[0] + dx * s, o[1] + dy * s);
  return p && { kat: katStrzalu(uk.kto, Math.max(-14, Math.min(14, p[1]))), moc: Math.min(1, Math.max(0.05, 0.7 / s)) };
}

/** Kluczowa akcja na boisku: wybór zagrania i celowanie przeciągnięciem po murawie. Czas stoi. */
export function AkcjaNaBoisku({ s, t, scena, odswiez }: { s: StanGry; t: Transmisja; scena: RefObject<Scena | null> | null; odswiez: () => void }) {
  const { a, uklad: uk, ruchy } = t.akcja!;
  const obrona = a.strona === 'obrona';
  const typy = (obrona ? RUCHY_OBRONY : RUCHY_ATAKU).filter((x) => wolno(a, uk, ruchy.length, x));
  const [r, setR] = useState<RuchAkcji>(() => domyslny(uk, typy[0]!));
  const [, kadr] = useState('');
  const warstwa = useRef<HTMLDivElement>(null);
  const pierwszy = useRef<HTMLButtonElement>(null);
  const [zObrazu, setRzutnik] = useState<Rzutnik | null>(null);
  // Gdy karta graficzna padnie w trakcie akcji, celowanie przechodzi na schemat.
  const R = scena ? zObrazu : schemat(obrona);
  useEffect(() => pierwszy.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (!scena) return;
    // Kamera jeszcze dojeżdża, więc strzałka idzie za obrazem, aż ten stanie.
    let nr = requestAnimationFrame(function petla() {
      nr = requestAnimationFrame(petla);
      const c = scena.current;
      const canvas = warstwa.current?.parentElement?.querySelector('canvas');
      const ka = t.widok().os?.kadr?.ka;
      if (!c || !canvas || !ka) return;
      const z = zeSceny(c, canvas, ka);
      const podpis = [z.szer, z.wys, canvas.offsetTop, z.naEkran(uk.kto.u, uk.kto.v), z.naEkran(POL, 3)].flat().map((x) => Math.round(x ?? 0)).join();
      kadr((byl) => { if (byl !== podpis) setRzutnik(z); return podpis; });
    });
    return () => cancelAnimationFrame(nr);
  }, [scena, t, uk]);

  const nazwisko = (id: number) => s.zawodnicy[id]!.nazwisko;
  const ustawTyp = (typ: TypRuchu) => setR(domyslny(uk, typ));
  const graj = (x: RuchAkcji | null) => { t.zagraj(x); odswiez(); };
  const celuj = (e: PointerEvent<SVGSVGElement>) => {
    if (!R || (e.type === 'pointermove' && !e.currentTarget.hasPointerCapture(e.pointerId))) return;
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    const b = e.currentTarget.getBoundingClientRect();
    const [x, y] = [((e.clientX - b.left) / b.width) * R.szer, ((e.clientY - b.top) / b.height) * R.wys];
    if (r.typ === 'strzal') { const c = strzalDo(R, uk, x, y); if (c) setR({ ...r, ...c }); return; }
    const p = R.naBoisko(x, y);
    if (p) setR({ ...r, ...ruchDo(uk, r.typ, ...p) });
  };
  const klawisz = (e: KeyboardEvent) => {
    const [dk, dm] = ({ ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] } as Record<string, P2>)[e.key] ?? [0, 0];
    if ((!dk && !dm) || e.target instanceof HTMLInputElement) return;
    e.preventDefault();
    const kat = r.kat + dk;
    setR({ ...r, kat: r.typ === 'strzal' ? katStrzalu(uk.kto, Math.max(-14, Math.min(14, celStrzalu(uk.kto, kat)))) : kat, moc: Math.min(1, Math.max(0.05, r.moc + dm)) });
  };

  const kto = obrona ? broni(uk, r.typ)! : uk.kto;
  const strzal = r.typ === 'strzal' ? ocenStrzal(uk, r) : null;
  const cel: P2 = strzal ? [POL, strzal.cel[0]] : [...(obrona ? celObrony(kto, r) : r.typ === 'drybling' ? celDryblingu(kto, r) : celPodania(kto, r))] as P2;
  const doKogo = r.typ === 'podanie' || r.typ === 'dosrodkowanie' ? uk.koledzy[adresat(uk, cel)] : undefined;
  const dlugosc = Math.hypot(cel[0] - kto.u, cel[1] - kto.v);
  const luk = r.uderzenie === 'rotacja' && strzal ? AKCJE.strzal.luk * (Math.sign(cel[1]) || 1) : 0;
  const wysoko = r.typ === 'dosrodkowanie' ? dlugosc * 0.16 : r.uderzenie === 'gora' && strzal ? 1.4 : 0;
  const linia = R && Array.from({ length: 17 }, (_, i) => { const q = i / 16; const x = Math.sin(Math.PI * q); return R.naEkran(kto.u + (cel[0] - kto.u) * q, kto.v + (cel[1] - kto.v) * q + luk * x, 0.1 + (strzal ? strzal.cel[1] * q : 0) + wysoko * x); }).filter((x): x is P2 => x !== null);
  const krag = (promien: number, wGore = 0): string => (R ? Array.from({ length: 24 }, (_, i) => { const q = (i / 12) * Math.PI; return wGore ? R.naEkran(POL, cel[1] + Math.cos(q) * promien, Math.max(0.05, strzal!.cel[1] + Math.sin(q) * wGore)) : R.naEkran(cel[0] + Math.sin(q) * promien, cel[1] + Math.cos(q) * promien); }).filter((x) => x !== null).map((x) => x.join()).join(' ') : '');
  const punkty = (x: readonly P2[]) => x.map((q) => q.map((n) => n.toFixed(1)).join()).join(' ');
  /** Podpis nad głową. Kto stoi poza kadrem, ma podpis przy krawędzi, więc nadal można do niego zagrać. */
  const przyKim = (o: { u: number; v: number }) => {
    if (!R) return null;
    const p = R.naEkran(o.u, o.v, scena ? 3.9 : 0) ?? [o.v > uk.kto.v ? R.szer : 0, R.wys * 0.7];
    const wBok = 44;
    return { left: Math.max(wBok, Math.min(R.szer - wBok, p[0])) / R.szer * 100 + '%', top: Math.max(70, Math.min(R.wys * (scena ? 0.78 : 0.98), p[1] - (scena ? 0 : 12))) / R.wys * 100 + '%' };
  };
  const biegnie = obrona && R ? [R.naEkran(uk.kto.u, uk.kto.v), R.naEkran(uk.kto.u + uk.bieg[0] * AKCJE.bieg, uk.kto.v + uk.bieg[1] * AKCJE.bieg)].filter((x) => x !== null) : [];
  const canvas = scena ? warstwa.current?.parentElement?.querySelector('canvas') : null;
  const gdzie = strzal ? (Math.abs(cel[1]) > BOISKO.bramka / 2 ? 'obok bramki' : cel[1] < -1.2 ? 'lewa strona bramki' : cel[1] > 1.2 ? 'prawa strona bramki' : 'środek bramki') : doKogo ? `do: ${nazwisko(doKogo.id)}` : `${Math.round(dlugosc)} m`;

  return (
    <>
      <div className={`celowanie ${scena ? '' : 'schemat'}`} ref={warstwa} style={canvas ? { top: canvas.offsetTop, left: canvas.offsetLeft, width: canvas.clientWidth, height: canvas.clientHeight } : undefined}>
        {R && (
          <svg viewBox={`0 0 ${R.szer} ${R.wys}`} role="img" aria-label="Celowanie: przeciągnij po boisku" onPointerDown={celuj} onPointerMove={celuj}>
            {!scena && <Schemat R={R} uk={uk} obrona={obrona} />}
            {biegnie.length === 2 && <polyline className="bieg-rywala" points={punkty(biegnie)} />}
            <polygon className="cel-rozrzut" points={strzal ? krag(strzal.rozrzut, strzal.rozrzut * AKCJE.strzal.wPionie + 0.15) : krag(r.typ === 'drybling' ? 0.9 : 1.5)} />
            {linia && linia.length > 1 && <><polyline className="tor cien-toru" points={punkty(linia)} /><polyline className="tor" points={punkty(linia)} /></>}
          </svg>
        )}
        {!obrona && typy.includes('podanie') && uk.koledzy.map((k, i) => { const st = przyKim(k); return st && <button type="button" key={k.id} style={st} className="kolega" aria-pressed={doKogo?.id === k.id} onClick={() => setR(podanieDo(uk, i, r.typ === 'dosrodkowanie' ? 'dosrodkowanie' : 'podanie'))}>{nazwisko(k.id)}</button>; })}
        {(obrona ? [uk.kto, kto] : [uk.kto]).map((o, i) => { const st = przyKim(o); return st && <span key={o.id} style={st} className={`kolega ${obrona && i === 0 ? 'obcy' : 'nasz'}`}>{nazwisko(o.id)}</span>; })}
      </div>
      <section className="akcja" aria-label="Akcja na boisku" onKeyDown={klawisz}>
        <header><h2>{minuta(t.stan.sekunda)}'. {TYTUL_AKCJI[a.strona][a.rodzaj].replace('{z}', nazwisko(uk.kto.id))}</h2>{!obrona && <small>{ruchy.length === AKCJE.ruchow - 1 || uk.zPowietrza ? 'Teraz tylko strzał' : `Zagranie ${ruchy.length + 1} z ${AKCJE.ruchow}`}</small>}</header>
        <div className="ruchy-akcji" role="group" aria-label="Zagranie">{typy.map((x, i) => <button type="button" key={x} ref={i === 0 ? pierwszy : undefined} aria-pressed={r.typ === x} onClick={() => ustawTyp(x)}>{OPIS_RUCHU[x].nazwa}</button>)}</div>
        <div className="uderzenia">{strzal && !uk.zPowietrza && <Zakladki nazwa="Uderzenie" opcje={UDERZENIA.map((x) => [x, OPIS_UDERZENIA[x].nazwa] as const)} wybrana={r.uderzenie as Uderzenie} ustaw={(uderzenie) => setR({ ...r, uderzenie })} />}
          <p className="cichy">{strzal && !uk.zPowietrza ? OPIS_UDERZENIA[r.uderzenie!].opis : OPIS_RUCHU[r.typ].opis}</p></div>
        <div className="odpal">
          <label>{strzal ? 'Moc' : 'Odległość'}<input type="range" min={5} max={100} value={Math.round(r.moc * 100)} onChange={(e) => setR({ ...r, moc: +e.target.value / 100 })} /></label>
          <span aria-live="polite">{gdzie}</span>
          <button type="button" className="glowny" onClick={() => graj(r)}>{OPIS_RUCHU[r.typ].zrob}</button>
          <button type="button" className="lekki" onClick={() => graj(null)}>Zostaw zawodnikom</button>
        </div>
      </section>
    </>
  );
}

/** Pole karne z góry dla relacji tekstowej. */
function Schemat({ R, uk, obrona }: { R: Rzutnik; uk: Uklad; obrona: boolean }) {
  const p = (u: number, v: number) => R.naEkran(u, v)!;
  const prost = (u: number, szer: number) => { const [a, b] = [p(POL, -szer / 2), p(u, szer / 2)]; return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), width: Math.abs(a[0] - b[0]), height: Math.abs(a[1] - b[1]) }; };
  const kolo = (o: { id: number; u: number; v: number }, klasa: string) => { const [cx, cy] = p(o.u, o.v); return <circle key={o.id} cx={cx} cy={cy} r={8} className={klasa} />; };
  return (
    <>
      <rect width={R.szer} height={R.wys} className="trawa" />
      <g className="linie"><rect {...prost(POL - BOISKO.poleKarne, 40.3)} /><rect {...prost(POL - 5.5, 18.3)} /><rect {...prost(POL + 2, BOISKO.bramka)} /></g>
      {[uk.kto, ...uk.koledzy].map((o) => kolo(o, obrona ? 'rywal' : 'swoj'))}
      {[...uk.obroncy, ...(uk.bramkarz ? [uk.bramkarz] : [])].map((o) => kolo(o, obrona ? 'swoj' : 'rywal'))}
      {(() => { const [cx, cy] = p(uk.kto.u + 0.9, uk.kto.v); return <circle cx={cx} cy={cy} r={4} className="pilka-s" />; })()}
    </>
  );
}

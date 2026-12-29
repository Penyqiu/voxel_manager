import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type PointerEvent, type RefObject } from 'react';
import { AKCJE } from '../config/akcje.ts';
import { BOISKO } from '../config/transmisja.ts';
import { OPIS_RUCHU, OPIS_UDERZENIA, TYTUL_AKCJI } from '../content/akcje.ts';
import { adresat, broni, celDryblingu, celObrony, celPodania, celStrzalu, katStrzalu, ocenStrzal, podanieDo, ruchDo, RUCHY_ATAKU, RUCHY_OBRONY, UDERZENIA, wolno } from '../sim/match/akcje.ts';
import { minuta } from '../sim/match/silnik.ts';
import type { Barwy, RuchAkcji, StanGry, TypRuchu, Uderzenie, Uklad } from '../sim/model/typy.ts';
import type { Transmisja } from '../state/transmisja.ts';
import type { Scena } from '../view3d/scena.ts';
import { CELOWANIE, NAUKA_AKCJI } from '../content/naukaAkcji.ts';
import { useUstawienia } from '../state/ustawienia.ts';
import { Buzia, Znak } from './obrazki.tsx';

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

/** Rzutnik z obrazu 3D. Kamera jeszcze dojeżdża, więc rysunek idzie za obrazem, aż ten stanie. */
export function useRzutnik(t: Transmisja, scena: RefObject<Scena | null> | null, warstwa: RefObject<HTMLElement | null>): Rzutnik | null {
  const [R, setR] = useState<Rzutnik | null>(null);
  useEffect(() => {
    if (!scena) return;
    let byl = '';
    let nr = requestAnimationFrame(function petla() {
      nr = requestAnimationFrame(petla);
      const canvas = warstwa.current?.parentElement?.querySelector('canvas');
      const os = t.widok().os;
      const ka = os?.kadr?.ka ?? os?.zza?.ka;
      if (!scena.current || !canvas || !ka) return;
      const z = zeSceny(scena.current, canvas, ka);
      const podpis = [z.szer, z.wys, canvas.offsetTop, z.naEkran(POL, -3), z.naEkran(POL, 3)].flat().map((x) => Math.round(x ?? 0)).join();
      if (byl !== podpis) { byl = podpis; setR(z); }
    });
    return () => cancelAnimationFrame(nr);
  }, [scena, t, warstwa]);
  return R;
}
/** Warstwa rysunku leży dokładnie na obrazie. */
export function naObrazie(warstwa: HTMLElement | null): CSSProperties | undefined {
  const c = warstwa?.parentElement?.querySelector('canvas');
  return c ? { top: c.offsetTop, left: c.offsetLeft, width: c.clientWidth, height: c.clientHeight } : undefined;
}

/** Tytuł sytuacji z portretem, jak podpis w telewizji. */
export function Baner({ s, id, barwy, nad, children }: { s: StanGry; id: number; barwy?: Barwy | undefined; nad: ReactNode; children: ReactNode }) {
  return <header className="baner-akcji"><Buzia z={s.zawodnicy[id]!} rozmiar={48} {...(barwy && { barwy })} /><div><small>{nad}</small><h2>{children}</h2></div></header>;
}

/** Gracz już raz przeciągnął po boisku, więc podpowiedź nie jest potrzebna. */
let umieCelowac = false;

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
export function AkcjaNaBoisku({ s, t, scena, barwy, odswiez }: { s: StanGry; t: Transmisja; scena: RefObject<Scena | null> | null; barwy: readonly [Barwy, Barwy]; odswiez: () => void }) {
  const { a, uklad: uk, ruchy } = t.akcja!;
  const obrona = a.strona === 'obrona';
  const typy = (obrona ? RUCHY_OBRONY : RUCHY_ATAKU).filter((x) => wolno(a, uk, ruchy.length, x));
  const [r, setR] = useState<RuchAkcji>(() => domyslny(uk, typy[0]!));
  const warstwa = useRef<HTMLDivElement>(null);
  const pole = obrona ? 'umieObrone' : 'umieAtak';
  const umie = useUstawienia((u) => u[pole]);
  const [krok, setKrok] = useState(0);
  const uczy = !umie;
  const koniecNauki = () => useUstawienia.getState().ustaw({ [pole]: true });
  const pierwszy = useRef<HTMLButtonElement>(null);
  const zObrazu = useRzutnik(t, scena, warstwa);
  // Gdy karta graficzna padnie w trakcie akcji, celowanie przechodzi na schemat.
  const R = scena ? zObrazu : schemat(obrona);
  useEffect(() => pierwszy.current?.focus({ preventScroll: true }), []);

  const nazwisko = (id: number) => s.zawodnicy[id]!.nazwisko;
  const druzyna = (id: number) => (t.stan.druzyny[0].zawodnicy.some((z) => z.id === id) ? 0 : 1);
  const numer = (id: number) => t.stan.druzyny[druzyna(id)].zawodnicy.findIndex((z) => z.id === id) + 1;
  const ustawTyp = (typ: TypRuchu) => { setR(domyslny(uk, typ)); setKrok(1); };
  const graj = (x: RuchAkcji | null) => { if (uczy) koniecNauki(); t.zagraj(x); odswiez(); };
  const celuj = (e: PointerEvent<SVGSVGElement>) => {
    if (!R || (e.type === 'pointermove' && !e.currentTarget.hasPointerCapture(e.pointerId))) return;
    umieCelowac = true;
    if (e.type === 'pointerdown') setKrok(2);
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

  const punkty = (x: readonly P2[]) => x.map((q) => q.map((n) => n.toFixed(1)).join()).join(' ');
  const kto = obrona ? broni(uk, r.typ)! : uk.kto;
  const strzal = r.typ === 'strzal' ? ocenStrzal(uk, r) : null;
  const cel: P2 = strzal ? [POL, strzal.cel[0]] : [...(obrona ? celObrony(kto, r) : r.typ === 'drybling' ? celDryblingu(kto, r) : celPodania(kto, r))] as P2;
  const doKogo = r.typ === 'podanie' || r.typ === 'dosrodkowanie' ? uk.koledzy[adresat(uk, cel)] : undefined;
  const dlugosc = Math.hypot(cel[0] - kto.u, cel[1] - kto.v);
  const luk = r.uderzenie === 'rotacja' && strzal ? AKCJE.strzal.luk * (Math.sign(cel[1]) || 1) : 0;
  const wysoko = r.typ === 'dosrodkowanie' ? dlugosc * 0.16 : r.uderzenie === 'gora' && strzal ? 1.4 : 0;
  /** Punkty toru w metrach: `y` to wysokość piłki. */
  const tor = Array.from({ length: 25 }, (_, i) => { const q = i / 24; const x = Math.sin(Math.PI * q); return [kto.u + (cel[0] - kto.u) * q, kto.v + (cel[1] - kto.v) * q + luk * x, 0.1 + (strzal ? strzal.cel[1] * q : 0) + wysoko * x] as const; });
  const linia = R ? tor.map((p) => R.naEkran(...p)).filter((x): x is P2 => x !== null) : [];
  const cienToru = R && wysoko > 0 ? tor.map(([u, v]) => R.naEkran(u, v)).filter((x): x is P2 => x !== null) : [];
  /** Okrąg na murawie albo, z `wGore`, w płaszczyźnie bramki. */
  const krag = (u: number, v: number, promien: number, y = 0, wGore = 0): string => (R ? punkty(Array.from({ length: 28 }, (_, i) => { const q = (i / 14) * Math.PI; return wGore ? R.naEkran(POL, v + Math.cos(q) * promien, Math.max(0.05, y + Math.sin(q) * wGore)) : R.naEkran(u + Math.sin(q) * promien, v + Math.cos(q) * promien); }).filter((x): x is P2 => x !== null)) : '');
  /** Wstęga zwęża się z odległością, tak jak linie na murawie, a na końcu ma grot. */
  const wstega = (): string => {
    if (!R || linia.length !== tor.length) return '';
    const [lewo, prawo]: [P2[], P2[]] = [[], []];
    linia.forEach((p, i) => {
      const [a, b] = [linia[Math.max(0, i - 1)]!, linia[Math.min(linia.length - 1, i + 1)]!];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [u, v, y] = tor[i]!;
      const metr = scena ? Math.abs((R.naEkran(u, v, y + 1)?.[1] ?? p[1]) - p[1]) : SCHEMAT.metr * 2;
      const q = i / (linia.length - 1);
      const grot = strzal ? 1 : q > 0.86 ? ((1 - q) / 0.14) * 2.6 : 1;
      const w = Math.max(grot < 1 ? 0 : 1.6, metr * 0.2 * grot);
      const [nx, ny] = [(-(b[1] - a[1]) / d) * w, ((b[0] - a[0]) / d) * w];
      lewo.push([p[0] + nx, p[1] + ny]);
      prawo.unshift([p[0] - nx, p[1] - ny]);
    });
    return punkty([...lewo, ...prawo]);
  };
  /** Podpis przy zawodniku. Kto stoi poza kadrem, ma podpis przy krawędzi, więc nadal można do niego zagrać. */
  const przyKim = (o: { u: number; v: number }, podNogami = false) => {
    if (!R) return null;
    const p = R.naEkran(o.u, o.v, scena && !podNogami ? 3.7 : 0) ?? [o.v > uk.kto.v ? R.szer : 0, R.wys * 0.7];
    const wBok = 48;
    return { left: Math.max(wBok, Math.min(R.szer - wBok, p[0])) / R.szer * 100 + '%', top: Math.max(70, Math.min(R.wys * (scena ? 0.8 : 0.98), p[1] + (podNogami ? 14 : scena ? 0 : -12))) / R.wys * 100 + '%' };
  };
  const biegnie = obrona && R ? [R.naEkran(uk.kto.u, uk.kto.v), R.naEkran(uk.kto.u + uk.bieg[0] * AKCJE.bieg, uk.kto.v + uk.bieg[1] * AKCJE.bieg)].filter((x) => x !== null) : [];
  const obok = strzal !== null && Math.abs(cel[1]) > BOISKO.bramka / 2;
  const gdzie = strzal ? (obok ? 'obok bramki' : cel[1] < -1.2 ? 'lewa strona bramki' : cel[1] > 1.2 ? 'prawa strona bramki' : 'środek bramki') : doKogo ? `do: ${nazwisko(doKogo.id)}` : `${Math.round(dlugosc)} m`;
  const slupki = strzal && R && scena ? ([[-1, 0], [-1, 1], [1, 1], [1, 0]] as const).map(([b, h]) => R.naEkran(POL, (b * BOISKO.bramka) / 2, h * BOISKO.wysokoscBramki)).filter((x): x is P2 => x !== null) : [];
  const [start, koniec] = [linia[0], linia.at(-1)];
  const numerRuchu = ruchy.length + 1;
  const podpis = (id: number) => <><b>{numer(id)}</b>{nazwisko(id)}</>;

  return (
    <>
      <div className={`celowanie typ-${r.typ} ${scena ? '' : 'schemat'}`} ref={warstwa} style={scena ? naObrazie(warstwa.current) : undefined}>
        {R && (
          <svg viewBox={`0 0 ${R.szer} ${R.wys}`} role="img" aria-label="Celowanie: przeciągnij po boisku" onPointerDown={celuj} onPointerMove={celuj}>
            {start && koniec && <defs><linearGradient id="wstega" gradientUnits="userSpaceOnUse" x1={start[0]} y1={start[1]} x2={koniec[0]} y2={koniec[1]}><stop offset="0" className="wstega-od" /><stop offset="0.45" className="wstega-do" /></linearGradient></defs>}
            {!scena && <Schemat R={R} uk={uk} obrona={obrona} />}
            {scena && !obrona && uk.koledzy.map((k) => <polygon key={k.id} className={`stopa ${doKogo?.id === k.id ? 'wybrany' : ''}`} points={krag(k.u, k.v, 0.95)} />)}
            {scena && <polygon className="stopa nasz" points={krag(kto.u, kto.v, 0.95)} />}
            {scena && obrona && <polygon className="stopa obcy" points={krag(uk.kto.u, uk.kto.v, 0.95)} />}
            {slupki.length === 4 && <polyline className="rama" points={punkty(slupki)} />}
            {biegnie.length === 2 && <polyline className="bieg-rywala" points={punkty(biegnie)} />}
            {cienToru.length > 1 && <polyline className="cien-toru" points={punkty(cienToru)} />}
            <g className={obok ? 'cel obok' : 'cel'}>
              {strzal ? <>
                <polygon className="cel-rozrzut" points={krag(0, cel[1], strzal.rozrzut, strzal.cel[1], strzal.rozrzut * AKCJE.strzal.wPionie + 0.15)} />
                <polygon className="cel-srodek" points={krag(0, cel[1], strzal.rozrzut * 0.45, strzal.cel[1], strzal.rozrzut * AKCJE.strzal.wPionie * 0.45 + 0.08)} />
              </> : <>
                <polygon className="cel-rozrzut" points={krag(cel[0], cel[1], r.typ === 'drybling' ? 0.9 : 1.5)} />
                <polygon className="cel-srodek" points={krag(cel[0], cel[1], r.typ === 'drybling' ? 0.4 : 0.7)} />
              </>}
            </g>
            <polygon className="wstega" points={wstega()} />
            {linia.length > 1 && <polyline className="tor" points={punkty(linia)} />}
            {strzal && koniec && <g className={obok ? 'krzyz obok' : 'krzyz'} transform={`translate(${koniec[0].toFixed(1)} ${koniec[1].toFixed(1)})`}><path d="M-15 0h9M6 0h9M0 -15v9M0 6v9" /><circle r="2.500" /></g>}
          </svg>
        )}
        {!obrona && typy.includes('podanie') && uk.koledzy.map((k, i) => { const st = przyKim(k); return st && <button type="button" key={k.id} style={st} className="kolega" aria-pressed={doKogo?.id === k.id} onClick={() => { setKrok(2); setR(podanieDo(uk, i, r.typ === 'dosrodkowanie' ? 'dosrodkowanie' : 'podanie')); }}>{podpis(k.id)}</button>; })}
        {obrona && (() => { const st = przyKim(uk.kto); return st && <span style={st} className="kolega obcy">{podpis(uk.kto.id)}</span>; })()}
        {(() => { const st = przyKim(kto, scena !== null); return st && <span style={st} className={`kolega nasz ${scena ? 'pod-nogami' : ''}`}>{podpis(kto.id)}</span>; })()}
        {!umieCelowac && !uczy && R && <p className="podpowiedz-celu" aria-hidden="true">Przeciągnij po boisku, żeby celować</p>}
      </div>
      <section className={`pulpit akcja typ-${r.typ} ${uczy ? `nauka-${krok}` : ''}`} aria-label="Akcja na boisku" onKeyDown={klawisz}>
        <Baner s={s} id={uk.kto.id} barwy={barwy[druzyna(uk.kto.id)]} nad={<>{minuta(t.stan.sekunda)}'. {obrona ? 'Bronimy' : numerRuchu === AKCJE.ruchow || uk.zPowietrza ? 'Teraz tylko strzał' : `Zagranie ${numerRuchu} z ${AKCJE.ruchow}`}{!obrona && <span className="kropki" aria-hidden="true">{Array.from({ length: AKCJE.ruchow }, (_, i) => <i key={i} className={i < numerRuchu ? 'pelna' : ''} />)}</span>}</>}>{TYTUL_AKCJI[a.strona][a.rodzaj].replace('{z}', nazwisko(uk.kto.id))}</Baner>
        {uczy && <NaukaAkcji strona={obrona ? 'obrona' : 'atak'} krok={krok} typ={r.typ} dalej={() => setKrok(krok + 1)} pomin={koniecNauki} />}
        <div className="blat">
          <div className="kafle-akcji" role="group" aria-label="Zagranie">{typy.map((x, i) => <button type="button" key={x} className={`typ-${x}`} ref={i === 0 ? pierwszy : undefined} aria-pressed={r.typ === x} onClick={() => ustawTyp(x)}><Znak co={x} /><span>{OPIS_RUCHU[x].nazwa}</span></button>)}</div>
          <div className="srodek-blatu">
            <div className="uderzenia">{strzal && !uk.zPowietrza && <div className="rodzaje" role="group" aria-label="Uderzenie">{UDERZENIA.map((x: Uderzenie) => <button type="button" key={x} aria-pressed={r.uderzenie === x} onClick={() => setR({ ...r, uderzenie: x })}><Znak co={x} />{OPIS_UDERZENIA[x].nazwa}</button>)}</div>}
              <p className="cichy">{strzal && !uk.zPowietrza ? OPIS_UDERZENIA[r.uderzenie!].opis : OPIS_RUCHU[r.typ].opis}</p></div>
            <label className={`miernik ${strzal ? 'moc' : ''}`}><span>{strzal ? 'Moc' : 'Odległość'}</span><input type="range" min={5} max={100} style={{ '--p': `${((r.moc * 100 - 5) / 95) * 100}%` } as CSSProperties} value={Math.round(r.moc * 100)} onChange={(e) => setR({ ...r, moc: +e.target.value / 100 })} /><output aria-live="polite" className={obok ? 'obok' : ''}>{gdzie}</output></label>
          </div>
          <div className="odpal">
            <button type="button" className="wykonaj" onClick={() => graj(r)}><Znak co={r.typ} />{OPIS_RUCHU[r.typ].zrob}</button>
            <button type="button" className="lekki" onClick={() => graj(null)}>Zostaw zawodnikom</button>
          </div>
        </div>
      </section>
    </>
  );
}

/** Karteczka przy pierwszej akcji. Nie zasłania boiska ani przycisków, więc można od razu próbować. */
function NaukaAkcji({ strona, krok, typ, dalej, pomin }: { strona: 'atak' | 'obrona'; krok: number; typ: TypRuchu; dalej: () => void; pomin: () => void }) {
  const k = NAUKA_AKCJI[strona][krok]!;
  return (
    <aside className="nauka-akcji" aria-label="Nauka akcji" aria-live="polite">
      <span className="krok">{krok + 1}/{NAUKA_AKCJI[strona].length}</span>
      <div><b>{k.tytul}</b><p>{k.tekst || CELOWANIE[typ]}</p>
        <div className="w-rzedzie lewo">{krok < 2 && <button type="button" onClick={dalej}>Dalej</button>}<button type="button" className="lekki" onClick={pomin}>Pomiń naukę</button></div></div>
    </aside>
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

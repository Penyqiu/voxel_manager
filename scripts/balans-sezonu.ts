/** Ile daje ostrość gry przy każdym sędzim i styl dobrany do murawy: `node scripts/balans-sezonu.ts [meczów] [ostrosc|murawa]`. Te same mecze z suwakiem i bez niego. */
import { isMainThread } from 'node:worker_threads';
import { nowyMecz, rozegrajMecz } from '../src/sim/match/silnik.ts';
import { SEDZIOWIE_ID, STANY_MURAWY, type Poziom, type Taktyka, type WarunkiMeczu } from '../src/sim/model/typy.ts';
import { klubTestowy, strona } from '../tests/pomoc/druzyny.ts';
import { obslugujZadania, rownolegle } from './rownolegle.ts';

interface Zadanie { poziom: Poziom; sila: number; od: number; n: number; warunki: WarunkiMeczu; taktyka: Partial<Taktyka>; wyjazd?: boolean }
interface Wynik { zysk: number; faule: number; zolte: number; czerwone: number; gole: number }

function policz({ poziom, sila, od, n, warunki, taktyka, wyjazd }: Zadanie): Wynik {
  const w: Wynik = { zysk: 0, faule: 0, zolte: 0, czerwone: 0, gole: 0 };
  const ja = wyjazd ? 1 : 0;
  for (let i = od; i < od + n; i++) {
    const graj = (t: Partial<Taktyka>) => {
      const moj = strona(klubTestowy(i, sila, poziom, t, 1));
      const rywal = strona(klubTestowy(i + 90_000, sila, poziom, {}, 2));
      const st = rozegrajMecz(nowyMecz(i * 7 + 1, poziom, ...(wyjazd ? [rywal, moj] as const : [moj, rywal] as const), false, warunki));
      return { ja: st.druzyny[ja].staty, on: st.druzyny[1 - ja]!.staty };
    };
    const [a, b] = [graj(taktyka), graj({})];
    const pkt = (x: typeof a) => (x.ja.gole > x.on.gole ? 1 : x.ja.gole === x.on.gole ? 0.5 : 0);
    w.zysk += pkt(a) - pkt(b);
    w.faule += a.ja.faule; w.zolte += a.ja.zolte; w.czerwone += a.ja.czerwone; w.gole += a.ja.gole + a.on.gole;
  }
  return w;
}
obslugujZadania(import.meta.url, policz);

if (isMainThread) {
  const n = Number(process.argv[2] ?? 8_000);
  const wiersze: { nazwa: string; z: Pick<Zadanie, 'warunki' | 'taktyka' | 'wyjazd'> }[] = [
    ...SEDZIOWIE_ID.flatMap((sedzia) => (sedzia === 'swojak' ? [false, true] : [false]).flatMap((wyjazd) => ([-1, 0, 1] as const).map((ostrosc) => ({
      nazwa: `${sedzia}${wyjazd ? ' (wyjazd)' : ''} ostrość ${ostrosc}`, z: { warunki: { sedzia, murawa: 'sucha' as const }, taktyka: { ostrosc }, wyjazd } })))),
    ...STANY_MURAWY.flatMap((murawa) => ([['tempo', -1], ['tempo', 1], ['pressing', -1], ['pressing', 1]] as const).map(([suwak, x]) => ({
      nazwa: `${murawa} ${suwak} ${x}`, z: { warunki: { sedzia: 'rowniak' as const, murawa }, taktyka: { [suwak]: x } } }))),
  ];
  const co = process.argv[3];
  if (co) wiersze.splice(0, wiersze.length, ...wiersze.filter((x) => x.nazwa.includes('ostrość') === (co === 'ostrosc') && !x.nazwa.endsWith(' 0')));
  const czesci = 2;
  const w = await rownolegle<Zadanie, Wynik>(new URL(import.meta.url), wiersze.flatMap(({ z }) => Array.from({ length: czesci }, (_, c) => ({ poziom: 8 as const, sila: 40, ...z, od: (c * n) / czesci, n: n / czesci }))));
  wiersze.forEach((x, i) => {
    const suma = (k: keyof Wynik) => w.slice(i * czesci, (i + 1) * czesci).reduce((a, q) => a + q[k], 0) / n;
    console.log(`${x.nazwa.padEnd(30)} ${(100 * suma('zysk')).toFixed(1).padStart(6)} pp   faule ${suma('faule').toFixed(1)}  żółte ${suma('zolte').toFixed(2)}  czerwone ${suma('czerwone').toFixed(3)}  gole w meczu ${suma('gole').toFixed(2)}`);
  });
}

import { LIGI } from '../../config/ligi.ts';
import type { StanGry, WpisKariery } from '../../sim/model/typy.ts';
import { klub, mojKlub, nazwaSezonu, pelnaNazwa } from '../../sim/stan.ts';
import { Panel } from '../wspolne.tsx';

const WYDARZENIE: Record<WpisKariery['wydarzenie'], string> = {
  '': '', awans: '▲ awans', spadek: '▼ spadek', mistrzostwo: '★ mistrzostwo Polski', zwolnienie: 'zwolnienie', bankructwo: 'bankructwo', rozwiazanie: 'rozwiązanie klubu',
};

/** Droga przez ligi: wiersz na poziom, kolumna na sezon. */
function Droga({ wpisy }: { wpisy: WpisKariery[] }) {
  const t = wpisy.slice(-26);
  const [dx, dy, x0] = [Math.min(60, 620 / Math.max(1, t.length)), 26, 100];
  const pkt = t.map((w, i) => [x0 + dx * (i + 0.5), 14 + (w.poziom - 1) * dy + ((w.miejsce - 1) / 9) * (dy - 8)] as const);
  return (
    <svg className="droga" viewBox={`0 0 740 ${dy * 8 + 30}`} role="img" aria-label={`Droga klubu: ${t.map((w) => `${nazwaSezonu(w.rok)} ${LIGI[w.poziom].nazwa} ${w.miejsce}. miejsce`).join(', ')}`}>
      {([1, 2, 3, 4, 5, 6, 7, 8] as const).map((p) => <g key={p}><rect x={x0} y={6 + (p - 1) * dy} width="630" height={dy - 2} fill={p % 2 ? '#e6ebdf' : '#eff2ea'} /><text x="0" y={23 + (p - 1) * dy} fontSize="13">{LIGI[p].nazwa}</text></g>)}
      <polyline points={pkt.map((p) => p.join(',')).join(' ')} fill="none" stroke="#1f6b3a" strokeWidth="3" />
      {pkt.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="5" fill={t[i]!.wydarzenie === 'mistrzostwo' ? '#f2c230' : '#1f6b3a'} stroke="#17231d" /><text x={x} y={dy * 8 + 22} fontSize="11" textAnchor="middle">{String(t[i]!.rok % 100).padStart(2, '0')}</text></g>)}
    </svg>
  );
}

export function Historia({ s }: { s: StanGry }) {
  const k = mojKlub(s);
  const mistrzowie = [...s.archiwum].reverse().map((a) => ({ rok: a.rok, liga: a.ligi.find((l) => l.poziom === 1)! })).filter((x) => x.liga);
  return (
    <div className="siatka historia">
      <Panel tytul="Kariera trenera">
        {s.kariera.length ? <><Droga wpisy={s.kariera} />
          <table className="dane"><thead><tr><th scope="col">Sezon</th><th scope="col">Klub</th><th scope="col">Liga</th><th scope="col">Miejsce</th><th scope="col">Punkty</th><th scope="col">Wydarzenie</th></tr></thead>
            <tbody>{[...s.kariera].reverse().map((w, i) => <tr key={i}><td>{nazwaSezonu(w.rok)}</td><td>{w.klub}</td><td>{LIGI[w.poziom].nazwa}</td><td className="wazna">{w.miejsce}</td><td>{w.punkty}</td><td>{WYDARZENIE[w.wydarzenie]}</td></tr>)}</tbody></table></>
          : <p>Pierwszy sezon jeszcze trwa. Tutaj pojawi się droga klubu przez ligi.</p>}
      </Panel>
      <div className="kolumna">
        <Panel tytul={`${pelnaNazwa(k)}`}><p>Mistrzostwa Polski: {k.tytuly}. Reputacja: {Math.round(k.reputacja)} na 100.</p>
          <p>Puchary gminne: {s.puchary.length ? s.puchary.map((p) => `${nazwaSezonu(p.rok)} (${p.klub})`).join(', ') : 'jeszcze żadnego'}.</p></Panel>
        <Panel tytul="Mistrzowie Polski">
          {mistrzowie.length ? <table className="dane"><tbody>{mistrzowie.map(({ rok, liga }) => <tr key={rok}><td>{nazwaSezonu(rok)}</td><td>{pelnaNazwa(klub(s, liga.tabela[0]![0]))}</td><td>{liga.krol && `król strzelców: ${liga.krol.nazwa}, ${liga.krol.gole}`}</td></tr>)}</tbody></table> : <p className="cichy">Pierwszego mistrza poznamy po sezonie.</p>}
        </Panel>
      </div>
    </div>
  );
}

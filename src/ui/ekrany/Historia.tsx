import { POWROTY } from '../../config/powroty.ts';
import { losDawnego, opisDorobku, uczucieDawnego } from '../../sim/club/dawni.ts';
import type { Dawny, LosDawnego } from '../../sim/model/typy.ts';
import { NAZWA_TURNIEJU } from '../../content/turnieje.ts';
import { turniejRoku } from '../../sim/season/turniej.ts';
import { LIGI } from '../../config/ligi.ts';
import { KRAJE } from '../../content/zagranica.ts';
import { PUCHARY_EUROPY } from '../../content/kariera.ts';
import type { StanGry, WpisKariery } from '../../sim/model/typy.ts';
import { OSIAGNIECIA, type Osiagniecie } from '../../content/osiagniecia.ts';
import type { RekordMeczu } from '../../sim/model/typy.ts';
import { liczba } from '../format.ts';
import { kartki } from '../../sim/club/kronika.ts';
import { nazwaLigi, klub, miesiac, mojKlub, nazwaSezonu, pelnaNazwa, rokKalendarzowy } from '../../sim/stan.ts';
import { Panel } from '../wspolne.tsx';
import { Podstrony } from '../podstrony.tsx';

const WYDARZENIE: Record<WpisKariery['wydarzenie'], string> = {
  '': '', awans: '▲ awans', spadek: '▼ spadek', mistrzostwo: '★ mistrzostwo Polski', zwolnienie: 'zwolnienie', bankructwo: 'bankructwo', rozwiazanie: 'rozwiązanie klubu',
};

/** Droga przez ligi: wiersz na poziom, kolumna na sezon. */
function Droga({ wpisy }: { wpisy: WpisKariery[] }) {
  const t = wpisy.slice(-26);
  const [dx, dy, x0] = [Math.min(60, 620 / Math.max(1, t.length)), 26, 100];
  const pkt = t.map((w, i) => [x0 + dx * (i + 0.5), 14 + (w.poziom - 1) * dy + ((w.miejsce - 1) / 9) * (dy - 8)] as const);
  return (
    <svg className="droga" viewBox={`0 0 740 ${dy * 8 + 30}`} role="img" aria-label={`Droga klubu: ${t.map((w) => `${nazwaSezonu(w.rok)} ${nazwaLigi({ poziom: w.poziom, zagranica: w.kraj })} ${w.miejsce}. miejsce`).join(', ')}`}>
      {([1, 2, 3, 4, 5, 6, 7, 8] as const).map((p) => <g key={p}><rect x={x0} y={6 + (p - 1) * dy} width="630" height={dy - 2} /><text x="0" y={23 + (p - 1) * dy} fontSize="13">{LIGI[p].nazwa}</text></g>)}
      <polyline points={pkt.map((p) => p.join(',')).join(' ')} fill="none" strokeWidth="3" />
      {pkt.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="6" className={t[i]!.wydarzenie === 'mistrzostwo' ? 'mistrz' : ''} /><text x={x} y={dy * 8 + 22} fontSize="11" textAnchor="middle">{String(t[i]!.rok % 100).padStart(2, '0')}</text></g>)}
    </svg>
  );
}

function Kronika({ s }: { s: StanGry }) {
  const kr = s.kronika;
  const rekord = (nazwa: string, r: RekordMeczu | null, opis: (r: RekordMeczu) => string) =>
    <tr key={nazwa}><th scope="row">{nazwa}</th><td>{r ? <>{opis(r)}<small>{nazwaSezonu(r.rok)}, {r.klub}</small></> : <span className="cichy">jeszcze nic</span>}</td></tr>;
  const ludzie = Object.entries(kr.ludzie).map(([id, x]) => ({ id, ...x }));
  const lista = (tytul: string, pole: 'mecze' | 'gole') => (
    <div><h3>{tytul}</h3><ol className="krotka">{ludzie.filter((x) => x[pole] > 0).sort((a, b) => b[pole] - a[pole]).slice(0, 5).map((x) => <li key={x.id}>{x.nazwa} <b>{x[pole]}</b></li>)}</ol></div>
  );
  return (
    <Panel tytul="Kronika klubu">
      <table className="dane rekordy"><tbody>
        {rekord('Najwyższa wygrana', kr.zwyciestwo, (r) => `${r.wynik}, ${r.rywal}`)}
        {rekord('Najwyższa porażka', kr.porazka, (r) => `${r.wynik}, ${r.rywal}`)}
        {rekord('Rekord widowni', kr.widownia, (r) => `${liczba(r.liczba)} widzów, ${r.rywal}`)}
        <tr><th scope="row">Bez porażki</th><td>najdłużej {kr.najSeria}, teraz {kr.seria}</td></tr>
      </tbody></table>
      {ludzie.length ? <div className="siatka dwie">{lista('Najwięcej meczów', 'mecze')}{lista('Najwięcej goli', 'gole')}</div> : <p className="cichy">Legendy klubu pojawią się po pierwszym meczu ligowym.</p>}
    </Panel>
  );
}

function Osiagniecia({ s }: { s: StanGry }) {
  const kiedy = new Map(s.osiagniecia.map((o) => [o.id, o.rok]));
  return (
    <Panel tytul="Osiągnięcia" obok={<b>{kiedy.size} z {Object.keys(OSIAGNIECIA).length}</b>}>
      <ul className="osiagniecia">{(Object.keys(OSIAGNIECIA) as Osiagniecie[]).map((id) => (
        <li key={id} className={kiedy.has(id) ? 'zdobyte' : ''}><strong>{OSIAGNIECIA[id].nazwa}</strong><span>{OSIAGNIECIA[id].opis}</span><small>{kiedy.has(id) ? `Zdobyte w sezonie ${nazwaSezonu(kiedy.get(id)!)}` : 'Jeszcze nie'}</small></li>
      ))}</ul>
    </Panel>
  );
}

const LOS: Record<LosDawnego, string> = { gra: 'gra', trener: 'trenuje dzieci', firma: 'prowadzi firmę', kibic: 'siedzi na trybunie', odpoczywa: 'odpoczywa', sztab: 'pracuje w naszym sztabie', unas: 'znowu gra u nas' };
const ROZSTANIE: Record<Dawny['powod'], string> = { zwolniony: 'zwolniony', sprzedany: 'sprzedany', umowa: 'skończyła się umowa', koniec: 'skończył karierę', odszedl: 'sam odszedł', pozegnany: 'mecz pożegnalny' };
const PAMIEC = { cieple: ['plus', 'dobra'], zimne: ['minus', 'żal'], obojetne: ['', 'obojętna'] } as const;
/** Kto od nas odszedł, co teraz robi i jak nas wspomina. */
function Dawni({ s }: { s: StanGry }) {
  return (
    <Panel tytul="Dawni zawodnicy">
      {s.dawni.length ? <div className="przewijana"><table className="dane dawni"><thead><tr><th scope="col">Zawodnik</th><th scope="col">Dorobek</th><th scope="col">Odejście</th><th scope="col">Teraz</th><th scope="col">Pamięć</th></tr></thead>
        <tbody>{s.dawni.map((d) => {
          const [los, [ton, opis]] = [losDawnego(s, d), PAMIEC[uczucieDawnego(d)]];
          const gdzie = s.zawodnicy[d.id]?.klubId;
          return <tr key={d.id}><td><b>{d.nazwa}</b><small>{d.klub}</small></td><td>{opisDorobku(d)}</td><td>{nazwaSezonu(d.rok)}<small>{ROZSTANIE[d.powod]}{d.prezent === 'numer' && ', numer zastrzeżony'}</small></td><td>{LOS[los]}{los === 'gra' && gdzie && <small>{pelnaNazwa(klub(s, gdzie))}</small>}</td><td className={ton}>{opis}</td></tr>;
        })}</tbody></table></div> : <p className="cichy">Kto rozegra u nas {POWROTY.odMeczow} meczów i odejdzie, ten trafi na tę listę. Może kiedyś wróci: jako rywal, trener albo sponsor. Zapamięta, jak go pożegnaliśmy.</p>}
    </Panel>
  );
}

/** Co działo się na świecie i u nas, sezon po sezonie. */
function Kartki({ s }: { s: StanGry }) {
  const sezony = kartki(s);
  if (!sezony.length) return null;
  return (
    <Panel tytul="Kartki z kalendarza" klasa="kartki">
      {sezony.map(({ rok, wpisy }, i) => (
        <details key={rok} open={i === 0}><summary><b>{nazwaSezonu(rok)}</b></summary>
          <ul>{wpisy.map((w) => <li key={w.tekst} className={w.nasze ? 'nasze' : ''}><small>{miesiac(w.tydzien)} {rokKalendarzowy(rok, w.tydzien)}{w.nasze && ', u nas'}</small>{w.tekst}</li>)}</ul></details>
      ))}
    </Panel>
  );
}

export function Historia({ s }: { s: StanGry }) {
  const k = mojKlub(s);
  const mistrzowie = [...s.archiwum].reverse().map((a) => ({ rok: a.rok, liga: a.ligi.find((l) => l.poziom === 1)! })).filter((x) => x.liga);
  return (
    <Podstrony klucz="historia" strony={[
      ['Kariera', <div className="siatka historia"><Panel tytul="Kariera trenera">
        {s.kariera.length ? <><Droga wpisy={s.kariera} />
          <table className="dane"><thead><tr><th scope="col">Sezon</th><th scope="col">Klub</th><th scope="col">Liga</th><th scope="col">Miejsce</th><th scope="col">Punkty</th><th scope="col">Wydarzenie</th></tr></thead>
            <tbody>{[...s.kariera].reverse().map((w, i) => <tr key={i}><td>{nazwaSezonu(w.rok)}</td><td>{w.klub}</td><td>{nazwaLigi({ poziom: w.poziom, zagranica: w.kraj })}</td><td className="wazna">{w.miejsce}</td><td>{w.punkty}</td><td>{w.kraj && w.wydarzenie === 'mistrzostwo' ? `★ mistrzostwo: ${KRAJE[w.kraj].nazwa}` : WYDARZENIE[w.wydarzenie]}</td></tr>)}</tbody></table></>
          : <p>Pierwszy sezon jeszcze trwa. Tutaj pojawi się droga klubu przez ligi.</p>}
      </Panel>
      <div className="kolumna">
        <Panel tytul={`${pelnaNazwa(k)}`}><p>{k.zagranica ? 'Mistrzostwa kraju' : 'Mistrzostwa Polski'}: {k.tytuly}. Reputacja: {Math.round(k.reputacja)} na 100.</p>
          <p>Puchary gminne: {s.puchary.some((p) => !p.kraj) ? s.puchary.filter((p) => !p.kraj).map((p) => `${nazwaSezonu(p.rok)} (${p.klub})`).join(', ') : 'jeszcze żadnego'}.</p>
          {s.puchary.some((p) => p.kraj) && <p>Puchary krajowe za granicą: {s.puchary.filter((p) => p.kraj).map((p) => `${KRAJE[p.kraj!].puchar} ${nazwaSezonu(p.rok)} (${p.klub})`).join(', ')}.</p>}
          {s.pucharyHali.length > 0 && <p>Turnieje w hali: {s.pucharyHali.map((p) => `zima ${p.rok + 1} (${p.klub})`).join(', ')}.</p>}</Panel>
        {s.pucharyEuropy.length > 0 && <Panel tytul="Trofea z zagranicy"><ul className="krotka">{s.pucharyEuropy.map((p) => <li key={p.rok}>{nazwaSezonu(p.rok)}: {PUCHARY_EUROPY[p.typ].nazwa} ({p.klub})</li>)}</ul></Panel>}
      </div></div>],
      ['Osiągnięcia', <Osiagniecia s={s} />],
      ['Kronika', <div className="obok-siebie"><div className="kolumna"><Kronika s={s} /><Dawni s={s} /></div>
        <Panel tytul="Mistrzowie Polski">
          {mistrzowie.length ? <table className="dane"><tbody>{mistrzowie.map(({ rok, liga }) => <tr key={rok}><td>{nazwaSezonu(rok)}</td><td>{pelnaNazwa(klub(s, liga.tabela[0]![0]))}</td><td>{liga.krol && `król strzelców: ${liga.krol.nazwa}, ${liga.krol.gole}`}</td></tr>)}</tbody></table> : <p className="cichy">Pierwszego mistrza poznamy po sezonie.</p>}
        </Panel>
      </div>],
      ['Kalendarz', <div className="kolumna"><Kartki s={s} />
        {s.turnieje.length > 0 && <Panel tytul="Wielkie turnieje"><ul className="krotka">{[...s.turnieje].reverse().map((x) => { const t = turniejRoku(s.seed, x.rok)!; return <li key={x.rok}><span>{NAZWA_TURNIEJU[t.typ]} {x.rok}: {t.final[0]}{x.kadrowicz && `. W kadrze: ${x.kadrowicz}`}</span> <b>{x.trafione === null ? 'bez kuponu' : `kupon ${x.trafione} z 3`}</b></li>; })}</ul></Panel>}
      </div>],
    ]} />
  );
}

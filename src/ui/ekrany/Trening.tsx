import { TRENING, ZGRANIE } from '../../config/zawodnicy.ts';
import { OPIS_TRENINGU } from '../../content/taktyka.ts';
import { pracujeNaZmiany, szansaObecnosci } from '../../sim/club/trening.ts';
import { srednia } from '../../sim/liczby.ts';
import { nazwaZawodnika, silaZawodnika } from '../../sim/model/zawodnik.ts';
import { CECHY, type RodzajTreningu, type StanGry } from '../../sim/model/typy.ts';
import { mojaKadra, mojKlub } from '../../sim/stan.ts';
import { useGra } from '../../state/gra.ts';
import { CECHA, TRENING_NAZWA, x1 } from '../format.ts';
import { Skutki, znaczek } from '../skutki.tsx';
import { Panel, Pasek, Stan, ZnakPozycji } from '../wspolne.tsx';
import { Podstrony } from '../podstrony.tsx';
import { Nauka } from '../warsztat.tsx';
import { Trend } from './Kadra.tsx';

export function Trening({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  const k = mojKlub(s);
  const kz = mojaKadra(s);
  const kondycja = srednia(kz.map((z) => z.kondycja));
  return (
    <Podstrony klucz="trening" strony={[
      ['Plan', <div className="kolumna">
        <Panel tytul="Plan na ten tydzień">
          <div className="wybory treningi" role="group" aria-label="Rodzaj treningu">
            {(Object.keys(TRENING) as RodzajTreningu[]).map((t) => {
              const c = TRENING[t].koszt;
              return (
                <button type="button" key={t} aria-pressed={k.trening === t} onClick={() => zrob({ typ: 'ustawTrening', trening: t })}>
                  <strong>{TRENING_NAZWA[t]}</strong><span>{OPIS_TRENINGU[t]}</span>
                  <Skutki lista={[znaczek('kondycja', `Kondycja ${c > 0 ? '−' : '+'}${Math.abs(c)}`, -c), ...(TRENING[t].morale > 0 ? [znaczek('morale', `Morale +${TRENING[t].morale}`, 1)] : []), ...(t === 'taktyka' ? [znaczek('sila', `Siła w meczu +${x1(ZGRANIE)}`, 1)] : []), ...(t === 'stale' ? [znaczek('inne', `Wyćwiczenie ${Math.round(s.stale)} na 100`)] : [])]} />
                </button>
              );
            })}
          </div>
          <p className="cichy">Średnia kondycja kadry: {Math.round(kondycja)}. {kondycja < 70 ? 'Drużyna jest zmęczona, warto zwolnić.' : 'Drużyna jest wypoczęta.'} Wybór zostaje do odwołania.</p>
        </Panel>
        <Nauka s={s} />
      </div>],
      ['Postępy', <div className="siatka trening">
        <Panel tytul="Średnie cechy drużyny od początku sezonu">
          <table className="cechy"><tbody>{CECHY.map((c) => {
            const grupa = c === 'bramkarstwo' ? kz.filter((z) => z.pozycja === 'BR') : kz.filter((z) => z.pozycja !== 'BR');
            const teraz = srednia(grupa.map((z) => z.cechy[c]));
            const d = teraz - srednia(grupa.map((z) => (z.cechyStart ?? z.cechy)[c]));
            return <tr key={c}><th scope="row">{CECHA[c]}</th><td><span className="skala"><span style={{ left: 0, width: `${teraz}%` }} /></span></td><td className="wazna">{x1(teraz)}</td><td className={d > 0.05 ? 'plus' : d < -0.05 ? 'minus' : 'cichy'}>{d > 0.05 ? '▲ +' : d < -0.05 ? '▼ ' : '= '}{x1(d)}</td></tr>;
          })}</tbody></table>
        </Panel>
      <Panel tytul="Kto jak pracuje">
        <table className="dane z-nazwiskiem">
          <thead><tr><th scope="col">Poz.</th><th scope="col">Zawodnik</th><th scope="col">Wiek</th><th scope="col">Siła</th><th scope="col">6 tygodni</th><th scope="col">Kondycja</th><th scope="col">Obecność</th><th scope="col">Stan</th></tr></thead>
          <tbody>{[...kz].sort((a, b) => (b.potencjal - silaZawodnika(b)) - (a.potencjal - silaZawodnika(a))).map((z) => (
            <tr key={z.id}><td><ZnakPozycji p={z.pozycja} /></td><td>{nazwaZawodnika(z)}</td><td>{z.wiek}</td><td className="wazna">{x1(silaZawodnika(z))}</td><td><Trend z={z} /></td><td><Pasek x={z.kondycja} opis="Kondycja" zle={50} /></td>
              <td>{Math.round(szansaObecnosci(z) * 100)}%{pracujeNaZmiany(z) && <small>zmiany: {z.zawod}</small>}</td><td><Stan z={z} /></td></tr>
          ))}</tbody>
        </table>
      </Panel>
    </div>],
    ]} />
  );
}

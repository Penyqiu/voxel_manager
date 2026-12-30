import { EUROPA } from '../../config/kariera.ts';
import { PUCHARY_EUROPY, RUNDY_EUROPY } from '../../content/kariera.ts';
import { FINAL, wGrupie } from '../../sim/season/europa.ts';
import type { StanGry } from '../../sim/model/typy.ts';
import { klub, pelnaNazwa } from '../../sim/stan.ts';
import { opisTygodnia } from '../format.ts';

export function PucharZagraniczny({ s }: { s: StanGry }) {
  const e = s.europa;
  if (!e) return <p>W tym sezonie nie gramy za granicą. Mistrz najwyższej ligi dostaje miejsce w Pucharze Mistrzów, a drugi i trzeci klub w Pucharze Kontynentu.</p>;
  const stan = { trwa: wGrupie(e.runda) ? `Mamy ${e.punkty} pkt, awans daje ${EUROPA.awansOd}.` : `Przed nami ${RUNDY_EUROPY[e.runda]}.`, odpadl: 'Odpadliśmy.', wygrany: 'Puchar jest nasz!' }[e.stan];
  return (
    <>
      <p className="cichy">Cztery mecze jesienią, a od ćwierćfinału jeden mecz decyduje o wszystkim. Gramy w środku tygodnia, przed ligą. Daleki wyjazd kosztuje siły, ale nagrody są duże. <b>{stan}</b></p>
      <div className="tabela">
        <p className="pasek-tabeli"><span>{PUCHARY_EUROPY[e.typ].nazwa.toUpperCase()}</span><span>{wGrupie(e.stan === 'odpadl' ? e.runda - 1 : e.runda) ? 'FAZA GRUPOWA' : 'FAZA PUCHAROWA'}</span></p>
        <table><tbody>{EUROPA.tygodnie.map((tydzien, i) => {
          const m = e.mecze.find((x) => x.kolejka === i + 1);
          const strona = (id: number) => { const k = klub(s, id); return <>{pelnaNazwa(k)} {'kraj' in k && <span className="liga-skrot">({String(k.kraj)})</span>}</>; };
          return (
            <tr key={tydzien} className={m && !m.wynik && e.stan === 'trwa' ? 'moj' : ''}>
              <td className="lewo">{i + 1 === FINAL ? 'finał, neutralne boisko' : RUNDY_EUROPY[i + 1]}</td>
              {m ? <><td className="lewo">{strona(m.dom)}</td><td className="pkt">{m.wynik ? `${m.wynik.join(':')}${m.karne ? ` k. ${m.karne.join(':')}` : ''}` : '-:-'}</td><td className="lewo">{strona(m.gosc)}</td></>
                : <td className="lewo" colSpan={3}>{e.stan === 'trwa' ? 'rywal po losowaniu' : 'bez nas'}</td>}
              <td className="lewo">{opisTygodnia(tydzien)}</td>
            </tr>
          );
        })}</tbody></table>
      </div>
    </>
  );
}

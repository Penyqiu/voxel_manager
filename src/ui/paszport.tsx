import { OPIS_PIECZATKI } from '../content/paszport.ts';
import { KRAJE } from '../content/zagranica.ts';
import { maPieczatke } from '../sim/club/paszport.ts';
import { KRAJE_ID, PIECZATKI, type StanGry } from '../sim/model/typy.ts';
import { nazwaLigi, nazwaSezonu } from '../sim/stan.ts';
import { POZIOM_KRAJU } from '../config/zagranica.ts';
import { Panel } from './wspolne.tsx';

/** Paszport trenera: strona na kraj, sześć pieczątek do zebrania. */
export function Paszport({ s }: { s: StanGry }) {
  return (
    <Panel tytul="Paszport trenera" klasa="paszport" obok={<b>{s.pieczatki.length} z {KRAJE_ID.length * PIECZATKI.length}</b>}>
      <p className="cichy">Pieczątki zostają na całą karierę. Pracę za granicą proponują po sezonie, gdy masz renomę i spełniasz cele zarządu.</p>
      <div className="strony-paszportu">{KRAJE_ID.map((kraj) => {
        const ile = s.pieczatki.filter((p) => p.kraj === kraj).length;
        return (
          <section key={kraj} className={ile ? 'bylem' : ''} aria-label={KRAJE[kraj].nazwa}>
            <h3>{KRAJE[kraj].nazwa} <small>{ile} z {PIECZATKI.length}</small></h3>
            <p className="cichy">{nazwaLigi({ poziom: POZIOM_KRAJU[kraj], zagranica: kraj })}</p>
            <ul>{PIECZATKI.map((za) => {
              const mam = maPieczatke(s, kraj, za);
              const o = OPIS_PIECZATKI[za];
              return <li key={za} className={`pieczatka ${za} ${mam ? 'wbita' : ''}`} title={mam ? `Wbita w sezonie ${nazwaSezonu(mam.rok)}` : o.jak}><b aria-hidden="true">{o.znak}</b><span>{o.nazwa}</span><small>{mam ? nazwaSezonu(mam.rok) : <span className="ukryte">brak. {o.jak}</span>}</small></li>;
            })}</ul>
          </section>
        );
      })}</div>
      <details><summary>Skąd wziąć pieczątki</summary><ul className="krotka">{PIECZATKI.map((za) => <li key={za}><b>{OPIS_PIECZATKI[za].nazwa}:</b> {OPIS_PIECZATKI[za].jak}</li>)}</ul></details>
    </Panel>
  );
}

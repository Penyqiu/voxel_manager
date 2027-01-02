import { useMemo, useState } from 'react';
import { LIGI, PIERWSZY_ROK } from '../../config/ligi.ts';
import { KRAJE } from '../../content/zagranica.ts';
import { KRAJE_ID, type Kraj, type StanGry } from '../../sim/model/typy.ts';
import { strzelcy } from '../../sim/season/tabela.ts';
import { klubZagraniczny, krajGracza, ligiKraju, mistrzKraju, tabelaKraju } from '../../sim/season/zagranica.ts';
import { nazwaZawodnika } from '../../sim/model/zawodnik.ts';
import { klub, mojKlub, najwyzszaLiga, nazwaLigi, nazwaSezonu, pelnaNazwa } from '../../sim/stan.ts';
import { Herb } from '../herb.tsx';
import { Panel, Zakladki } from '../wspolne.tsx';
import { strefa, TabelaLigowa } from './Liga.tsx';

/** Osiem krajów po dwie ligi. Kraj, w którym pracujemy, ma pełne tabele, a pozostałe same miejsca i punkty. */
export function LigiZagraniczne({ s, wybierz }: { s: StanGry; wybierz: (id: number) => void }) {
  const nasz = krajGracza(s);
  const [kraj, setKraj] = useState<Kraj>(nasz ?? 'czechy');
  const [druga, setDruga] = useState(!!nasz && !najwyzszaLiga(mojKlub(s)));
  const poziom = ligiKraju(kraj)[druga ? 1 : 0];
  const wiersze = useMemo(() => tabelaKraju(s, kraj, poziom), [s, kraj, poziom]);
  const mistrzowie = useMemo(() => Array.from({ length: Math.min(8, s.sezon.rok - PIERWSZY_ROK) }, (_, i) => s.sezon.rok - 1 - i).map((rok) => ({ rok, klub: mistrzKraju(s, kraj, rok) })), [s, kraj]);
  const { nazwa } = KRAJE[kraj];
  const liga = nazwaLigi({ poziom, zagranica: kraj });
  const krol = kraj === nasz ? strzelcy(s, poziom, 10, kraj) : [];
  return (
    <>
      <Zakladki nazwa="Kraj" opcje={KRAJE_ID.map((k) => [k, `${KRAJE[k].nazwa}${k === nasz ? ' (nasza)' : ''}`] as const)} wybrana={kraj} ustaw={setKraj} />
      <Zakladki nazwa="Liga" opcje={[[0, KRAJE[kraj].liga], [1, KRAJE[kraj].druga]] as const} wybrana={druga ? 1 : 0} ustaw={(x) => setDruga(x === 1)} />
      <div className="siatka liga">
        <div className="kolumna">
          {kraj === nasz ? <TabelaLigowa s={s} poziom={poziom} kraj={kraj} wiersze={wiersze} wybierz={wybierz} /> : (
            <div className="tabela">
              <p className="pasek-tabeli"><span>{liga}</span><span>tabela</span></p>
              <table>
                <thead><tr><th scope="col">M</th><th scope="col" className="lewo">Klub</th><th scope="col"><abbr title="Mecze">Me</abbr></th><th scope="col">Gole</th><th scope="col"><abbr title="Punkty">Pkt</abbr></th><th scope="col"><span className="ukryte">Strefa</span></th></tr></thead>
                <tbody>{wiersze.map((w, i) => {
                  const k = klubZagraniczny(s.seed, kraj, w.klub);
                  const st = strefa(poziom, i + 1, kraj);
                  return <tr key={w.klub} className={st?.klasa ?? ''}><td>{i + 1}</td><td className="lewo"><span className="z-herbem"><Herb k={k} barwy={k.barwy} rozmiar={20} />{pelnaNazwa(k)}</span></td><td>{w.mecze}</td><td>{w.goleZa}:{w.golePrzeciw}</td><td className="pkt">{w.punkty}</td><td className="lewo strefa">{st && `${st.znak} ${st.opis}`}</td></tr>;
                })}</tbody>
              </table>
            </div>
          )}
        </div>
        <div className="kolumna">
          <Panel tytul={nazwa}>
            <p>Poziom i pieniądze jak w polskiej lidze: {LIGI[poziom].nazwa}. {druga ? 'Dwa pierwsze kluby awansują, a niżej nie ma już dokąd spaść.' : 'Pierwszy jest mistrzem, dwa ostatnie spadają.'} {KRAJE[kraj].puchar} łączy obie ligi.</p>
            <p className="cichy">{kraj === nasz ? 'Tutaj teraz pracujesz.' : 'Propozycje z zagranicy przychodzą po sezonie, gdy masz renomę i spełniasz cele zarządu.'}</p>
          </Panel>
          {krol.length > 0 && <div className="tabela"><p className="pasek-tabeli"><span>Najlepsi strzelcy</span><span>{liga}</span></p><table><tbody>{krol.map((w) => <tr key={w.zawodnik} className={w.klub === s.klubGracza ? 'moj' : ''}><td className="pkt">{w.gole}</td><td className="lewo">{nazwaZawodnika(s.zawodnicy[w.zawodnik]!)}</td><td className="lewo">{klub(s, w.klub).nazwa}</td></tr>)}</tbody></table></div>}
          <Panel tytul="Ostatni mistrzowie">{mistrzowie.length ? <ul className="krotka">{mistrzowie.map((m) => <li key={m.rok}>{nazwaSezonu(m.rok)}: <b>{m.klub}</b></li>)}</ul> : <p className="cichy">Pierwszego mistrza poznamy po sezonie.</p>}</Panel>
        </div>
      </div>
    </>
  );
}

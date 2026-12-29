import { PUCHAR } from '../../config/klub.ts';
import { LIGI } from '../../config/ligi.ts';
import type { Mecz, StanGry } from '../../sim/model/typy.ts';
import { meczeRundy, nazwaPucharu, nazwaRundy } from '../../sim/season/puchar.ts';
import { klub, pelnaNazwa } from '../../sim/stan.ts';
import { opisTygodnia, zl } from '../format.ts';

const wynik = (m: Mecz): string => (m.wynik ? `${m.wynik.join(':')}${m.karne ? ` k. ${m.karne.join(':')}` : ''}${m.walkower ? ' wo.' : ''}` : '-:-');

export function PucharGminny({ s }: { s: StanGry }) {
  const p = s.puchar;
  const kraj = klub(s, s.klubGracza).zagranica;
  if (!p) return <p>{nazwaPucharu(s)} ruszy od następnego sezonu.</p>;
  const strona = (id: number) => <>{pelnaNazwa(klub(s, id))} {!kraj && <span className="liga-skrot">({LIGI[klub(s, id).poziom].nazwa})</span>}</>;
  return (
    <>
      <p className="cichy">{kraj ? 'Dziesięć klubów, jeden mecz w rundzie. Cztery ostatnie z poprzedniego sezonu grają rundę wstępną, reszta ma wolny los. Po remisie decydują karne.' : 'Szesnaście klubów z czterech sąsiednich lig, jeden mecz w rundzie. Gospodarzem jest klub z niższej ligi, a po remisie decydują karne.'}{p.zwyciezca !== null && <> <b>Puchar zdobywa {pelnaNazwa(klub(s, p.zwyciezca))}.</b></>}</p>
      <div className="siatka dwie puchar">
        {[1, 2, 3, 4].map((r) => {
          const mecze = meczeRundy(p, r);
          return (
            <div className="tabela" key={r}>
              <p className="pasek-tabeli"><span>{nazwaRundy(s, r).toUpperCase()}</span><span>NAGRODA {zl(LIGI[klub(s, s.klubGracza).poziom].przychod * PUCHAR.nagrody[r - 1]!)}</span></p>
              {mecze.length ? <table><tbody>{mecze.map((m) => (
                <tr key={m.id} className={m.dom === s.klubGracza || m.gosc === s.klubGracza ? 'moj' : ''}><td className="lewo">{strona(m.dom)}</td><td className="pkt">{wynik(m)}</td><td className="lewo">{strona(m.gosc)}</td></tr>
              ))}</tbody></table> : <p>Pary po losowaniu. {opisTygodnia(PUCHAR.tygodnie[r - 1]!)}.</p>}
            </div>
          );
        })}
      </div>
    </>
  );
}

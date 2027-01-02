import { CoJesli } from '../coJesli.tsx';
import { useState } from 'react';
import { JUNIORZY } from '../../config/zawodnicy.ts';
import { OPIS_CHARAKTERU } from '../../content/ludzie.ts';
import { klubNaOgranie, powodBezOddania } from '../../sim/club/wypozyczenia.ts';
import { cenaJuniora, kupiecJuniora } from '../../sim/club/juniorzy.ts';
import { nazwaZawodnika, silaZawodnika } from '../../sim/model/zawodnik.ts';
import type { StanGry } from '../../sim/model/typy.ts';
import { pelnaNazwa } from '../../sim/stan.ts';
import { useGra } from '../../state/gra.ts';
import { zl } from '../format.ts';
import { Rezerwy } from '../zarzad.tsx';
import { Panel, Potwierdz, ZnakPozycji } from '../wspolne.tsx';
import { Trend } from './Kadra.tsx';

const zapas = (x: number): string => (x > 14 ? 'wielki talent' : x > 8 ? 'duży zapas' : x > 3 ? 'może jeszcze urosnąć' : 'blisko szczytu');

export function Juniorzy({ s }: { s: StanGry }) {
  const { zrob, powiedz } = useGra();
  const [sprzedaz, setSprzedaz] = useState<number | null>(null);
  const lista = [...s.akademia].sort((a, b) => silaZawodnika(b) - silaZawodnika(a));
  const doSprzedania = lista.find((z) => z.id === sprzedaz);
  return (
    <>
    <Panel tytul={`Juniorzy: ${lista.length} z ${JUNIORZY.miejsc} miejsc`} obok={<span className="cichy">Pod opieką trenera: {s.podOpieka.length} z {JUNIORZY.podOpieka}</span>}>
      <p className="cichy">Junior pod Twoją opieką rośnie szybciej. Oddany na ogranie gra co tydzień w innym klubie i wraca po sezonie. Nowi przychodzą latem. Kto po sezonie skończy {JUNIORZY.odchodziOd} lat i nie trafi do kadry, odejdzie za darmo.</p>
      {lista.length ? (
        <table className="dane karty">
          <thead><tr><th scope="col">Poz.</th><th scope="col">Junior</th><th scope="col">Wiek</th><th scope="col">Siła</th><th scope="col">Trend</th><th scope="col">Rozwój</th><th scope="col">Pod opieką</th><th scope="col"><span className="ukryte">Akcje</span></th></tr></thead>
          <tbody>{lista.map((z) => (
            <tr key={z.id}>
              <td><ZnakPozycji p={z.pozycja} /></td>
              <td>{nazwaZawodnika(z)}<small title={OPIS_CHARAKTERU[z.charakter].opis}>{OPIS_CHARAKTERU[z.charakter].nazwa}</small></td>
              <td data-l="Wiek">{z.wiek}{z.wiek >= JUNIORZY.odchodziOd - 1 && <small>ostatni sezon</small>}</td><td data-l="Siła" className="wazna">{Math.round(silaZawodnika(z))}</td><td data-l="Trend"><Trend z={z} /></td>
              <td data-l="Rozwój">{zapas(z.potencjal - silaZawodnika(z))}</td>
              <td data-l="Pod opieką"><input type="checkbox" aria-label={`Pod opieką: ${nazwaZawodnika(z)}`} checked={s.podOpieka.includes(z.id)} onChange={(e) => zrob({ typ: 'opiekaNadJuniorem', junior: z.id, wlacz: e.target.checked })} /></td>
              <td><span className="w-rzedzie">
                <button type="button" onClick={() => { if (!zrob({ typ: 'juniorDoKadry', junior: z.id }).blad) powiedz(`${nazwaZawodnika(z)} jest w pierwszej drużynie.`); }}>Do kadry</button>
                <button type="button" title={powodBezOddania(s, z) ?? `Do końca sezonu: ${pelnaNazwa(klubNaOgranie(s, z)!)}`} aria-disabled={powodBezOddania(s, z) ? true : undefined} onClick={() => zrob({ typ: 'oddajNaOgranie', zawodnik: z.id })}>Na ogranie</button>
                <button type="button" onClick={() => setSprzedaz(z.id)}>Sprzedaj za {zl(cenaJuniora(s, z))}</button>
              </span></td>
            </tr>
          ))}</tbody>
        </table>
      ) : <p>Na razie nikt tu nie trenuje. Latem zgłoszą się nowi chłopcy ze wsi.</p>}
      {doSprzedania && <Potwierdz tytul="Sprzedać juniora?" tak="Sprzedaj" tekst={<><p>{nazwaZawodnika(doSprzedania)} przejdzie do klubu {pelnaNazwa(kupiecJuniora(s, doSprzedania))}. Na konto wpłynie {zl(cenaJuniora(s, doSprzedania))}. Tego nie da się cofnąć.</p><CoJesli s={s} teraz={cenaJuniora(s, doSprzedania)} /></>} naNie={() => setSprzedaz(null)}
        naTak={() => { setSprzedaz(null); zrob({ typ: 'sprzedajJuniora', junior: doSprzedania.id }); }} />}
    </Panel>
    <Rezerwy s={s} />
    </>
  );
}

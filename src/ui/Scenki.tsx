import { useState } from 'react';
import type { EkranPrzelomowy, StanGry } from '../sim/model/typy.ts';
import { bezRuchu } from '../state/ustawienia.ts';
import { wygladCeremonii, wygladSzatni } from '../state/widokKlubu.ts';
import { CeremoniaScena, type OpcjeCeremonii } from '../view3d/ceremonia.ts';
import { maWebGL } from '../view3d/scena.ts';
import { SzatniaScena, type OpcjeSzatni } from '../view3d/szatnia.ts';
import { PlotnoSceny } from './Plotno.tsx';

const szatnia = (c: HTMLCanvasElement, o: OpcjeSzatni): SzatniaScena => new SzatniaScena(c, o);
const ceremonia = (c: HTMLCanvasElement, o: OpcjeCeremonii): CeremoniaScena => new CeremoniaScena(c, o);
const klatka = (): null => null;

/** Szatnia i ceremonia ładują się dopiero wtedy, gdy są potrzebne. Bez karty graficznej po prostu ich nie ma. */
export function Szatnia3d({ s, opis }: { s: StanGry; opis: string }) {
  const [jest, setJest] = useState(maWebGL);
  return jest ? <div className="szatnia3d"><PlotnoSceny tworz={szatnia} opcje={wygladSzatni(s, !bezRuchu())} klatka={klatka} naBlad={() => setJest(false)} opis={opis} /></div> : null;
}

export function Ceremonia({ s, e }: { s: StanGry; e: EkranPrzelomowy }) {
  const [jest, setJest] = useState(maWebGL);
  return jest ? <div className="ceremonia"><PlotnoSceny tworz={ceremonia} opcje={wygladCeremonii(s, e, !bezRuchu())} klatka={klatka} naBlad={() => setJest(false)} opis="Drużyna z pucharem jedzie na przyczepie przez wieś" /></div> : null;
}

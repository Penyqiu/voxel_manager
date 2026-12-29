import { useState } from 'react';
import { barwyKlubu } from '../sim/club/sponsorzy.ts';
import type { StanGry, Zawodnik } from '../sim/model/typy.ts';
import { klub } from '../sim/stan.ts';
import { bezRuchu, useUstawienia } from '../state/ustawienia.ts';
import { wygladPilkarza } from '../state/widokMeczu.ts';
import { FigurkaScena, type OpcjeFigurki } from '../view3d/figurka.ts';
import { maWebGL } from '../view3d/scena.ts';
import { Buzia } from './obrazki.tsx';
import { PlotnoSceny } from './Plotno.tsx';

const tworz = (c: HTMLCanvasElement, o: OpcjeFigurki): FigurkaScena => new FigurkaScena(c, o);
const klatka = (): null => null;

/** Zawodnik w stroju klubu, w 3D. Bez karty graficznej zostaje duży portret. */
export function Figurka({ s, z }: { s: StanGry; z: Zawodnik }) {
  const grafika = useUstawienia((u) => u.grafika);
  const [bez3d, setBez3d] = useState(() => grafika === 'tekst' || !maWebGL());
  const barwy = z.klubId ? barwyKlubu(s, klub(s, z.klubId)) : { koszulka: '#6b6480', dodatek: '#ffffff', spodenki: '#3a3350', wzor: 'gladkie' as const };
  if (bez3d) return <div className="figurka"><Buzia z={z} rozmiar={150} barwy={barwy} /></div>;
  return <div className="figurka"><PlotnoSceny tworz={tworz} opcje={{ wyglad: wygladPilkarza(z, barwy, 0, z.pozycja === 'BR', s.sezon.rok), ruch: !bezRuchu(), morale: z.morale }} klatka={klatka} naBlad={() => setBez3d(true)} opis="Zawodnik w stroju klubu" /></div>;
}

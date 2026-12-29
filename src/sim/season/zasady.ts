import { PRZEPISY as P } from '../../config/epoka.ts';
import type { Poziom, ZasadyMeczu } from '../model/typy.ts';

/** Przepisy, które obowiązują w tym sezonie na tym poziomie. */
export const zasadyMeczu = (rok: number, poziom: Poziom): ZasadyMeczu => ({
  zmian: rok >= P.zmian.od ? P.zmian.teraz : P.zmian.dawniej, pianka: rok >= P.pianka.od, wideo: rok >= P.wideo.od && poziom <= P.wideo.poziom,
});

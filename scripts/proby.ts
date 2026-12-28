import type { Poziom, Trudnosc } from '../src/sim/model/typy.ts';
import { mojKlub } from '../src/sim/stan.ts';
import { silaKlubu } from '../src/sim/club/transfery.ts';
import { LIGI } from '../src/config/ligi.ts';
import { kariera, losowy, rozsadny } from './automat.ts';
import { obslugujZadania } from './rownolegle.ts';

export interface ZadanieProby { seed: string; gracz: 'rozsadny' | 'losowy'; sezony: number; trudnosc?: Trudnosc }
export interface WynikProby {
  /** Po ilu sezonach klub gracza znalazł się w Ekstraklasie; null, jeśli nie zdążył. */
  ekstraklasa: number | null;
  koniec: string | null;
  naj: Poziom;
  zwolnienia: number;
  spadki: number;
  sezonow: number;
  slad: string;
  /** Przewaga siły nad średnią ligi na początku kolejnych sezonów. */
  przewaga: number[];
}

export function proba({ seed, gracz, sezony, trudnosc }: ZadanieProby): WynikProby {
  let ekstraklasa: number | null = null;
  const przewaga: number[] = [];
  const s = kariera({
    seed, sezony, ...(trudnosc && { trudnosc }), gracz: gracz === 'rozsadny' ? rozsadny : losowy, losowo: gracz === 'losowy',
    poSezonie: (x) => {
      if (x.koniecGry) return true;
      przewaga.push(silaKlubu(x, mojKlub(x)) - LIGI[mojKlub(x).poziom].sila);
      if (mojKlub(x).poziom === 1) { ekstraklasa = x.kariera.length; return true; }
      return false;
    },
  });
  const ile = (w: string) => s.kariera.filter((k) => k.wydarzenie === w).length;
  return {
    ekstraklasa, koniec: s.koniecGry, naj: Math.min(mojKlub(s).poziom, ...s.kariera.map((k) => k.poziom)) as Poziom,
    zwolnienia: ile('zwolnienie'), spadki: ile('spadek'), sezonow: s.kariera.length,
    slad: s.kariera.map((k) => `${k.poziom}${k.wydarzenie === 'awans' ? '↑' : k.wydarzenie === 'spadek' ? '↓' : k.wydarzenie === 'zwolnienie' ? 'x' : ''}`).join(''),
    przewaga,
  };
}

obslugujZadania(import.meta.url, proba);

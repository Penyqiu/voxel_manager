import { KLUBOW_W_POLSCE } from '../stan.ts';
import { IMIONA, NAZWISKA } from '../../content/ludzie.ts';
import { KRAJE } from '../../content/zagranica.ts';
import { wybierz, type Rng } from '../rng/rng.ts';
import type { Klub, Kraj } from './typy.ts';

/** Imię i nazwisko miejscowego: prezesa, trenera albo kandydata do sztabu. */
export const osoba = (r: Rng, kraj?: Kraj): string => `${wybierz(r, kraj ? KRAJE[kraj].imiona : IMIONA)} ${wybierz(r, kraj ? KRAJE[kraj].nazwiska : NAZWISKA)}`;
/** Kraj klubu o tym numerze; w Polsce brak. */
export const krajKlubu = (kluby: readonly Klub[], id: number): Kraj | undefined => (id > KLUBOW_W_POLSCE ? kluby[id - 1]?.zagranica : undefined);

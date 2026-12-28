import { ODWET as O } from '../../config/kariera.ts';
import { KADRA } from '../../config/zawodnicy.ts';
import { okraglaKwota } from '../liczby.ts';
import { nowyRng, skrot, szansa, wybierz } from '../rng/rng.ts';
import { silaZawodnika } from '../model/zawodnik.ts';
import type { PowodOdwetu, StanGry } from '../model/typy.ts';
import { klub, mojaKadra, mojKlub, oknoTransferowe, pelnaNazwa, wiadomosc } from '../stan.ts';
import { wartosc } from './transfery.ts';

const NAJWIECEJ = 5;

/** Klub zapamiętuje krzywdę. Kluby zagraniczne wyjeżdżają i zapominają. */
export function rozzlosc(s: StanGry, id: number, ile: number, za: PowodOdwetu): void {
  if (id === s.klubGracza || !s.kluby[id - 1]) return;
  s.odwet[id] = { zlosc: Math.min(NAJWIECEJ, (s.odwet[id]?.zlosc ?? 0) + ile), za };
}

/** O ile punktów siły mocniej klub gra przeciwko nam. */
export const silaOdwetu = (s: StanGry, id: number): number => Math.min(O.najwyzej, (s.odwet[id]?.zlosc ?? 0) * O.sila);

/** Po meczu: wygrana rywala wyrównuje rachunki, a nasz pogrom otwiera nowe. */
export function odwetPoMeczu(s: StanGry, id: number, roznica: number): void {
  const o = s.odwet[id];
  if (o && roznica < 0) {
    delete s.odwet[id];
    wiadomosc(s, `${pelnaNazwa(klub(s, id))} wyrównuje rachunki. Teraz jesteście kwita.`, 'zla');
  } else if (o) oslab(s, id, O.pamiec);
  if (roznica >= O.pogromOd) rozzlosc(s, id, O.pogrom, 'pogrom');
}

function oslab(s: StanGry, id: number, mnoznik: number): void {
  const o = s.odwet[id]!;
  o.zlosc *= mnoznik;
  if (o.zlosc < O.zapomina) delete s.odwet[id];
}

export function latoOdwetu(s: StanGry): void {
  for (const id of Object.keys(s.odwet)) oslab(s, +id, O.lato);
}

/** Obrażony klub próbuje zabrać nam kogoś ważnego. Płaci mniej, a odmowa psuje nastrój zawodnika. */
export function podbieranie(s: StanGry): void {
  if (s.oferty.length || !oknoTransferowe(s.sezon.tydzien)) return;
  const r = nowyRng(skrot(s.seed, 'podbieranie', s.sezon.rok, s.sezon.tydzien));
  const p = mojKlub(s).poziom;
  const zli = Object.entries(s.odwet).filter(([, o]) => o.zlosc >= O.podbiera.od).map(([id]) => klub(s, +id)).filter((k) => k.poziom <= p + 1 && k.kadra.length < KADRA.maksimum - 1);
  if (!zli.length || !szansa(r, O.podbiera.szansa)) return;
  const kupiec = wybierz(r, zli);
  const lakome = mojaKadra(s).filter((z) => !z.wypozyczenie && z.wiek < 32).sort((a, b) => silaZawodnika(b) - silaZawodnika(a)).slice(0, 4);
  if (!lakome.length) return;
  const z = wybierz(r, lakome);
  const kwota = okraglaKwota(wartosc(z, p, s.sezon.rok) * O.podbiera.cena);
  if (kwota <= 0 || kwota > kupiec.saldo) return;
  s.oferty.push({ id: s.nastepnyId++, zawodnik: z.id, klub: kupiec.id, kwota, odwet: true });
}

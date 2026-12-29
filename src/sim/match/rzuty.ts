import { RZUTY as R } from '../../config/rzuty.ts';
import { ogranicz } from '../liczby.ts';
import { losInt, nowyRng, skrot, wybierzWazony, type Rng } from '../rng/rng.ts';
import type { MiejsceRzutu, SposobRzutu, StanMeczu, ZawodnikMeczu } from '../model/typy.ts';

const MIEJSCA: readonly MiejsceRzutu[] = [0, 1, 2];

/** Jak często dana osoba wybiera lewo, środek i prawo. Wynika z numeru zawodnika, więc nawyk zostaje na całą karierę. */
export function nawyk(id: number, kto: 'bramkarz' | 'strzelec'): [number, number, number] {
  const r = nowyRng(skrot('nawyk', kto, id));
  const [a, b, c] = R.nawyk;
  return ([[a, b, c], [a, c, b], [b, a, c], [c, a, b], [b, c, a], [c, b, a]] as [number, number, number][])[losInt(r, 0, 5)]!;
}
export const ulubiona = (id: number, kto: 'bramkarz' | 'strzelec'): MiejsceRzutu => nawyk(id, kto).indexOf(R.nawyk[0]) as MiejsceRzutu;

/** Zapis wyboru w decyzji meczu: strzał od 1 do 9, bramkarz od 1 do 3. Zero to brak wyboru. */
export const kodStrzalu = (miejsce: MiejsceRzutu, sposob: SposobRzutu): number => 1 + miejsce * 3 + sposob;
export const kodObrony = (miejsce: MiejsceRzutu): number => 1 + miejsce;

/** Premia za sposób pasujący do strzelca. Suma po trzech sposobach to zero. */
export function premiaSposobu(z: Pick<ZawodnikMeczu, 'cechy'>, sposob: SposobRzutu): number {
  const b = ogranicz((z.cechy.strzal - z.cechy.technika) * R.cecha, -R.cechaMax, R.cechaMax);
  return sposob === 1 ? b : sposob === 2 ? -b : 0;
}

/** Zmiana szansy gola. Bramkarz w dobrej stronie zabiera dwie stawki, w złej oddaje jedną. */
export const zmianaSzansy = (trafil: boolean, stawka: number): number => (trafil ? -2 * stawka : stawka);

export interface Rzut { miejsce: MiejsceRzutu; bramkarz: MiejsceRzutu; sposob: SposobRzutu }

/** Rozstrzyga strony i zwraca nową szansę gola. `kod` pochodzi od gracza: strzela on albo jego bramkarz. */
export function rozegrajRzut(rng: Rng, p: number, kod: number, strzela: boolean, strzelec: ZawodnikMeczu, bramkarz: ZawodnikMeczu | null, wolny: boolean): { p: number; rzut: Rzut } | null {
  if (!Number.isInteger(kod) || kod < 1 || kod > (strzela ? 9 : 3)) return null;
  const los = (id: number, kto: 'bramkarz' | 'strzelec') => { const n = nawyk(id, kto); return wybierzWazony(rng, MIEJSCA, (m) => n[m])!; };
  const miejsce = strzela ? Math.floor((kod - 1) / 3) as MiejsceRzutu : los(strzelec.id, 'strzelec');
  const sposob = strzela ? ((kod - 1) % 3) as SposobRzutu : 0;
  const strona = strzela ? los(bramkarz?.id ?? 0, 'bramkarz') : (kod - 1) as MiejsceRzutu;
  // Przy bardzo pewnym albo bardzo słabym strzelcu stawka maleje, żeby obcięcie szansy nie psuło średniej.
  const granica = (x: number) => Math.min(x, Math.max(0, 0.98 - R.cechaMax - p), Math.max(0, (p - 0.02 - R.cechaMax) / 2));
  const zmiana = wolny
    ? p * R.wolny * (zmianaSzansy(miejsce === strona, R.stawka[sposob]) + premiaSposobu(strzelec, sposob))
    : zmianaSzansy(miejsce === strona, granica(strzela ? R.stawka[sposob] : R.obrona)) + (strzela ? premiaSposobu(strzelec, sposob) : 0);
  return { p: ogranicz(p + zmiana, 0.005, 0.99), rzut: { miejsce, bramkarz: strona, sposob } };
}

/** Rzut, przed którym warto zapytać trenera. */
export interface CzekaRzut { typ: 'karny' | 'wolny' | 'obrona'; strzelec: number; bramkarz: number | null }

export function czekaRzut(st: StanMeczu, strzelecSerii: () => ZawodnikMeczu, wykonawca: (typ: 'karny' | 'wolny') => ZawodnikMeczu, mlody?: number): CzekaRzut | null {
  const strona = st.rzuty?.strona;
  if (strona === undefined || st.koniec) return null;
  const typ = st.nastepna.typ;
  const atak = st.seria ? (st.seria.strzaly[0] === st.seria.strzaly[1] ? st.seria.pierwsza : st.seria.pierwsza === 0 ? 1 : 0) : st.nastepna.druzyna;
  if (atak === -1) return null;
  const o = st.druzyny[atak === 0 ? 1 : 0];
  const bramkarz = o.boisko[0]! >= 0 ? o.zawodnicy[o.boisko[0]!]!.id : null;
  const nasz = atak === strona;
  if (st.seria) return { typ: nasz ? 'karny' : 'obrona', strzelec: strzelecSerii().id, bramkarz };
  if (typ === 'karny') return { typ: nasz ? 'karny' : 'obrona', strzelec: nasz && mlody ? mlody : wykonawca('karny').id, bramkarz };
  if (typ === 'wolny' && nasz && st.druzyny[atak].taktyka.wariantWolnego === 'strzal' && st.moment?.typ !== 'bramkarz') return { typ: 'wolny', strzelec: wykonawca('wolny').id, bramkarz };
  return null;
}

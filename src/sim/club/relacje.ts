import { RELACJE as R } from '../../config/zawodnicy.ts';
import { KAPITAN } from '../../config/warsztat.ts';
import { spokojKapitana, szanowany } from './kapitan.ts';
import { los, nowyRng, skrot, szansa, wybierz, type Rng } from '../rng/rng.ts';
import { nazwaZawodnika } from '../model/zawodnik.ts';
import type { Relacja, StanGry, Zawodnik } from '../model/typy.ts';
import { mojaKadra, wiadomosc, zmienMorale } from '../stan.ts';

const lacza = (r: Relacja, id: number): boolean => r.a === id || r.b === id;
export const relacjeZawodnika = (s: StanGry, id: number): { typ: Relacja['typ']; drugi: number; bracia: boolean }[] =>
  s.relacje.filter((r) => lacza(r, id)).map((r) => ({ typ: r.typ, drugi: r.a === id ? r.b : r.a, bracia: r.bracia === true }));

const ile = (s: StanGry, typ: Relacja['typ']): number => s.relacje.filter((r) => r.typ === typ).length;
const maLidera = (s: StanGry): boolean => mojaKadra(s).some((z) => z.charakter === 'lider');

/** Dwóch zawodników bez wspólnej więzi. Pierwszy pochodzi z podanej grupy, jeśli nie jest pusta. */
function para(s: StanGry, r: Rng, pierwsi: Zawodnik[]): [Zawodnik, Zawodnik] | null {
  const moi = mojaKadra(s);
  const a = wybierz(r, pierwsi.length ? pierwsi : moi);
  const reszta = moi.filter((z) => z.id !== a.id && !s.relacje.some((x) => lacza(x, a.id) && lacza(x, z.id)));
  return reszta.length ? [a, wybierz(r, reszta)] : null;
}

/** Więzi w klubie, który gracz właśnie objął: skłóceni bracia i para przyjaciół. */
export function pierwszeRelacje(s: StanGry): void {
  const r = nowyRng(skrot(s.seed, 'relacje', s.klubGracza, s.sezon.rok));
  s.relacje = [];
  const podstawowi = mojaKadra(s).filter((z) => z.pozycja !== 'BR');
  const bracia = para(s, r, podstawowi);
  if (bracia) {
    const [a, b] = bracia;
    b.nazwisko = a.nazwisko;
    s.relacje.push({ a: a.id, b: b.id, typ: 'klotnia', bracia: true });
  }
  const kumple = para(s, r, mojaKadra(s).filter((z) => z.charakter === 'dusza'));
  if (kumple) s.relacje.push({ a: kumple[0].id, b: kumple[1].id, typ: 'przyjazn' });
}

/** Cotygodniowe życie szatni: nowe kłótnie i przyjaźnie. Własny strumień losu, żeby nie zmieniać innych zdarzeń. */
export function tydzienRelacji(s: StanGry): void {
  s.poRozmowie = false;
  const r = nowyRng(skrot(s.seed, 'szatnia', s.sezon.rok, s.sezon.tydzien));
  const awanturnicy = mojaKadra(s).filter((z) => z.charakter === 'awanturnik');
  const mediator = s.trener.umiejetnosci.includes('mediator') ? 0.5 : 1;
  const [klotnia, przyjazn] = [los(r), los(r)];
  s.relacje = s.relacje.filter((x) => x.typ !== 'klotnia' || x.bracia || !szansa(r, R.samaMija));
  if (klotnia < (awanturnicy.length ? R.klotniaAwanturnik : R.klotnia) * mediator * spokojKapitana(s) && ile(s, 'klotnia') < R.najwiecej) {
    const p = para(s, r, awanturnicy);
    if (p) {
      s.relacje.push({ a: p[0].id, b: p[1].id, typ: 'klotnia' });
      wiadomosc(s, `${nazwaZawodnika(p[0])} i ${nazwaZawodnika(p[1])} nie rozmawiają ze sobą. Razem na boisku grają gorzej.`, 'zla');
    }
  }
  if (przyjazn < R.przyjazn && ile(s, 'przyjazn') < R.najwiecej) {
    const p = para(s, r, mojaKadra(s).filter((z) => z.charakter === 'dusza'));
    if (p) {
      s.relacje.push({ a: p[0].id, b: p[1].id, typ: 'przyjazn' });
      wiadomosc(s, `${nazwaZawodnika(p[0])} i ${nazwaZawodnika(p[1])} zostali kumplami. Razem na boisku rozumieją się bez słów.`, 'dobra');
    }
  }
}

export const szansaZgody = (s: StanGry): number =>
  Math.min(0.95, R.zgoda + (maLidera(s) ? R.zgodaLider : 0) + (szanowany(s) ? KAPITAN.zgoda : 0) + (s.trener.umiejetnosci.includes('mediator') ? R.zgodaMediator : 0));

const ZAJETY = 'W tym tygodniu już z kimś rozmawiałeś. Następna rozmowa za tydzień.';

/** Próba pogodzenia skłóconych. Zwraca wynik albo błąd. */
export function pogodz(s: StanGry, a: number, b: number): { blad: string } | { zgoda: boolean } {
  const i = s.relacje.findIndex((r) => r.typ === 'klotnia' && lacza(r, a) && lacza(r, b));
  if (i < 0) return { blad: 'Ci dwaj nie są skłóceni.' };
  if (s.poRozmowie) return { blad: ZAJETY };
  s.poRozmowie = true;
  const r = nowyRng(skrot(s.seed, 'zgoda', s.sezon.rok, s.sezon.tydzien, a, b));
  const zgoda = szansa(r, szansaZgody(s));
  const obaj = [s.zawodnicy[a]!, s.zawodnicy[b]!];
  for (const z of obaj) zmienMorale(z, zgoda ? 5 : -2);
  if (zgoda) s.relacje.splice(i, 1);
  wiadomosc(s, `${nazwaZawodnika(obaj[0]!)} i ${nazwaZawodnika(obaj[1]!)} ${zgoda ? 'podali sobie ręce.' : 'wyszli z rozmowy jeszcze bardziej obrażeni.'}`, zgoda ? 'dobra' : 'zla');
  return { zgoda };
}

export function porozmawiaj(s: StanGry, id: number): string | null {
  const z = s.zawodnicy[id];
  if (!z || z.klubId !== s.klubGracza) return 'To nie jest zawodnik klubu.';
  if (s.poRozmowie) return ZAJETY;
  s.poRozmowie = true;
  zmienMorale(z, R.rozmowa);
  return null;
}

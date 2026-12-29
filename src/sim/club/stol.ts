import { STOL, WPLYW_PREZESA } from '../../config/zarzad.ts';
import { IMIONA, NAZWISKA } from '../../content/ludzie.ts';
import { LUDZIE_KLUBOW, PO_CZYM_POZNAC } from '../../content/zarzad.ts';
import { ogranicz } from '../liczby.ts';
import { nowyRng, skrot, szansa, wybierz } from '../rng/rng.ts';
import { RUCHY, type RuchPrzyStole, type StanGry, type Stol, type TypRozmowcy, type Zawodnik } from '../model/typy.ts';
import { ksieguj, mojKlub, oknoTransferowe } from '../stan.ts';
import { skalujKwote } from './finanse.ts';

const TYPY: readonly TypRozmowcy[] = ['twardy', 'sentymentalny', 'niecierpliwy', 'chytry'];

/** Kto siedzi po drugiej stronie. Ten sam klub przysyła przez cały sezon tę samą osobę. */
export function rozmowca(s: StanGry, z: Zawodnik): { nazwa: string; kobieta: boolean; typ: TypRozmowcy; poznac: string } {
  const r = nowyRng(skrot(s.seed, 'rozmowca', z.klubId ?? 0, s.sezon.rok));
  const typ = wybierz(r, TYPY);
  const kobieta = szansa(r, 0.3);
  return { typ, kobieta, nazwa: kobieta ? wybierz(r, LUDZIE_KLUBOW) : `${wybierz(r, IMIONA)} ${wybierz(r, NAZWISKA)}`, poznac: wybierz(r, PO_CZYM_POZNAC[typ]) };
}

const NOWY: Stol = { mnoznik: 1, cierpliwosc: STOL.cierpliwosc, stan: 'trwa', log: [] };
export const stolZ = (s: StanGry, id: number): Stol => s.stoly[id] ?? NOWY;
export const mnoznikStolu = (s: Pick<StanGry, 'stoly'>, id: number): number => s.stoly[id]?.mnoznik ?? 1;
export const kosztDodatku = (s: StanGry): number => skalujKwote(STOL.dodatek, mojKlub(s).poziom);

export function powodBezStolu(s: StanGry, z: Zawodnik): string | null {
  if (z.klubId === null) return 'Wolny zawodnik nie ma klubu, z którym można usiąść do stołu.';
  if (z.klubId === s.klubGracza) return 'To nasz zawodnik.';
  if (!s.lista.includes(z.id)) return 'Zawodnik nie jest już dostępny.';
  if (!oknoTransferowe(s.sezon.tydzien)) return 'Okno transferowe jest zamknięte.';
  const t = stolZ(s, z.id);
  return t.stan === 'trwa' ? null : t.stan === 'zerwany' ? 'Rozmowy zerwane do końca sezonu.' : 'Wszystko już ustalone.';
}

/** Szansa ruchu. Gra jej nie pokazuje, bo trzeba poznać rozmówcę po zachowaniu. */
export function szansaRuchu(s: StanGry, z: Zawodnik, ruch: RuchPrzyStole): number {
  const razy = stolZ(s, z.id).log.filter((x) => x.ruch === ruch).length;
  const ulga = (s.trener.umiejetnosci.includes('negocjator') ? STOL.negocjator : 0) + (WPLYW_PREZESA[s.prezes.typ].stol ?? 0);
  return ogranicz((STOL.szansa[rozmowca(s, z).typ][ruch] + ulga) * STOL.powtorka ** razy, 0.03, 0.95);
}

export function ruchPrzyStole(s: StanGry, id: number, ruch: RuchPrzyStole | 'wstan'): string | null {
  const z = s.zawodnicy[id];
  if (!z) return 'Nie ma takiego zawodnika.';
  const powod = powodBezStolu(s, z);
  if (powod) return powod;
  if (ruch !== 'wstan' && !RUCHY.includes(ruch)) return 'Tak się nie rozmawia.';
  const t = structuredClone(stolZ(s, id));
  const r = nowyRng(skrot(s.seed, 'stol', s.sezon.rok, id, t.log.length));
  if (ruch === 'dodatek') {
    const koszt = kosztDodatku(s);
    if (mojKlub(s).saldo < koszt) return 'Klubu nie stać nawet na ziemniaki.';
    ksieguj(s, mojKlub(s), -koszt, 'transfer', 'Dodatek do rozmów o transferze');
  }
  const udany = szansa(r, ruch === 'wstan' ? STOL.wstan[rozmowca(s, z).typ] : szansaRuchu(s, z, ruch));
  const zmiana = ruch === 'wstan' ? (udany ? STOL.zawolaja : 0) : STOL.ruch[ruch][udany ? 0 : 1];
  t.mnoznik = ogranicz(Math.round((t.mnoznik + zmiana) * 1000) / 1000, STOL.najnizej, STOL.zerwane);
  t.log.push({ ruch, udany });
  if (!udany && ruch !== 'wstan') t.cierpliwosc--;
  if (ruch === 'wstan') t.stan = 'koniec';
  else if (t.cierpliwosc <= 0) { t.stan = 'zerwany'; t.mnoznik = STOL.zerwane; } else if (t.log.length >= STOL.rund) t.stan = 'koniec';
  s.stoly[id] = t;
  return null;
}

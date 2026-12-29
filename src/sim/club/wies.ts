import { MIEJSCE_WSI, WIES } from '../../config/okolica.ts';
import { OPIS_WSI } from '../../content/okolica.ts';
import { ogranicz } from '../liczby.ts';
import { MIEJSCA_WSI, type MiejsceWsi, type StanGry, type Wies } from '../model/typy.ts';
import { gazetaKlubu } from './jezyk.ts';
import { mojKlub, pelnaNazwa, wiadomosc } from '../stan.ts';

/** Okolica w chwili objęcia klubu: taka, jakiej można się spodziewać po jego lidze. */
export const nowaWies = (s: StanGry): Wies => ({ stopien: WIES.start[mojKlub(s).poziom], gasnie: false });

/** Sezony z rzędu w obecnym klubie, od najnowszego. */
function sezonyTutaj(s: StanGry): StanGry['kariera'] {
  const nazwa = pelnaNazwa(mojKlub(s));
  const od = s.kariera.findLastIndex((x) => x.klub !== nazwa || x.wydarzenie === 'zwolnienie');
  return s.kariera.slice(od + 1);
}

/** Z czego składa się okolica: liga, staż trenera i ostatni sezon. */
export function ocenaWsi(s: StanGry): { liga: number; staz: number; wynik: number; cel: number } {
  const tu = sezonyTutaj(s);
  const ostatni = tu.at(-1);
  const liga = WIES.start[mojKlub(s).poziom];
  const staz = WIES.lata.filter((x) => tu.length >= x).length;
  const wynik = !ostatni ? 0 : ostatni.miejsce <= WIES.gora ? 1 : ostatni.miejsce >= WIES.dol ? -1 : 0;
  return { liga, staz, wynik, cel: ogranicz(liga + staz + wynik, 0, MIEJSCA_WSI.length) };
}

export const miejscaWsi = (w: Wies): MiejsceWsi[] => MIEJSCA_WSI.slice(0, w.stopien);

/** Premia ze wszystkich miejsc. To, co niszczeje, już nie pomaga. */
export const premiaWsi = (s: StanGry, co: 'kibice' | 'sponsor' | 'juniorzy'): number =>
  1 + MIEJSCA_WSI.slice(0, s.wies.stopien - (s.wies.gasnie ? 1 : 0)).reduce((a, m) => a + (MIEJSCE_WSI[m][co] ?? 0), 0);

/** Dwa razy w roku wieś robi najwyżej jeden krok. W dół idzie w dwóch: najpierw coś niszczeje, a znika dopiero pół roku później. */
export function tydzienWsi(s: StanGry): void {
  if (!WIES.przeglad.includes(s.sezon.tydzien)) return;
  const w = s.wies;
  const { cel } = ocenaWsi(s);
  const ostatnie = MIEJSCA_WSI[w.stopien - 1];
  const pisz = (tekst: string, dobrze: boolean) => wiadomosc(s, `${gazetaKlubu(s)}: ${tekst}`, dobrze ? 'dobra' : 'zla');
  if (cel >= w.stopien && w.gasnie) {
    w.gasnie = false;
    pisz(OPIS_WSI[ostatnie!].ratunek, true);
  } else if (cel > w.stopien) {
    pisz(OPIS_WSI[MIEJSCA_WSI[w.stopien]!].otwarcie, true);
    w.stopien++;
  } else if (cel < w.stopien && w.gasnie) {
    w.gasnie = false;
    w.stopien--;
    pisz(OPIS_WSI[ostatnie!].zamkniecie, false);
  } else if (cel < w.stopien) {
    w.gasnie = true;
    pisz(OPIS_WSI[ostatnie!].gasnie, false);
  }
}

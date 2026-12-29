import { LATO, ZIMA } from '../../config/ligi.ts';
import { OBOZ, OBOZ_MIEJSCA, OBOZ_NACISK, OBOZ_SPARING } from '../../config/sezon.ts';
import { HALA } from '../../config/okolica.ts';
import { OPIS_OBOZU, RELACJE_Z_OBOZU } from '../../content/sezon.ts';
import { taktykaAI } from '../ai/sklad.ts';
import { ogranicz } from '../liczby.ts';
import { nowyMecz, rozegrajMecz, wynikMeczu, type StronaMeczu } from '../match/silnik.ts';
import { dostepny, nazwaZawodnika } from '../model/zawodnik.ts';
import type { Klub, MiejsceObozu, PlanObozu, Sparing, StanGry } from '../model/typy.ts';
import { losInt, nowyRng, skrot, szansa, wybierz, type Rng } from '../rng/rng.ts';
import { kadra, kolejkaTygodnia, ksieguj, mojaKadra, mojKlub, pelnaNazwa, wiadomosc, zmienMorale } from '../stan.ts';
import { skalujKwote } from './finanse.ts';
import { silaKlubu } from './transfery.ts';
import { rozwinZawodnika } from './trening.ts';

/** Pora obozu albo null, gdy jest już za późno. */
export const poraObozu = (t: number): 'lato' | 'zima' | null => (t <= LATO.do ? 'lato' : t >= ZIMA.od && t <= OBOZ.zimaDo ? 'zima' : null);

export const kosztObozu = (s: StanGry, m: MiejsceObozu): number => skalujKwote(OBOZ_MIEJSCA[m].koszt, mojKlub(s).poziom);

/** Obóz z bieżącej przerwy, jeśli już jest zamówiony albo za nami. */
export const obozTejPory = (s: StanGry): StanGry['oboz'] =>
  (s.oboz && s.oboz.rok === s.sezon.rok && s.oboz.pora === poraObozu(s.sezon.tydzien) ? s.oboz : null);

export function powodBezObozu(s: StanGry, m: MiejsceObozu): string | null {
  if (!poraObozu(s.sezon.tydzien)) return 'Na obóz jeździ się latem i zimą.';
  if (obozTejPory(s)) return 'Drużyna była już na obozie w tej przerwie.';
  if (s.hala?.rok === s.sezon.rok && s.sezon.tydzien === HALA.tydzien) return 'W tym tygodniu gramy w turnieju w hali.';
  if (kosztObozu(s, m) > Math.max(0, mojKlub(s).saldo)) return 'Klubu nie stać na ten wyjazd.';
  return null;
}

export function jedzNaOboz(s: StanGry, p: PlanObozu): string | null {
  if (!(p.miejsce in OBOZ_MIEJSCA) || !(p.nacisk in OBOZ_NACISK) || !(p.sparing in OBOZ_SPARING)) return 'Nie ma takiego obozu.';
  const powod = powodBezObozu(s, p.miejsce);
  if (powod) return powod;
  ksieguj(s, mojKlub(s), -kosztObozu(s, p.miejsce), 'wyjazd', `Obóz: ${OPIS_OBOZU[p.miejsce].nazwa}`);
  s.oboz = { miejsce: p.miejsce, nacisk: p.nacisk, sparing: p.sparing, rok: s.sezon.rok, pora: poraObozu(s.sezon.tydzien)!, sila: 0, regeneracja: 0, zostalo: 0, relacja: [], byl: false };
  return null;
}

/** Zyski i ryzyko planu, żeby ekran pokazywał dokładnie to, co policzy gra. */
export function skutkiObozu(p: PlanObozu): { sila: number; regeneracja: number; rozwoj: number; morale: number; uraz: number; zmeczenie: number } {
  const [m, n, g] = [OBOZ_MIEJSCA[p.miejsce], OBOZ_NACISK[p.nacisk], OBOZ_SPARING[p.sparing]];
  return {
    sila: (n.sila + g.sila) * m.x, regeneracja: n.regeneracja * m.x, rozwoj: (n.rozwoj + g.rozwoj) * m.x, morale: n.morale > 0 ? n.morale * m.x + m.morale : n.morale + m.morale,
    uraz: (n.uraz + g.uraz) * m.uraz, zmeczenie: n.zmeczenie,
  };
}

/** Mecz sparingowy prawdziwym silnikiem z klubem o zbliżonej sile. Nikt nie wpisuje go do statystyk. */
function rozegrajSparing(s: StanGry, p: Sparing): { rywal: Klub; wynik: [number, number] } {
  const k = mojKlub(s);
  const cel = silaKlubu(s, k) + OBOZ_SPARING[p].roznica;
  const odleglosc = (x: Klub) => Math.abs(silaKlubu(s, x) - cel);
  const rywal = s.kluby.filter((x) => x.id !== k.id).sort((a, b) => odleglosc(a) - odleglosc(b) || a.id - b.id)[0]!;
  const strona = (x: Klub): StronaMeczu => ({
    klub: { ...x, taktyka: taktykaAI(x, kadra(s, x), 0, x.id === k.id ? { formacja: k.taktyka.formacja, pressing: 0, tempo: 0, nastawienie: 0 } : {}) },
    zawodnicy: Object.fromEntries(kadra(s, x).map((z) => [z.id, z])), gracz: false, bonus: 0,
  });
  return { rywal, wynik: wynikMeczu(rozegrajMecz(nowyMecz(skrot(s.seed, 'sparing', s.sezon.rok, s.sezon.tydzien), k.poziom, strona(k), strona(rywal)))) };
}

function ognisko(s: StanGry, r: Rng, zimno: boolean, relacja: string[]): void {
  const moi = mojaKadra(s).filter((z) => dostepny(z) && !z.wypozyczenie);
  const spor = s.relacje.findIndex((x) => x.typ === 'klotnia');
  if (spor >= 0 && szansa(r, OBOZ.zgoda)) {
    const [x] = s.relacje.splice(spor, 1);
    relacja.push(`${nazwaZawodnika(s.zawodnicy[x!.a]!)} i ${nazwaZawodnika(s.zawodnicy[x!.b]!)} pogodzili się nad jedną kiełbasą.`);
  } else if (moi.length > 1 && szansa(r, OBOZ.przyjazn)) {
    const a = wybierz(r, moi);
    const b = wybierz(r, moi.filter((z) => z !== a));
    if (!s.relacje.some((x) => [x.a, x.b].includes(a.id) && [x.a, x.b].includes(b.id))) {
      s.relacje.push({ a: a.id, b: b.id, typ: 'przyjazn' });
      relacja.push(`${nazwaZawodnika(a)} i ${nazwaZawodnika(b)} zostali kumplami.`);
    }
  }
  if (moi.length > 14 && szansa(r, OBOZ.wpadka)) {
    const z = wybierz(r, moi);
    z.nieobecny = Math.max(z.nieobecny, 1);
    relacja.push(wybierz(r, RELACJE_Z_OBOZU[zimno ? 'wpadkaZimna' : 'wpadka']).replace('{z}', nazwaZawodnika(z)));
  }
}

/** Drużyna wraca z obozu z końcem tygodnia. Potem premia gaśnie z każdą kolejką. */
export function tydzienObozu(s: StanGry): void {
  const o = s.oboz;
  if (!o) return;
  if (o.byl) {
    if (kolejkaTygodnia(s.sezon.tydzien) && o.zostalo > 0) {
      for (const z of mojaKadra(s)) z.kondycja = Math.min(100, z.kondycja + o.regeneracja);
      o.zostalo--;
    }
    return;
  }
  const r = nowyRng(skrot(s.seed, 'oboz', s.sezon.rok, s.sezon.tydzien));
  const x = skutkiObozu(o);
  const trening = o.nacisk === 'bieganie' ? 'kondycja' : 'technika';
  const relacja: string[] = [wybierz(r, RELACJE_Z_OBOZU[o.nacisk])];
  let morale = x.morale;
  if (o.sparing !== 'brak') {
    const { rywal, wynik } = rozegrajSparing(s, o.sparing);
    const roznica = wynik[0] - wynik[1];
    morale += roznica > 0 ? OBOZ_SPARING[o.sparing].wygrana : roznica < 0 ? OBOZ_SPARING[o.sparing].porazka : 0;
    relacja.push(`Sparing: ${pelnaNazwa(mojKlub(s))} – ${pelnaNazwa(rywal)} ${wynik[0]}:${wynik[1]}.`);
  }
  for (const z of mojaKadra(s)) {
    zmienMorale(z, morale);
    if (!dostepny(z)) continue;
    // Trener z gry obiecuje rozwój w tygodniach, więc liczymy go tak samo jak zwykły tydzień.
    if (x.rozwoj) rozwinZawodnika(z, trening, 90, true, x.rozwoj);
    z.kondycja = ogranicz(z.kondycja - x.zmeczenie, 30, 100);
    if (szansa(r, x.uraz) && mojaKadra(s).filter(dostepny).length > 13) {
      z.kontuzja = losInt(r, 1, 3);
      relacja.push(`${nazwaZawodnika(z)} wraca z urazem. Przerwa: ${z.kontuzja} tyg.`);
    }
  }
  if (o.nacisk === 'ognisko' || szansa(r, OBOZ.przyOgnisku)) ognisko(s, r, o.pora === 'zima', relacja);
  Object.assign(o, { byl: true, sila: x.sila, regeneracja: x.regeneracja, zostalo: OBOZ.mecze, relacja });
  for (const t of relacja) wiadomosc(s, `Obóz: ${t}`, t.includes('urazem') ? 'zla' : 'info');
}

/** Premia do siły w najbliższych meczach po obozie. */
export const silaObozu = (s: StanGry): number => (s.oboz?.byl && s.oboz.zostalo > 0 ? s.oboz.sila : 0);

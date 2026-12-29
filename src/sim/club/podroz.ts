import { PODROZ as P } from '../../config/zycie.ts';
import { OPIS_TRANSPORTU, ZABLADZIL } from '../../content/zycie.ts';
import { ogranicz } from '../liczby.ts';
import { los, losInt, nowyRng, skrot, szansa, wybierz } from '../rng/rng.ts';
import { nazwaZawodnika } from '../model/zawodnik.ts';
import { TRANSPORTY, type Mecz, type StanGry, type Transport, type Zawodnik } from '../model/typy.ts';
import { mojKlub, wiadomosc } from '../stan.ts';
import { wFormieDnia } from './asystent.ts';
import { dziala } from './gadzety.ts';

export const jedziemy = (s: StanGry, m: Mecz): boolean => m.gosc === s.klubGracza && !m.europa;

/** Droga między dwiema miejscowościami. W obie strony tyle samo i zawsze tyle samo. */
export function kilometry(s: StanGry, m: Pick<Mecz, 'dom' | 'gosc' | 'poziom'>): number {
  const [od, doo] = P.km[m.poziom]!;
  return losInt(nowyRng(skrot(s.seed, 'droga', m.poziom, Math.min(m.dom, m.gosc), Math.max(m.dom, m.gosc))), od, doo);
}
/** Im dalej w skali ligi, tym mocniej działa wygoda albo jej brak. */
export function dlugoscDrogi(s: StanGry, m: Pick<Mecz, 'dom' | 'gosc' | 'poziom'>): number {
  const [od, doo] = P.km[m.poziom]!;
  return P.droga[0] + ((P.droga[1] - P.droga[0]) * (kilometry(s, m) - od)) / (doo - od);
}

export const powodBezTransportu = (s: StanGry, t: Transport): string | null =>
  t === 'auta' && mojKlub(s).poziom < P.autaOd ? 'W tej lidze nie wypada przyjechać maluchem.' : null;
/** Czym naprawdę pojedziemy. Po awansie auta zamieniają się w busy. */
export const transport = (s: StanGry): Transport => (powodBezTransportu(s, s.transport) ? 'busy' : s.transport);

/** Koszt względem zwykłego wyjazdu w tej lidze. */
export const kosztPrzejazdu = (s: StanGry, t: Transport = transport(s)): number =>
  (t === 'autokar' && dziala(s, 'autokar') ? P.wlasny : P.srodki[t].koszt);

export function wybierzTransport(s: StanGry, t: Transport): string | null {
  if (!TRANSPORTY.includes(t)) return 'Tym się na mecz nie dojedzie.';
  const powod = powodBezTransportu(s, t);
  if (powod) return powod;
  s.transport = t;
  return null;
}

/** Ktoś z podstawowego składu, kto zabłądził w drodze na ten mecz. */
export function zagubiony(s: StanGry, m: Mecz): number | null {
  if (!jedziemy(s, m)) return null;
  const r = nowyRng(skrot(s.seed, 'zabladzil', s.sezon.rok, m.id));
  const { blad } = P.srodki[transport(s)];
  const kto = mojKlub(s).taktyka.sklad[1 + Math.floor(los(r) * 10)];
  return szansa(r, blad) && kto ? kto : null;
}
export const jakZabladzil = (s: StanGry, m: Mecz, id: number): string =>
  wybierz(nowyRng(skrot(s.seed, 'objazd', s.sezon.rok, m.id)), ZABLADZIL).replace('{z}', nazwaZawodnika(s.zawodnicy[id]!));

/** Zmiana kondycji drużyny po drodze. */
export const zmeczenieDroga = (s: StanGry, m: Mecz, t: Transport = transport(s)): number => (jedziemy(s, m) ? P.srodki[t].kondycja * dlugoscDrogi(s, m) : 0);

/** Zawodnik gracza w chwili pierwszego gwizdka: po podróży i z dyspozycją dnia. Nie zmienia stanu gry. */
export function naMecz(s: StanGry, z: Zawodnik, m: Mecz): Zawodnik {
  const droga = zmeczenieDroga(s, m) + (zagubiony(s, m) === z.id ? P.zagubiony : 0);
  const dzis = wFormieDnia(s, z, m);
  return droga ? { ...dzis, kondycja: ogranicz(z.kondycja + droga, 5, 100) } : dzis;
}

export function poPodrozy(s: StanGry, m: Mecz): void {
  const id = zagubiony(s, m);
  if (id !== null && s.zawodnicy[id]) wiadomosc(s, `${OPIS_TRANSPORTU[transport(s)].nazwa}: ${jakZabladzil(s, m, id)}`, 'zla');
}

import { GADZETY as G, GADZETY_KOSZT } from '../../config/okolica.ts';
import { OPIS_GADZETU } from '../../content/okolica.ts';
import { ogranicz } from '../liczby.ts';
import { nowyRng, skrot, szansa } from '../rng/rng.ts';
import { GADZETY_ID, type Gadzet, type Mecz, type PosiadanyGadzet, type StanGry } from '../model/typy.ts';
import { ksieguj, mojaKadra, mojKlub, tydzienBezwzgledny, wiadomosc, zmienMorale } from '../stan.ts';
import { skalujKwote } from './finanse.ts';

/** Sprzęt należy do klubu, więc zostaje w nim po odejściu trenera. */
export const mojeGadzety = (s: StanGry): PosiadanyGadzet[] => s.gadzety[s.klubGracza] ?? [];
export const maGadzet = (s: StanGry, g: Gadzet): boolean => mojeGadzety(s).some((x) => x.co === g);
export const dziala = (s: StanGry, g: Gadzet): boolean => mojeGadzety(s).some((x) => x.co === g && !x.zepsuty);

export const kosztGadzetu = (s: StanGry, g: Gadzet): number => skalujKwote(GADZETY_KOSZT[g], mojKlub(s).poziom);
export const kosztNaprawy = (s: StanGry, g: Gadzet): number => skalujKwote(GADZETY_KOSZT[g] * G.naprawa, mojKlub(s).poziom);

export function powodBezZakupu(s: StanGry, g: Gadzet): string | null {
  if (maGadzet(s, g)) return 'To już stoi w klubie.';
  const zostalo = G.coTygodni - (tydzienBezwzgledny(s) - s.ostatniGadzet);
  if (zostalo > 0) return `Skarbnik zgadza się na jedną głupotę w miesiącu. Następna za ${zostalo} tyg.`;
  return kosztGadzetu(s, g) > Math.max(0, mojKlub(s).saldo) ? 'Klubu na to nie stać.' : null;
}

export function kupGadzet(s: StanGry, g: Gadzet): string | null {
  if (!GADZETY_ID.includes(g)) return 'Tego nie ma w sprzedaży.';
  const powod = powodBezZakupu(s, g);
  if (powod) return powod;
  ksieguj(s, mojKlub(s), -kosztGadzetu(s, g), 'sprzet', `Szatnia: ${OPIS_GADZETU[g].nazwa}`);
  s.gadzety[s.klubGracza] = [...mojeGadzety(s), { co: g, zepsuty: false }];
  s.ostatniGadzet = tydzienBezwzgledny(s);
  wiadomosc(s, `Nowy nabytek klubu: ${OPIS_GADZETU[g].nazwa}. Skarbnik prosi, żeby nie pytać o fakturę.`, 'dobra');
  return null;
}

export const powodBezNaprawy = (s: StanGry, g: Gadzet): string | null =>
  !maGadzet(s, g) || dziala(s, g) ? 'Tu nie ma czego naprawiać.' : kosztNaprawy(s, g) > Math.max(0, mojKlub(s).saldo) ? 'Klubu na to nie stać.' : null;

export function naprawGadzet(s: StanGry, g: Gadzet): string | null {
  const powod = powodBezNaprawy(s, g);
  if (powod) return powod;
  ksieguj(s, mojKlub(s), -kosztNaprawy(s, g), 'sprzet', `Naprawa: ${OPIS_GADZETU[g].nazwa}`);
  mojeGadzety(s).find((x) => x.co === g)!.zepsuty = false;
  return null;
}

export function zepsujGadzet(s: StanGry, g: Gadzet): void {
  const x = mojeGadzety(s).find((y) => y.co === g && !y.zepsuty);
  if (!x) return;
  x.zepsuty = true;
  wiadomosc(s, `${OPIS_GADZETU[g].awaria} Naprawę zlecisz na ekranie „Sztab i kibice”.`, 'zla');
}

/** Zgranie przy stole do piłkarzyków. */
export const silaGadzetow = (s: StanGry): number => (dziala(s, 'stol') ? G.sila : 0);

export function tydzienGadzetow(s: StanGry, m: Mecz | null): void {
  const moje = mojeGadzety(s);
  if (!moje.length) return;
  const wygrana = !!m?.wynik && (() => { const ja = m.dom === s.klubGracza ? 0 : 1; const w = m.karne ?? m.wynik; return w[ja]! > w[1 - ja]!; })();
  const morale = (dziala(s, 'grill') ? G.morale : 0) + (wygrana && dziala(s, 'glosnik') ? G.poWygranej : 0);
  const kondycja = (dziala(s, 'ekspres') ? G.kondycja : 0) + (m && m.gosc === s.klubGracza && dziala(s, 'autokar') ? G.poWyjezdzie : 0);
  for (const z of mojaKadra(s)) {
    if (morale) zmienMorale(z, morale);
    if (kondycja) z.kondycja = ogranicz(z.kondycja + kondycja, 5, 100);
  }
  const r = nowyRng(skrot(s.seed, 'awaria', s.sezon.rok, s.sezon.tydzien));
  for (const x of moje) if (szansa(r, G.awaria)) zepsujGadzet(s, x.co);
}

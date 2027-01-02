import { NOWE_NAGLOWKI } from '../../content/nawiazaniaZagraniczne.ts';
import { JEZYK } from '../../config/zagranica.ts';
import { TYTUL_GAZETY } from '../../content/gazeta.ts';
import { KRAJE } from '../../content/zagranica.ts';
import { ogranicz } from '../liczby.ts';
import { skrot } from '../rng/rng.ts';
import { KRAJE_ID, type StanGry } from '../model/typy.ts';
import { mojKlub, wiadomosc } from '../stan.ts';
import { pensjaTrenera } from './otoczenie.ts';

/** Znajomość języka szatni, 0-100. W kraju każdy rozumie trenera, choć nie każdy słucha. */
export const jezyk = (s: StanGry): number => {
  const kraj = mojKlub(s).zagranica;
  return kraj ? s.jezyki[kraj] ?? JEZYK.start[kraj] : 100;
};
/** Jaka część dobrych słów trenera dociera do drużyny. */
export const zrozumienie = (s: StanGry): number => JEZYK.bezSlow + ((1 - JEZYK.bezSlow) * jezyk(s)) / 100;
export const kosztLekcji = (s: StanGry): number => Math.max(5, Math.round(pensjaTrenera(s) * JEZYK.koszt));

export function zmienJezyk(s: StanGry, ile: number): void {
  const kraj = mojKlub(s).zagranica;
  if (kraj) s.jezyki[kraj] = ogranicz(jezyk(s) + ile, 0, 100);
}

export function ustawLekcje(s: StanGry, tak: boolean): string | null {
  if (!mojKlub(s).zagranica) return 'W kraju mówisz już dość dobrze.';
  if (tak && s.portfel.gotowka < kosztLekcji(s)) return 'Nie masz tylu prywatnych pieniędzy.';
  s.lekcje = tak;
  return null;
}

/** Co tydzień rozumiemy trochę więcej, a z lekcjami dużo więcej. Miejscowa gazeta ma przy tym własne sprawy. */
export function tydzienJezyka(s: StanGry): void {
  const kraj = mojKlub(s).zagranica;
  if (!kraj) return;
  const przed = jezyk(s);
  if (s.lekcje && s.portfel.gotowka < kosztLekcji(s)) {
    s.lekcje = false;
    wiadomosc(s, 'Portfel jest pusty, więc lekcje języka przepadły. Zostaje rozmówka z szatniarzem.', 'zla');
  }
  if (s.lekcje) s.portfel.gotowka -= kosztLekcji(s);
  zmienJezyk(s, JEZYK.tydzien + (s.lekcje ? JEZYK.lekcja : 0));
  const teraz = jezyk(s);
  if (przed < JEZYK.slabo && teraz >= JEZYK.slabo) wiadomosc(s, 'Pierwszy raz śmiali się z Twojego żartu, a nie z akcentu. Szatnia rozumie już prawie wszystko.', 'dobra');
  if (przed < 100 && teraz >= 100) {
    s.lekcje = false;
    wiadomosc(s, 'Mówisz już jak miejscowy. Sprzedawca na rynku przestał podawać Ci ceny dla turystów.', 'dobra');
  }
  const { rok, tydzien } = s.sezon;
  if (tydzien % JEZYK.naglowek !== 1) return;
  const n = [...KRAJE[kraj].naglowki, ...NOWE_NAGLOWKI[kraj]];
  wiadomosc(s, `${KRAJE[kraj].gazeta}: ${n[(skrot(s.seed, 'naglowki', kraj, rok) + Math.floor(tydzien / JEZYK.naglowek)) % n.length]!}`);
}

/** Gazeta, którą czyta się tam, gdzie pracujemy. */
export const gazetaKlubu = (s: StanGry): string => { const kraj = mojKlub(s).zagranica; return kraj ? KRAJE[kraj].gazeta : TYTUL_GAZETY; };
export const GAZETY: readonly string[] = [TYTUL_GAZETY, ...KRAJE_ID.map((k) => KRAJE[k].gazeta)];

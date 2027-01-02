import { SMACZKI } from '../../content/nawiazaniaZagraniczne.ts';
import { tutejsze } from './miejscowe.ts';
import { MIEJSCA } from '../../config/mecz.ts';
import { POZIOM_KONTRAKTOW } from '../../config/ligi.ts';
import { PROSBY as P } from '../../config/zycie.ts';
import { ZAWODY } from '../../content/ludzie.ts';
import { PROSBY_TEKSTY, type Prosba } from '../../content/zycie.ts';
import { przydatnosc } from '../ai/sklad.ts';
import { ogranicz } from '../liczby.ts';
import { dostepny, nazwaZawodnika } from '../model/zawodnik.ts';
import { POWODY_PROSB, type OdpowiedzNaProsbe, type PowodProsby, type StanGry, type Zawodnik } from '../model/typy.ts';
import { nowyRng, skrot, szansa, wybierz, wybierzWazony } from '../rng/rng.ts';
import { meczGracza } from '../season/tydzien.ts';
import { mojaKadra, mojKlub, wiadomosc, zmienMorale } from '../stan.ts';

const NA_ZMIANY = new Set(ZAWODY.filter((z) => z.zmiany).map((z) => z.nazwa));

/** Treść prośby. Za granicą zamiast świniobicia jest miejscowe święto, a reszta mówi o tamtejszych realiach. */
export const trescProsby = (s: StanGry, powod: PowodProsby): Prosba => {
  const kraj = mojKlub(s).zagranica;
  return kraj ? { ...tutejsze(kraj, PROSBY_TEKSTY[powod]), ...(powod === 'swiniobicie' && SMACZKI[kraj].zamiastSwiniobicia) } : PROSBY_TEKSTY[powod];
};

/** Czy ten zawodnik mógłby przyjść z taką prośbą w tym tygodniu. */
export function moglbyProsic(s: StanGry, z: Zawodnik, powod: PowodProsby): boolean {
  const p = PROSBY_TEKSTY[powod];
  const t = s.sezon.tydzien;
  return dostepny(z) && !z.wypozyczenie && (!p.tygodnie || (t >= p.tygodnie[0] && t <= p.tygodnie[1])) && (!p.zawody || p.zawody.includes(z.zawod))
    && (!p.zmianowy || NA_ZMIANY.has(z.zawod)) && (!p.wiek || (z.wiek >= p.wiek[0] && z.wiek <= p.wiek[1]));
}

/** W ligach amatorskich piłka jest po pracy, więc czasem przegrywa z życiem. Najwyżej jedna sprawa na tydzień. */
export function losujProsbe(s: StanGry): void {
  s.prosba = null;
  const m = meczGracza(s);
  if (!m || m.europa || s.zdarzenie || mojKlub(s).poziom <= POZIOM_KONTRAKTOW) return;
  const r = nowyRng(skrot(s.seed, 'prosba', s.sezon.rok, s.sezon.tydzien));
  if (!szansa(r, P.szansa)) return;
  const { sklad } = mojKlub(s).taktyka;
  // Prosi ktoś, kto pewnie by zagrał: inaczej nie byłoby nad czym myśleć.
  const ludzie = mojaKadra(s).filter((z) => sklad.includes(z.id));
  const powody = POWODY_PROSB.filter((p) => !s.prosbyByly.includes(p) && ludzie.some((z) => moglbyProsic(s, z, p)));
  const powod = wybierzWazony(r, powody, (p) => PROSBY_TEKSTY[p].waga);
  if (!powod) return;
  s.prosba = { powod, zawodnik: wybierz(r, ludzie.filter((z) => moglbyProsic(s, z, powod))).id };
  s.prosbyByly = [...s.prosbyByly, powod].slice(-P.pamiec);
}

/** Wolne miejsce w składzie zajmuje najlepszy rezerwowy, żeby zgoda nie psuła jedenastki. Zwraca jego nazwisko. */
function zastap(s: StanGry, id: number): string {
  const k = mojKlub(s);
  const t = k.taktyka;
  const miejsce = t.sklad.indexOf(id);
  const lawka = t.lawka.filter((x) => x !== id);
  if (miejsce < 0) { k.taktyka = { ...t, lawka }; return ''; }
  const p = MIEJSCA[t.formacja][miejsce]!;
  const wolni = mojaKadra(s).filter((z) => dostepny(z) && !t.sklad.includes(z.id) && (p === 'BR' || z.pozycja !== 'BR'));
  const nowy = wolni.reduce<Zawodnik | null>((a, z) => (!a || przydatnosc(z, p) > przydatnosc(a, p) ? z : a), null);
  k.taktyka = { ...t, sklad: t.sklad.map((x, i) => (i === miejsce ? nowy?.id ?? 0 : x)), lawka: lawka.filter((x) => x !== nowy?.id) };
  return nowy ? nazwaZawodnika(nowy) : '';
}

export function odpowiedzNaProsbe(s: StanGry, o: OdpowiedzNaProsbe): string | null {
  const z = s.prosba && s.zawodnicy[s.prosba.zawodnik];
  if (!s.prosba || !z) return 'Nikt teraz o nic nie prosi.';
  if (!(['zgoda', 'uklad', 'odmowa'] as const).includes(o)) return 'Takiej odpowiedzi nie ma.';
  const p = trescProsby(s, s.prosba.powod);
  const r = nowyRng(skrot(s.seed, 'odpowiedz', s.sezon.rok, s.sezon.tydzien));
  const ucieka = o === 'odmowa' && !['lider', 'dusza'].includes(z.charakter) && szansa(r, P.ucieczka);
  s.prosba = null;
  zmienMorale(z, P[o].morale);
  if (o === 'uklad') z.kondycja = ogranicz(z.kondycja + p.kondycja, 5, 100);
  if (o === 'odmowa') for (const x of mojaKadra(s)) if (x.id !== z.id) zmienMorale(x, P.odmowa.druzyna);
  let zmiennik = '';
  if (o === 'zgoda' || ucieka) { z.nieobecny = Math.max(1, z.nieobecny); zmiennik = zastap(s, z.id); }
  wiadomosc(s, `${p.epilogi[ucieka ? 'ucieczka' : o].replaceAll('{z}', nazwaZawodnika(z))}${zmiennik && ` W składzie zastępuje go ${zmiennik}.`}`, o === 'zgoda' ? 'dobra' : o === 'odmowa' ? 'zla' : 'info');
  return null;
}

/** Kto nie doczekał się odpowiedzi, zagrał, ale pamięta. */
export function tydzienProsby(s: StanGry): void {
  const z = s.prosba && s.zawodnicy[s.prosba.zawodnik];
  s.prosba = null;
  if (!z || z.klubId !== s.klubGracza) return;
  zmienMorale(z, P.cisza.morale);
  wiadomosc(s, `${nazwaZawodnika(z)} do końca czekał na odpowiedź w sprawie wolnego. Nie doczekał się i jest mu przykro.`);
}

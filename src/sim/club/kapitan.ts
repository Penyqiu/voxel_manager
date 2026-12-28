import { KAPITAN as K } from '../../config/warsztat.ts';
import { nazwaZawodnika, silaZawodnika } from '../model/zawodnik.ts';
import type { StanGry, Zawodnik } from '../model/typy.ts';
import { mojaKadra, wiadomosc, zmienMorale } from '../stan.ts';

/** Ile słowo zawodnika znaczy w szatni: wiek, staż, poziom gry i charakter. */
export function autorytet(s: StanGry, z: Zawodnik): number {
  const a = K.autorytet;
  const moi = mojaKadra(s);
  const srednia = moi.reduce((x, y) => x + silaZawodnika(y), 0) / Math.max(1, moi.length);
  return Math.max(0, (Math.min(a.doWieku, z.wiek) - 18) * a.wiek + Math.min(a.najwiecejMeczow, (z.meczeKariera + z.stat.mecze) * a.mecze)
    + (silaZawodnika(z) - srednia) * a.sila + a.charakter[z.charakter] + (z.id === s.kibice.ulubieniec ? a.ulubieniec : 0) + (z.wychowanek ? a.wychowanek : 0));
}

/** Od najważniejszego. Wypożyczeni nie rządzą w cudzej szatni. */
export const hierarchia = (s: StanGry): { z: Zawodnik; a: number }[] =>
  mojaKadra(s).filter((z) => !z.wypozyczenie).map((z) => ({ z, a: autorytet(s, z) })).sort((x, y) => y.a - x.a || x.z.id - y.z.id);

export function kapitan(s: StanGry): Zawodnik | null {
  const z = s.zawodnicy[s.kapitan];
  return z && z.klubId === s.klubGracza ? z : null;
}
export const szanowany = (s: StanGry): boolean => {
  const z = kapitan(s);
  return !!z && autorytet(s, z) >= K.szanowany;
};

/** Gdy nikt nie nosi opaski, drużyna daje ją najważniejszemu. */
export function wyznaczKapitana(s: StanGry, cicho = false): void {
  if (kapitan(s)) return;
  const z = hierarchia(s)[0]?.z;
  s.kapitan = z?.id ?? 0;
  if (z && !cicho) wiadomosc(s, `Opaskę kapitana przejmuje ${nazwaZawodnika(z)}. Tak zdecydowała szatnia.`);
}

export function mianujKapitana(s: StanGry, id: number): string | null {
  const z = s.zawodnicy[id];
  if (!z || z.klubId !== s.klubGracza) return 'To nie jest zawodnik klubu.';
  if (z.wypozyczenie) return 'Wypożyczony nie może być kapitanem.';
  if (id === s.kapitan) return 'Już jest kapitanem.';
  const stary = kapitan(s);
  if (stary) {
    if (autorytet(s, stary) - autorytet(s, z) > K.szmerOd) for (const x of mojaKadra(s)) zmienMorale(x, K.szmer);
    zmienMorale(stary, K.zal);
  }
  zmienMorale(z, K.radosc);
  s.kapitan = id;
  wiadomosc(s, `Nowy kapitan: ${nazwaZawodnika(z)}.${stary ? ` ${nazwaZawodnika(stary)} oddał opaskę bez słowa. To było głośne milczenie.` : ''}`);
  return null;
}

/** Mnożnik szansy na kłótnię w szatni. */
export function spokojKapitana(s: StanGry): number {
  const z = kapitan(s);
  if (!z) return 1;
  return (K.klotnie[z.charakter] ?? 1) * (z.charakter !== 'awanturnik' && szanowany(s) ? K.szanowanyKlotnie : 1);
}

/** Premia siły na mecz, gdy szanowany kapitan jest w jedenastce. */
export const silaKapitana = (s: StanGry, sklad: readonly number[]): number => (sklad.includes(s.kapitan) && szanowany(s) ? K.sila : 0);

/** Klub sam oddał jednego z najważniejszych ludzi w szatni. Wołane, zanim opuści kadrę. */
export function odejscieLidera(s: StanGry, z: Zawodnik): void {
  const jestKapitanem = z.id === s.kapitan;
  if (!jestKapitanem && !hierarchia(s).slice(0, K.filary).some((x) => x.z.id === z.id)) return;
  for (const x of mojaKadra(s)) if (x.id !== z.id) zmienMorale(x, jestKapitanem ? K.odejscieKapitana : K.odejscieFilaru);
  wiadomosc(s, `W szatni cisza jak po derbach. Odszedł ${jestKapitanem ? 'kapitan' : 'jeden z liderów'}: ${nazwaZawodnika(z)}.`, 'zla');
}

export function tydzienKapitana(s: StanGry): void {
  wyznaczKapitana(s);
  if (szanowany(s)) for (const z of mojaKadra(s)) zmienMorale(z, K.morale);
}

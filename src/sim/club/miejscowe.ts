import { REALIA, WSPOLNE } from '../../content/miejscowe.ts';
import { KRAJE } from '../../content/zagranica.ts';
import type { Kraj } from '../model/typy.ts';

const slowniki = new Map<Kraj, ReadonlyMap<string, string>>();

function slownik(kraj: Kraj): ReadonlyMap<string, string> {
  let m = slowniki.get(kraj);
  if (!m) {
    const { remiza, soltys, soltyska, gmina, gminach, proboszcz } = REALIA[kraj];
    const pary = (stare: readonly string[], nowe: readonly string[]) => stare.map((x, i) => [x, nowe[i]!] as const);
    slowniki.set(kraj, m = new Map([
      ...pary(['remiza', 'remizy', 'remizie', 'remizę', 'remizą'], remiza),
      ...pary(['sołtys', 'sołtysa', 'sołtysowi', 'sołtysem'], soltys), ['sołtyska', soltyska],
      ...pary(['gmina', 'gminy', 'gminie', 'gminę', 'gminą'], gmina), ['gminach', gminach],
      ...pary(['proboszcz', 'proboszcza'], proboszcz ?? ['proboszcz', 'proboszcza']),
      ...Object.entries(WSPOLNE),
    ]));
  }
  return m;
}

const SLOWO = /(?<!\p{L})(?:remiz|sołtys|gmin|proboszcz|wójt|powia[ct]|powiec)\p{L}*/giu;

/**
 * Zamienia polskie realia na miejscowe: remiza to w Czechach gospoda, a sołtys w Hiszpanii alkad. Nazwy własne
 * zostają: wielka litera w środku zdania albo przed drugą wielką literą to klub, nazwisko albo firma.
 */
export function poMiejscowemu(kraj: Kraj | undefined, tekst: string): string {
  if (!kraj) return tekst;
  const s = slownik(kraj);
  return tekst.replace(/puchar gminny/giu, KRAJE[kraj].puchar).replace('Głos Powiatu', KRAJE[kraj].gazeta).replace(SLOWO, (x, od: number, calosc: string) => {
    const nowe = s.get(x.toLowerCase());
    if (!nowe) return x;
    if (x === x.toLowerCase()) return nowe;
    if (x === x.toUpperCase()) return nowe.toUpperCase();
    const poczatek = /(?:^|[.!?:…„”»])\s*$/u.test(calosc.slice(0, od));
    return poczatek && !/^ \p{Lu}/u.test(calosc.slice(od + x.length)) ? nowe[0]!.toUpperCase() + nowe.slice(1) : x;
  });
}

/** To samo dla całego opisu z treści gry: zamienia teksty, a klucze i liczby zostawia. */
export function tutejsze<T>(kraj: Kraj | undefined, x: T): T {
  if (!kraj) return x;
  if (typeof x === 'string') return poMiejscowemu(kraj, x) as T;
  if (Array.isArray(x)) return x.map((y: unknown) => tutejsze(kraj, y)) as T;
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, tutejsze(kraj, v as unknown)])) as T;
  return x;
}

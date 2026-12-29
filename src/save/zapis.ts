import { openDB, type IDBPDatabase } from 'idb';
import type { Kraj, Poziom, StanGry } from '../sim/model/typy.ts';
import { miejsceKlubu } from '../sim/season/tabela.ts';
import { mojKlub, pelnaNazwa } from '../sim/stan.ts';
import { BladZapisu, migruj } from './migracje.ts';
import { niespojnosc, schematStanu } from './schemat.ts';

export { BladZapisu };
export const MIEJSCA_ZAPISU = ['1', '2', '3'] as const;
/** Autozapis ma poprzednika, żeby uszkodzony plik nie zabrał całej kariery. */
export const AUTOZAPIS = 'auto';
export const POPRZEDNI_AUTOZAPIS = 'auto-poprzedni';
export type MiejsceZapisu = (typeof MIEJSCA_ZAPISU)[number] | typeof AUTOZAPIS | typeof POPRZEDNI_AUTOZAPIS;

export interface OpisZapisu {
  miejsce: MiejsceZapisu;
  klub: string;
  poziom: Poziom;
  zagranica?: Kraj | undefined;
  rok: number;
  tydzien: number;
  pozycja: number;
  kiedy: number;
}
interface Rekord {
  opis: OpisZapisu;
  dane: string;
}

let baza: Promise<IDBPDatabase> | null = null;
const otworz = (): Promise<IDBPDatabase> =>
  (baza ??= openDB('b-klasa', 1, { upgrade: (db) => { db.createObjectStore('zapisy'); } }));

/** Odczytuje tekst zapisu: migracja, kontrola kształtu i spójności. Każdy błąd ma czytelny opis. */
export function odczytaj(tekst: string): StanGry {
  let surowe: unknown;
  try {
    surowe = JSON.parse(tekst);
  } catch {
    throw new BladZapisu('Plik jest uszkodzony: nie da się go odczytać.');
  }
  const dane = migruj(surowe);
  const w = schematStanu.safeParse(dane);
  if (!w.success) {
    const p = w.error.issues[0]!;
    throw new BladZapisu(`Zapis jest uszkodzony w miejscu „${p.path.join('.')}”.`);
  }
  const stan = dane as unknown as StanGry;
  const n = niespojnosc(stan);
  if (n) throw new BladZapisu(`Zapis jest niespójny: ${n}.`);
  return stan;
}

export const zapiszTekst = (s: StanGry): string => JSON.stringify(s);

/** Zapisuje dopiero po udanej walidacji, więc zły stan nigdy nie zastąpi dobrego zapisu. */
export async function zapisz(miejsce: MiejsceZapisu, s: StanGry): Promise<void> {
  const dane = zapiszTekst(s);
  odczytaj(dane);
  const k = mojKlub(s);
  const opis: OpisZapisu = {
    miejsce, klub: pelnaNazwa(k), poziom: k.poziom, zagranica: k.zagranica, rok: s.sezon.rok, tydzien: s.sezon.tydzien, pozycja: miejsceKlubu(s, k.id), kiedy: Date.now(),
  };
  const tx = (await otworz()).transaction('zapisy', 'readwrite');
  if (miejsce === AUTOZAPIS) {
    const stary = (await tx.store.get(AUTOZAPIS)) as Rekord | undefined;
    if (stary) await tx.store.put({ ...stary, opis: { ...stary.opis, miejsce: POPRZEDNI_AUTOZAPIS } }, POPRZEDNI_AUTOZAPIS);
  }
  await tx.store.put({ opis, dane } satisfies Rekord, miejsce);
  await tx.done;
}

export async function wczytaj(miejsce: MiejsceZapisu): Promise<StanGry> {
  const r = (await (await otworz()).get('zapisy', miejsce)) as Rekord | undefined;
  if (!r) throw new BladZapisu('W tym miejscu nie ma zapisu.');
  return odczytaj(r.dane);
}

export async function listaZapisow(): Promise<OpisZapisu[]> {
  const r = (await (await otworz()).getAll('zapisy')) as Rekord[];
  return r.map((x) => x.opis);
}

export async function usunZapis(miejsce: MiejsceZapisu): Promise<void> {
  await (await otworz()).delete('zapisy', miejsce);
}

import { MECZ, MIEJSCA } from '../../config/mecz.ts';
import { mnoznikKondycji, mnoznikPozycji } from '../match/silnik.ts';
import { dostepny, mnoznikStanu, silaZCech } from '../model/zawodnik.ts';
import { WARIANTY_ROZNEGO, WARIANTY_WOLNEGO, type Formacja, type Klub, type Pozycja, type StylAI, type Suwak, type Taktyka, type Zawodnik } from '../model/typy.ts';

/** Ile zawodnik jest dziś wart na danym miejscu. */
export const przydatnosc = (z: Zawodnik, p: Pozycja): number =>
  silaZCech(z.cechy, p) * mnoznikPozycji(z, p) * (mnoznikStanu(z) * mnoznikKondycji(z.kondycja - 12));

export interface Wybor {
  sklad: number[];
  lawka: number[];
  karny: number;
  rozny: number;
  wolny: number;
}

/** Automatyczny wybór składu. Bierze tylko zawodników zdolnych do gry, każdego raz. */
export function wybierzSklad(kadra: readonly Zawodnik[], formacja: Formacja): Wybor {
  const wolni = kadra.filter(dostepny);
  const miejsca = MIEJSCA[formacja];
  const sklad = Array<number>(11).fill(0);
  const uzyci = new Set<number>();
  const pola: Record<Pozycja, number[]> = { BR: [], OB: [], PO: [], NA: [] };
  miejsca.forEach((p, i) => pola[p].push(i));
  const pary: { z: Zawodnik; p: Pozycja; s: number }[] = [];
  for (const z of wolni) {
    if (z.pozycja === 'BR') { pary.push({ z, p: 'BR', s: przydatnosc(z, 'BR') + 100 }); continue; }
    const stan = mnoznikStanu(z) * mnoznikKondycji(z.kondycja - 12);
    for (const p of ['OB', 'PO', 'NA'] as const) {
      // Najpierw naturalne pozycje: słabszy obrońca broni lepiej niż dobry napastnik.
      pary.push({ z, p, s: silaZCech(z.cechy, p) * mnoznikPozycji(z, p) * stan + (z.pozycja === p ? 4 : 0) });
    }
  }
  pary.sort((a, b) => b.s - a.s || a.z.id - b.z.id);
  for (const { z, p } of pary) {
    if (uzyci.has(z.id) || !pola[p].length) continue;
    sklad[pola[p].shift()!] = z.id;
    uzyci.add(z.id);
  }
  if (!sklad[0]) {
    // Brak bramkarza: do bramki idzie zawodnik z pola o najlepszym refleksie.
    const reszta = wolni.filter((z) => !uzyci.has(z.id));
    const kto = (reszta.length ? reszta : wolni).reduce<Zawodnik | null>((a, z) => (!a || z.cechy.bramkarstwo > a.cechy.bramkarstwo ? z : a), null);
    if (kto) {
      const i = sklad.indexOf(kto.id);
      if (i > 0) sklad[i] = 0;
      sklad[0] = kto.id;
      uzyci.add(kto.id);
    }
  }
  // Przy pladze kontuzji w pole wychodzi nawet drugi bramkarz.
  for (let i = 1; i < 11; i++) {
    if (sklad[i]) continue;
    const z = wolni.find((x) => !uzyci.has(x.id));
    if (!z) break;
    sklad[i] = z.id;
    uzyci.add(z.id);
  }
  const lawka: number[] = [];
  const reszta = wolni.filter((z) => !uzyci.has(z.id)).sort((a, b) => przydatnosc(b, b.pozycja) - przydatnosc(a, a.pozycja) || a.id - b.id);
  const br = reszta.find((z) => z.pozycja === 'BR');
  if (br) lawka.push(br.id);
  for (const z of reszta) if (lawka.length < MECZ.lawka && !lawka.includes(z.id) && z.pozycja !== 'BR') lawka.push(z.id);
  const wPolu = wolni.filter((z) => sklad.includes(z.id));
  const karny = wPolu.length ? wPolu.reduce((a, z) => (z.cechy.strzal > a.cechy.strzal ? z : a)).id : 0;
  const naj = (c: 'podania' | 'strzal') => (wPolu.length ? wPolu.reduce((a, z) => (z.cechy[c] > a.cechy[c] ? z : a)).id : 0);
  return { sklad, lawka, karny, rozny: naj('podania'), wolny: naj('strzal') };
}

const STYL: Record<StylAI, { formacja: Formacja; pressing: Suwak; tempo: Suwak; nastawienie: Suwak; linia: Suwak }> = {
  wyrownany: { formacja: '4-4-2', pressing: 0, tempo: 0, nastawienie: 0, linia: 0 },
  ofensywny: { formacja: '4-3-3', pressing: 0, tempo: 1, nastawienie: 1, linia: 0 },
  defensywny: { formacja: '5-3-2', pressing: -1, tempo: -1, nastawienie: -1, linia: -1 },
  pressing: { formacja: '4-4-2', pressing: 1, tempo: 1, nastawienie: 0, linia: 1 },
};

/** Taktyka klubu AI: styl klubu poprawiony o różnicę siły. Nie zna ustawień gracza. */
export function taktykaAI(klub: Klub, kadra: readonly Zawodnik[], roznicaSily: number, wymuszone: Partial<typeof STYL[StylAI]> = {}): Taktyka {
  const s = { ...STYL[klub.styl], ...wymuszone };
  if (wymuszone.nastawienie !== undefined) return zeSkladem(klub, kadra, s);
  if (roznicaSily < -5) s.nastawienie = -1;
  else if (roznicaSily > 5 && s.nastawienie < 1) s.nastawienie = (s.nastawienie + 1) as Suwak;
  return zeSkladem(klub, kadra, s);
}

function zeSkladem(klub: Klub, kadra: readonly Zawodnik[], s: (typeof STYL)[StylAI]): Taktyka {
  return { ...s, ...wybierzSklad(kadra, s.formacja), wariantRoznego: WARIANTY_ROZNEGO[klub.id % 3]!, wariantWolnego: WARIANTY_WOLNEGO[klub.id % 2]!, autoZmiany: true };
}

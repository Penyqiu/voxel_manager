import { SKROT } from '../../config/zagranica.ts';
import { CECHY, type Cechy, type SkrotTygodnia, type StanGry } from '../model/typy.ts';
import { forma, nazwaZawodnika } from '../model/zawodnik.ts';
import { mojaKadra } from '../stan.ts';
import { miejsceKlubu } from './tabela.ts';

export interface Migawka {
  rok: number;
  tydzien: number;
  miejsce: number;
  kibice: number;
  zaufanie: number;
  ludzie: Map<number, { cechy: Cechy; forma: number; morale: number; uraz: boolean }>;
}

/** Stan drużyny tuż przed rozegraniem tygodnia. */
export const zrobMigawke = (s: StanGry): Migawka => ({
  rok: s.sezon.rok, tydzien: s.sezon.tydzien, miejsce: miejsceKlubu(s, s.klubGracza), kibice: s.kibice.nastroj, zaufanie: s.zaufanie,
  ludzie: new Map(mojaKadra(s).map((z) => [z.id, { cechy: { ...z.cechy }, forma: forma(z), morale: z.morale, uraz: z.kontuzja > 0 }])),
});

/** Co się zmieniło przez tydzień: tylko to, co gracz zobaczyłby w liczbach na ekranach. */
export function skrotTygodnia(s: StanGry, m: Migawka): SkrotTygodnia {
  const w: SkrotTygodnia = {
    rok: m.rok, tydzien: m.tydzien, kasa: 0, pozycje: [], miejsce: [m.miejsce, miejsceKlubu(s, s.klubGracza)],
    kibice: [Math.round(m.kibice), Math.round(s.kibice.nastroj)], zaufanie: [Math.round(m.zaufanie), Math.round(s.zaufanie)],
    cechy: [], forma: [], morale: [], urazy: [], wrocili: [],
  };
  const suma = new Map<string, number>();
  for (const t of s.transakcje) if (t.rok === m.rok && t.tydzien === m.tydzien) {
    w.kasa += t.kwota;
    suma.set(t.kategoria, (suma.get(t.kategoria) ?? 0) + t.kwota);
  }
  w.pozycje = ([...suma] as SkrotTygodnia['pozycje']).filter(([, x]) => x).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4);
  for (const z of mojaKadra(s)) {
    const p = m.ludzie.get(z.id);
    if (!p) continue;
    const nazwa = nazwaZawodnika(z);
    for (const c of CECHY) {
      const [a, b] = [Math.round(p.cechy[c]), Math.round(z.cechy[c])];
      if (a !== b) w.cechy.push({ nazwa, cecha: c, z: a, na: b });
    }
    const f = forma(z);
    if (Math.abs(f - p.forma) >= SKROT.forma) w.forma.push({ nazwa, z: p.forma, na: f });
    if (Math.abs(z.morale - p.morale) >= SKROT.morale) w.morale.push({ nazwa, z: Math.round(p.morale), na: Math.round(z.morale) });
    if (z.kontuzja > 0 && !p.uraz) w.urazy.push(nazwa);
    if (!z.kontuzja && p.uraz) w.wrocili.push(nazwa);
  }
  const poRozmiarze = <T extends { z: number; na: number }>(t: T[]): T[] => t.sort((a, b) => Math.abs(b.na - b.z) - Math.abs(a.na - a.z)).slice(0, SKROT.osob * 2);
  poRozmiarze(w.cechy); poRozmiarze(w.forma); poRozmiarze(w.morale);
  return w;
}

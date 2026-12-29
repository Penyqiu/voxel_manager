import { analizaCzeka } from '../sim/club/analiza.ts';
import { UMIEJETNOSCI, type StanGry } from '../sim/model/typy.ts';
import { bledySkladu, meczGracza } from '../sim/season/tydzien.ts';
import { useGra } from '../state/gra.ts';
import type { Ekran } from '../state/krok.ts';
import { ile } from './format.ts';

export interface Zadanie { klucz: string; tytul: string; /** Bez tego gra nie ruszy dalej. */ musi: boolean; ekran?: Ekran }

/** Sprawy, które czekają na innych ekranach niż „Klub”. */
export function zadaniaZEkranow(s: StanGry): Zadanie[] {
  const w: Zadanie[] = s.oferty.map((o) => ({ klucz: `oferta-${o.id}`, tytul: `Odpowiedz na ofertę: ${s.zawodnicy[o.zawodnik]!.nazwisko}`, musi: true, ekran: 'transfery' }));
  const [blad] = meczGracza(s) ? bledySkladu(s) : [];
  if (blad) w.push({ klucz: 'sklad', tytul: `Popraw skład. ${blad}`, musi: true, ekran: 'taktyka' });
  if (s.raport && s.gazeta) w.push({ klucz: 'gazeta', tytul: 'Gazeta pyta o ostatni mecz', musi: false, ekran: 'raport' });
  if (analizaCzeka(s)) w.push({ klucz: 'analiza', tytul: 'Wskaż przyczynę porażki', musi: false, ekran: 'raport' });
  if (s.trener.punkty > 0 && s.trener.umiejetnosci.length < UMIEJETNOSCI.length) w.push({ klucz: 'nauka', tytul: `Wydaj ${ile(s.trener.punkty, 'punkt', 'punkty', 'punktów')} nauki`, musi: false, ekran: 'trener' });
  return w;
}

const pokaz = (klucz: string): void => document.getElementById(`sprawa-${klucz}`)?.scrollIntoView({ block: 'start' });

/** Lista na samej górze ekranu „Klub”: co czeka na gracza i dokąd iść. */
export function DoZrobienia({ zadania }: { zadania: Zadanie[] }) {
  const przejdz = useGra((g) => g.przejdz);
  if (!zadania.length) return null;
  return (
    <section className="do-zrobienia" aria-label="Do zrobienia">
      <h2>Do zrobienia: {zadania.length}</h2>
      <ul>{[...zadania].sort((a, b) => +b.musi - +a.musi).map((z) => (
        <li key={z.klucz}><button type="button" onClick={() => (z.ekran ? przejdz(z.ekran) : pokaz(z.klucz))}>
          <Znak musi={z.musi} /><b>{z.tytul}</b><span aria-hidden="true">{z.ekran ? 'Przejdź ›' : 'Zdecyduj ↓'}</span>
        </button></li>
      ))}</ul>
    </section>
  );
}

export const Znak = ({ musi }: { musi: boolean }) => <em className={`znak ${musi ? 'musi' : ''}`}>{musi ? 'Musisz' : 'Możesz'}</em>;

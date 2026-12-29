import type { StylHali, Zagranie } from '../sim/model/typy.ts';

export const OPIS_STYLU: Record<StylHali, { nazwa: string; opis: string }> = {
  klepka: { nazwa: 'Klepka', opis: 'Krótko, na jeden kontakt, aż rywal się zakręci. Ogrywa kontrę, gubi się pod pressingiem.' },
  kontra: { nazwa: 'Kontra od bandy', opis: 'Odbiór, banda, dwóch na jednego. Ogrywa pressing, a cierpliwa klepka ją usypia.' },
  pressing: { nazwa: 'Pressing na całym', opis: 'Nikt nie ma czasu podnieść głowy. Ogrywa klepkę, ale kontra wjeżdża mu za plecy.' },
};
export const RUNDY_HALI = ['', '1. mecz w grupie', '2. mecz w grupie', '3. mecz w grupie', 'półfinał', 'finał'] as const;
export const WYNIK_HALI = ['Odpadliśmy w grupie.', 'Odpadliśmy w półfinale.', 'Przegraliśmy w finale.', 'Wygraliśmy turniej!'] as const;

/** Relacja z parkietu. {z} to zawodnik, {k} to jego klub. */
export const RELACJA_HALI: Partial<Record<Zagranie['typ'], readonly string[]>> = {
  poczatek: ['Gwizdek. Parkiet skrzypi, grzejniki parzą, gramy.', 'Zaczynamy. Woźny prosi, żeby nie w okna.'],
  gol: ['{z} z pierwszej piłki. Siatka aż podskoczyła.', '{z} między nogami bramkarza. Boli bardziej niż strzał w brzuch.', '{z} pod samą poprzeczkę. Bramkarz tylko odprowadził wzrokiem.', '{z} dobija z bliska. Brzydko, ale na tablicy tego nie napiszą.', '{z} mija dwóch i trafia. Trzeci tylko klaskał.', '{z} od słupka. Zza bandy słychać: „i o to chodzi”.'],
  obrona: ['{z} strzela, bramkarz paruje kolanem.', '{z} z całej siły, prosto w bramkarza. Ten udaje, że nie bolało.', 'Bramkarz wyciąga strzał, który oddał {z}.', '{z} w okienko, ale rękawica była pierwsza.'],
  banda: ['{z} trafia w bandę. Reklama tartaku ma nowe wgniecenie.', '{z} obok słupka, piłka wraca od bandy.', '{z} pudłuje, banda oddaje piłkę do gry.'],
  zmiana: ['Zmiana w locie: wchodzi {z}.', '{z} przeskakuje bandę i już jest w grze.'],
  przerwa: ['Przerwa. Herbata z termosu, jeden łyk na głowę.'],
  koniec: ['Koniec meczu. Obie drużyny pytają o kiełbasę.'],
};
export const KARNY_HALI: Record<'tak' | 'nie', readonly string[]> = {
  tak: ['{z} trafia z karnego.', '{z} pewnie, przy słupku.'],
  nie: ['{z} nie trafia z karnego.', '{z} w bramkarza. Cisza na trybunie.'],
};

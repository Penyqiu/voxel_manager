import type { FirmaWarunek, Region, TypOdprawy, TypUmowySponsora } from '../sim/model/typy.ts';

export const OPIS_ODPRAWY: Record<TypOdprawy, { nazwa: string; opis: string; trop: string }> = {
  skrzydla: { nazwa: 'Na ich obronę', opis: 'Każda piłka na najsłabszego obrońcę.', trop: 'obrona odstaje od reszty' },
  srodek: { nazwa: 'Przejmujemy środek', opis: 'Gęsto w pomocy i krótkie podania.', trop: 'pomoc nie nadąża' },
  strzaly: { nazwa: 'Strzelamy z każdej pozycji', opis: 'Bramkarz dziś ma się napracować.', trop: 'bramkarz jest niepewny' },
  mur: { nazwa: 'Zamykamy napastników', opis: 'Dwóch na każdego, kto umie strzelać.', trop: 'cała siła jest z przodu' },
  kontra: { nazwa: 'Czekamy na kontrę', opis: 'Oddajemy piłkę i uciekamy z nią.', trop: 'idą do przodu i zostawiają miejsce' },
};

export const OPIS_REGIONU: Record<Region, { nazwa: string; opis: string }> = {
  wsie: { nazwa: 'Sąsiednie wsie', opis: 'Rower, kanapki i lista boisk od sołtysa.' },
  miasto: { nazwa: 'Duże miasto', opis: 'Osiedlowe boiska, hala i bilet miesięczny.' },
  zagranica: { nazwa: 'Za granicę', opis: 'Autokar, słownik i adres kuzyna.' },
};
export const WIESCI_SKAUTA = {
  nic: ['Skaut wrócił z pustym notesem i pełnym słoikiem ogórków.', 'Skaut wrócił. Najlepszy zawodnik okolicy okazał się sędzią.', 'Skaut przez cały wyjazd oglądał nie ten turniej.'],
  perelka: '{z}, {wiek} lat. Skaut mówi, że od lat nie widział takiego talentu, a on dużo mówi, ale rzadko to.',
  solidny: '{z}, {wiek} lat, bez klubu. Żaden artysta, ale przychodzi na czas i podaje do swoich.',
  szwagier: '{z}, {wiek} lat. Skaut zapewnia, że to przypadek, że mają wspólnych teściów.',
};

export const OPIS_UMOWY_SPONSORA: Record<TypUmowySponsora, string> = { stala: 'Stała kwota', wyniki: 'Premia za wyniki', dziwna: 'Dziwny warunek' };
export const OPIS_WARUNKU: Record<FirmaWarunek, string> = {
  rozowe: 'Cały sezon gracie w różowych koszulkach. Kibice będą potrzebowali czasu.',
  catering: 'Kiełbaski sprzedaje sponsor i bierze większość zysku.',
  reklama: 'Raz w miesiącu drużyna gra w reklamie, zamiast odpoczywać.',
};
/** Firmy zmyślone. */
export const FIRMY: readonly string[] = [
  'Rol-Mlecz', 'Pasztet Babuni', 'Dachówka Plus', 'Skup Złomu Karat', 'Pierogarnia Gminna', 'Nawozy Bujny Łan', 'Meblościanka Marzeń', 'Tartak Drzazga',
  'Hurtownia Gumofilc', 'Oranżada Bąbel', 'Zakład Pogrzebowy Pogodny', 'Studnie i Szamba Głębia', 'Wędliny Pan Kabanos', 'Autokomis U Zenka', 'Okna Przeciąg', 'Salon Fryzur Grzywka',
];

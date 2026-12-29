import type { Odslona } from '../config/odslony.ts';

/** Wiadomość w tygodniu, w którym odsłania się nowa część gry. */
export const NOWE_FUNKCJE: Record<Odslona, string> = {
  sponsorzy: 'Skarbnik wrócił z miasta z trzema wizytówkami. W skrzynce na ekranie „Klub” wybierzesz, kto będzie na koszulkach.',
  transfery: 'Kierownik znalazł zeszyt z numerami zawodników. Od dziś działa ekran „Transfery”: kupisz tam, sprzedasz i wypożyczysz.',
  oboz: 'Zostały dwa tygodnie lata. Na ekranie „Klub” możesz wysłać drużynę na obóz przygotowawczy.',
  finanse: 'Skarbnik przyniósł pudełko po butach z rachunkami. Na ekranie „Finanse” sprawdzisz, na co idą pieniądze, i ustalisz cenę biletu.',
  sasiedzi: 'Zaczyna się liga, a z nią rachunki do wyrównania. Na ekranie „Klub” zobaczysz, z kim gramy derby i który trener wciąż wchodzi Ci w drogę.',
  trener: 'Przyszła Twoja pierwsza wypłata. Na ekranie „Trener” wydasz własne pieniądze i zobaczysz, czego możesz się nauczyć.',
  organizacja: 'Kierownik nie chce już sam decydować o kiełbaskach. Przed meczem ustalisz teraz organizację u siebie i podróż na wyjazd.',
  stadion: 'Gospodarz obiektu oddał Ci klucze. Na ekranie „Stadion” obejrzysz boisko i zaplanujesz rozbudowę.',
  odprawa: 'Wiadomo już, kto jak gra. Przed meczem możesz podejrzeć trenera rywala i zrobić odprawę. Szukaj ich na ekranie „Klub”.',
  stale: 'Drużyna pyta, kto bije rożne. W „Taktyce” jest nowy panel „Stałe fragmenty”.',
  sztab: 'Do drzwi puka masażysta z walizką. Na ekranie „Sztab i kibice” zatrudnisz ludzi do pomocy.',
  zadania: 'Zawodnicy znają już swoje miejsca. W „Taktyce” możesz im teraz dać osobne zadania.',
  juniorzy: 'Pod płotem ktoś podbija piłkę sto razy z rzędu. Zajrzyj na ekran „Juniorzy”.',
  okolica: 'Wieś zauważyła, że macie nowego trenera. Na ekranie „Klub” zobaczysz, jak zmienia się okolica.',
  historia: 'Kronikarz gminny kupił nowy zeszyt. Wszystko, co zrobisz, zapisuje na ekranie „Historia”.',
};

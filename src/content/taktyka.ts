import type { Formacja, RodzajTreningu, Suwak } from '../sim/model/typy.ts';

export const OPIS_FORMACJI: Record<Formacja, string> = {
  '4-4-2': 'Równowaga: trochę więcej piłki, żadnej dziury.',
  '4-3-3': 'Mocniejszy atak, słabsza obrona i mniej piłki.',
  '5-3-2': 'Szczelna obrona, za to trudniej stworzyć okazję.',
};
export const WPLYW_SUWAKOW: Record<'pressing' | 'tempo' | 'nastawienie' | 'linia', Record<Suwak, string>> = {
  pressing: {
    '-1': 'Rywal łatwiej rozgrywa, ale trudniej mu wejść w pole karne. Mniej biegania.',
    0: 'Bez premii i bez kosztu.',
    1: 'Rywal częściej gubi piłkę, my szybciej się męczymy i zostawiamy miejsce za plecami.',
  },
  tempo: {
    '-1': 'Pewniejsze podania, mniej akcji i słabszy atak.',
    0: 'Bez premii i bez kosztu.',
    1: 'Więcej akcji i groźniejszy atak, ale więcej strat i zmęczenia.',
  },
  nastawienie: {
    '-1': 'Trudniej nam strzelić gola i trudniej go stracić.',
    0: 'Bez premii i bez kosztu.',
    1: 'Więcej okazji dla nas, ale strata piłki otwiera drogę kontrom.',
  },
  linia: {
    '-1': 'Rywal łatwiej podchodzi pod pole karne, ale strzela z tłoku. Dobre na napastników szybszych od naszych obrońców.',
    0: 'Bez premii i bez kosztu.',
    1: 'Pułapka: więcej spalonych i mniej ataków rywala. Kto się przedrze, jest sam przed bramkarzem, więc obrońcy muszą być szybcy.',
  },
};
export const RADA_LINII = {
  szybsi: 'nasi obrońcy są szybsi od napastników rywala, więc możemy wyjść wyżej i łapać ich na spalonych.',
  rowni: 'nasi obrońcy i napastnicy rywala biegają podobnie. Wybierz to, co pasuje do reszty planu.',
  wolniejsi: 'napastnicy rywala są szybsi od naszych obrońców. Wyżej nas miną, głębiej mamy szansę.',
};
export const OPIS_TRENINGU: Record<RodzajTreningu, string> = {
  kondycja: 'Wytrzymałość i szybkość. Mocno męczy przed meczem.',
  technika: 'Technika i podania.',
  atak: 'Strzał i trochę techniki.',
  obrona: 'Obrona, a u bramkarzy bramkarstwo.',
  taktyka: 'Drużyna gra lepiej w najbliższym meczu. Prawie nie rozwija cech.',
  stale: 'Rożne i wolne. Forma stałych fragmentów rośnie, a bez ćwiczeń powoli ucieka.',
  luz: 'Odpoczynek i lepsze nastroje. Bez rozwoju.',
};

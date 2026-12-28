import type { Okrzyk, Ton } from '../sim/model/typy.ts';

export const OPIS_TONU: Record<Ton, { nazwa: string; opis: string }> = {
  spokojna: { nazwa: 'Spokojnie', opis: '„Panowie, głowa do góry”. Rzadko szkodzi, a najwięcej daje przy remisie i wysokiej stracie. Lenie słuchają jednym uchem.' },
  ostra: { nazwa: 'Ostro', opis: '„Co to ma być?!”. Budzi drużynę, która przegrywa jednym golem, i leni. Wrażliwi i awanturnicy mogą się obrazić.' },
  zart: { nazwa: 'Żartem', opis: '„Bramkarz rywali chyba szuka grzybów”. Rozluźnia, gdy prowadzimy. Przy złym wyniku nikomu nie jest do śmiechu.' },
};

export const OPIS_OKRZYKU: Record<Okrzyk, { nazwa: string; opis: string }> = {
  naprzod: { nazwa: 'Do przodu!', opis: 'Mocniejszy atak przez 10 minut. Koszt: dużo sił i dziury w obronie.' },
  faulowac: { nazwa: 'Faulować!', opis: 'Rywalowi trudniej rozgrywać przez 10 minut. Koszt: więcej fauli, karnych i kartek.' },
  czas: { nazwa: 'Na czas!', opis: 'Mniej akcji obu drużyn przez 10 minut. Koszt: słabszy atak i gwizdy kibiców, reputacja −1.' },
};

/** {d} drużyna, {w} wynik. Komentarz do decyzji trenera. */
export const KOMENTARZ_LAWKI: Record<Okrzyk | Ton, readonly string[]> = {
  naprzod: ['{d}: trener krzyczy „Do przodu!”. Słychać go w trzech gminach.', '„Wszyscy do ataku!”. {d} rusza, nawet woda z bidonów.'],
  faulowac: ['{d}: z ławki leci „Ostro!”. Sędzia udaje, że nie słyszał.', '„Nie głaskać!”, woła trener. {d} zaciska zęby i sznurówki.'],
  czas: ['{d}: nagle wszyscy wiążą buty.', '{d} gra na czas. Piłka po aut idzie krokiem spacerowym.'],
  spokojna: ['{d}: w szatni było cicho i rzeczowo. Herbata nie zdążyła wystygnąć.'],
  ostra: ['{d}: krzyk z szatni zdjął tynk ze ściany.'],
  zart: ['{d}: z szatni słychać śmiech. Podobno chodziło o buty kierownika.'],
};

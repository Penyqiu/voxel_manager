/** Osiągnięcia w kolejności z ekranu. Warunki są w sim/club/kronika.ts. */
export const OSIAGNIECIA = {
  pierwsza: { nazwa: 'Pierwsze koty', opis: 'Wygraj mecz ligowy.' },
  pogrom: { nazwa: 'Bez litości', opis: 'Wygraj mecz ligowy co najmniej pięcioma golami.' },
  seria: { nazwa: 'Mur w gminie', opis: 'Rozegraj 10 meczów ligowych z rzędu bez porażki.' },
  niepokonani: { nazwa: 'Niepokonani', opis: 'Przejdź cały sezon ligowy bez porażki.' },
  derby: { nazwa: 'Król miedzy', opis: 'Wygraj trzy razy z rzędu derby z tym samym rywalem.' },
  puchar: { nazwa: 'Puchar na lodówce', opis: 'Zdobądź puchar gminny.' },
  awans: { nazwa: 'W górę', opis: 'Awansuj do wyższej ligi.' },
  oszczedny: { nazwa: 'Bez grosza na transfery', opis: 'Awansuj w sezonie, w którym nie sprowadzisz żadnego zawodnika.' },
  piecioro: { nazwa: 'Swoi ludzie', opis: 'Awansuj z co najmniej pięcioma wychowankami w jedenastce.' },
  wychowankowie: { nazwa: 'Wszyscy stąd', opis: 'Awansuj samymi wychowankami: cała jedenastka z Twojej drużyny juniorów.' },
  legenda: { nazwa: 'Żywa legenda', opis: 'Miej w klubie zawodnika ze 100 meczami ligowymi pod Twoją wodzą.' },
  strzelec: { nazwa: 'Armata', opis: 'Miej w klubie zawodnika z 50 golami ligowymi pod Twoją wodzą.' },
  tlum: { nazwa: 'Tłum', opis: 'Zagraj mecz przy co najmniej 5000 widzów u siebie.' },
  stadion: { nazwa: 'Budowniczy', opis: 'Ukończ wszystkie rozbudowy stadionu.' },
  slowo: { nazwa: 'Słowo to słowo', opis: 'Dotrzymaj trzech obietnic złożonych prezesowi albo sponsorowi.' },
  dom: { nazwa: 'Na swoim', opis: 'Kup dom z prywatnych pieniędzy.' },
  ekstraklasa: { nazwa: 'Na szczycie', opis: 'Wprowadź klub do Ekstraklasy.' },
  mistrz: { nazwa: 'Mistrz Polski', opis: 'Zdobądź mistrzostwo Polski.' },
  dublet: { nazwa: 'Dublet', opis: 'Zdobądź mistrzostwo Polski i puchar gminny w jednym sezonie.' },
  twardziel: { nazwa: 'Twardziel', opis: 'Dojdź do Ekstraklasy na poziomie twardym.' },
} as const satisfies Record<string, { nazwa: string; opis: string }>;
export type Osiagniecie = keyof typeof OSIAGNIECIA;

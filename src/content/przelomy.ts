/** Teksty ekranów przełomowych. {klub} to nasz klub, {liga} to liga, której dotyczy ekran. */
export const PRZELOMY = {
  awans: { tytul: 'Awans!', tekst: 'Remiza świeci światłami, sołtys płacze, a kapitan zgubił but. Następny sezon: {liga}.' },
  spadek: { tytul: 'Spadek', tekst: 'Cisza w szatni, słychać tylko lodówkę. Następny sezon: {liga}. Wpływy będą mniejsze, a najlepsi mogą chcieć odejść.' },
  mistrzostwo: { tytul: 'Mistrz Polski!', tekst: '{klub} na szczycie. Ktoś z tyłu pyta, czy to na pewno ten sam klub, w którym krowy wchodziły na murawę. Możesz grać dalej i bronić tytułu.' },
  propozycje: { tytul: 'Telefon się urywa', tekst: 'Sezon się skończył, a prezesi sprawdzają, czy umiesz się pakować. Klub {klub} liczy, że zostaniesz.' },
  puchar: { tytul: 'Puchar jest nasz!', tekst: '{klub} zdobywa puchar gminny. Puchar cieknie, ale barszcz mieści się w nim znakomicie.' },
  europa: { tytul: 'Europa klęczy!', tekst: '{klub} zdobywa puchar za granicą. Na lotnisku czeka orkiestra strażacka, a celnik pyta, czy puchar jest do oclenia.' },
  pozegnanie: { tytul: 'Ostatni gwizdek', tekst: 'Pełne trybuny, równa trawa i jeden zawodnik, który udaje, że coś mu wpadło do oka.' },
  scenariusz: { tytul: 'Koniec wyzwania', tekst: '' },
  zwolnienie: { tytul: 'Zwolnienie', tekst: 'Prezes podziękował za współpracę. Kwiatów nie było, był za to długopis do podpisu. Cel zarządu był za daleko, a cierpliwość za krótka, ale telefon już dzwoni.' },
  bankructwo: { tytul: 'Bankructwo', tekst: '{klub} nie zapłacił rachunków. Komornik zabrał piłki, siatki i grill. To koniec tej kariery.' },
  rozwiazanie: { tytul: 'Klub rozwiązany', tekst: '{klub} dwa razy z rzędu zajął ostatnie miejsce w B-klasie. Walne zebranie trwało cztery minuty. To koniec tej kariery.' },
  koniecSezonu: { tytul: 'Koniec sezonu', tekst: '' },
} as const;

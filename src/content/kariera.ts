import type { PowodOdwetu, Scenariusz, TypEuropy } from '../sim/model/typy.ts';

/** Zmyślone kluby zagraniczne. Zapis: "Nazwa|Miejscowość|Kraj". */
export const KLUBY_EUROPY: readonly string[] = [
  'Real|Siesta|Hiszpania', 'Deportivo|Paella|Hiszpania', 'Calcio|Lazania|Włochy', 'Sporting|Mozzarella|Włochy', 'Teatime|Rovers|Anglia', 'Kolejka|Wanderers|Anglia',
  'Eintracht|Kaputt|Niemcy', 'Bratwurst|Nullacht|Niemcy', 'Olympique|Bagietka|Francja', 'Racing|Croissant|Francja', 'Wiatrak|Tulipanowo|Holandia', 'Sardinha|Atlantico|Portugalia',
  'Haggis|Thistle|Szkocja', 'Sokol|Knedlik|Czechy', 'Akropol|Tzatziki|Grecja', 'Kebabspor|Bosfor|Turcja', 'Fjord|Løsøs|Norwegia', 'Fondue|Zegarmistrz|Szwajcaria',
  'Walc|Sznycel|Austria', 'Csárda|Gulasz|Węgry', 'Hammer|Klopsiki|Szwecja', 'Gofry|Bruksela Dolna|Belgia', 'Burek|Adriatyk|Chorwacja', 'Klocki|Bilund|Dania',
];

export const PUCHARY_EUROPY: Record<TypEuropy, { nazwa: string; dopelniacz: string }> = {
  mistrzow: { nazwa: 'Puchar Mistrzów', dopelniacz: 'Pucharu Mistrzów' },
  kontynentu: { nazwa: 'Puchar Kontynentu', dopelniacz: 'Pucharu Kontynentu' },
};
export const RUNDY_EUROPY = ['', '1. mecz fazy grupowej', '2. mecz fazy grupowej', '3. mecz fazy grupowej', '4. mecz fazy grupowej', 'ćwierćfinał', 'półfinał', 'finał'] as const;

export const KADRY = {
  seniorzy: 'reprezentacji Polski', mlodziez: 'młodzieżowej reprezentacji Polski', region: 'kadry regionu',
} as const;

/** Dlaczego klub ma do nas żal. {klub} to jego nazwa. */
export const TEKSTY_ODWETU: Record<PowodOdwetu, string> = {
  pogrom: 'pamięta pogrom', transfer: 'nie wybaczył zabranego zawodnika', gazeta: 'wyciął z gazety słowa trenera i powiesił je w szatni', odejscie: 'to Twój dawny klub i czuje się porzucony',
};

export const SCENARIUSZE_TEKSTY: Record<Scenariusz, { nazwa: string; opis: string; cel: string; zasady: string; sukces: string; porazka: string }> = {
  bankrut: {
    nazwa: 'Komornik u bram', opis: 'Zima, klub z dołu A-klasy i dług większy niż budynek klubowy. Masz pół sezonu.',
    cel: 'Skończ sezon na 8. miejscu lub wyżej i z kontem bez długu.', zasady: 'Zaczynasz w styczniu. Prezes nie da już pożyczki.',
    sukces: 'Komornik oddał piłki i zapytał o karnet. Dług zniknął, klub został w lidze.', porazka: 'Komornik zabrał nawet chorągiewki. Tym razem się nie udało, ale można grać dalej.',
  },
  kara: {
    nazwa: 'Minus dziewięć', opis: 'Poprzedni prezes kupował mecze jak ziemniaki, na worki. Klub A-klasy zaczyna z karą.',
    cel: 'Utrzymaj się: 8. miejsce lub wyżej.', zasady: 'Od pierwszego dnia masz 9 punktów mniej.',
    sukces: 'Minus dziewięć odrobione. Tabela przeprosiła.', porazka: 'Dziewięciu punktów zabrakło, bo dziewięciu punktów nie było. Można grać dalej.',
  },
  wychowankowie: {
    nazwa: 'Tylko swoi', opis: 'Cała kadra to miejscowi juniorzy. Najstarszy ma dwadzieścia lat, a najmłodszy klasówkę w poniedziałek.',
    cel: 'Stań na podium B-klasy: 3. miejsce lub wyższe.', zasady: 'Do końca sezonu żadnych transferów do klubu ani wypożyczeń.',
    sukces: 'Dzieciaki ograły pół powiatu. Kronika szkolna ma nowy rozdział.', porazka: 'Nauka kosztuje, zwłaszcza w błocie. Chłopaki są młodzi i można grać dalej.',
  },
};

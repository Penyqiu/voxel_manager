import type { Charakter } from '../sim/model/typy.ts';

export const OPIS_CHARAKTERU: Record<Charakter, { nazwa: string; opis: string }> = {
  zwykly: { nazwa: 'zwyczajny', opis: 'Robi swoje i idzie do domu.' },
  lider: { nazwa: 'lider', opis: 'Trzyma szatnię w ryzach: lepsze nastroje, łagodniejsze złe reakcje w przerwie i łatwiejsza zgoda po kłótni.' },
  len: { nazwa: 'leń', opis: 'Częściej opuszcza treningi i wolniej się rozwija. Budzi go tylko ostra rozmowa.' },
  awanturnik: { nazwa: 'awanturnik', opis: 'Więcej fauli, kartek i kłótni. Ostra rozmowa go rozsierdzi.' },
  wrazliwy: { nazwa: 'wrażliwy', opis: 'Mocniej przeżywa zwycięstwa i porażki. Nie krzycz na niego w przerwie.' },
  dusza: { nazwa: 'dusza towarzystwa', opis: 'Poprawia nastroje w kadrze i szybko znajduje kumpli.' },
  ambitny: { nazwa: 'ambitny', opis: 'Szybciej się rozwija, ale źle znosi siedzenie na ławce.' },
};

export const IMIONA = 'Adam Andrzej Arkadiusz Artur Bartosz Bogdan Bogusław Cezary Czesław Damian Daniel Dariusz Dominik Edward Emil Eugeniusz Filip Franciszek Grzegorz Henryk Hubert Ireneusz Jacek Jakub Jan Janusz Jarosław Jerzy Józef Kamil Karol Kazimierz Konrad Krystian Krzysztof Leszek Łukasz Maciej Marcin Marek Mariusz Mateusz Michał Mieczysław Mirosław Norbert Patryk Paweł Piotr Przemysław Radosław Rafał Robert Roman Ryszard Sebastian Sławomir Stanisław Stefan Sylwester Szymon Tadeusz Tomasz Wacław Waldemar Wiesław Witold Władysław Wojciech Zbigniew Zdzisław Zenon'.split(' ');

export const NAZWISKA = 'Bagnowski Baranek Bednarz Bielas Bociek Borówka Brzózka Buczek Bylica Cebula Chmielarz Chrobak Ciepły Ciosek Cygan Czapla Czubak Drabik Drozd Dudzik Dymek Dziedzic Fijał Flisak Furman Gajda Garncarz Gawron Gąsior Gburek Gil Głąb Gomoła Grabiec Grzyb Gwizdek Hajduk Heban Hojnacki Hryń Igielski Jagoda Jamróz Jarząbek Jasiek Jeleń Jeż Kaczor Kalafior Kapusta Karaś Karczmarz Kawka Kiełb Klepacz Klimek Kłos Kobus Kogut Kołacz Kołodziej Komar Kopeć Kopyto Korbas Kos Kosiarz Kowalik Kozera Krawczyk Kret Kruk Krupa Kubik Kucharz Kudła Kula Kurek Kwaśny Lasota Lebioda Leśniak Lis Listek Łapa Łoś Łopata Łuczak Machaj Majcher Majster Malec Marchewka Maślak Mazurek Miętus Miś Młynek Mokry Motyka Mróz Mucha Niedbała Niemiec Noga Nosek Ogórek Okoń Olcha Orlik Osa Osika Ostrowski Paluch Pasternak Pawlik Pestka Piecuch Pietrucha Pietrzyk Pigwa Piwko Płotka Podkowa Pokrywka Polak Potok Prusak Pyrka Pytel Rak Ratajczyk Rogal Rosół Rudy Rybka Rzepa Sadło Sadowy Sęk Siekiera Sikorka Siwek Skiba Skowron Skrzypek Słoma Słowik Smyk Snopek Socha Sołtys Sowa Sroka Stachura Stelmach Stolarz Stopa Suchy Surma Sus Szczepan Szczygieł Szewc Szpak Świerk Świstak Tarka Tkacz Tokarz Topola Traczyk Trawka Trzaska Twardy Tyczka Urban Walczyk Warzecha Wąs Węgorz Wiącek Wiatr Wierzba Wilczek Wiśniak Wnuk Wojtas Wolny Wróbel Wrona Wrzos Zając Zaręba Zdun Zięba Zimny Zygmunt Żabka Żak Żelazo Żuk Żuraw Żyto'.split(' ');

/** Zawody amatorów. `zmiany` oznacza pracę zmianową i słabszą frekwencję na treningu. */
export const ZAWODY: { nazwa: string; zmiany: boolean }[] = [
  { nazwa: 'tartak', zmiany: true }, { nazwa: 'rolnik', zmiany: false }, { nazwa: 'mechanik', zmiany: false },
  { nazwa: 'stolarz', zmiany: false }, { nazwa: 'piekarz', zmiany: true }, { nazwa: 'kierowca PKS', zmiany: true },
  { nazwa: 'listonosz', zmiany: false }, { nazwa: 'murarz', zmiany: false }, { nazwa: 'elektryk', zmiany: false },
  { nazwa: 'nauczyciel WF', zmiany: false }, { nazwa: 'strażak', zmiany: true }, { nazwa: 'hutnik', zmiany: true },
  { nazwa: 'masarz', zmiany: true }, { nazwa: 'sprzedawca', zmiany: false }, { nazwa: 'bezrobotny', zmiany: false },
  { nazwa: 'dekarz', zmiany: false }, { nazwa: 'ochroniarz', zmiany: true }, { nazwa: 'kolejarz', zmiany: true },
];
export const ZAWOD_UCZEN = 'uczeń';
export const ZAWOD_ZAWODOWIEC = 'zawodowiec';

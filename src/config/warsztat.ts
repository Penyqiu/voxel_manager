import type { FirmaWarunek, TypOdprawy, TypTrenera, TypUmowySponsora, Region, TypZadania } from '../sim/model/typy.ts';
import type { Ustawienie } from './mecz.ts';

/** Liczby warsztatu trenera: uczący się rywale, odprawa, kapitan, nauka indywidualna, wyprawy skautów i sponsorzy. */

export const NAUKA = {
  /** Tyle naszych ostatnich meczów pamiętają trenerzy rywali. */
  pamiec: 5,
  /** Od którego powtórzenia tego samego ustawienia zaczynają je rozumieć. */
  odPowtorzen: 3,
  /** Jak pilnie odrabiają lekcje: w B-klasie i w Ekstraklasie. */
  pilnosc: { najnizej: 0.4, najwyzej: 1 },
  /** Kara za każde kolejne powtórzenie przy pełnej pilności. */
  kara: { posiadanie: -0.5, rozegranie: -1, atak: -1.3 } as Ustawienie,
  /** Zadania, za które rywal potrafi przykleić do naszego zawodnika plaster. */
  gwiazdy: ['rozgrywajacy', 'schodzacy', 'lis', 'falszywa'] as readonly TypZadania[],
  /** Najgorsze dopasowanie obrońcy, przy którym trener rywala i tak każe mu kryć. */
  plasterOd: -2,
  /** Zadania, które lubi dany trener. Rozdaje je tylko pasującym zawodnikom. */
  zadania: {
    rzemieslnik: ['rozgrywajacy'], murarz: ['plaster'], ostry: ['plaster', 'schodzacy'],
    hazardzista: ['wahadlo', 'lis', 'schodzacy'], kameleon: ['plaster', 'rozgrywajacy', 'lis', 'falszywa'],
  } as Record<TypTrenera, readonly TypZadania[]>,
};

/** Plan na jeden mecz. Trafiony uderza w słabość rywala, chybiony tylko przeszkadza. */
export const ODPRAWA: Record<TypOdprawy, { trafiona: Ustawienie; chybiona: Ustawienie }> = {
  skrzydla: { trafiona: { atak: 3, rozegranie: 1.5 }, chybiona: { atak: -2, rozegranie: -1.5 } },
  srodek: { trafiona: { posiadanie: 3, rozegranie: 3 }, chybiona: { posiadanie: -2, rozegranie: -2.5 } },
  strzaly: { trafiona: { strzal: 3.5, atak: 1 }, chybiona: { strzal: -2.5, atak: -1.5 } },
  mur: { trafiona: { obrAtaku: 3.5, obrStrzalu: 1.5 }, chybiona: { atak: -3, posiadanie: -1 } },
  kontra: { trafiona: { obrAtaku: 3.5, atak: 2.5, posiadanie: -1 }, chybiona: { posiadanie: -3, atak: -2 } },
};

export const KAPITAN = {
  autorytet: { wiek: 1.4, doWieku: 34, mecze: 0.1, najwiecejMeczow: 15, sila: 1.2, ulubieniec: 8, wychowanek: 4,
    charakter: { zwykly: 0, lider: 22, dusza: 8, ambitny: 4, wrazliwy: -4, len: -8, awanturnik: -8 } },
  /** Od tylu punktów szatnia słucha kapitana. Z takim na boisku drużyna gra pewniej. */
  szanowany: 30, sila: 0.5, morale: 0.3,
  /** Mnożnik szansy na kłótnię i dodatek do szansy zgody. */
  klotnie: { lider: 0.5, dusza: 0.6, awanturnik: 1.5 } as Partial<Record<string, number>>, szanowanyKlotnie: 0.8, zgoda: 0.1,
  /** Zmiana kapitana: żal odebranej opaski, radość nowego i szmer, gdy nowy ma dużo mniejszy autorytet. */
  zal: -12, radosc: 8, szmer: -4, szmerOd: 10,
  /** Sprzedaż jednego z trzech najważniejszych ludzi w szatni. */
  filary: 3, odejscieKapitana: -7, odejscieFilaru: -4,
};

export const WATEK = { szansa: 0.09, odTygodnia: 3, weteran: 33, uraz: 3 };

export const INDYWIDUALNY = {
  miejsc: 2, pozycja: 16, zadanie: 11,
  /** Tempo nauki. */
  mlody: { do: 23, x: 1.3 }, stary: { od: 29, x: 0.7 }, ambitny: 1.2, len: 0.75,
  /** Cena: co tydzień mniej sił, a zwykły trening daje połowę. */
  kondycja: -7, morale: -0.8, trening: 0.5,
  /** Dodatkowe dopasowanie wyuczonego zadania i przyrost potrzebnych cech. */
  dopasowanie: 3, cecha: 1.5,
};

export const WYPRAWY: Record<Region, { koszt: number; tygodnie: number; szanse: { perelka: number; solidny: number; szwagier: number }; talent: number }> = {
  wsie: { koszt: 180, tygodnie: 2, szanse: { perelka: 0.12, solidny: 0.33, szwagier: 0.25 }, talent: 14 },
  miasto: { koszt: 420, tygodnie: 3, szanse: { perelka: 0.25, solidny: 0.35, szwagier: 0.15 }, talent: 15.5 },
  zagranica: { koszt: 950, tygodnie: 5, szanse: { perelka: 0.42, solidny: 0.28, szwagier: 0.1 }, talent: 18 },
};
/** Skaut w sztabie wie, kogo pytać, a szwagier jest najwyżej towarzyski. */
export const WYPRAWA = { skaut: 1.35, solidny: 1.5, szwagier: { sila: -9, wiek: 31, morale: 5 } };

/** Udział zwykłej raty, premia za wygraną w lidze jako część rocznej kwoty. */
export const SPONSOR: Record<TypUmowySponsora, { rata: number; wygrana: number }> = {
  stala: { rata: 1, wygrana: 0 },
  wyniki: { rata: 0.68, wygrana: 0.045 },
  dziwna: { rata: 1.2, wygrana: 0 },
};
export const WARUNKI: Record<FirmaWarunek, { kibice?: number; kielbaski?: number; kondycja?: number; coTygodni?: number }> = {
  /** Różowe koszulki przez cały sezon. */
  rozowe: { kibice: -12 },
  /** Sponsor sam sprzedaje jedzenie na meczach. */
  catering: { kielbaski: 0.35 },
  /** Raz w miesiącu cała drużyna gra w reklamie. */
  reklama: { kondycja: -9, coTygodni: 4 },
};
export const ROZOWY = { koszulka: '#f48fb8', dodatek: '#ffffff', spodenki: '#ffffff' };

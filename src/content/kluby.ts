import type { Barwy } from '../sim/model/typy.ts';

/** 80 zmyślonych klubów, po 10 na ligę, od Ekstraklasy (poziom 1) do B-klasy (poziom 8). Zapis: "Nazwa|Miejscowość". */
export const KLUBY: readonly (readonly string[])[] = [
  ['Stal|Nowogród Rudny', 'Polonez|Wielkoborze', 'Górnik|Węglowiec Śląski', 'Portowiec|Solna Zatoka', 'Metalowiec|Hutniczyn', 'Korona|Królowe Mosty', 'Olimpia|Lipogród', 'Unia|Rzeczne Miasto', 'Czarni|Kruszgród', 'Motor|Traktorowo'],
  ['Włókniarz|Przędzalnia', 'Hutnik|Żeliwna Góra', 'Energetyk|Kominowo', 'Lechita|Białopole Wielkie', 'Kolejarz|Zwrotnica', 'Chemik|Retortowo', 'Gwardia|Strażnica Dolna', 'Granit|Kamienny Bród', 'Stoczniowiec|Kadłubowo', 'Bałtyk|Mewia Kępa'],
  ['Cukrownik|Buraczyn', 'Garbarnia|Skórzewko Fabryczne', 'Naftowiec|Szybowa Ropa', 'Zagłębie|Sztolnia', 'Papiernik|Celulozowo', 'Szkło|Butelczyn', 'Mazur|Jeziorna Buda', 'Drwęca|Mostki Wielkie', 'Zawisza|Rycerzowo', 'Karpaty|Halny Potok'],
  ['Browar|Chmielniki Stare', 'Cementownia|Wapienna Góra', 'Sokół|Grodzisko Leśne', 'Orlęta|Gniazdowo Polne', 'Meblarz|Wióry', 'Tęcza|Farbiarnia', 'Ceramik|Garncary Nowe', 'Mechanik|Śrubowo', 'Pogoń|Zającowo', 'Victoria|Laurowo'],
  ['Mleczarz|Śmietankowo', 'Kłos|Mączna Wola', 'Leśnik|Szyszkowo', 'Rolnik|Kombajnowo', 'Spójnia|Zgodna', 'Wicher|Wiatraczki', 'Rzemieślnik|Dłutowo Małe', 'Piast|Kołodziejki', 'Budowlani|Pustakowo', 'Skała|Głazy Górne'],
  ['Tartak|Trocinowo', 'Grom|Burzowa Wola', 'Błękitni|Niebyłowo', 'Iskra|Krzesiwo Dolne', 'Huragan|Dachówki', 'Młynarz|Kamień Młyński', 'Orzeł|Wronie Gniazdo', 'Zryw|Hamulcowo', 'Gwiazda|Pochmurna', 'Jedność|Rozstaje Małe'],
  ['LZS|Krowia Miedza', 'Traktor|Błotnica Kolonia', 'Świt|Późna', 'Sparta|Spokojna Wieś', 'Pszczelarz|Miodownik', 'Olszynka|Bagienko', 'Zieloni|Szara Wólka', 'Start|Metowo', 'Rybak|Suchy Staw', 'Wisłoczek|Przeprawa'],
  ['Remiza|Pożarki', 'Kopacz|Kartoflisko', 'Gromada|Zapłotki Małe', 'Zorza|Ciemne', 'Płomień|Mokre Drwa', 'Wierzba|Gruszkowo', 'Bocian|Żabie Doły', 'Dąb|Brzózki Krzywe', 'Kogut|Zaspane', 'Podkowa|Końska Wólka'],
];

const b = (koszulka: string, dodatek: string, spodenki: string, wzor: Barwy['wzor'] = 'gladkie'): Barwy => ({ koszulka, dodatek, spodenki, wzor });

export const BARWY: readonly Barwy[] = [
  b('#c62828', '#ffffff', '#ffffff'), b('#1e5aa8', '#ffffff', '#ffffff'), b('#2e7d32', '#ffffff', '#ffffff'),
  b('#f2c230', '#1b1b1b', '#1b1b1b'), b('#222222', '#f2c230', '#222222', 'pasy'), b('#ffffff', '#c62828', '#c62828', 'szarfa'),
  b('#6a1b3a', '#9ec9e8', '#ffffff'), b('#ef6c00', '#1b1b1b', '#1b1b1b'), b('#5fa8d8', '#ffffff', '#1e3a5f'),
  b('#c62828', '#1e5aa8', '#1e5aa8', 'polowki'), b('#2e7d32', '#222222', '#222222', 'pasy'), b('#f7f7f7', '#1e5aa8', '#1e5aa8', 'pasy'),
  b('#1e3a5f', '#f2c230', '#1e3a5f'), b('#8d5a2b', '#f5e9d0', '#f5e9d0'), b('#7b4fa3', '#ffffff', '#ffffff'),
  b('#f2c230', '#2e7d32', '#2e7d32', 'polowki'),
];

import { RZUTY as R } from '../config/rzuty.ts';

const pkt = (x: number): string => String(Math.round(x * 100));

export const MIEJSCE_RZUTU = ['Lewo', 'Środek', 'Prawo'] as const;
export const W_STRONE = ['w lewo', 'w środek', 'w prawo'] as const;
export const SPOSOB_RZUTU = [
  { nazwa: 'Pewnie', opis: `Zmylony bramkarz: +${pkt(R.stawka[0])} do szansy gola. Odgadł stronę: −${pkt(R.stawka[0] * 2)}.` },
  { nazwa: 'Mocno', opis: `Najmniejsze ryzyko: +${pkt(R.stawka[1])} albo −${pkt(R.stawka[1] * 2)}. Lubią to zawodnicy z mocnym strzałem.` },
  { nazwa: 'Podcinka', opis: `Wszystko albo wstyd: +${pkt(R.stawka[2])} albo −${pkt(R.stawka[2] * 2)}. Lubią to technicy.` },
] as const;

/** {z} strzela, {z2} broni. Zdania nie zdradzają stanu, bo ten dopisuje komentator. */
export const KOMENTARZ_RZUTU = {
  zmylony: ['Gol! {z} w jedną, bramkarz w drugą.', '{z} zmylił bramkarza jak listonosz psa. Gol!', 'Bramkarz pofrunął nie tam, gdzie trzeba. {z} trafia!'],
  podcinka: ['Podcinka! {z} trafia, a trener na chwilę przestał oddychać.', '{z} podcina jak profesor. Bezczelne i piękne!'],
  mimo: ['Bramkarz wyczuł stronę, ale {z} i tak trafia!', '{z} trafia, choć bramkarz miał to na rękawicach.'],
  obrona: ['Obronione! Bramkarz czytał to jak gazetę. {z} łapie się za głowę.', 'Bramkarz wiedział! {z} strzela prosto w jego plan.'],
  pudlo: ['{z} nie trafia w bramkę! Bramkarz leżał gdzie indziej i nie wierzy w swoje szczęście.', 'Obok! {z} szuka winnego w murawie.'],
  mur: ['{z} uderza, a piłka odbija się od obrońców.', 'Mur wytrzymał. {z} rozmasowuje kostkę.'],
} as const;

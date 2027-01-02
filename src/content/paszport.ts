import type { Pieczatka } from '../sim/model/typy.ts';

/** Pieczątki w paszporcie trenera. Znak stoi na pieczątce, `jak` podpowiada, skąd ją wziąć. */
export const OPIS_PIECZATKI: Record<Pieczatka, { nazwa: string; znak: string; jak: string }> = {
  wjazd: { nazwa: 'Wjazd', znak: '✈', jak: 'Podpisz umowę w tym kraju.' },
  sezon: { nazwa: 'Cały sezon', znak: '26', jak: 'Dociągnij sezon do końca.' },
  jezyk: { nazwa: 'Język', znak: 'Aa', jak: 'Naucz się języka na 85 punktów.' },
  awans: { nazwa: 'Awans', znak: '▲', jak: 'Awansuj z drugiej ligi.' },
  puchar: { nazwa: 'Puchar', znak: '♛', jak: 'Zdobądź puchar krajowy.' },
  mistrz: { nazwa: 'Tytuł', znak: '★', jak: 'Wygraj najwyższą ligę.' },
};

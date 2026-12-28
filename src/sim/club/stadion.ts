import { ROZBUDOWY } from '../../config/klub.ts';
import type { Klub, StanGry } from '../model/typy.ts';
import { ksieguj, wiadomosc } from '../stan.ts';

/** Zwraca powód odmowy albo null, jeśli budowę można zacząć. */
export function przeszkodaBudowy(k: Klub): string | null {
  if (k.budowa) return `Trwa budowa: ${ROZBUDOWY[k.budowa.cel - 1]!.nazwa}.`;
  const r = ROZBUDOWY[k.stadion];
  if (!r) return 'Stadion ma już wszystkie rozbudowy.';
  if (k.saldo < r.koszt) return `Brakuje ${(r.koszt - k.saldo).toLocaleString('pl-PL')} zł.`;
  return null;
}

export function zacznijBudowe(s: StanGry, k: Klub): string | null {
  const blad = przeszkodaBudowy(k);
  if (blad) return blad;
  const r = ROZBUDOWY[k.stadion]!;
  ksieguj(s, k, -r.koszt, 'stadion', `Rozbudowa: ${r.nazwa}`);
  k.budowa = { cel: k.stadion + 1, zostalo: r.tygodnie, razem: r.tygodnie };
  return null;
}

export function tydzienBudowy(s: StanGry, k: Klub): void {
  if (!k.budowa || --k.budowa.zostalo > 0) return;
  k.stadion = k.budowa.cel;
  k.budowa = null;
  if (k.id === s.klubGracza) wiadomosc(s, `Budowa zakończona: ${ROZBUDOWY[k.stadion - 1]!.nazwa}.`, 'dobra');
}

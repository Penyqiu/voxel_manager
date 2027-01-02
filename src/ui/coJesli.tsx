import { coJesli, type Zmiana } from '../sim/club/coJesli.ts';
import type { StanGry } from '../sim/model/typy.ts';
import { zl } from './format.ts';

/** Jak decyzja zmieni stan kasy na koniec sezonu. Stoi przy przycisku, który wydaje pieniądze. */
export function PrognozaPo({ przed, po, dopisek }: { przed: number; po: number; dopisek?: string }) {
  return (
    <span className={`co-jesli ${po < 0 ? 'zle' : ''}`} role="status">
      <span>Prognoza na koniec sezonu</span>
      <span>{zl(przed)} <span aria-hidden="true">→</span><span className="ukryte"> zmieni się na </span> <b>{zl(po)}</b></span>
      {(po < 0 || dopisek) && <small>{po < 0 && (przed < 0 ? 'Klub i bez tego kończy sezon pod kreską.' : 'Z tym wydatkiem kończymy sezon pod kreską.')} {dopisek}</small>}
    </span>
  );
}

export const CoJesli = ({ s, dopisek, ...zmiana }: { s: StanGry; dopisek?: string } & Zmiana) =>
  (zmiana.teraz || zmiana.rocznie ? <PrognozaPo {...coJesli(s, zmiana)} {...(dopisek && { dopisek })} /> : null);

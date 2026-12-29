import { Fragment, useState, type ReactNode } from 'react';

/** Liczba przy nazwie oznacza sprawy, które czekają na gracza. */
type Podstrona = readonly [nazwa: string, tresc: ReactNode, ile?: number];

/** Ostatnio otwarta podstrona każdego ekranu. Trwa do zamknięcia gry i nie trafia do zapisu. */
const ostatnie = new Map<string, string>();

/** Dzieli gęsty ekran na podstrony. Rysuje tylko otwartą, a przy jednej nie pokazuje przełącznika. */
export function Podstrony({ klucz, strony }: { klucz: string; strony: readonly (Podstrona | false | undefined)[] }) {
  const [wybrana, setWybrana] = useState(() => ostatnie.get(klucz));
  const lista = strony.filter((x): x is Podstrona => !!x);
  const teraz = lista.find(([n]) => n === wybrana) ?? lista[0];
  if (!teraz) return null;
  return (
    <div className="z-podstronami">
      {lista.length > 1 && <div className="podstrony" role="group" aria-label="Podstrony">
        {lista.map(([n, , ile]) => <button type="button" key={n} aria-pressed={n === teraz[0]} onClick={() => { ostatnie.set(klucz, n); setWybrana(n); }}>{n}{!!ile && <em>{ile}</em>}</button>)}
      </div>}
      <Fragment key={teraz[0]}>{teraz[1]}</Fragment>
    </div>
  );
}

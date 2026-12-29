import type { CSSProperties } from 'react';
import type { Barwy } from '../sim/model/typy.ts';
import { bezRuchu } from '../state/ustawienia.ts';

/** Papierki w barwach klubu. To tylko ozdoba: nie łapią kliknięć i znikają, gdy ruch jest wyłączony. */
export function Konfetti({ barwy, ile = 46 }: { barwy: Barwy; ile?: number }) {
  if (bezRuchu()) return null;
  const kolory = [barwy.koszulka, barwy.dodatek, '#ffc94d', '#b79dff'];
  return (
    <div className="konfetti" aria-hidden="true">
      {Array.from({ length: ile }, (_, i) => <i key={i} style={{ left: `${(i * 37.3) % 100}%`, background: kolory[i % 4], animationDelay: `${((i * 0.77) % 3.4).toFixed(2)}s`, animationDuration: `${(2.8 + ((i * 0.61) % 2)).toFixed(2)}s`, '--dryf': `${((i * 53) % 160) - 80}px` } as CSSProperties} />)}
    </div>
  );
}

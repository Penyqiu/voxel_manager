import { useState, type ReactNode } from 'react';

const KLUCZ = 'b-klasa-zwijane';
const waski = (): boolean => matchMedia('(max-width: 1199px)').matches;

/** Na telefonie i na komputerze pamiętamy osobno, co jest rozwinięte. */
function wczytaj(): Record<string, boolean> {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(KLUCZ) ?? '{}');
    return x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, boolean>) : {};
  } catch { return {}; }
}

/** Zwijana część ekranu. Duży ekran zaczyna rozwinięty, mały zwinięty, a potem decyduje gracz. */
export function Zwijane({ klucz, tytul, skrot, klasa = 'organizacja', children }: { klucz: string; tytul: ReactNode; skrot?: ReactNode; klasa?: string; children: ReactNode }) {
  const [wpis] = useState(() => `${waski() ? 'telefon' : 'komputer'}-${klucz}`);
  const [otwarte, setOtwarte] = useState(() => wczytaj()[wpis] ?? !waski());
  return (
    <details className={klasa} open={otwarte} onToggle={(e) => {
      const teraz = e.currentTarget.open;
      if (teraz === otwarte) return;
      setOtwarte(teraz);
      try { localStorage.setItem(KLUCZ, JSON.stringify({ ...wczytaj(), [wpis]: teraz })); } catch { /* Bez pamięci przeglądarki wybór działa do wyjścia z ekranu. */ }
    }}>
      <summary>{tytul}{skrot && <span>{skrot}</span>}</summary>
      {children}
    </details>
  );
}

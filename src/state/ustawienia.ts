import { create } from 'zustand';

export interface Ustawienia {
  glosnosc: number;
  muzyka: boolean;
  /** Jakość grafiki; `tekst` wyłącza 3D. */
  grafika: 'wysoka' | 'niska' | 'tekst';
  predkosc: 1 | 2 | 4;
  wazne: boolean;
  powtorki: boolean;
  /** Czy pytać o miejsce strzału przy karnych i wolnych. */
  rzuty: boolean;
  /** Czy oddawać graczowi kluczowe akcje: strzał, podanie, wślizg. */
  akcje: boolean;
  /** Czy gracz przeszedł naukę akcji w ataku i w obronie. */
  umieAtak: boolean;
  umieObrone: boolean;
  tekst: 'normalny' | 'duzy' | 'najwiekszy';
  licznikFps: boolean;
  /** Wejście drużyn i plansza ze składami przed meczem. */
  oprawa: boolean;
  /** Ruch w interfejsie: przejścia ekranów, dobiegające liczby i konfetti. */
  animacje: boolean;
}
export const DOMYSLNE: Ustawienia = {
  glosnosc: 60, muzyka: true, grafika: 'wysoka', predkosc: 1, wazne: true, powtorki: true, rzuty: true, akcje: true, umieAtak: false, umieObrone: false, tekst: 'normalny', licznikFps: false, oprawa: true, animacje: true,
};
const KLUCZ = 'b-klasa-ustawienia';

/** Zostawia tylko znane pola o poprawnych wartościach, więc stary albo zepsuty wpis nie psuje gry. */
export function oczysc(x: unknown): Ustawienia {
  const w = { ...DOMYSLNE };
  if (!x || typeof x !== 'object') return w;
  const o = x as Record<string, unknown>;
  if (typeof o.glosnosc === 'number' && o.glosnosc >= 0 && o.glosnosc <= 100) w.glosnosc = o.glosnosc;
  for (const k of ['muzyka', 'wazne', 'powtorki', 'rzuty', 'akcje', 'licznikFps', 'oprawa', 'animacje', 'umieAtak', 'umieObrone'] as const) if (typeof o[k] === 'boolean') w[k] = o[k];
  if (o.grafika === 'wysoka' || o.grafika === 'niska' || o.grafika === 'tekst') w.grafika = o.grafika;
  if (o.predkosc === 1 || o.predkosc === 2 || o.predkosc === 4) w.predkosc = o.predkosc;
  if (o.tekst === 'normalny' || o.tekst === 'duzy' || o.tekst === 'najwiekszy') w.tekst = o.tekst;
  return w;
}

function odczytaj(): Ustawienia {
  try {
    const zapis = localStorage.getItem(KLUCZ);
    // Telefon zaczyna od lżejszej grafiki. Wyższą można włączyć w ustawieniach.
    if (!zapis && typeof matchMedia === 'function' && matchMedia('(pointer: coarse) and (max-width: 1199px)').matches) return { ...DOMYSLNE, grafika: 'niska' };
    return oczysc(JSON.parse(zapis ?? 'null'));
  } catch {
    return { ...DOMYSLNE };
  }
}

/** Czy interfejs ma stać spokojnie: tak chce gracz albo jego system. */
export const bezRuchu = (): boolean => !useUstawienia.getState().animacje || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

export const useUstawienia = create<Ustawienia & { ustaw: (z: Partial<Ustawienia>) => void }>()((set, get) => ({
  ...odczytaj(),
  ustaw: (z) => {
    set(z);
    try {
      localStorage.setItem(KLUCZ, JSON.stringify(oczysc(get())));
    } catch {
      // Tryb prywatny bez miejsca na dane: ustawienia działają do zamknięcia karty.
    }
  },
}));

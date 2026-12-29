import { create } from 'zustand';
import type { NowyKlubGracza } from '../sim/model/generator.ts';
import { nowaGra } from '../sim/gra.ts';
import { skrot } from '../sim/rng/rng.ts';
import type { Scenariusz, StanGry, Trudnosc } from '../sim/model/typy.ts';
import { przygotujMeczGracza } from '../sim/season/tydzien.ts';
import { AUTOZAPIS, BladZapisu, odczytaj, POPRZEDNI_AUTOZAPIS, wczytaj, zapisz, type MiejsceZapisu } from '../save/zapis.ts';
import { rozegrajWTle } from '../worker/klient.ts';
import { wykonaj, type Akcja, type WynikAkcji } from './akcje.ts';
import { nastepnyKrok, type Ekran } from './krok.ts';
import { postepSamouczka } from './samouczek.ts';
import { Transmisja } from './transmisja.ts';
import { useUstawienia } from './ustawienia.ts';

export interface Komunikat {
  tekst: string;
  typ: 'dobry' | 'zly';
  nr: number;
}

interface Magazyn {
  stan: StanGry | null;
  ekran: Ekran;
  /** Ekran, do którego wracają ustawienia i zapisy. */
  poprzedni: Ekran;
  liczy: boolean;
  komunikat: Komunikat | null;
  mecz: Transmisja | null;
  /** Czas ostatniej kolejki w workerze, do diagnostyki. */
  msKolejki: number;

  przejdz(e: Ekran): void;
  powiedz(tekst: string, typ?: Komunikat['typ']): void;
  zamknijKomunikat(): void;
  zacznij(seed: string, klub: NowyKlubGracza, trudnosc?: Trudnosc, scenariusz?: Scenariusz): Promise<void>;
  zrob(a: Akcja): WynikAkcji;
  dalej(): Promise<void>;
  /** Kończy mecz: symuluje resztę kolejki z decyzjami podjętymi w trakcie. */
  zakonczMecz(): Promise<void>;
  bezOgladania(): Promise<void>;
  zapiszW(m: MiejsceZapisu): Promise<boolean>;
  wczytajZ(m: MiejsceZapisu): Promise<boolean>;
  importuj(tekst: string): boolean;
  doMenu(): void;
}

let nrKomunikatu = 0;
const opisBledu = (e: unknown): string => (e instanceof BladZapisu ? e.message : `Przeglądarka odmówiła zapisu (${e instanceof Error ? e.message : String(e)}).`);

export const useGra = create<Magazyn>()((set, get) => {
  const autozapis = async (): Promise<void> => {
    const { stan } = get();
    if (!stan) return;
    try {
      await zapisz(AUTOZAPIS, stan);
    } catch (e) {
      get().powiedz(`Autozapis się nie udał. ${opisBledu(e)}`, 'zly');
    }
  };
  /** Zapis przed meczem. Gra jest wtedy zajęta, żeby drugi klik nie zaczął meczu od nowa. Fałsz, gdy stan zdążył się zmienić. */
  const zapisPrzedMeczem = async (stan: StanGry): Promise<boolean> => {
    set({ liczy: true });
    await autozapis();
    set({ liczy: false });
    return get().stan === stan;
  };
  /** Ustawia stan i od razu sprawdza, czy samouczek może pójść dalej. */
  const ustaw = (stan: StanGry, zmiany: Partial<Magazyn> = {}): void => {
    const ekran = zmiany.ekran ?? get().ekran;
    set({ ...zmiany, stan: postepSamouczka(stan, ekran) });
  };
  const wejdz = (stan: StanGry): void => ustaw(stan, { ekran: 'klub', mecz: null, liczy: false, komunikat: null });

  async function rozegraj(decyzje: Transmisja['decyzje']): Promise<void> {
    const { stan, liczy } = get();
    if (!stan || liczy) return;
    const byl = nastepnyKrok(stan).typ === 'mecz';
    set({ liczy: true });
    const w = await rozegrajWTle(stan, decyzje);
    // Gracz mógł w tym czasie wyjść do menu albo wczytać inną grę.
    if (get().stan !== stan) return set({ liczy: false });
    if (!w.stan) {
      set({ liczy: false });
      return get().powiedz(w.blad ?? 'Symulacja się nie powiodła.', 'zly');
    }
    ustaw(w.stan, { liczy: false, mecz: null, msKolejki: w.ms, ekran: byl && w.stan.raport && !w.stan.ekrany.length ? 'raport' : 'klub' });
    await autozapis();
  }

  return {
    stan: null, ekran: 'menu', poprzedni: 'menu', liczy: false, komunikat: null, mecz: null, msKolejki: 0,

    przejdz: (ekran) => {
      const { ekran: teraz, stan, mecz } = get();
      // Z trwającego meczu nie da się wyjść bokiem: najpierw trzeba go skończyć.
      if (mecz && ekran !== 'mecz') return get().powiedz('Mecz trwa. Dokończ go albo przewiń do końca.', 'zly');
      const poprzedni = teraz === 'ustawienia' || teraz === 'zapisy' ? get().poprzedni : teraz;
      set({ ekran, poprzedni, stan: stan && postepSamouczka(stan, ekran) });
    },
    powiedz: (tekst, typ = 'dobry') => set({ komunikat: { tekst, typ, nr: ++nrKomunikatu } }),
    zamknijKomunikat: () => set({ komunikat: null }),

    zacznij: async (seed, klub, trudnosc, scenariusz) => {
      wejdz(nowaGra(seed, klub, trudnosc, scenariusz));
      await autozapis();
    },
    zrob: (a) => {
      const { stan } = get();
      if (!stan) return { blad: 'Nie ma rozpoczętej gry.' };
      const w = wykonaj(stan, a);
      if (w.blad) get().powiedz(w.blad, 'zly');
      else ustaw(w.stan);
      return w;
    },
    dalej: async () => {
      const { stan, ekran, liczy } = get();
      if (!stan || liczy) return;
      const k = nastepnyKrok(stan);
      if (k.typ === 'tydzien') return rozegraj([]);
      if (k.typ === 'mecz') {
        if (ekran !== 'mecz' && !(await zapisPrzedMeczem(stan))) return;
        const p = przygotujMeczGracza(stan)!;
        const u = useUstawienia.getState();
        const t = new Transmisja(p.stan, p.strona, skrot(stan.seed, 'widok', stan.sezon.rok, p.mecz.id), u.grafika === 'tekst');
        t.predkosc = u.predkosc;
        t.waznyTryb = u.wazne;
        t.powtorki = u.powtorki;
        t.zSzatnia = true;
        if (u.oprawa && u.grafika !== 'tekst') t.pokazWejscie();
        t.zMomentami = true;
        t.zRzutami = u.rzuty;
        t.zAkcjami = u.akcje;
        return set({ mecz: t, ekran: 'mecz' });
      }
      get().przejdz(k.ekran);
      if (k.powod) get().powiedz(k.powod, 'zly');
    },
    zakonczMecz: async () => {
      const { mecz } = get();
      if (!mecz) return;
      if (!mecz.koniec) mecz.doKonca();
      await rozegraj([...mecz.decyzje]);
    },
    bezOgladania: async () => {
      const { stan, liczy } = get();
      if (liczy) return;
      if (!stan || nastepnyKrok(stan).typ !== 'mecz') return get().dalej();
      if (!(await zapisPrzedMeczem(stan))) return;
      await rozegraj([]);
    },

    zapiszW: async (m) => {
      const { stan } = get();
      if (!stan) return false;
      try {
        await zapisz(m, stan);
        get().powiedz('Gra zapisana.');
        return true;
      } catch (e) {
        get().powiedz(`Nie udało się zapisać. ${opisBledu(e)}`, 'zly');
        return false;
      }
    },
    wczytajZ: async (m) => {
      try {
        wejdz(await wczytaj(m));
        return true;
      } catch (e) {
        const rada = m === AUTOZAPIS ? ' Spróbuj wczytać poprzedni autozapis.' : m === POPRZEDNI_AUTOZAPIS ? ' Spróbuj innego miejsca zapisu.' : ' Spróbuj wczytać autozapis.';
        get().powiedz(opisBledu(e) + rada, 'zly');
        return false;
      }
    },
    importuj: (tekst) => {
      try {
        wejdz(odczytaj(tekst));
        return true;
      } catch (e) {
        get().powiedz(opisBledu(e), 'zly');
        return false;
      }
    },
    doMenu: () => set({ ekran: 'menu', stan: null, mecz: null, liczy: false }),
  };
});

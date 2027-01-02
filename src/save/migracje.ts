import { WERSJA_ZAPISU } from '../sim/gra.ts';
import { nowyAsystent } from '../sim/club/asystent.ts';
import { WIES } from '../config/okolica.ts';
import { zwyklaOrganizacja } from '../sim/club/organizacja.ts';
import { zastanyPrezes } from '../sim/club/prezes.ts';
import { noweRezerwy } from '../sim/club/rezerwy.ts';
import { zakladSzatni } from '../sim/season/turniej.ts';
import { KLUBOW_W_POLSCE, pelnaNazwa } from '../sim/stan.ts';
import { nowyPuchar } from '../sim/season/puchar.ts';
import { dolaczDrugaLige, poziomWTle } from '../sim/season/zagranica.ts';
import type { Poziom, StanGry } from '../sim/model/typy.ts';
import { charakterZId, nazwaZawodnika } from '../sim/model/zawodnik.ts';

type Surowy = Record<string, unknown>;

/** Migracja o numerze n zamienia zapis w wersji n na wersję n + 1. */
export const MIGRACJE: Record<number, (s: Surowy) => Surowy> = {
  // Charaktery, derby, puchar, akademia i rozwój trenera. Puchar rusza od następnego sezonu, a rywala wyznacza najbliższy tydzień.
  1: (s) => ({
    ...s,
    zawodnicy: Object.fromEntries(Object.entries((s.zawodnicy ?? {}) as Record<string, Surowy>).map(([id, z]) => [id, { ...z, charakter: charakterZId(Number(id)) }])),
    puchar: null, puchary: [], derby: { rywal: 0, bilanse: {}, serie: {} }, relacje: [], poRozmowie: false, tony: [],
    akademia: [], podOpieka: [], trener: { punkty: ((s.kariera ?? []) as unknown[]).length, umiejetnosci: [] },
  }),
  // Trudność, portfel, zarząd, sztab, stałe fragmenty, kibice, gazeta i kronika.
  2: (s) => ({
    ...s,
    kluby: ((s.kluby ?? []) as Surowy[]).map((k) => ({ ...k, taktyka: { ...(k.taktyka as Surowy), rozny: 0, wolny: 0, wariantRoznego: 'bliski', wariantWolnego: 'strzal' } })),
    trudnosc: 'zwykly', portfel: { gotowka: 0, mnoznik: 1, zakupy: [], grill: 0, prosbaRok: 0 }, zaufanie: 50, umowa: null, sztab: [], stale: 30,
    kibice: { nastroj: 50, ulubieniec: 0 }, gazeta: null, znaniTrenerzy: [], ostatniaTaktyka: '', osiagniecia: [],
    kronika: { zwyciestwo: null, porazka: null, widownia: null, seria: 0, najSeria: 0, slowa: 0, ludzie: {} },
  }),
  // Afera sędziowska i odejmowanie punktów.
  3: (s) => ({ ...s, sezon: { ...(s.sezon as Surowy), kara: 0 }, afera: { slady: 0, zgloszenia: 0 } }),
  // Puchary zagraniczne, rynek trenerów, odwet i wyzwania. Renoma wynika z dotychczasowej kariery.
  4: (s) => ({
    ...s, europa: null, pucharyEuropy: [], ofertaPracy: null, dawneKluby: [], odwet: {}, scenariusz: null,
    renoma: Math.min(80, 20 + 8 * ((s.kariera ?? []) as Surowy[]).filter((w) => w.wydarzenie === 'awans' || w.wydarzenie === 'mistrzostwo').length),
  }),
  // Uczący się rywale, odprawa, kapitan, historie zawodników, wyprawy i umowa ze sponsorem. Kapitana wybierze szatnia.
  5: (s) => ({ ...s, pamiecRywali: [], odprawa: null, kapitan: 0, watek: null, wyprawa: null, umowaSponsora: null, ofertySponsorow: [] }),
  // Powracający rywal i obozy. Rywal zjawi się w najbliższym tygodniu.
  6: (s) => ({ ...s, nemezis: null, oboz: null }),
  // Szatniane zakupy, wieś i turniej w hali. Okolica zaczyna od stanu, który pasuje do ligi.
  7: (s) => ({
    ...s, gadzety: {}, ostatniGadzet: 0, hala: null, pucharyHali: [],
    wies: { stopien: WIES.start[(((s.kluby ?? []) as Surowy[])[(s.klubGracza as number) - 1]?.poziom ?? 8) as Poziom], gasnie: false },
  }),
  // Prezes, stół negocjacji, rezerwy, organizacja meczu i analiza porażek.
  8: (s) => ({
    ...s, prezes: zastanyPrezes(s.seed as string, s.klubGracza as number, (s.sezon as { rok: number }).rok), wybory: null, stoly: {},
    rezerwy: noweRezerwy(), organizacja: zwyklaOrganizacja(), analiza: null,
  }),
  // Prośby o wolne, wyjazdy i asystent z charakterem. Dotąd wszyscy jeździli busami.
  9: (s) => ({ ...s, prosba: null, prosbyByly: [], transport: 'busy', asystent: nowyAsystent() }),
  // Konferencja prasowa. Pierwsza odbędzie się przed następnym ważnym meczem.
  10: (s) => ({ ...s, konferencja: null, prasa: { tydzien: 0, pytania: [] } }),
  // Wielkie turnieje. Trwającego nie ma, więc pierwszy kupon przyjdzie przed następnym.
  11: (s) => ({ ...s, turniej: null, turnieje: [] }),
  // Nowe pytania na kuponie i odsłanianie ekranów. Stary kupon odpowiadał na inne pytania, więc wraca pusty.
  12: (s) => {
    const t = s.turniej as { rok: number; kadrowicz: number } | null;
    return { ...s, odsloniete: true, turniej: t && { ...t, typy: null, szatnia: zakladSzatni(s as unknown as StanGry, t.rok, t.kadrowicz) } };
  },
  // Praca za granicą i tygodniowy skrót. Pierwszy skrót powstanie po najbliższym tygodniu.
  13: (s) => ({ ...s, mistrzowieZagranicy: [], skrot: null }),
  // Język za granicą. Kto już tam pracuje, zaczyna od rozmówek.
  14: (s) => ({ ...s, jezyki: {}, lekcje: false }),
  // Kronika liczy występy po każdym meczu, a nie na koniec sezonu. Trwający sezon dopisujemy tak, jak robiła to stara wersja.
  15: (s) => {
    const { kluby, klubGracza, zawodnicy, kronika } = s as unknown as StanGry;
    const k = kluby[klubGracza - 1]!;
    const ludzie = structuredClone(kronika.ludzie);
    for (const id of k.kadra) {
      const z = zawodnicy[id]!;
      if (!z.stat.mecze) continue;
      const w = (ludzie[id] ??= { nazwa: nazwaZawodnika(z), klub: pelnaNazwa(k), mecze: 0, gole: 0 });
      w.mecze += z.stat.mecze;
      w.gole += z.stat.gole;
    }
    return { ...s, kronika: { ...kronika, ludzie } };
  },
  // Druga liga za granicą, dawni zawodnicy, pożegnania i paszport. Dziesięć klubów, które już znamy, zostaje w najwyższej lidze.
  16: (s) => {
    const n = { ...structuredClone(s), skladyLig: [], pieczatki: [], dawni: [], pozegnanie: null } as unknown as StanGry;
    const kraj = n.kluby[KLUBOW_W_POLSCE]?.zagranica;
    if (kraj) n.skladyLig.push({ kraj, rok: n.sezon.rok, gora: n.kluby.slice(KLUBOW_W_POLSCE).map((k) => k.id) });
    // Klub z czekającej propozycji mógł w nowym tle trafić do innej ligi.
    for (const e of n.ekrany) if (e.typ === 'propozycje') for (const o of e.oferty) if (o.kraj && o.kraj !== kraj) o.poziom = poziomWTle(n, o.kraj, o.klub, n.sezon.rok);
    if (!kraj) return n as unknown as Surowy;
    dolaczDrugaLige(n, kraj);
    // Runda wstępna zniknęła, więc nierozegrany puchar losujemy od nowa.
    if (n.puchar?.runda === 1 && !n.puchar.mecze.some((m) => m.wynik)) n.puchar = nowyPuchar(n);
    return n as unknown as Surowy;
  },
};

export class BladZapisu extends Error {}

export function migruj(dane: unknown): Surowy {
  if (typeof dane !== 'object' || dane === null || typeof (dane as Surowy).wersja !== 'number') {
    throw new BladZapisu('To nie jest zapis gry B-klasa.');
  }
  let s = dane as Surowy;
  if ((s.wersja as number) > WERSJA_ZAPISU) throw new BladZapisu('Zapis pochodzi z nowszej wersji gry. Odśwież stronę.');
  while (s.wersja !== WERSJA_ZAPISU) {
    const m = MIGRACJE[s.wersja as number];
    if (!m) throw new BladZapisu(`Nie umiem odczytać zapisu w wersji ${String(s.wersja)}.`);
    s = { ...m(s), wersja: (s.wersja as number) + 1 };
  }
  return s;
}

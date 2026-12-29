import { TURNIEJ as T } from '../../config/epoka.ts';
import { REPREZENTACJA } from '../../config/kariera.ts';
import { DOKAD, EUROPA_TURNIEJU, NAZWA_TURNIEJU, NOWOSCI, PO_KUPONIE, SWIAT_TURNIEJU, TURNIEJE, type Dokad, type Turniej } from '../../content/turnieje.ts';
import { przyznaj } from '../club/kronika.ts';
import { pensjaTrenera } from '../club/otoczenie.ts';
import { ogranicz } from '../liczby.ts';
import { losInt, nowyRng, potasuj, skrot, szansa } from '../rng/rng.ts';
import { nazwaZawodnika, silaZawodnika } from '../model/zawodnik.ts';
import type { StanGry } from '../model/typy.ts';
import { mojaKadra, wiadomosc, zmienMorale } from '../stan.ts';

/** Turniej z historii, a po ostatnim znanym roku wylosowany z seeda. */
export function turniejRoku(seed: string, rok: number): Turniej | null {
  const znany = TURNIEJE.find((t) => t.rok === rok);
  if (znany || rok <= TURNIEJE.at(-1)!.rok || rok % 2) return znany ?? null;
  const r = nowyRng(skrot(seed, 'turniej', rok));
  const typ = rok % 4 === 2 ? 'MS' : 'ME';
  const [a, b, c, d] = potasuj(r, [...EUROPA_TURNIEJU, ...(typ === 'MS' ? SWIAT_TURNIEJU : [])]);
  const [ile, przegrany] = [losInt(r, 1, 3), losInt(r, 0, 1)];
  const gra = szansa(r, T.polskaWFinalach);
  const polska = (gra ? (szansa(r, 0.5) ? 1 : szansa(r, 0.6) ? 2 : 3) : 0) as Dokad;
  const stracone = Math.min(przegrany, ile - 1);
  return { rok, typ, final: [a!, b!], wynik: `${ile}:${stracone}`, gole: ile + stracone, polfinal: [c!, d!], polska };
}

/** Cztery najlepsze drużyny w kolejności alfabetu, żeby lista niczego nie zdradzała. */
export const faworyci = (t: Turniej): string[] => [...t.final, ...t.polfinal].sort((a, b) => a.localeCompare(b, 'pl'));
/** Czy drugie pytanie dotyczy Polski, czy przegranego finału. */
export const pytanieOPolske = (t: Turniej): boolean => t.polska > 0;
const przedzialGoli = (gole: number): number => (gole <= 1 ? 0 : gole <= 3 ? 1 : 2);

export function trafienia(t: Turniej, typy: readonly [number, number, number]): number {
  const f = faworyci(t);
  return +(f[typy[0]] === t.final[0]) + +(pytanieOPolske(t) ? typy[1] === t.polska - 1 : f[typy[1]] === t.final[1]) + +(typy[2] === przedzialGoli(t.gole));
}

/** Kupon i powołania przed turniejem, wyniki po nim, a na początku sezonu zapowiedź nowych przepisów. */
export function tydzienTurnieju(s: StanGry): void {
  const { rok, tydzien } = s.sezon;
  if (tydzien === 0) for (const n of NOWOSCI) if (n.rok === rok) wiadomosc(s, `Nowość w sezonie: ${n.tekst}`);
  const zima = rok === T.zima.rok;
  if (s.turniej && (s.turniej.rok <= rok && (s.turniej.rok !== T.zima.rok || !zima || tydzien >= T.zima.wyniki))) wyniki(s);
  const otwarcie = zima && tydzien === T.zima.od ? rok : tydzien === T.lato.od && rok + 1 !== T.zima.rok ? rok + 1 : 0;
  const t = otwarcie ? turniejRoku(s.seed, otwarcie) : null;
  if (!t) return;
  s.turniej = { rok: t.rok, typy: null, kadrowicz: 0 };
  const nazwa = NAZWA_TURNIEJU[t.typ];
  wiadomosc(s, `${nazwa} ${t.rok} za pasem. Szatnia zbiera typy, kupony przyjmuje kierownik.`);
  if (!t.polska) return;
  const r = nowyRng(skrot(s.seed, 'turniejowy', t.rok));
  const z = mojaKadra(s).filter((x) => !x.wypozyczenie && x.kontuzja < 4 && silaZawodnika(x) >= REPREZENTACJA.seniorzy).sort((a, b) => silaZawodnika(b) - silaZawodnika(a) || a.id - b.id)[0];
  if (!z || !szansa(r, T.kadrowicz.szansa)) return;
  s.turniej.kadrowicz = z.id;
  zmienMorale(z, T.kadrowicz.morale);
  przyznaj(s, 'kadrowicz');
  wiadomosc(s, `${nazwaZawodnika(z)} jedzie na turniej z reprezentacją Polski! ${nazwa} ${t.rok} obejrzy cała gmina.`, 'dobra');
}

function wyniki(s: StanGry): void {
  const { rok, typy, kadrowicz } = s.turniej!;
  s.turniej = null;
  const t = turniejRoku(s.seed, rok);
  if (!t) return;
  const trafione = typy && trafienia(t, typy);
  wiadomosc(s, `${NAZWA_TURNIEJU[t.typ]} ${rok}: ${t.final[0]} pokonuje w finale drużynę ${t.final[1]}, ${t.wynik}. Polska: ${['bez awansu', 'odpadła w grupie', '1/8 finału', 'ćwierćfinał', 'półfinał albo dalej'][t.polska]}.`);
  if (trafione !== null) {
    for (const z of mojaKadra(s)) zmienMorale(z, T.morale[trafione]!);
    const premia = Math.round((pensjaTrenera(s) * T.portfel[trafione]!) / 100);
    s.portfel.gotowka += premia;
    wiadomosc(s, `Kupon: ${trafione} z 3. ${PO_KUPONIE[trafione]!}${premia ? ` Wygrana trafia do Twojego portfela: ${premia.toLocaleString('pl-PL')} zł.` : ''}`, trafione > 1 ? 'dobra' : 'info');
  }
  const z = s.zawodnicy[kadrowicz];
  const wrocil = z && z.klubId === s.klubGracza ? z : null;
  s.turnieje.push({ rok, trafione, kadrowicz: wrocil ? nazwaZawodnika(wrocil) : null });
  if (!wrocil) return;
  const K = T.kadrowicz;
  // Im dalej zaszła Polska, tym więcej oczu na zawodniku i tym cięższe nogi.
  wrocil.powolania = (wrocil.powolania ?? 0) + t.polska;
  wrocil.kondycja = ogranicz(wrocil.kondycja + K.kondycja - t.polska * 3, 5, 100);
  zmienMorale(wrocil, t.polska * K.zaRunde);
  const r = nowyRng(skrot(s.seed, 'powrot', rok));
  if (szansa(r, K.uraz)) wrocil.kontuzja = Math.max(wrocil.kontuzja, losInt(r, 2, 4));
  wiadomosc(s, `${nazwaZawodnika(wrocil)} wraca z turnieju (${DOKAD[t.polska]!.toLowerCase().replace('odpadnie w grupie', 'faza grupowa')}): droższy, zmęczony i z opalenizną.${wrocil.kontuzja ? ` Ma uraz, przerwa: ${wrocil.kontuzja} tyg.` : ''}`, 'dobra');
}

/** Czy kierownik jeszcze przyjmuje kupony. */
export function moznaTypowac(s: StanGry): boolean {
  if (!s.turniej || s.turniej.typy) return false;
  const okno = s.turniej.rok === T.zima.rok ? T.zima : T.lato;
  return s.sezon.tydzien >= okno.od && s.sezon.tydzien <= okno.do;
}

export function typujTurniej(s: StanGry, typy: readonly [number, number, number]): string | null {
  if (!moznaTypowac(s)) return 'Kupony są już zebrane.';
  if (typy.length !== 3 || typy.some((x, i) => !Number.isInteger(x) || x < 0 || x > (i === 2 ? 2 : 3))) return 'Kupon jest niepełny.';
  s.turniej!.typy = [...typy] as [number, number, number];
  return null;
}

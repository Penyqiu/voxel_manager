import { HALA as H } from '../../config/okolica.ts';
import { rozwinZawodnika } from '../club/trening.ts';
import { skalujKwote } from '../club/finanse.ts';
import { zmienNastroj } from '../club/otoczenie.ts';
import { przyznaj } from '../club/kronika.ts';
import { losowyStyl, najlepszaPiatka, rozegrajHale, skladHali } from '../match/hala.ts';
import { dostepny, nazwaZawodnika } from '../model/zawodnik.ts';
import { STYLE_HALI, type MeczHali, type Poziom, type StanGry, type StylHali, type TurniejHali, type Zawodnik } from '../model/typy.ts';
import { ogranicz } from '../liczby.ts';
import { losInt, nowyRng, potasuj, skrot, szansa } from '../rng/rng.ts';
import { kadra, klub, klubyLigi, ksieguj, mojaKadra, mojKlub, pelnaNazwa, wiadomosc, zmienMorale } from '../stan.ts';

/** Turniej z tej zimy, jeśli już się zgłosiliśmy. */
export const naszaHala = (s: StanGry): TurniejHali | null => (s.hala?.rok === s.sezon.rok ? s.hala : null);

/** Kto może zagrać: zdrowi z kadry i wszyscy juniorzy. */
export const naParkiet = (s: StanGry): Zawodnik[] => [...mojaKadra(s).filter(dostepny), ...s.akademia];

export function powodBezHali(s: StanGry): string | null {
  if (s.sezon.tydzien !== H.tydzien) return 'Turniej w hali jest raz w roku, w środku zimy.';
  if (naszaHala(s)) return 'Drużyna jest już zgłoszona.';
  if (s.oboz && s.oboz.rok === s.sezon.rok && s.oboz.pora === 'zima' && !s.oboz.byl) return 'W tym tygodniu drużyna jedzie na obóz.';
  return naParkiet(s).length < 5 ? 'Nie uzbieramy zdrowej piątki.' : null;
}

export function zapiszNaHale(s: StanGry): string | null {
  const powod = powodBezHali(s);
  if (powod) return powod;
  const r = nowyRng(skrot(s.seed, 'hala', s.sezon.rok, s.klubGracza));
  const k = mojKlub(s);
  // Za granicą sąsiednich lig nie ma, więc cała stawka jest z naszej.
  const zLigi = k.zagranica ? 7 : H.zLigi;
  const sasiednia = (k.poziom === 8 ? 7 : k.poziom + 1) as Poziom;
  const rywale = [
    ...potasuj(r, klubyLigi(s, k.poziom, k.zagranica).filter((x) => x.id !== k.id)).slice(0, zLigi),
    ...potasuj(r, klubyLigi(s, sasiednia)).slice(0, 7 - zLigi),
  ].map((x) => x.id);
  const ids = potasuj(r, [k.id, ...rywale]);
  const grupy: TurniejHali['grupy'] = [ids.slice(0, 4), ids.slice(4)];
  const mecze: MeczHali[] = [];
  // Każdy z każdym: trzy kolejki po dwa mecze w grupie.
  for (const [runda, pary] of ([[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]] as const).entries()) {
    for (const grupa of [0, 1] as const) for (const [a, b] of pary) mecze.push({ runda: runda + 1, grupa, a: grupy[grupa][a]!, b: grupy[grupa][b]!, wynik: null });
  }
  s.hala = {
    rok: s.sezon.rok, runda: 1, stan: 'trwa', grupy, mecze, style: Object.fromEntries(rywale.map((id) => [id, losowyStyl(r)])),
    piatka: najlepszaPiatka(naParkiet(s)), styl: 'klepka', strzelcy: {}, osiagniete: 0, ostatni: null,
  };
  return null;
}

export interface WierszHali { klub: number; mecze: number; punkty: number; za: number; przeciw: number }
export function tabelaHali(t: TurniejHali, grupa: 0 | 1): WierszHali[] {
  const w = new Map(t.grupy[grupa].map((id) => [id, { klub: id, mecze: 0, punkty: 0, za: 0, przeciw: 0 }]));
  for (const m of t.mecze) {
    if (m.grupa !== grupa || !m.wynik) continue;
    for (const [id, za, przeciw] of [[m.a, m.wynik[0], m.wynik[1]], [m.b, m.wynik[1], m.wynik[0]]] as const) {
      const x = w.get(id)!;
      x.mecze++;
      x.za += za;
      x.przeciw += przeciw;
      x.punkty += za > przeciw ? 3 : za === przeciw ? 1 : 0;
    }
  }
  return [...w.values()].sort((a, b) => b.punkty - a.punkty || b.za - b.przeciw - a.za + a.przeciw || b.za - a.za || a.klub - b.klub);
}

export const naszMeczHali = (s: StanGry): MeczHali | undefined => {
  const t = naszaHala(s);
  return t?.stan === 'trwa' ? t.mecze.find((m) => m.runda === t.runda && !m.wynik && (m.a === s.klubGracza || m.b === s.klubGracza)) : undefined;
};
/** Styl rywala znamy, gdy widzieliśmy już jego mecz w tym turnieju. */
export const znamyStyl = (t: TurniejHali, id: number): boolean => t.mecze.some((m) => m.wynik && (m.a === id || m.b === id));

export function bladPiatki(s: StanGry, piatka: readonly number[]): string | null {
  const wolni = new Set(naParkiet(s).map((z) => z.id));
  if (piatka.length !== 5 || new Set(piatka).size !== 5) return 'Na parkiet wychodzi pięciu różnych zawodników.';
  return piatka.every((id) => wolni.has(id)) ? null : 'Ktoś z piątki nie może dziś zagrać.';
}

const wygrany = (m: MeczHali): number => { const w = m.karne ?? m.wynik!; return w[0] > w[1] ? m.a : m.b; };

function rozegraj(s: StanGry, t: TurniejHali, m: MeczHali): void {
  const strona = (id: number) => {
    if (id === s.klubGracza) return skladHali(naParkiet(s), t.piatka, t.styl);
    const ludzie = kadra(s, klub(s, id)).filter(dostepny);
    return skladHali(ludzie, najlepszaPiatka(ludzie), t.style[id]!);
  };
  const nr = t.mecze.indexOf(m);
  const [a, b] = [strona(m.a), strona(m.b)];
  const w = rozegrajHale(skrot(s.seed, 'meczHali', t.rok, nr), a, b, m.runda > 3);
  m.wynik = w.gole;
  if (w.karne) m.karne = w.karne;
  const ja = m.a === s.klubGracza ? a : m.b === s.klubGracza ? b : null;
  if (!ja) return;
  t.ostatni = { mecz: nr, ludzie: [a.gracze.map((g) => g.id), b.gracze.map((g) => g.id)], zagrania: w.zagrania };
  for (const id of w.strzelcy) if (ja.gracze.some((g) => g.id === id)) t.strzelcy[id] = (t.strzelcy[id] ?? 0) + 1;
  const r = nowyRng(skrot(s.seed, 'urazyHali', t.rok, nr));
  const grali = new Set([...t.piatka, ...w.zagrania.filter((z) => z.typ === 'zmiana').map((z) => z.z)]);
  for (const g of ja.gracze) {
    const junior = s.akademia.find((z) => z.id === g.id);
    const uraz = szansa(r, H.uraz);
    const tygodnie = losInt(r, ...H.tygodnie);
    if (!grali.has(g.id)) continue;
    if (junior) { rozwinZawodnika(junior, 'technika', 90, true, H.junior); continue; }
    const z = s.zawodnicy[g.id]!;
    z.kondycja = ogranicz(z.kondycja - H.kondycja[t.piatka.includes(z.id) ? 0 : 1], 30, 100);
    if (uraz) {
      // Tydzień się jeszcze nie skończył, więc licznik spadnie w nim o jeden.
      z.kontuzja = tygodnie + 1;
      wiadomosc(s, `${nazwaZawodnika(z)} zderzył się w hali z bandą. Przerwa: ${tygodnie} tyg.`, 'zla');
    }
  }
}

/** Nasz następny mecz razem z resztą kolejki. Po odpadnięciu turniej kończy się już bez nas. */
export function meczHali(s: StanGry, piatka: readonly number[], styl: StylHali): string | null {
  const t = naszaHala(s);
  if (!t || t.stan === 'koniec' || !naszMeczHali(s)) return 'Nie ma teraz meczu w hali.';
  if (!STYLE_HALI.includes(styl)) return 'Nie ma takiego stylu.';
  const blad = bladPiatki(s, piatka);
  if (blad) return blad;
  t.piatka = [...piatka];
  t.styl = styl;
  do kolejka(s, t); while (t.stan === 'trwa' && !naszMeczHali(s));
  return null;
}

function kolejka(s: StanGry, t: TurniejHali): void {
  for (const m of t.mecze) if (m.runda === t.runda && !m.wynik) rozegraj(s, t, m);
  if (t.runda === 3) {
    const [a, b] = [tabelaHali(t, 0), tabelaHali(t, 1)];
    t.mecze.push({ runda: 4, grupa: null, a: a[0]!.klub, b: b[1]!.klub, wynik: null }, { runda: 4, grupa: null, a: b[0]!.klub, b: a[1]!.klub, wynik: null });
  } else if (t.runda === 4) {
    const [x, y] = t.mecze.filter((m) => m.runda === 4).map(wygrany);
    t.mecze.push({ runda: 5, grupa: null, a: x!, b: y!, wynik: null });
  }
  if (t.runda < 5) t.runda++;
  else zakonczTurniej(s, t);
}

export const zwyciezcaHali = (t: TurniejHali): number => { const f = t.mecze.find((m) => m.runda === 5); return f?.wynik ? wygrany(f) : 0; };

function zakonczTurniej(s: StanGry, t: TurniejHali): void {
  t.stan = 'koniec';
  const k = mojKlub(s);
  const nasze = t.mecze.filter((m) => m.runda > 3 && (m.a === k.id || m.b === k.id));
  t.osiagniete = zwyciezcaHali(t) === k.id ? 3 : nasze.length;
  const o = t.osiagniete;
  for (const z of mojaKadra(s)) zmienMorale(z, H.morale[o]!);
  zmienNastroj(s, H.kibice[o]!);
  if (H.nagrody[o]) ksieguj(s, k, skalujKwote(H.nagrody[o], k.poziom), 'nagroda', 'Turniej w hali');
  const [krol] = Object.entries(t.strzelcy).sort((a, b) => b[1] - a[1]);
  const z = krol && (s.zawodnicy[+krol[0]] ?? s.akademia.find((x) => x.id === +krol[0]));
  if (z) zmienMorale(z, H.strzelec);
  if (o === 3) {
    s.pucharyHali.push({ rok: t.rok, klub: pelnaNazwa(k) });
    przyznaj(s, 'hala');
  }
  wiadomosc(s, [
    'Turniej w hali skończył się na grupie. Kiełbasa za udział była i tak smaczna.',
    'Odpadliśmy w półfinale turnieju w hali. Do domu jedzie pęto kiełbasy i kilka siniaków.',
    'Drugie miejsce w turnieju w hali. Dwa pęta kiełbasy i niedosyt.',
    'Wygraliśmy turniej w hali! Puchar stoi na lodówce, a obok leży dziesięć kilo kiełbasy.',
  ][o]! + (z ? ` Najlepszy strzelec: ${nazwaZawodnika(z)}, gole: ${krol[1]}.` : ''), o > 1 ? 'dobra' : 'info');
}

/** Kto ruszy tydzień bez dogrania turnieju, zostawia resztę kapitanowi: gra ostatnia piątka albo najlepsza zdrowa. */
export function tydzienHali(s: StanGry): void {
  const t = naszaHala(s);
  if (!t || t.stan === 'koniec') return;
  while (naszMeczHali(s)) {
    if (naParkiet(s).length < 5) { oddaj(s, t); return; }
    meczHali(s, bladPiatki(s, t.piatka) ? najlepszaPiatka(naParkiet(s)) : t.piatka, t.styl);
  }
}

/** Kontuzje i choroby potrafią rozbić skład. Wtedy pozostałe mecze oddajemy. */
function oddaj(s: StanGry, t: TurniejHali): void {
  t.stan = 'koniec';
  wiadomosc(s, 'Nie uzbieraliśmy piątki i wycofaliśmy się z turnieju w hali.', 'zla');
}

import { JESIEN, KOLEJEK } from '../../config/ligi.ts';
import { NEMEZIS as N } from '../../config/sezon.ts';
import { KADRA } from '../../config/zawodnicy.ts';
import { NEMEZISI, SLOWA_NEMEZISA } from '../../content/sezon.ts';
import { okraglaKwota } from '../liczby.ts';
import { nowyRng, skrot, szansa, wybierz } from '../rng/rng.ts';
import { TYPY_TRENEROW, type Mecz, type Nemezis, type OfertaZaZawodnika, type StanGry, type Zawodnik } from '../model/typy.ts';
import { nazwaZawodnika, silaZawodnika } from '../model/zawodnik.ts';
import { gazetaKlubu } from '../club/jezyk.ts';
import { zmienNastroj, zmienZaufanie } from '../club/otoczenie.ts';
import { silaKlubu, wartosc } from '../club/transfery.ts';
import { klub, klubyLigi, mojaKadra, mojKlub, oknoTransferowe, pelnaNazwa, wiadomosc, zLigi, zmienMorale } from '../stan.ts';
import { miejsceKlubu } from './tabela.ts';

/** Czy w tym meczu po drugiej stronie stoi trener, który wciąż wraca. */
export const zNemezisem = (s: StanGry, m: { dom: number; gosc: number }): boolean =>
  !!s.nemezis && s.klubGracza > 0 && [m.dom, m.gosc].includes(s.klubGracza) && [m.dom, m.gosc].includes(s.nemezis.klub);

/** Jego słowa w gazecie. Wybór wynika z tygodnia, więc nie rusza innych losów. */
function powiedz(s: StanGry, kiedy: keyof typeof SLOWA_NEMEZISA, z?: Zawodnik): void {
  const n = s.nemezis!;
  const pula = SLOWA_NEMEZISA[kiedy];
  const tekst = pula[skrot(s.seed, 'slowa', kiedy, s.sezon.rok, s.sezon.tydzien) % pula.length]!
    .replaceAll('{klub}', pelnaNazwa(mojKlub(s))).replaceAll('{jego}', pelnaNazwa(klub(s, n.klub))).replaceAll('{z}', z ? nazwaZawodnika(z) : '');
  n.slowa = tekst;
  wiadomosc(s, `${n.nazwa} w gazecie „${gazetaKlubu(s)}”: „${tekst}”`);
}

/** Klub dla niego: jeden z najmocniejszych w naszej lidze, ale nie nasz i nie ten zza miedzy. */
function nowaPosada(s: StanGry): number {
  const r = nowyRng(skrot(s.seed, 'posada', s.sezon.rok, s.klubGracza));
  const zajete = [s.klubGracza, s.derby.rywal, s.nemezis?.klub ?? 0];
  const pula = klubyLigi(s, mojKlub(s).poziom, mojKlub(s).zagranica).filter((k) => !zajete.includes(k.id)).sort((a, b) => silaKlubu(s, b) - silaKlubu(s, a) || a.id - b.id).slice(0, 4);
  return wybierz(r, pula).id;
}

function obejmij(s: StanGry, id: number): void {
  const n = s.nemezis!;
  n.klub = id;
  const k = klub(s, id);
  k.ambicja = Math.max(k.ambicja, N.ambicja);
  // Po pierwszym spotkaniu znamy jego zwyczaje niezależnie od klubu.
  if (n.bilans.some((x) => x > 0) && !s.znaniTrenerzy.includes(id)) s.znaniTrenerzy.push(id);
}

/** Mecze z nim kończą obie rundy. Zamieniamy całe kolejki ligi, więc każdy klub nadal gra raz w tygodniu. */
export function ustawFinaly(s: StanGry): void {
  if (!s.nemezis || s.sezon.tydzien >= JESIEN.od) return;
  const { poziom: p, zagranica } = mojKlub(s);
  const pol = KOLEJEK / 2;
  const k = s.sezon.mecze.find((m) => m.kolejka <= pol && zNemezisem(s, m))?.kolejka;
  if (!k || k === pol) return;
  for (const m of s.sezon.mecze) if (zLigi(m, p, zagranica)) {
    const wRundzie = m.kolejka > pol ? m.kolejka - pol : m.kolejka;
    const nowa = wRundzie === k ? pol : wRundzie === pol ? k : wRundzie;
    m.kolejka += nowa - wRundzie;
  }
}

/** Pojawia się na początku kariery i zawsze, gdy sami siadamy na jego ławce. */
export function pilnujNemezisa(s: StanGry): void {
  if (s.nemezis && s.nemezis.klub !== s.klubGracza) return;
  const r = nowyRng(skrot(s.seed, 'nemezis'));
  const pierwszy = !s.nemezis;
  const nowy: Nemezis = { nazwa: wybierz(r, NEMEZISI), typ: wybierz(r, TYPY_TRENEROW), klub: 0, napiecie: 0, bilans: [0, 0, 0], slowa: '', podkupil: 0, historia: [] };
  s.nemezis ??= nowy;
  obejmij(s, nowaPosada(s));
  ustawFinaly(s);
  powiedz(s, pierwszy ? 'wita' : 'nowyKlub');
}

/** Lato: kto był wyżej i czy trzeba zmienić klub, żeby znów się spotkać. Wołane po awansach, z nowym terminarzem. */
export function latoNemezisa(s: StanGry, mojeMiejsce: number, mojPoziom: number, jego: { poziom: number; miejsce: number } | null): void {
  const n = s.nemezis;
  if (!n || !jego) return;
  n.historia = [...n.historia, { rok: s.sezon.rok - 1, klub: pelnaNazwa(klub(s, n.klub)), poziom: jego.poziom as Nemezis['historia'][number]['poziom'], miejsce: jego.miejsce }].slice(-20);
  n.napiecie = Math.max(0, n.napiecie - 1);
  const p = mojKlub(s).poziom;
  const jegoPoziom = klub(s, n.klub).poziom;
  if (jego.poziom === mojPoziom) powiedz(s, jego.miejsce < mojeMiejsce ? 'nad' : 'pod');
  // Po własnym awansie zostaje na jeden sezon wyżej. Potem albo go dogonimy, albo wróci do nas.
  if (jegoPoziom === p - 1 && jego.poziom === p) return powiedz(s, 'wyzej');
  if (jegoPoziom === p) obejmij(s, n.klub);
  else {
    obejmij(s, nowaPosada(s));
    wiadomosc(s, `${n.nazwa} obejmuje klub ${pelnaNazwa(klub(s, n.klub))}. Znów gracie w tej samej lidze.`);
    powiedz(s, 'nowyKlub');
  }
  ustawFinaly(s);
}

export const jegoMiejsce = (s: StanGry): { poziom: number; miejsce: number } | null => {
  if (!s.nemezis) return null;
  return { poziom: klub(s, s.nemezis.klub).poziom, miejsce: miejsceKlubu(s, s.nemezis.klub) };
};

export const stawka = (s: StanGry): { morale: number; kibice: number; zaufanie: number } => {
  const ile = ([a, b]: readonly [number, number]) => Math.round(a + b * (s.nemezis?.napiecie ?? 0));
  return { morale: ile(N.stawka.morale), kibice: ile(N.stawka.kibice), zaufanie: ile(N.stawka.zaufanie) };
};

/** Po meczu gracza: rozliczenie stawki albo złośliwy komentarz. */
export function nemezisPoMeczu(s: StanGry, m: Mecz, bilans: number): void {
  const n = s.nemezis;
  if (!n) return;
  if (!zNemezisem(s, m)) {
    if (szansa(nowyRng(skrot(s.seed, 'komentarz', s.sezon.rok, m.id)), N.komentarz)) powiedz(s, bilans > 0 ? 'wygrana' : bilans < 0 ? 'porazka' : 'remis');
    return;
  }
  n.bilans[bilans > 0 ? 0 : bilans === 0 ? 1 : 2]++;
  const { morale, kibice, zaufanie } = stawka(s);
  for (const z of mojaKadra(s)) zmienMorale(z, bilans * morale);
  zmienNastroj(s, bilans * kibice);
  zmienZaufanie(s, bilans * zaufanie);
  if (bilans) wiadomosc(s, bilans > 0 ? `Utarliście nosa: ${n.nazwa} wyszedł tylnymi drzwiami. Gmina świętuje.` : `${n.nazwa} znowu górą. Będzie o tym opowiadał do następnego meczu.`, bilans > 0 ? 'dobra' : 'zla');
  powiedz(s, bilans > 0 ? 'przegral' : bilans < 0 ? 'pokonal' : 'zremisowal');
  n.napiecie = Math.max(0, n.napiecie - 1);
}

export const podniesNapiecie = (s: StanGry, ile: number): void => {
  if (s.nemezis) s.nemezis.napiecie = Math.min(N.napiecie, s.nemezis.napiecie + ile);
};

/** Raz w sezonie próbuje podkupić kogoś ważnego. Najchętniej tego, kto i tak chce odejść. */
export function podkupywanie(s: StanGry): void {
  const n = s.nemezis;
  if (!n || s.oferty.length || n.podkupil === s.sezon.rok || !oknoTransferowe(s.sezon.tydzien)) return;
  const kupiec = klub(s, n.klub);
  const r = nowyRng(skrot(s.seed, 'podkupuje', s.sezon.rok, s.sezon.tydzien));
  if (kupiec.id === s.klubGracza || kupiec.kadra.length >= KADRA.maksimum - 1 || !szansa(r, N.podkupuje.szansa)) return;
  const nasi = mojaKadra(s).filter((z) => !z.wypozyczenie && z.wiek < 32).sort((a, b) => +b.chceOdejsc - +a.chceOdejsc || silaZawodnika(b) - silaZawodnika(a)).slice(0, 4);
  if (!nasi.length) return;
  const z = wybierz(r, nasi);
  const kwota = okraglaKwota(wartosc(z, mojKlub(s).poziom, s.sezon.rok) * N.podkupuje.cena);
  if (kwota <= 0 || kwota > kupiec.saldo) return;
  n.podkupil = s.sezon.rok;
  s.oferty.push({ id: s.nastepnyId++, zawodnik: z.id, klub: kupiec.id, kwota, nemezis: true });
}

export function poOfercie(s: StanGry, o: OfertaZaZawodnika, z: Zawodnik, zgoda: boolean): void {
  if (!o.nemezis || !s.nemezis) return;
  podniesNapiecie(s, 1);
  powiedz(s, zgoda ? 'kupil' : 'odmowa', z);
}

import { POWROTY } from '../../config/powroty.ts';
import { OPIS_ROLI } from '../../content/otoczenie.ts';
import { ZDARZENIA_POWROTOW } from '../../content/powroty.ts';
import { dawniURywala, dawny, doSztabu, kandydaciPowrotu, miejsceWSztabie, wypelnijDawnego, zapamietaj, zmienUczucie } from '../club/dawni.ts';
import { WIESCI_KRAJOW } from '../../content/nawiazaniaZagraniczne.ts';
import { KRAJE } from '../../content/zagranica.ts';
import { poMiejscowemu } from '../club/miejscowe.ts';
import { ZDARZENIA as Z } from '../../config/klub.ts';
import { KADRA, WAGI } from '../../config/zawodnicy.ts';
import { LIGI } from '../../config/ligi.ts';
import { ZADANIA } from '../../content/zadania.ts';
import { AFERY, KALENDARZ, NAWIAZANIA, POPKULTURA, SLEDZTWO, WIESCI } from '../../content/nawiazania.ts';
import { WATEK } from '../../config/warsztat.ts';
import { WATKI } from '../../content/watki.ts';
import { ZDARZENIA_NEMEZISA } from '../../content/sezon.ts';
import { podniesNapiecie, stawka, zNemezisem } from '../season/nemezis.ts';
import { hierarchia, kapitan, mianujKapitana } from '../club/kapitan.ts';
import { ZDARZENIA, type Skutek, type Zdarzenie } from '../../content/zdarzenia.ts';
import { TYLKO_W_KRAJU, ZDARZENIA_ZAGRANICZNE } from '../../content/zdarzeniaZagraniczne.ts';
import { JEZYK } from '../../config/zagranica.ts';
import { jezyk, zmienJezyk } from '../club/jezyk.ts';
import { ZDARZENIA_GADZETOW } from '../../content/okolica.ts';
import { GADZETY } from '../../config/okolica.ts';
import { ZDARZENIA_PREZESA } from '../../content/zarzad.ts';
import { pomyslPrezesa } from '../club/prezes.ts';
import { dziala, mojeGadzety, zepsujGadzet } from '../club/gadzety.ts';
import { ogranicz } from '../liczby.ts';
import { los, losNormalny, nowyRng, skrot, szansa, wybierz, wybierzWazony, type Rng } from '../rng/rng.ts';
import { dostepny, nazwaZawodnika, nowyZawodnik, silaZawodnika } from '../model/zawodnik.ts';
import type { AktywneZdarzenie, Cecha, StanGry, Zawodnik } from '../model/typy.ts';
import { AFERA, ZADANIA_ZARZADU } from '../../config/otoczenie.ts';
import { derbyPrzedNami, dodajSiostrzenca, pensjaRoli, pensjaTrenera, podpiszUmowe, pozegnanie, zmienNastroj, zmienZaufanie } from '../club/otoczenie.ts';
import { skalujKwote } from '../club/finanse.ts';
import { rozzlosc } from '../club/odwet.ts';
import { dodajDoKadry, klub, kolejkaTygodnia, ksieguj, mojaKadra, mojKlub, pelnaNazwa, tydzienBezwzgledny, usunZKadry, wiadomosc, zmienMorale } from '../stan.ts';
import { meczKlubu } from '../season/terminarz.ts';

const WSZYSTKIE = new Map([...ZDARZENIA, ...ZADANIA, ...NAWIAZANIA, ...WATKI, ...ZDARZENIA_NEMEZISA, ...ZDARZENIA_GADZETOW, ...ZDARZENIA_PREZESA, ...ZDARZENIA_ZAGRANICZNE, ...ZDARZENIA_POWROTOW].map((z) => [z.id, z]));
const PULA: readonly Zdarzenie[] = [...ZDARZENIA, ...AFERY, ...POPKULTURA];

export const definicja = (id: string): Zdarzenie => WSZYSTKIE.get(id)!;

const meczTygodnia = (s: StanGry) => {
  const k = kolejkaTygodnia(s.sezon.tydzien);
  return k ? meczKlubu(s.sezon.mecze, k, s.klubGracza) : undefined;
};

/** Jedyny bramkarz nie może odejść w wydarzeniu, bo klub zostałby z pustą bramką. */
const ostatniBramkarz = (s: StanGry, z: Zawodnik): boolean => z.pozycja === 'BR' && mojaKadra(s).filter((x) => x.pozycja === 'BR').length === 1;

/** Kandydaci na bohatera wydarzenia. */
function bohaterowie(s: StanGry, z: Zdarzenie): Zawodnik[] {
  const odchodzi = z.wybory.some((w) => w.skutki.some((x) => x.typ === 'odchodzi'));
  return odchodzi ? pasujacy(s, z).filter((x) => !ostatniBramkarz(s, x)) : pasujacy(s, z);
}

function pasujacy(s: StanGry, z: Zdarzenie): Zawodnik[] {
  const b = z.warunek?.bohater;
  if (!b) return [];
  if (b === 'skloceni') {
    const r = s.relacje.find((x) => x.typ === 'klotnia' && [x.a, x.b].every((id) => dostepny(s.zawodnicy[id]!)));
    return r ? [s.zawodnicy[r.a]!, s.zawodnicy[r.b]!] : [];
  }
  if (b === 'kontuzjowany') return mojaKadra(s).filter((x) => x.kontuzja >= WATEK.uraz && !x.wypozyczenie);
  if (b === 'kapitan') {
    const k = kapitan(s);
    const drugi = hierarchia(s).find((x) => x.z.id !== s.kapitan && dostepny(x.z));
    return k && drugi && dostepny(k) ? [k, drugi.z] : [];
  }
  const moi = mojaKadra(s).filter((x) => dostepny(x) && !x.wypozyczenie).sort((x, y) => silaZawodnika(y) - silaZawodnika(x));
  if (b === 'najlepszy') return moi.slice(0, 4);
  if (b === 'mlody') return moi.filter((x) => x.wiek <= 21).slice(0, 5);
  if (b === 'dowolny') return moi;
  if (b === 'weteran') return moi.filter((x) => x.wiek >= WATEK.weteran);
  if (b === 'BR' || b === 'OB' || b === 'PO' || b === 'NA') return moi.filter((x) => x.pozycja === b).slice(0, 2);
  return moi.filter((x) => x.charakter === b);
}

export function pasuje(s: StanGry, z: Zdarzenie): boolean {
  const p = mojKlub(s).poziom;
  if (p > z.poziomy[0] || p < z.poziomy[1]) return false;
  const ostatnio = s.ostatnieZdarzenia[z.id];
  if (ostatnio !== undefined && tydzienBezwzgledny(s) - ostatnio < (z.przerwa ?? Z.przerwaPowtorki)) return false;
  const m = meczTygodnia(s);
  const w = z.warunek;
  const kraj = mojKlub(s).zagranica;
  if (kraj ? TYLKO_W_KRAJU.has(z.id) || (w?.kraj && w.kraj !== kraj) : w?.kraj || w?.slabyJezyk) return false;
  if (w?.slabyJezyk && jezyk(s) >= JEZYK.slabo) return false;
  if (w?.lata && (s.sezon.rok < w.lata[0] || s.sezon.rok > w.lata[1])) return false;
  if (w?.tygodnie && (s.sezon.tydzien < w.tygodnie[0] || s.sezon.tydzien > w.tygodnie[1])) return false;
  if (w?.mecz && !m) return false;
  if (w?.mecz === 'dom' && m!.dom !== s.klubGracza) return false;
  if (w?.mecz === 'wyjazd' && m!.gosc !== s.klubGracza) return false;
  if (w?.dawny && !kandydaciPowrotu(s, w.dawny, m).length) return false;
  if (w?.gadzet && !dziala(s, w.gadzet)) return false;
  if (w?.prezes && s.prezes.typ !== w.prezes) return false;
  if (w?.bezUmowy && s.umowa) return false;
  if (w?.derbyPrzedNami && !derbyPrzedNami(s)) return false;
  if (w?.miejsceWKadrze && mojKlub(s).kadra.length >= KADRA.maksimum) return false;
  return !w?.bohater || bohaterowie(s, z).length >= (w.drugi ? 2 : 1);
}

/** Najwyżej jedno zdarzenie na początku tygodnia. */
export function losujZdarzenie(s: StanGry): void {
  s.zdarzenie = null;
  const t = s.sezon.tydzien;
  for (const w of WIESCI) if (w.rok === s.sezon.rok && w.tydzien === t) wiadomosc(s, `Ze świata: ${w.tekst}`);
  const kraj = mojKlub(s).zagranica;
  for (const w of WIESCI_KRAJOW) if (w.kraj === kraj && w.rok === s.sezon.rok && w.tydzien === t) wiadomosc(s, `${KRAJE[w.kraj].gazeta}: ${w.tekst}`);
  if (nastepnyRozdzial(s)) return;
  const mecz = meczTygodnia(s);
  if (mecz && zNemezisem(s, mecz) && ustaw(s, ZDARZENIA_NEMEZISA, nowyRng(skrot(s.seed, 'zaczepka', s.sezon.rok, t)))) return;
  // Śledztwo i wydarzenia z epoki mają własne losowanie, więc nie przesuwają pozostałych.
  const ra = nowyRng(skrot(s.seed, 'afera', s.sezon.rok, t));
  if (szansa(ra, s.afera.slady * AFERA.sledztwo) && ustaw(s, [SLEDZTWO], ra)) return;
  if (szansa(ra, AFERA.kalendarz) && ustaw(s, KALENDARZ.filter((z) => s.ostatnieZdarzenia[z.id] === undefined), ra)) return;
  const rj = nowyRng(skrot(s.seed, 'miejscowe', s.sezon.rok, t));
  if (mojKlub(s).zagranica && szansa(rj, JEZYK.wydarzenie) && ustaw(s, ZDARZENIA_ZAGRANICZNE, rj)) return;
  // Dawni zawodnicy wracają najchętniej wtedy, gdy ich nowy klub gra z nami.
  const rd = nowyRng(skrot(s.seed, 'powrot', s.sezon.rok, t));
  const znajomi = dawniURywala(s, mecz).length > 0;
  if (s.dawni.length && szansa(rd, znajomi ? POWROTY.szansaRywal : POWROTY.szansa) && ustaw(s, ZDARZENIA_POWROTOW.filter((z) => !znajomi || z.warunek!.dawny!.los === 'rywal'), rd)) return;
  const rw = nowyRng(skrot(s.seed, 'watek', s.sezon.rok, t));
  if (!s.watek && t >= WATEK.odTygodnia && szansa(rw, WATEK.szansa) && ustaw(s, WATKI.filter((x) => x.waga), rw)) return;
  // Tydzień przed starciem z powracającym rywalem jest cicho, żeby zdarzeń nie było więcej niż zwykle.
  const zaTydzien = meczKlubu(s.sezon.mecze, kolejkaTygodnia(t + 1), s.klubGracza);
  if (zaTydzien && zNemezisem(s, zaTydzien)) return;
  const rz = nowyRng(skrot(s.seed, 'zadanie', s.sezon.rok, t));
  if (t >= ZADANIA_ZARZADU.odTygodnia && szansa(rz, ZADANIA_ZARZADU.szansa) && ustaw(s, ZADANIA, rz)) return;
  const r = s.strumienie.zdarzenia;
  if (!szansa(r, Z.szansa)) return;
  // Sprzęt z szatni zastępuje czasem zwykłe zdarzenie, więc zakupy nie zwiększają ich liczby.
  const rg = nowyRng(skrot(s.seed, 'szatniane', s.sezon.rok, t));
  if (mojeGadzety(s).length && szansa(rg, GADZETY.zdarzenie) && ustaw(s, ZDARZENIA_GADZETOW, rg)) return;
  // Tak samo pomysły prezesa.
  if (pomyslPrezesa(s) && ustaw(s, ZDARZENIA_PREZESA, nowyRng(skrot(s.seed, 'prezesa', s.sezon.rok, t)))) return;
  ustaw(s, PULA, r);
}

/** Dalszy ciąg historii. Gdy bohater odszedł, historia się urywa. */
function nastepnyRozdzial(s: StanGry): boolean {
  const w = s.watek;
  if (!w || tydzienBezwzgledny(s) < w.kiedy) return false;
  s.watek = null;
  if ([w.zawodnik, w.zawodnik2].some((id) => id !== undefined && s.zawodnicy[id]?.klubId !== s.klubGracza)) return false;
  s.zdarzenie = { id: w.id, ...(w.zawodnik !== undefined && { zawodnik: w.zawodnik }), ...(w.zawodnik2 !== undefined && { zawodnik2: w.zawodnik2 }) };
  return true;
}

function ustaw(s: StanGry, pula: readonly Zdarzenie[], r: Rng): boolean {
  const z = wybierzWazony(r, pula.filter((x) => pasuje(s, x)), (x) => x.waga);
  if (!z) return false;
  const b = bohaterowie(s, z);
  const los1 = Math.floor(los(r) * b.length);
  // Kapitan jest zawsze pierwszym bohaterem sporu o opaskę.
  const i = z.warunek?.bohater === 'kapitan' ? 0 : los1;
  s.zdarzenie = { id: z.id };
  if (b[i]) s.zdarzenie.zawodnik = b[i].id;
  if (z.warunek?.drugi) s.zdarzenie.zawodnik2 = b[(i + 1) % b.length]!.id;
  s.ostatnieZdarzenia[z.id] = tydzienBezwzgledny(s);
  if (z.warunek?.dawny) {
    const d = wybierz(r, kandydaciPowrotu(s, z.warunek.dawny, meczTygodnia(s)));
    d.ostatnio = tydzienBezwzgledny(s);
    s.zdarzenie.dawny = d.id;
  }
  return true;
}

export function wypelnij(s: StanGry, tekst: string, a = s.zdarzenie): string {
  const m = meczTygodnia(s);
  const nazwa = (id?: number) => (id !== undefined && s.zawodnicy[id] ? nazwaZawodnika(s.zawodnicy[id]) : 'zawodnik');
  const d = dawny(s, a?.dawny);
  const miejscowy = poMiejscowemu(mojKlub(s).zagranica, tekst);
  return (d ? wypelnijDawnego(s, d, miejscowy) : miejscowy)
    .replaceAll('{z2}', nazwa(a?.zawodnik2))
    .replaceAll('{z}', nazwa(a?.zawodnik))
    .replaceAll('{nemezis}', s.nemezis?.nazwa ?? 'Trener rywali')
    .replaceAll('{klub}', pelnaNazwa(mojKlub(s)))
    .replaceAll('{rywal}', m ? pelnaNazwa(klub(s, m.dom === s.klubGracza ? m.gosc : m.dom)) : 'z sąsiedztwa');
}

/** Nikt nie dołączy do pełnej kadry i nikt nie odejdzie z najmniejszej, więc nie wolno za to płacić ani brać pieniędzy. */
export function powodBezWyboru(s: StanGry, skutki: readonly Skutek[]): string | null {
  const ilu = mojKlub(s).kadra.length;
  if (ilu >= KADRA.maksimum && skutki.some((x) => x.typ === 'siostrzeniec' || x.typ === 'dolacza' || x.typ === 'nowyGracz')) return `Kadra jest pełna (${KADRA.maksimum}). Najpierw zrób miejsce.`;
  if (skutki.some((x) => x.typ === 'doSztabu')) {
    if (!miejsceWSztabie(s, dawny(s, s.zdarzenie?.dawny))) return 'W sztabie nie ma teraz dla niego miejsca.';
    if (mojKlub(s).saldo < 0) return 'Klub jest pod kreską i nikogo nie zatrudni.';
  }
  if (!skutki.some((x) => x.typ === 'odchodzi')) return null;
  if (ilu <= KADRA.minimum) return `Kadra nie może spaść poniżej ${KADRA.minimum} zawodników.`;
  const z = s.zawodnicy[s.zdarzenie?.zawodnik ?? 0];
  return z && ostatniBramkarz(s, z) ? 'To jedyny bramkarz w kadrze.' : null;
}

/** Stosuje wybór gracza. Zwraca powód odmowy albo null. */
export function rozstrzygnij(s: StanGry, nr: number): string | null {
  const a = s.zdarzenie;
  if (!a) return 'Nie ma zdarzenia do rozstrzygnięcia.';
  const w = definicja(a.id).wybory[nr];
  if (!w) return 'Nie ma takiego wyboru.';
  const powod = powodBezWyboru(s, w.skutki);
  if (powod) return powod;
  const epilog = wypelnij(s, w.epilog);
  const r = s.strumienie.zdarzenia;
  // Losujemy dla każdego skutku, żeby kolejność w danych nie zmieniała późniejszych zdarzeń.
  for (const x of w.skutki) if (los(r) < (x.szansa ?? 1)) zastosuj(s, x, a, definicja(a.id).tytul);
  wiadomosc(s, epilog);
  s.zdarzenie = null;
  return null;
}

/** Pieniądze trenera: procent rocznej pensji, ale nigdy więcej, niż ma. */
const zPortfela = (s: StanGry, procent: number): number => Math.max(-s.portfel.gotowka, Math.round((pensjaTrenera(s) * procent) / 100));

/** Trwały przyrost cech ważnych na pozycji zawodnika. */
function wzmocnij(z: Zawodnik, ile: number): void {
  for (const c of Object.keys(WAGI[z.pozycja]) as Cecha[]) z.cechy[c] = Math.min(99, z.cechy[c] + ile);
}

export function zastosuj(s: StanGry, x: Skutek, a: AktywneZdarzenie | null, tytul: string): void {
  const k = mojKlub(s);
  // Kto odszedł, zanim zapadła decyzja, tego sprawa już nie dotyczy.
  const nasz = (id?: number) => { const y = id === undefined ? undefined : s.zawodnicy[id]; return y?.klubId === s.klubGracza ? y : undefined; };
  const [z, z2] = [nasz(a?.zawodnik), nasz(a?.zawodnik2)];
  const bezBohatera = (a?.zawodnik !== undefined && !z) || (a?.zawodnik2 !== undefined && !z2);
  switch (x.typ) {
    case 'saldo': return ksieguj(s, k, skalujKwote(x.ile, k.poziom), 'zdarzenie', tytul);
    case 'zaufanie': return zmienZaufanie(s, x.ile);
    case 'kibice': return zmienNastroj(s, x.ile);
    case 'stawkaSponsora': k.sponsor = Math.max(0, k.sponsor + x.ile); return;
    case 'portfel': s.portfel.gotowka += zPortfela(s, x.ile); return;
    case 'jezyk': return zmienJezyk(s, x.ile);
    case 'siostrzeniec': return dodajSiostrzenca(s, x.wystepy);
    case 'umowa': return podpiszUmowe(s, x.umowa);
    case 'morale': for (const y of mojaKadra(s)) zmienMorale(y, x.ile); return;
    case 'moraleZ': if (z) zmienMorale(z, x.ile); return;
    case 'moraleZ2': if (z2) zmienMorale(z2, x.ile); return;
    case 'kondycja': for (const y of mojaKadra(s)) y.kondycja = ogranicz(y.kondycja + x.ile, 5, 100); return;
    case 'reputacja': k.reputacja = ogranicz(k.reputacja + x.ile, 0, 100); return;
    case 'sila': s.efekty.sila += x.ile; return;
    case 'frekwencja': s.efekty.frekwencja *= x.mnoznik; return;
    case 'pogodz': {
      // Zdarzenie o konkretnej parze godzi właśnie ją, a ogólne pierwszą skłóconą.
      const i = s.relacje.findIndex((r) => r.typ === 'klotnia' && (!z2 || (z && [r.a, r.b].includes(z.id) && [r.a, r.b].includes(z2.id))));
      if (i < 0) return;
      const [r] = s.relacje.splice(i, 1);
      wiadomosc(s, `${nazwaZawodnika(s.zawodnicy[r!.a]!)} i ${nazwaZawodnika(s.zawodnicy[r!.b]!)} podali sobie ręce.`, 'dobra');
      return;
    }
    case 'dalej': if (!bezBohatera) s.watek = { ...(z && { zawodnik: z.id }), ...(z2 && { zawodnik2: z2.id }), id: x.id, kiedy: tydzienBezwzgledny(s) + x.za }; return;
    case 'silaZ': if (z) wzmocnij(z, x.ile); return;
    case 'potencjalZ': if (z) z.potencjal = Math.min(99, z.potencjal + x.ile); return;
    case 'mlodzi': for (const y of mojaKadra(s)) if (y.wiek <= 21) wzmocnij(y, x.ile); return;
    case 'leczenie': if (z?.kontuzja) z.kontuzja = Math.max(1, z.kontuzja - x.tygodnie); return;
    case 'opaska': if (z2) mianujKapitana(s, z2.id); return;
    case 'psuje': { const g = a && definicja(a.id).warunek?.gadzet; if (g) zepsujGadzet(s, g); return; }
    case 'klotnia':
      if (!z || !z2 || s.relacje.some((r) => [r.a, r.b].includes(z.id) && [r.a, r.b].includes(z2.id))) return;
      s.relacje.push({ a: z.id, b: z2.id, typ: 'klotnia' });
      wiadomosc(s, `${nazwaZawodnika(z)} i ${nazwaZawodnika(z2)} przestali ze sobą rozmawiać.`, 'zla');
      return;
    case 'slady': s.afera.slady++; return;
    case 'umorzenie': s.afera.slady = 0; return;
    case 'zgloszenie': s.afera.zgloszenia++; return;
    case 'nemezis': return podniesNapiecie(s, x.ile);
    case 'odwet': if (s.raport) rozzlosc(s, s.raport.dom === k.id ? s.raport.gosc : s.raport.dom, x.ile, 'gazeta'); return;
    case 'wyrok':
      // Kara poprzedniego klubu zostaje przy nim tylko do naszego własnego wyroku.
      if (s.sezon.karaKlub !== undefined && s.sezon.karaKlub !== k.id) s.sezon.kara = 0;
      delete s.sezon.karaKlub;
      s.sezon.kara += x.punkty;
      ksieguj(s, k, skalujKwote(-AFERA.grzywna, k.poziom), 'zdarzenie', 'Grzywna za korupcję');
      k.reputacja = ogranicz(k.reputacja + AFERA.reputacja, 0, 100);
      zmienNastroj(s, AFERA.kibice);
      zmienZaufanie(s, AFERA.zaufanie);
      wiadomosc(s, `Wyrok za korupcję: klub traci ${x.punkty} pkt w tabeli i płaci grzywnę.`, 'zla');
      return;
    case 'nowyGracz': {
      if (k.kadra.length >= KADRA.maksimum) return;
      const r = s.strumienie.zdarzenia;
      const obcy = nowyZawodnik(r, s.nastepnyId++, { pozycja: 'NA', sila: LIGI[k.poziom].sila + x.sila, wiek: 26, poziom: k.poziom, rok: s.sezon.rok });
      s.zawodnicy[obcy.id] = obcy;
      dodajDoKadry(s, obcy, k);
      wiadomosc(s, `Nowy napastnik w kadrze: ${nazwaZawodnika(obcy)}, siła ${Math.round(silaZawodnika(obcy))}.`, x.sila > 0 ? 'dobra' : 'info');
      return;
    }
    case 'uczucie': { const d = dawny(s, a?.dawny); if (d) zmienUczucie(d, x.ile); return; }
    case 'doSztabu': {
      const d = dawny(s, a?.dawny);
      const rola = d && doSztabu(s, d);
      if (rola) wiadomosc(s, `${d.nazwa} wraca do klubu. Nowa rola: ${OPIS_ROLI[rola].nazwa.toLowerCase()}.`, 'dobra');
      return;
    }
    case 'bezDomu': s.efekty.bezDomu = true; return;
    case 'nieobecny': for (const y of [z, z2]) if (y) y.nieobecny = Math.max(y.nieobecny, x.tygodnie); return;
    case 'kontuzja': {
      if (bezBohatera) return;
      const kto = z ?? wybierzWazony(s.strumienie.zdarzenia, mojaKadra(s).filter(dostepny), () => 1);
      if (kto) { kto.kontuzja = Math.max(kto.kontuzja, x.tygodnie); wiadomosc(s, `${nazwaZawodnika(kto)} nabawił się urazu. Przerwa: ${x.tygodnie} tyg.`, 'zla'); }
      return;
    }
    case 'odchodzi':
      if (z && k.kadra.length > KADRA.minimum && !ostatniBramkarz(s, z)) { zapamietaj(s, z, 'odszedl'); pozegnanie(s, z); usunZKadry(s, z); wiadomosc(s, `${nazwaZawodnika(z)} odszedł z klubu.`, 'zla'); }
      return;
    case 'dolacza': {
      if (!z || k.kadra.length >= KADRA.maksimum) return;
      const r = s.strumienie.zdarzenia;
      const brat = nowyZawodnik(r, s.nastepnyId++, {
        pozycja: z.pozycja === 'BR' ? 'OB' : z.pozycja, sila: losNormalny(r, LIGI[k.poziom].sila - 7, 3), wiek: ogranicz(z.wiek - 2, 17, 34), poziom: k.poziom, rok: s.sezon.rok,
      });
      brat.nazwisko = z.nazwisko;
      s.zawodnicy[brat.id] = brat;
      dodajDoKadry(s, brat, k);
    }
  }
}

const znak = (n: number): string => (n > 0 ? `+${n}` : `−${Math.abs(n)}`).replace('.', ',');

/** Czytelny opis przewidywanego skutku, pokazywany przed decyzją. */
export function opisSkutku(s: StanGry, x: Skutek): string {
  const a = s.zdarzenie;
  const kto = a?.zawodnik !== undefined ? s.zawodnicy[a.zawodnik]?.nazwisko ?? '' : '';
  const kto2 = a?.zawodnik2 !== undefined ? s.zawodnicy[a.zawodnik2]?.nazwisko ?? '' : '';
  const p = x.szansa !== undefined && x.szansa < 1 ? ` (szansa ${Math.round(x.szansa * 100)}%)` : '';
  const t = (() => {
    switch (x.typ) {
      case 'saldo': { const q = skalujKwote(x.ile, mojKlub(s).poziom); return `Kasa ${q > 0 ? '+' : '−'}${Math.abs(q).toLocaleString('pl-PL')} zł`; }
      case 'zaufanie': return `Zaufanie zarządu ${znak(x.ile)}`;
      case 'kibice': return `Nastrój kibiców ${znak(x.ile)}`;
      case 'stawkaSponsora': return `Raty sponsora ${znak(Math.round(x.ile * 100))}% do końca sezonu`;
      case 'portfel': { const q = zPortfela(s, x.ile); return q ? `Twój portfel ${q > 0 ? '+' : '−'}${Math.abs(q).toLocaleString('pl-PL')} zł` : ''; }
      case 'jezyk': return `Znajomość języka ${znak(x.ile)}`;
      case 'siostrzeniec': return `Słaby zawodnik w kadrze. Obietnica: ${x.wystepy} mecze od początku z ${ZADANIA_ZARZADU.siostrzeniec.mecze}`;
      case 'umowa': return x.umowa === 'derby' ? 'Obietnica: wygrać najbliższe derby. Nagroda albo kara' : `Obietnica: ${ZADANIA_ZARZADU.gole.cel} goli w ${ZADANIA_ZARZADU.gole.mecze} meczach. Nagroda albo kara`;
      case 'morale': return `Morale drużyny ${znak(x.ile)}`;
      case 'moraleZ': return x.ile ? `Morale: ${kto} ${znak(x.ile)}` : '';
      case 'moraleZ2': return `Morale: ${kto2} ${znak(x.ile)}`;
      case 'kondycja': return `Kondycja drużyny ${znak(x.ile)}`;
      case 'reputacja': return `Reputacja ${znak(x.ile)}`;
      case 'sila': return `Siła w najbliższym meczu ${znak(x.ile)}`;
      case 'frekwencja': return `Kibice ${znak(Math.round((x.mnoznik - 1) * 100))}%`;
      case 'nieobecny': return `${kto2 ? `${kto} i ${kto2}` : kto}: przerwa ${x.tygodnie} tyg.`;
      case 'kontuzja': return `Uraz${kto ? `: ${kto}` : ''}, ${x.tygodnie} tyg.`;
      case 'pogodz': return s.relacje.some((r) => r.typ === 'klotnia') ? 'Skłóceni się pogodzą' : '';
      case 'dalej': return 'Ta historia będzie miała ciąg dalszy';
      case 'silaZ': return `Siła: ${kto} ${znak(x.ile)}`;
      case 'potencjalZ': return `Talent: ${kto} ${znak(x.ile)}`;
      case 'mlodzi': return `Siła młodych do 21 lat ${znak(x.ile)}`;
      case 'leczenie': return `Powrót szybciej o ${x.tygodnie} tyg.`;
      case 'opaska': return `Nowy kapitan: ${kto2}`;
      case 'psuje': return 'Sprzęt się psuje';
      case 'klotnia': return `Kłótnia: ${kto} i ${kto2}`;
      case 'slady': return 'Zostaje ślad: ryzyko śledztwa';
      case 'umorzenie': return 'Sprawa zamknięta';
      case 'zgloszenie': return '';
      case 'nemezis': { const { kibice } = stawka(s); return `Większa stawka meczu: nastroje i zaufanie pójdą mocniej w górę albo w dół (teraz kibice ±${kibice})`; }
      case 'odwet': return 'Rywal zapamięta te słowa do następnego meczu';
      case 'wyrok': return `Wyrok: −${x.punkty} pkt w tabeli, grzywna ${Math.abs(skalujKwote(AFERA.grzywna, mojKlub(s).poziom)).toLocaleString('pl-PL')} zł, spadek reputacji i zaufania`;
      case 'nowyGracz': return x.sila > 0 ? 'Świetny napastnik w kadrze' : 'Bardzo słaby napastnik w kadrze';
      case 'uczucie': return `${dawny(s, a?.dawny)?.nazwa ?? 'Dawny zawodnik'} wspomina nas ${x.ile > 0 ? 'lepiej' : 'gorzej'} (${znak(x.ile)})`;
      case 'doSztabu': { const rola = miejsceWSztabie(s, dawny(s, a?.dawny)); return rola ? `Sztab: ${OPIS_ROLI[rola].nazwa.toLowerCase()}, pensja ${pensjaRoli(rola, mojKlub(s).poziom).toLocaleString('pl-PL')} zł za sezon` : 'Sztab jest pełny'; }
      case 'bezDomu': return 'Bez przewagi własnego boiska';
      case 'dolacza': return 'Nowy zawodnik w kadrze';
      case 'odchodzi': return `${kto} odchodzi z klubu`;
    }
  })();
  return t ? t + p : '';
}

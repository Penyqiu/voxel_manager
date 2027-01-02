import { GOSCIE, PREZENTY } from '../src/sim/model/typy.ts';
import { kosztPozegnania, powodBezGosci, zegnajacy } from '../src/sim/club/pozegnanie.ts';
import { ROZBUDOWY } from '../src/config/klub.ts';
import { LIGI } from '../src/config/ligi.ts';
import { JUNIORZY, KADRA } from '../src/config/zawodnicy.ts';
import { pytanie } from '../src/sim/events/gazeta.ts';
import { biezacePytanie } from '../src/sim/events/konferencja.ts';
import { pensjaRoli } from '../src/sim/club/otoczenie.ts';
import { kluczTaktyki, kluczUstawienia, kosztPodgladu, trenerRywala, znamyTrenera, znane } from '../src/sim/season/trenerzy.ts';
import { meczGracza } from '../src/sim/season/tydzien.ts';
import type { Skutek } from '../src/content/zdarzenia.ts';
import { tropy } from '../src/sim/season/odprawa.ts';
import { moznaNauczyc, powodBezNauki, uczacySie } from '../src/sim/club/nauka.ts';
import { kosztWyprawy } from '../src/sim/club/wyprawy.ts';
import { kosztObozu, powodBezObozu } from '../src/sim/club/oboz.ts';
import { radaOstrosci, warunkiMeczu } from '../src/sim/season/warunki.ts';
import { kosztGadzetu, kosztNaprawy, powodBezNaprawy, powodBezZakupu } from '../src/sim/club/gadzety.ts';
import { naParkiet, naszaHala, naszMeczHali, powodBezHali, znamyStyl } from '../src/sim/season/hala.ts';
import { najlepszaPiatka, przewagaStylu } from '../src/sim/match/hala.ts';
import { ROZMOWY_LAWKI, STOL } from '../src/config/zarzad.ts';
import { diagnozy, przegrany } from '../src/sim/club/analiza.ts';
import { powodBezStolu, rozmowca, stolZ } from '../src/sim/club/stol.ts';
import { jestDerby } from '../src/sim/season/derby.ts';
import { radyAsystenta } from '../src/sim/club/asystent.ts';
import { TRANSPORTY, ATRAKCJE, DIAGNOZY, KTO_W_REZERWACH, RUCHY, FORMACJE, GADZETY_ID, STYLE_HALI, MIEJSCA_OBOZU, NACISKI_OBOZU, OKRZYKI, SPARINGI, REGIONY, ROLE, TYPY_ODPRAW, TONY, TYPY_ZADAN, UMIEJETNOSCI, WARIANTY_ROZNEGO, WARIANTY_WOLNEGO, ZAKUPY, type Scenariusz, type Trudnosc, type DecyzjaMeczu, type Poziom, type Pozycja, type RodzajTreningu, type StanGry, type Suwak, type WarunkiPracy, type Zawodnik } from '../src/sim/model/typy.ts';
import { dostepny, silaZawodnika } from '../src/sim/model/zawodnik.ts';
import { powodBezOddania, powodBezWypozyczenia } from '../src/sim/club/wypozyczenia.ts';
import { jestZawodowa } from '../src/sim/model/generator.ts';
import { progBankructwa, wymaganyStadion, zakresCeny } from '../src/sim/club/finanse.ts';
import { cenaKlubu, oczekiwania, odpowiedzNaOferte, zakazTransferow, silaKlubu, wartosc, zadaniePrzedluzenia } from '../src/sim/club/transfery.ts';
import { definicja, powodBezWyboru } from '../src/sim/events/zdarzenia.ts';
import { cenaJuniora } from '../src/sim/club/juniorzy.ts';
import { nowaGra } from '../src/sim/gra.ts';
import { potasuj, los, losInt, nowyRng, skrot, szansa, wybierz, type Rng } from '../src/sim/rng/rng.ts';
import { proponowaneZadania } from '../src/sim/match/zadania.ts';
import { mojaKadra, mojKlub, klub, oknoTransferowe } from '../src/sim/stan.ts';
import { zastosujAkcje, type Akcja, type WynikAkcji } from '../src/state/akcje.ts';

/** Do pomiaru kariery bez zadań zawodników (`ZADANIA=0`) i bez odprawy, nauki, skautów i wyboru sponsora (`WARSZTAT=0`), a także bez obozów, sędziów i murawy (`NOWOSCI=0`) oraz bez szatnianych zakupów i hali (`PARTIA=0`) i bez rezerw, stołu, organizacji meczu i analizy (`ZARZAD=0`), a wreszcie bez rad asystenta, wyboru dojazdu i odpowiedzi na prośby (`ZYCIE=0`). */
export const UZYWA = { zadan: process.env['ZADANIA'] !== '0', warsztatu: process.env['WARSZTAT'] !== '0', nowosci: process.env['NOWOSCI'] !== '0', partii: process.env['PARTIA'] !== '0', zarzadu: process.env['ZARZAD'] !== '0', zycia: process.env['ZYCIE'] !== '0' };
export type Gracz = (s: StanGry, r: Rng) => void;
const MIEJSC: Record<Pozycja, number> = { BR: 1, OB: 4, PO: 4, NA: 2 };

const wykonaj = (s: StanGry, a: Akcja): WynikAkcji => zastosujAkcje(s, a);
const musi = (s: StanGry, a: Akcja): void => {
  const w = wykonaj(s, a);
  if (w.blad) throw new Error(`${a.typ}: ${w.blad}`);
};

/** Siła n-tego zawodnika na pozycji, czyli najsłabszego w jedenastce. */
function ogniwo(kz: Zawodnik[], p: Pozycja): number {
  return kz.filter((z) => z.pozycja === p).map(silaZawodnika).sort((a, b) => b - a)[MIEJSC[p] - 1] ?? 15;
}

function ocenaSkutkow(s: StanGry, skutki: readonly Skutek[]): number {
  const k = mojKlub(s);
  return skutki.reduce((a, x) => {
    const p = x.szansa ?? 1;
    if (x.typ === 'saldo') return a + p * x.ile * (k.saldo < LIGI[k.poziom].przychod * 0.1 ? 0.03 : 0.012);
    if (x.typ === 'morale') return a + p * x.ile * 0.8;
    if (x.typ === 'moraleZ' || x.typ === 'reputacja') return a + p * x.ile * 0.25;
    if (x.typ === 'kondycja') return a + p * x.ile * 0.3;
    if (x.typ === 'sila') return a + p * x.ile * 2;
    if (x.typ === 'frekwencja') return a + p * (x.mnoznik - 1) * 8;
    if (x.typ === 'nieobecny' || x.typ === 'kontuzja') return a - p * x.tygodnie * 1.5;
    if (x.typ === 'pogodz') return a + p * 2;
    if (x.typ === 'zaufanie') return a + x.ile * (s.zaufanie < 40 ? 0.7 : 0.25);
    if (x.typ === 'kibice') return a + x.ile * 0.35;
    if (x.typ === 'stawkaSponsora') return a + x.ile * 40;
    if (x.typ === 'siostrzeniec') return a - x.wystepy * 1.5;
    if (x.typ === 'slady') return a - 16;
    if (x.typ === 'wyrok') return a - p * (x.punkty * 2 + 10);
    if (x.typ === 'nowyGracz') return a + p * x.sila * 0.2;
    if (x.typ === 'odwet') return a - x.ile * 1.2;
    if (x.typ === 'nemezis') return a + x.ile * (s.nemezis && silaKlubu(s, k) > silaKlubu(s, klub(s, s.nemezis.klub)) ? 1.5 : -1.5);
    if (x.typ === 'silaZ') return a + p * x.ile * 4;
    if (x.typ === 'mlodzi') return a + p * x.ile * 12;
    if (x.typ === 'potencjalZ') return a + p * x.ile * 2;
    if (x.typ === 'leczenie') return a + x.tygodnie * 1.5;
    if (x.typ === 'dalej') return a + 1;
    if (x.typ === 'opaska' || x.typ === 'klotnia') return a - p * 3;
    if (x.typ === 'psuje') return a - p * 4;
    if (x.typ === 'umowa' || x.typ === 'portfel') return a - 1;
    return a - (x.typ === 'odchodzi' ? 12 * p : x.typ === 'bezDomu' ? 3 : 0);
  }, 0);
}
const najlepszy = (t: number[]): number => t.indexOf(Math.max(...t));

/** Czy rozsądny skacze po klubach. Domyślnie jest wierny, żeby pomiary dotyczyły jednego klubu. */
export const PRZYJMUJE = { praca: false };

/** Gracz rozsądny: używa tylko tego, co widać na ekranach, i tych samych akcji co człowiek. */
export const rozsadny: Gracz = (s, r) => {
  const k = mojKlub(s);
  const liga = LIGI[k.poziom];
  if (s.zdarzenie) {
    musi(s, { typ: 'rozstrzygnijZdarzenie', wybor: najlepszy(definicja(s.zdarzenie.id).wybory.map((w) => (powodBezWyboru(s, w.skutki) ? -Infinity : ocenaSkutkow(s, w.skutki)))) });
  }
  if (s.gazeta) musi(s, { typ: 'odpowiedzPrasie', wybor: najlepszy(pytanie(s.gazeta)!.odpowiedzi.map((o) => ocenaSkutkow(s, o.skutki))) });
  for (const o of [...s.oferty]) {
    const z = s.zawodnicy[o.zawodnik]!;
    const moi = mojaKadra(s);
    const zastepcy = moi.filter((x) => x.pozycja === z.pozycja).length > MIEJSC[z.pozycja];
    const dobra = o.kwota >= wartosc(z, k.poziom, s.sezon.rok) * 1.2 || z.chceOdejsc || z.naSprzedaz;
    const w = wykonaj(s, { typ: 'odpowiedzNaOferte', oferta: o.id, zgoda: dobra && zastepcy && moi.length > 16 });
    if (w.blad) musi(s, { typ: 'odpowiedzNaOferte', oferta: o.id, zgoda: false });
  }
  if (s.ofertaPracy) musi(s, { typ: PRZYJMUJE.praca && klub(s, s.ofertaPracy.klub).poziom < k.poziom ? 'przyjmijPrace' : 'odrzucPrace' });
  if (mojKlub(s) !== k) return rozsadny(s, r);
  const cena = Math.round(liga.bilet * 1.05);
  if (k.cenaBiletu !== cena) musi(s, { typ: 'ustawCeneBiletu', cena });
  if (k.saldo < progBankructwa(k.poziom) && !s.pozyczkaUzyta) wykonaj(s, { typ: 'wezPozyczke' });

  const rezerwa = liga.przychod * 0.08;
  if (jestZawodowa(k.poziom) && s.sezon.tydzien >= 18) {
    for (const z of mojaKadra(s)) {
      const przyszlosc = silaZawodnika(z) + (z.wiek < 24 ? (z.potencjal - silaZawodnika(z)) * 0.5 : z.wiek > 31 ? -4 : 0);
      if (z.kontrakt.doSezonu <= s.sezon.rok && przyszlosc > liga.sila - 3 && zadaniePrzedluzenia(s, z) < liga.przychod * 0.09) {
        musi(s, { typ: 'przedluzKontrakt', zawodnik: z.id, sezony: z.wiek > 29 ? 1 : 3 });
      }
    }
  }
  for (const u of ['oko', 'negocjator', 'wychowawca', 'taktyk', 'fizjo', 'mediator', 'motywator', 'krzykacz'] as const) if (s.trener.punkty && !s.trener.umiejetnosci.includes(u)) musi(s, { typ: 'nauczTrenera', umiejetnosc: u });
  const spor = s.relacje.find((x) => x.typ === 'klotnia');
  if (spor && !s.poRozmowie) musi(s, { typ: 'pogodz', a: spor.a, b: spor.b });
  // Juniorzy: dwaj najzdolniejsi pod opieką, gotowi do kadry, nadmiar bez talentu na sprzedaż.
  const talenty = [...s.akademia].sort((a, b) => b.potencjal - a.potencjal);
  for (const z of talenty.slice(JUNIORZY.podOpieka)) if (s.podOpieka.includes(z.id)) musi(s, { typ: 'opiekaNadJuniorem', junior: z.id, wlacz: false });
  for (const z of talenty.slice(0, JUNIORZY.podOpieka)) if (!s.podOpieka.includes(z.id)) musi(s, { typ: 'opiekaNadJuniorem', junior: z.id, wlacz: true });
  for (const z of talenty) {
    const przydatny = silaZawodnika(z) > ogniwo(mojaKadra(s), z.pozycja) - 6 || (z.potencjal > liga.sila && z.wiek >= 18);
    if (przydatny && mojaKadra(s).length < 21) wykonaj(s, { typ: 'juniorDoKadry', junior: z.id });
    else if (z.wiek >= JUNIORZY.odchodziOd - 1 && s.sezon.tydzien > 20 && cenaJuniora(s, z) > 0) musi(s, { typ: 'sprzedajJuniora', junior: z.id });
  }
  // Za długa kadra blokuje transfery: najpierw odchodzą najsłabsi bez perspektyw.
  const perspektywa = (z: Zawodnik) => silaZawodnika(z) + (z.wiek <= 23 ? (z.potencjal - silaZawodnika(z)) * 0.6 : z.wiek > 30 ? -2 : 0);
  for (const z of mojaKadra(s).sort((a, b) => perspektywa(a) - perspektywa(b))) {
    const moi = mojaKadra(s);
    if (moi.length <= 21) break;
    if (moi.filter((x) => x.pozycja === z.pozycja && x.id !== z.id && perspektywa(x) >= perspektywa(z)).length < MIEJSC[z.pozycja] + 1) continue;
    if (oknoTransferowe(s.sezon.tydzien) && moi.length <= 23) { if (!z.naSprzedaz) musi(s, { typ: 'wystawNaSprzedaz', zawodnik: z.id, naSprzedaz: true }); }
    else wykonaj(s, { typ: 'zwolnijZawodnika', zawodnik: z.id });
  }
  // Najzdolniejszy junior bez szans na skład idzie na ogranie.
  const naOgranie = talenty.find((z) => s.akademia.includes(z) && z.wiek >= 17 && z.potencjal > liga.sila + 2 && !powodBezOddania(s, z));
  if (naOgranie) musi(s, { typ: 'oddajNaOgranie', zawodnik: naOgranie.id });
  // Transfery: największa poprawa jedenastki za rozsądne pieniądze.
  for (let i = 0; i < 3; i++) {
    const moi = mojaKadra(s);
    if (moi.length >= KADRA.maksimum || zakazTransferow(s)) break;
    const fundusz = moi.reduce((a, z) => a + z.kontrakt.pensja, 0);
    const kandydaci = s.lista.map((id) => s.zawodnicy[id]!).filter(Boolean).map((z) => {
      const kwota = cenaKlubu(s, z);
      const zaplata = oczekiwania(s, z, false);
      const zysk = silaZawodnika(z) + (z.wiek <= 23 ? (z.potencjal - silaZawodnika(z)) * 0.3 : z.wiek >= 31 ? -2.5 : 0) - ogniwo(moi, z.pozycja);
      return { z, kwota, zaplata, zysk, koszt: kwota + (jestZawodowa(k.poziom) ? 0 : zaplata) };
    }).filter((x) => x.zysk > 1.2 && x.koszt <= k.saldo - rezerwa
      && (!jestZawodowa(k.poziom) || fundusz + x.zaplata < liga.przychod * 0.6)
      && (x.z.klubId === null || oknoTransferowe(s.sezon.tydzien))
      && odpowiedzNaOferte(s, { zawodnik: x.z.id, kwota: x.kwota, zaplata: x.zaplata, sezony: 3, obietnica: false }).zgoda)
      .sort((a, b) => b.zysk / (b.koszt / liga.przychod + 0.05) - a.zysk / (a.koszt / liga.przychod + 0.05));
    const n = kandydaci[0];
    if (!n) break;
    // Zanim zapłaci, siada do stołu z rozmówcą, którego czyta po zachowaniu.
    if (UZYWA.zarzadu && !powodBezStolu(s, n.z)) {
      const kolejnosc = [...RUCHY].sort((a, b) => STOL.szansa[rozmowca(s, n.z).typ][b] - STOL.szansa[rozmowca(s, n.z).typ][a]);
      for (let ruch = 0; ruch < 3 && !powodBezStolu(s, n.z); ruch++) if (wykonaj(s, { typ: 'ruchPrzyStole', zawodnik: n.z.id, ruch: stolZ(s, n.z.id).cierpliwosc > 1 ? kolejnosc[ruch % 2]! : 'wstan' }).blad) break;
      n.kwota = cenaKlubu(s, n.z);
      n.zaplata = oczekiwania(s, n.z, false);
      if (n.kwota + (jestZawodowa(k.poziom) ? 0 : n.zaplata) > k.saldo) break;
    }
    musi(s, { typ: 'zlozOferte', oferta: { zawodnik: n.z.id, kwota: n.kwota, zaplata: n.zaplata, sezony: n.z.wiek > 29 ? 1 : 3, obietnica: false } });
  }
  const nast = ROZBUDOWY[k.stadion];
  if (nast && !k.budowa && k.stadion < wymaganyStadion(k.poziom) + 1 && k.saldo > nast.koszt + rezerwa * 1.5) musi(s, { typ: 'rozbudujStadion' });

  const moi = mojaKadra(s);
  const kondycja = moi.reduce((a, z) => a + z.kondycja, 0) / moi.length;
  const morale = moi.reduce((a, z) => a + z.morale, 0) / moi.length;
  const mlodzi = (p: Pozycja) => moi.filter((z) => z.pozycja === p).reduce((a, z) => a + Math.max(0, z.potencjal - silaZawodnika(z)), 0);
  const cel: [RodzajTreningu, number][] = [['obrona', mlodzi('OB') + mlodzi('BR')], ['technika', mlodzi('PO') + mlodzi('NA') * 0.3], ['atak', mlodzi('NA') * 1.3]];
  const trening = kondycja < 72 || morale < 38 ? 'luz' : cel.sort((a, b) => b[1] - a[1])[s.sezon.tydzien % 2]![0];
  musi(s, { typ: 'ustawTrening', trening });
  // Na konferencji nie szarżuje: bierze odpowiedź z najlepszym skutkiem od ręki, ale nikogo nie zaczepia.
  for (let p = biezacePytanie(s); UZYWA.zycia && p; p = biezacePytanie(s)) musi(s, { typ: 'odpowiedzNaKonferencji', wybor: najlepszy(p.odpowiedzi.map((o) => (o.ton === 'zaczepka' ? -9 : ocenaSkutkow(s, o.skutki) - (o.ton === 'obietnica' ? 1.5 : 0)))) });
  if (UZYWA.zycia && zegnajacy(s)) {
    // Mecz urządza, gdy go stać, a goście najlepiej pasują do kasy.
    const gosc = GOSCIE.find((g) => !powodBezGosci(s, g) && kosztPozegnania(s, g, 'numer') < k.saldo / 4);
    if (gosc) { musi(s, { typ: 'zagrajPozegnanie', gosc, prezent: 'numer' }); musi(s, { typ: 'zamknijEkran' }); } else musi(s, { typ: 'pozegnajSkromnie' });
  }
  if (UZYWA.zycia && s.prosba) {
    // Puszcza tego, kogo da się zastąpić, a z resztą się układa.
    const z = s.zawodnicy[s.prosba.zawodnik]!;
    const zmiennik = Math.max(0, ...moi.filter((x) => x.pozycja === z.pozycja && dostepny(x) && !k.taktyka.sklad.includes(x.id)).map(silaZawodnika));
    musi(s, { typ: 'odpowiedzNaProsbe', odpowiedz: zmiennik > silaZawodnika(z) - 3 ? 'zgoda' : 'uklad' });
  }
  musi(s, { typ: 'automatycznySklad' });
  // Sztab, prywatne pieniądze i sposób na trenera rywala.
  for (const rola of ['masazysta', 'asystent'] as const) if (!s.sztab.some((x) => x.rola === rola) && k.saldo > rezerwa * 2 + pensjaRoli(rola, k.poziom)) wykonaj(s, { typ: 'zatrudnij', rola });
  for (const zakup of ZAKUPY) if (zakup !== 'willa' && !s.portfel.zakupy.includes(zakup)) { if (wykonaj(s, { typ: 'kup', zakup }).blad) break; }
  if (s.portfel.prosbaRok !== s.sezon.rok && s.zaufanie > 60) wykonaj(s, { typ: 'poprosOPodwyzke' });
  if (s.umowa?.typ === 'siostrzeniec') {
    const { sklad, lawka } = k.taktyka;
    const id = s.umowa.zawodnik!;
    const z = s.zawodnicy[id];
    if (z && z.klubId === k.id && dostepny(z) && !sklad.includes(id)) musi(s, { typ: 'ustawTaktyke', taktyka: { sklad: sklad.map((x, i) => (i === 10 ? id : x)), lawka: lawka.filter((x) => x !== id) } });
  }
  if (UZYWA.zadan) musi(s, { typ: 'ustawTaktyke', taktyka: { zadania: proponowaneZadania(k.taktyka, s.zawodnicy) } });
  if (UZYWA.warsztatu) warsztat(s, rezerwa);
  if (UZYWA.nowosci) {
    // Obóz na kieszeń klubu: najlepsze miejsce, które nie rusza zapasu na sezon.
    const miejsce = [...MIEJSCA_OBOZU].reverse().find((x) => !powodBezObozu(s, x) && kosztObozu(s, x) <= Math.max(0, k.saldo - rezerwa * 2));
    if (miejsce) musi(s, { typ: 'jedzNaOboz', plan: { miejsce, nacisk: morale < 55 ? 'ognisko' : 'pilka', sparing: 'rowny' } });
  }
  if (UZYWA.partii) {
    for (const g of GADZETY_ID) {
      if (!powodBezNaprawy(s, g) && k.saldo > rezerwa * 2 + kosztNaprawy(s, g)) musi(s, { typ: 'naprawGadzet', gadzet: g });
      else if (!powodBezZakupu(s, g) && k.saldo > rezerwa * 3 + kosztGadzetu(s, g)) musi(s, { typ: 'kupGadzet', gadzet: g });
    }
    if (!powodBezHali(s)) {
      musi(s, { typ: 'zapiszNaHale' });
      for (let x = naszMeczHali(s); x; x = naszMeczHali(s)) {
        const t = naszaHala(s)!;
        const on = x.a === k.id ? x.b : x.a;
        const styl = znamyStyl(t, on) ? STYLE_HALI.find((y) => przewagaStylu(y, t.style[on]!) > 0)! : 'klepka';
        musi(s, { typ: 'meczHali', piatka: najlepszaPiatka(naParkiet(s)), styl });
      }
      musi(s, { typ: 'automatycznySklad' });
    }
  }
  const m = meczGracza(s);
  if (UZYWA.zarzadu) klubowe(s, r, rezerwa);
  if (!m) return;
  if (UZYWA.zycia) {
    musi(s, { typ: 'wybierzTransport', transport: k.saldo > rezerwa * 2 ? 'autokar' : 'busy' });
    // Słucha, dopóki dziennik nie pokaże, że asystent częściej się myli.
    if (s.asystent.razem < 6 || s.asystent.trafne * 2 > s.asystent.razem) while (radyAsystenta(s).length) musi(s, { typ: 'posluchajAsystenta', nr: 0 });
  }
  const rywal = m.dom === k.id ? m.gosc : m.dom;
  if (!znamyTrenera(s, rywal) && k.saldo > rezerwa + kosztPodgladu(s)) musi(s, { typ: 'podejrzyjRywala', klub: rywal });
  const typ = znamyTrenera(s, rywal) ? trenerRywala(s, rywal).typ : 'rzemieslnik';
  const gra = { pressing: 0 as Suwak, tempo: (typ === 'murarz' ? -1 : typ === 'ostry' ? 1 : 0) as Suwak, nastawienie: (typ === 'hazardzista' ? -1 : 0) as Suwak };
  if (typ === 'kameleon' && kluczTaktyki(gra) === s.ostatniaTaktyka) gra.tempo = 1;
  if (UZYWA.warsztatu) {
    // Gdy rywale znają już ustawienie, gramy innym, prawie równie dobrym.
    const pamiec = s.pamiecRywali.map((x) => x.ustawienie);
    if (typ === 'rzemieslnik' && znane(pamiec, kluczUstawienia({ ...k.taktyka, ...gra }))) gra.tempo = znane(pamiec, kluczUstawienia({ ...k.taktyka, ...gra, tempo: -1 })) ? 1 : -1;
    musi(s, { typ: 'ustawOdprawe', plan: tropy(s, rywal)[0] ?? null });
  }
  if (UZYWA.nowosci) {
    const w = warunkiMeczu(s, m);
    if (gra.tempo === 0) gra.tempo = w.murawa === 'bloto' ? 1 : w.murawa === 'snieg' ? -1 : 0;
    musi(s, { typ: 'ustawTaktyke', taktyka: { ostrosc: radaOstrosci(w.sedzia, m.dom === k.id) } });
  }
  musi(s, { typ: 'ustawTaktyke', taktyka: gra });
};

/** Umowa ze sponsorem, wyprawy skauta i nauka indywidualna. */
function warsztat(s: StanGry, rezerwa: number): void {
  const k = mojKlub(s);
  if (s.ofertySponsorow.length) musi(s, { typ: 'podpiszSponsora', oferta: silaKlubu(s, k) > LIGI[k.poziom].sila ? 1 : 0 });
  if (!s.wyprawa && s.sezon.tydzien % 4 === 0 && k.saldo > rezerwa * 2.5 + kosztWyprawy(s, 'miasto')) wykonaj(s, { typ: 'wyslijSkauta', region: 'miasto' });
  const uczen = uczacySie(s).length ? undefined : mojaKadra(s).filter((z) => z.wiek <= 24 && z.kondycja > 85 && !powodBezNauki(s, z)).sort((a, b) => silaZawodnika(b) - silaZawodnika(a))[0];
  const zadanie = uczen && moznaNauczyc(uczen).zadania[0];
  if (uczen && zadanie) musi(s, { typ: 'zacznijNauke', zawodnik: uczen.id, cel: { zadanie } });
}

/** Rezerwy, wybory prezesa, organizacja meczu i analiza porażki. Diagnozę trafia tak jak uważny człowiek: nie zawsze. */
function klubowe(s: StanGry, r: Rng, rezerwa: number): void {
  const k = mojKlub(s);
  if (s.wybory && s.wybory.poparcie === null && s.zaufanie < 60) musi(s, { typ: 'poprzyjKandydata', kandydat: 0 });
  const graja = k.saldo > rezerwa;
  if (s.rezerwy.aktywne !== graja) wykonaj(s, { typ: 'ustawRezerwy', aktywne: graja, kto: 'mlodzi' });
  if (s.rezerwy.objawienie) musi(s, { typ: 'objawienieDoKadry', biore: s.rezerwy.objawienie.potencjal > LIGI[k.poziom].sila && k.kadra.length < 22 });
  const przegrana = przegrany(s);
  if (przegrana && !s.analiza) musi(s, { typ: 'postawDiagnoze', diagnoza: diagnozy(przegrana, przegrana.dom === k.id ? 0 : 1)[szansa(r, 0.55) ? 0 : szansa(r, 0.6) ? 1 : 3]!.co });
  const m = meczGracza(s);
  if (m?.dom === k.id && !m.europa) musi(s, { typ: 'ustawOrganizacje', zmiana: { catering: 1, ochrona: jestDerby(s, m) ? 2 : 1, atrakcja: k.saldo > rezerwa * 2 ? (s.organizacja.ostatnia === 'gosc' ? 'loteria' : 'gosc') : 'brak' } });
}

const loseWarunki = (r: Rng): WarunkiPracy => ({ pensja: losInt(r, 0, 3), budzet: losInt(r, 0, 3), cel: wybierz(r, [-1, 0, 1] as const) });
/** Gracz losowy: każda decyzja z kostki, byle dozwolona. */
export const losowy: Gracz = (s, r) => {
  if (s.ofertaPracy && szansa(r, 0.4)) wykonaj(s, { typ: 'negocjujPrace', nr: null, warunki: loseWarunki(r) });
  if (mojKlub(s).zagranica && szansa(r, 0.1)) wykonaj(s, { typ: 'ustawLekcje', tak: szansa(r, 0.7) });
  if (s.ofertaPracy && szansa(r, 0.6)) musi(s, { typ: szansa(r, 0.5) ? 'przyjmijPrace' : 'odrzucPrace' });
  const k = mojKlub(s);
  if (s.zdarzenie && wykonaj(s, { typ: 'rozstrzygnijZdarzenie', wybor: losInt(r, 0, definicja(s.zdarzenie.id).wybory.length - 1) }).blad) musi(s, { typ: 'rozstrzygnijZdarzenie', wybor: definicja(s.zdarzenie.id).wybory.findIndex((w) => !powodBezWyboru(s, w.skutki)) });
  for (const o of [...s.oferty]) {
    if (wykonaj(s, { typ: 'odpowiedzNaOferte', oferta: o.id, zgoda: szansa(r, 0.5), procent: wybierz(r, [0, 10, 20] as const) }).blad) musi(s, { typ: 'odpowiedzNaOferte', oferta: o.id, zgoda: false });
  }
  if (szansa(r, 0.1)) { const [a, b] = zakresCeny(k.poziom); musi(s, { typ: 'ustawCeneBiletu', cena: losInt(r, a, b) }); }
  if (szansa(r, 0.1)) wykonaj(s, { typ: 'rozbudujStadion' });
  if (szansa(r, 0.2)) wykonaj(s, { typ: 'wezPozyczke' });
  if (s.lista.length && szansa(r, 0.3)) {
    const z = s.zawodnicy[wybierz(r, s.lista)]!;
    wykonaj(s, { typ: 'zlozOferte', oferta: { zawodnik: z.id, kwota: Math.round(cenaKlubu(s, z) * (0.5 + los(r))), zaplata: Math.round(oczekiwania(s, z, false) * (0.5 + los(r))), sezony: losInt(r, 1, 3) as 1 | 2 | 3, obietnica: szansa(r, 0.5) } });
  }
  if (s.lista.length && szansa(r, 0.15)) wykonaj(s, { typ: 'wypozycz', zawodnik: s.lista.find((id) => !powodBezWypozyczenia(s, s.zawodnicy[id]!)) ?? wybierz(r, s.lista) });
  if (szansa(r, 0.1)) wykonaj(s, { typ: 'oddajNaOgranie', zawodnik: s.akademia.length && szansa(r, 0.5) ? wybierz(r, s.akademia).id : wybierz(r, k.kadra) });
  if (szansa(r, 0.05)) wykonaj(s, { typ: 'zwolnijZawodnika', zawodnik: wybierz(r, k.kadra) });
  if (szansa(r, 0.05)) wykonaj(s, { typ: 'wystawNaSprzedaz', zawodnik: wybierz(r, k.kadra), naSprzedaz: true });
  if (szansa(r, 0.1)) wykonaj(s, { typ: 'przedluzKontrakt', zawodnik: wybierz(r, k.kadra), sezony: losInt(r, 1, 3) as 1 | 2 | 3 });
  if (szansa(r, 0.3)) wykonaj(s, { typ: 'nauczTrenera', umiejetnosc: wybierz(r, UMIEJETNOSCI) });
  if (szansa(r, 0.2)) wykonaj(s, { typ: 'porozmawiaj', zawodnik: wybierz(r, k.kadra) });
  if (s.relacje.length && szansa(r, 0.3)) { const x = wybierz(r, s.relacje); wykonaj(s, { typ: 'pogodz', a: x.a, b: x.b }); }
  if (s.akademia.length && szansa(r, 0.2)) {
    const junior = wybierz(r, s.akademia).id;
    wykonaj(s, szansa(r, 0.5) ? { typ: 'opiekaNadJuniorem', junior, wlacz: szansa(r, 0.7) } : { typ: szansa(r, 0.6) ? 'juniorDoKadry' : 'sprzedajJuniora', junior });
  }
  musi(s, { typ: 'ustawTrening', trening: wybierz(r, ['kondycja', 'technika', 'atak', 'obrona', 'taktyka', 'stale', 'luz'] as const) });
  if (s.gazeta && szansa(r, 0.7)) musi(s, { typ: 'odpowiedzPrasie', wybor: losInt(r, 0, 2) });
  if (szansa(r, 0.1)) wykonaj(s, { typ: 'zatrudnij', rola: wybierz(r, ROLE) });
  if (szansa(r, 0.05)) wykonaj(s, { typ: 'zwolnijZeSztabu', rola: wybierz(r, ROLE) });
  if (szansa(r, 0.1)) wykonaj(s, { typ: 'kup', zakup: wybierz(r, ZAKUPY) });
  if (szansa(r, 0.1)) wykonaj(s, { typ: 'grill' });
  if (szansa(r, 0.05)) wykonaj(s, { typ: 'poprosOPodwyzke' });
  if (szansa(r, 0.05)) wykonaj(s, { typ: 'wplacDoKlubu', kwota: Math.ceil(s.portfel.gotowka * los(r)) });
  if (szansa(r, 0.1)) wykonaj(s, { typ: 'podejrzyjRywala', klub: losInt(r, 1, 80) });
  if (szansa(r, 0.4)) musi(s, { typ: 'ustawOdprawe', plan: wybierz(r, [...TYPY_ODPRAW, null]) });
  if (szansa(r, 0.05)) wykonaj(s, { typ: 'mianujKapitana', zawodnik: wybierz(r, k.kadra) });
  if (szansa(r, 0.1)) wykonaj(s, { typ: 'wyslijSkauta', region: wybierz(r, REGIONY) });
  if (s.ofertySponsorow.length && szansa(r, 0.5)) musi(s, { typ: 'podpiszSponsora', oferta: losInt(r, 0, 2) });
  if (szansa(r, 0.1)) wykonaj(s, { typ: 'zacznijNauke', zawodnik: wybierz(r, k.kadra), cel: szansa(r, 0.5) ? { pozycja: wybierz(r, ['OB', 'PO', 'NA'] as const) } : { zadanie: wybierz(r, TYPY_ZADAN) } });
  if (szansa(r, 0.03)) wykonaj(s, { typ: 'przerwijNauke', zawodnik: wybierz(r, k.kadra) });
  if (szansa(r, 0.2)) wykonaj(s, { typ: szansa(r, 0.7) ? 'kupGadzet' : 'naprawGadzet', gadzet: wybierz(r, GADZETY_ID) });
  if (s.wybory && szansa(r, 0.4)) musi(s, { typ: 'poprzyjKandydata', kandydat: wybierz(r, [0, 1, 2, null]) });
  if (s.lista.length && szansa(r, 0.3)) wykonaj(s, { typ: 'ruchPrzyStole', zawodnik: wybierz(r, s.lista), ruch: wybierz(r, [...RUCHY, 'wstan']) });
  if (szansa(r, 0.1)) wykonaj(s, { typ: 'ustawRezerwy', aktywne: szansa(r, 0.7), kto: wybierz(r, KTO_W_REZERWACH) });
  if (s.rezerwy.objawienie && szansa(r, 0.3)) wykonaj(s, { typ: 'objawienieDoKadry', biore: szansa(r, 0.6) });
  if (szansa(r, 0.3)) musi(s, { typ: 'ustawOrganizacje', zmiana: { catering: losInt(r, 0, 2) as 0 | 1 | 2, ochrona: losInt(r, 0, 2) as 0 | 1 | 2, atrakcja: wybierz(r, ATRAKCJE) } });
  while (biezacePytanie(s) && szansa(r, 0.7)) musi(s, { typ: 'odpowiedzNaKonferencji', wybor: losInt(r, 0, 2) });
  if (zegnajacy(s) && szansa(r, 0.6)) {
    const a = wybierz(r, ['namowWeterana', 'pozegnajSkromnie', 'zagrajPozegnanie'] as const);
    if (!wykonaj(s, a === 'zagrajPozegnanie' ? { typ: a, gosc: wybierz(r, GOSCIE), prezent: wybierz(r, PREZENTY) } : { typ: a }).blad && a === 'zagrajPozegnanie') musi(s, { typ: 'zamknijEkran' });
  }
  if (s.prosba && szansa(r, 0.7)) musi(s, { typ: 'odpowiedzNaProsbe', odpowiedz: wybierz(r, ['zgoda', 'uklad', 'odmowa'] as const) });
  if (szansa(r, 0.3)) wykonaj(s, { typ: 'wybierzTransport', transport: wybierz(r, TRANSPORTY) });
  if (szansa(r, 0.5)) wykonaj(s, { typ: 'postawDiagnoze', diagnoza: wybierz(r, DIAGNOZY) });
  if (!powodBezHali(s) && szansa(r, 0.7)) {
    musi(s, { typ: 'zapiszNaHale' });
    while (naszMeczHali(s) && naParkiet(s).length >= 5 && szansa(r, 0.8)) musi(s, { typ: 'meczHali', piatka: potasuj(r, naParkiet(s)).slice(0, 5).map((z) => z.id), styl: wybierz(r, STYLE_HALI) });
  }
  const zdrowi = potasuj(r, mojaKadra(s).filter(dostepny).map((z) => z.id));
  const suwak = () => losInt(r, -1, 1) as Suwak;
  const sklad = Array.from({ length: 11 }, (_, i) => zdrowi[i] ?? 0);
  musi(s, { typ: 'ustawTaktyke', taktyka: { formacja: wybierz(r, FORMACJE), pressing: suwak(), tempo: suwak(), nastawienie: suwak(), sklad, lawka: zdrowi.slice(11, 18), karny: 0, rozny: wybierz(r, sklad), wolny: 0, wariantRoznego: wybierz(r, WARIANTY_ROZNEGO), wariantWolnego: wybierz(r, WARIANTY_WOLNEGO), autoZmiany: szansa(r, 0.5) } });
  const los11 = potasuj(r, sklad.filter((id) => id > 0));
  musi(s, { typ: 'ustawTaktyke', taktyka: { zadania: Object.fromEntries(TYPY_ZADAN.slice(0, los11.length).filter(() => szansa(r, 0.4)).map((t, i) => [t, los11[i]!])) } });
  musi(s, { typ: 'ustawTaktyke', taktyka: { ostrosc: suwak(), linia: suwak() } });
  if (szansa(r, 0.3)) wykonaj(s, { typ: 'jedzNaOboz', plan: { miejsce: wybierz(r, MIEJSCA_OBOZU), nacisk: wybierz(r, NACISKI_OBOZU), sparing: wybierz(r, SPARINGI) } });
};

/** Obsługuje ekrany przełomowe. Po zwolnieniu rozsądny bierze najsilniejszy klub, losowy dowolny. */
export function zamknijEkrany(s: StanGry, r: Rng, losowo = false): void {
  while (s.ekrany.length && !s.koniecGry) {
    const e = s.ekrany[0]!;
    if (e.typ === 'zwolnienie') {
      const id = losowo ? wybierz(r, e.propozycje) : e.propozycje.reduce((a, b) => (silaKlubu(s, klub(s, b)) > silaKlubu(s, klub(s, a)) ? b : a));
      musi(s, { typ: 'wybierzKlub', klub: id });
    } else if (e.typ === 'propozycje' && (losowo ? szansa(r, 0.5) : PRZYJMUJE.praca && e.oferty.some((o) => o.poziom < mojKlub(s).poziom))) {
      const nr = losowo ? losInt(r, 0, e.oferty.length - 1) : e.oferty.reduce((a, o, i) => (o.poziom < e.oferty[a]!.poziom ? i : a), 0);
      if (losowo) for (let i = 0; i < 2; i++) wykonaj(s, { typ: 'negocjujPrace', nr, warunki: loseWarunki(r) });
      if (wykonaj(s, { typ: 'przyjmijPropozycje', nr }).blad) musi(s, { typ: 'zamknijEkran' });
    } else musi(s, { typ: 'zamknijEkran' });
  }
}

export const testowaGra = (seed: string, trudnosc?: Trudnosc, scenariusz?: Scenariusz): StanGry =>
  nowaGra(seed, { nazwa: 'Kiełbaska', miejscowosc: 'Testowo', barwy: { koszulka: '#c62828', dodatek: '#ffffff', spodenki: '#1b1b1b', wzor: 'pasy' } }, trudnosc, scenariusz);

/** Okrzyki o losowych porach i losowy ton w przerwie. Silnik bierze rozmowę tylko z fazy, która zaczyna drugą połowę. */
function losoweDecyzje(r: Rng): DecyzjaMeczu[] {
  const rozmowa = wybierz(r, TONY);
  return Array.from({ length: 200 }, (_, faza) => ({ faza, rozmowa, moment: losInt(r, 0, 2), ...(szansa(r, 0.03) && { okrzyk: wybierz(r, OKRZYKI) }), ...(szansa(r, 0.03) && { lawka: wybierz(r, ROZMOWY_LAWKI) }) }));
}

export interface OpcjeKariery {
  seed: string;
  gracz: Gracz;
  losowo?: boolean;
  trudnosc?: Trudnosc;
  scenariusz?: Scenariusz;
  sezony: number;
  poTygodniu?: (s: StanGry) => void;
  poSezonie?: (s: StanGry) => boolean | void;
}

/** Rozgrywa karierę akcjami gracza. `poSezonie` może ją zakończyć, zwracając true. */
export function kariera({ seed, gracz, losowo = false, trudnosc, scenariusz, sezony, poTygodniu, poSezonie }: OpcjeKariery): StanGry {
  const s = testowaGra(seed, trudnosc, scenariusz);
  const r = nowyRng(skrot(seed, 'automat'));
  for (let i = 0; i < sezony && !s.koniecGry; i++) {
    const rok = s.sezon.rok;
    while (s.sezon.rok === rok && !s.koniecGry) {
      gracz(s, r);
      musi(s, { typ: 'rozegrajKolejke', ...(losowo && { decyzje: losoweDecyzje(r) }) });
      poTygodniu?.(s);
      zamknijEkrany(s, r, losowo);
    }
    if (poSezonie?.(s)) break;
  }
  return s;
}

export const doszedlDo = (s: StanGry): Poziom => Math.min(mojKlub(s).poziom, ...s.kariera.map((x) => x.poziom)) as Poziom;

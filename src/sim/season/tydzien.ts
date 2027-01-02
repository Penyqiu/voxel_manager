import { dawniPoMeczu, zapowiedzDawnych } from '../club/dawni.ts';
import { tydzienPozegnania } from '../club/pozegnanie.ts';
import { FINANSE, TRANSFERY } from '../../config/klub.ts';
import { LIGI, POZIOM_KONTRAKTOW, TYGODNI } from '../../config/ligi.ts';
import { MECZ, MIEJSCA, OKRZYK } from '../../config/mecz.ts';
import { CHARAKTER, STAN } from '../../config/zawodnicy.ts';
import { tydzienAkademii } from '../club/juniorzy.ts';
import { tydzienRelacji } from '../club/relacje.ts';
import { TRUDNOSC } from '../../config/otoczenie.ts';
import { odwetPoMeczu, podbieranie, silaOdwetu } from '../club/odwet.ts';
import { telefonPrezesa } from '../club/praca.ts';
import { powolania } from '../club/reprezentacja.ts';
import { zwrocWypozyczonych } from '../club/wypozyczenia.ts';
import { FINAL, meczEuropy, poMeczuEuropy, wGrupie, widzowieEuropy } from './europa.ts';
import { doping, maWSztabie, tydzienOtoczenia, umowaPoMeczu, zmienNastroj, zmienZaufanie } from '../club/otoczenie.ts';
import { dopiszWystep, sprawdzOsiagniecia, wpiszMecz } from '../club/kronika.ts';
import { zadajPytanie } from '../events/gazeta.ts';
import { echoKonferencji, silaZaczepki, zwolajKonferencje } from '../events/konferencja.ts';
import { kluczTaktyki, pilnosc, rozpoznaj, STYL_TRENERA, trenerRywala } from './trenerzy.ts';
import { czyTrafiona, rozpracowany, zadaniaRywala, zapamietajMecz } from './odprawa.ts';
import { silaKapitana, tydzienKapitana } from '../club/kapitan.ts';
import { tydzienNauki } from '../club/nauka.ts';
import { tydzienWyprawy } from '../club/wyprawy.ts';
import { tydzienSponsora } from '../club/sponsorzy.ts';
import { ile, ogranicz } from '../liczby.ts';
import { taktykaAI } from '../ai/sklad.ts';
import { nowyRng, skrot } from '../rng/rng.ts';
import { minuta, minutyZawodnika, nowyMecz, rozegrajMecz, wynikMeczu, type StronaMeczu } from '../match/silnik.ts';
import { przyczynyWyniku } from '../match/raport.ts';
import { dostepny, nazwaZawodnika } from '../model/zawodnik.ts';
import type { DecyzjaMeczu, Klub, Mecz, StanGry, StanMeczu } from '../model/typy.ts';
import { progBankructwa, przewagaGospodarza, rozliczTydzien, skalujKwote, widzowieMeczu } from '../club/finanse.ts';
import { tydzienBudowy } from '../club/stadion.ts';
import { tydzienTreningu, treningAI } from '../club/trening.ts';
import { noweOferty, odswiezListe, silaKlubu, transferyAI } from '../club/transfery.ts';
import { losujZdarzenie } from '../events/zdarzenia.ts';
import { KLUBOW_W_POLSCE, kadra, klub, kolejkaTygodnia, ksieguj, mojaKadra, mojKlub, oknoTransferowe, usunZKadry, wiadomosc, zmienMorale } from '../stan.ts';
import { poDerbach, wyznaczRywala, zadra } from './derby.ts';
import { tydzienJezyka, zrozumienie } from '../club/jezyk.ts';
import { rundaDoRozegrania, widzowiePucharu, zamknijRunde } from './puchar.ts';
import { meczeKolejki, meczKlubu } from './terminarz.ts';
import { miejsceKlubu, tabelaLigi } from './tabela.ts';
import { skrotTygodnia, zrobMigawke } from './skrot.ts';
import { uzupelnijDoMinimum, zakonczSezon } from './koniec.ts';
import { nemezisPoMeczu, pilnujNemezisa, podkupywanie } from './nemezis.ts';
import { warunkiMeczu } from './warunki.ts';
import { silaObozu, tydzienObozu } from '../club/oboz.ts';
import { silaGadzetow, tydzienGadzetow } from '../club/gadzety.ts';
import { tydzienWsi } from '../club/wies.ts';
import { silaAnalizy } from '../club/analiza.ts';
import { tydzienTurnieju } from './turniej.ts';
import { tydzienOdslon } from './odslony.ts';
import { zasadyMeczu } from './zasady.ts';
import { silaOrkiestry, tydzienOrganizacji } from '../club/organizacja.ts';
import { tydzienPrezesa } from '../club/prezes.ts';
import { losujProsbe, tydzienProsby } from '../club/prosby.ts';
import { naMecz, poPodrozy } from '../club/podroz.ts';
import { rozliczRady } from '../club/asystent.ts';
import { meczRezerw } from '../club/rezerwy.ts';
import { LAWKA } from '../../config/zarzad.ts';
import { tydzienHali } from './hala.ts';
import { NEMEZIS } from '../../config/sezon.ts';

/** Błędy, które blokują wyjście na boisko. Pusta lista oznacza poprawny skład. */
export function bledySkladu(s: StanGry): string[] {
  const k = mojKlub(s);
  const { sklad, lawka, formacja } = k.taktyka;
  const bledy: string[] = [];
  const wszyscy = [...sklad.filter((id) => id > 0), ...lawka];
  const powtorzeni = new Set(wszyscy.filter((id, i) => wszyscy.indexOf(id) !== i));
  for (const id of powtorzeni) bledy.push(`${s.zawodnicy[id] ? nazwaZawodnika(s.zawodnicy[id]) : 'Zawodnik'} jest wystawiony dwa razy.`);
  for (const id of new Set(wszyscy)) {
    const z = s.zawodnicy[id];
    if (!z || z.klubId !== k.id) bledy.push('W składzie jest zawodnik spoza klubu.');
    else if (z.kontuzja > 0) bledy.push(`${nazwaZawodnika(z)} jest kontuzjowany.`);
    else if (z.zawieszenie > 0) bledy.push(`${nazwaZawodnika(z)} pauzuje za kartki.`);
    else if (z.nieobecny > 0) bledy.push(`${nazwaZawodnika(z)} jest nieobecny.`);
  }
  const zdolni = mojaKadra(s).filter(dostepny).length;
  const wystawieni = sklad.filter((id) => id > 0).length;
  if (sklad.length !== 11) bledy.push('Skład musi mieć 11 miejsc.');
  else if (wystawieni < Math.min(11, zdolni)) {
    const brak = sklad.findIndex((id) => !id);
    bledy.push(`Brakuje zawodników w składzie: ${11 - wystawieni}. Pierwsze puste miejsce: ${{ BR: 'bramkarz', OB: 'obrońca', PO: 'pomocnik', NA: 'napastnik' }[MIEJSCA[formacja][brak]!]}.`);
  }
  if (lawka.length > MECZ.lawka) bledy.push(`Na ławce może być najwyżej ${MECZ.lawka} zawodników.`);
  return bledy;
}

/** Najbliższy mecz gracza. Puchar zagraniczny gra się w środku tygodnia, więc przed ligą. */
export function meczGracza(s: StanGry): Mecz | undefined {
  const e = meczEuropy(s);
  if (e) return e;
  const k = kolejkaTygodnia(s.sezon.tydzien);
  if (k) return meczKlubu(s.sezon.mecze, k, s.klubGracza);
  return rundaDoRozegrania(s).find((m) => m.dom === s.klubGracza || m.gosc === s.klubGracza);
}

/** Przewaga własnego boiska z uwzględnieniem wynajmu i zdarzeń. */
export const bonusDomu = (s: StanGry, k: Klub): number =>
  k.id !== s.klubGracza ? przewagaGospodarza(k) : (s.efekty.bezDomu ? 0 : przewagaGospodarza(k)) + doping(s);

function strona(s: StanGry, k: Klub, dom: boolean, m: Mecz): StronaMeczu {
  const gracz = k.id === s.klubGracza;
  const cel = rozpracowany(s)?.id;
  const zawodnicy = Object.fromEntries(kadra(s, k).map((z) => [z.id, gracz ? naMecz(s, z, m) : z]));
  const rywal = m.dom === k.id ? m.gosc : m.dom;
  const przeciwNam = s.klubGracza > 0 && rywal === s.klubGracza;
  // Finał za granicą jest na neutralnym boisku, a skutki zdarzeń dotyczą meczu na koniec tygodnia.
  const uSiebie = dom && !(m.europa && m.kolejka === FINAL);
  const bonus = (uSiebie ? bonusDomu(s, k) + (gracz && !m.europa ? silaOrkiestry(s) : 0) : 0) + k.zgranie + zadra(s, k.id, m) + (przeciwNam ? silaZaczepki(s, k.id, m) : 0) + (gracz && !m.europa ? s.efekty.sila : 0) + (gracz ? silaKapitana(s, k.taktyka.sklad) + silaObozu(s) + silaGadzetow(s) + silaAnalizy(s) : 0) + (s.nemezis?.klub === k.id ? NEMEZIS.sila : 0) + (przeciwNam ? TRUDNOSC[s.trudnosc].rywal + silaOdwetu(s, k.id) : 0);
  return {
    klub: k, zawodnicy, gracz, bonus,
    ...(przeciwNam && { trener: trenerRywala(s, k.id).typ, ...(cel && { cel }) }),
    ...(gracz && {
      relacje: s.relacje, tony: s.tony, umiejetnosci: s.trener.umiejetnosci, ...(k.zagranica && { zrozumienie: zrozumienie(s) }), stale: s.stale / 100, trenerBramkarzy: maWSztabie(s, 'bramkarze'), momenty: true,
      przeciw: { trener: trenerRywala(s, rywal).typ, ostatnia: s.ostatniaTaktyka, pamiec: s.pamiecRywali.map((x) => x.ustawienie), pilnosc: pilnosc(k.poziom) },
      ...(s.odprawa && { odprawa: { typ: s.odprawa, trafiona: czyTrafiona(s, rywal, s.odprawa) } }),
    }),
  };
}

/** Czy remis kończy się rzutami karnymi. */
const zKarnymi = (m: Mecz): boolean => !!m.puchar && !(m.europa && wGrupie(m.kolejka));

/** Ustawia taktykę klubu AI na najbliższy mecz. Nie zna obecnych ustawień gracza, tylko pamięta jego poprzednie mecze. */
function przygotujAI(s: StanGry, k: Klub, rywal: Klub, sily: Map<number, number>): void {
  if (k.id === s.klubGracza) return;
  const typ = rywal.id === s.klubGracza ? trenerRywala(s, k.id).typ : undefined;
  k.taktyka = taktykaAI(k, kadra(s, k), sily.get(k.id)! - sily.get(rywal.id)!, typ && STYL_TRENERA[typ]);
  if (typ) k.taktyka.zadania = zadaniaRywala(s, k, typ);
}

/**
 * Stan początkowy meczu gracza. Interfejs i worker tworzą go tak samo, więc mecz obejrzany
 * i mecz zapisany w lidze są identyczne dla tych samych decyzji.
 */
export function przygotujMeczGracza(s: StanGry): { stan: StanMeczu; strona: 0 | 1; mecz: Mecz } | null {
  const m = meczGracza(s);
  if (!m) return null;
  const dom = klub(s, m.dom);
  const gosc = klub(s, m.gosc);
  const sily = new Map([dom, gosc].map((k) => [k.id, silaKlubu(s, k)]));
  // Kopia, bo wybór taktyki rywala nie może zmienić stanu gry z poziomu widoku.
  const kopia = (k: Klub): Klub => ({ ...k });
  const [d, g] = [kopia(dom), kopia(gosc)];
  przygotujAI(s, d, g, sily);
  przygotujAI(s, g, d, sily);
  return {
    stan: nowyMecz(skrot(s.seed, 'mecz', s.sezon.rok, m.id), m.poziom, strona(s, d, true, m), strona(s, g, false, m), zKarnymi(m), warunkiMeczu(s, m), zasadyMeczu(s.sezon.rok, m.poziom)),
    strona: m.dom === s.klubGracza ? 0 : 1,
    mecz: m,
  };
}

function poMeczu(s: StanGry, m: Mecz, st: StanMeczu, minuty: Map<number, number>): void {
  m.wynik = wynikMeczu(st);
  if (st.walkower >= 0) m.walkower = true;
  if (st.seria) m.karne = [...st.seria.gole];
  m.strzaly = [st.druzyny[0].staty.strzaly, st.druzyny[1].staty.strzaly];
  if (st.walkower < 0) {
    m.gole = st.zdarzenia.filter((z) => z.typ === 'gol').map((z) => ({ minuta: minuta(z.sekunda), zawodnik: z.zawodnik!, druzyna: z.druzyna }));
  }
  for (const nr of [0, 1] as const) {
    const d = st.druzyny[nr];
    const k = klub(s, d.klubId);
    const moj = k.id === s.klubGracza;
    const w = m.karne ?? m.wynik;
    const bilans = Math.sign(w[nr] - w[nr === 0 ? 1 : 0]);
    const zGry = new Set<number>();
    for (const zm of d.zawodnicy) {
      const z = s.zawodnicy[zm.id]!;
      if (zm.wszedl < 0) continue;
      zGry.add(z.id);
      const min = Math.max(1, minutyZawodnika(st, zm));
      minuty.set(z.id, min);
      z.kondycja = zm.kondycja;
      // Puchar nie wchodzi do statystyk ligowych ani do licznika żółtych kartek.
      if (!m.puchar) {
        z.stat.mecze++;
        z.stat.minuty += min;
        z.stat.sumaOcen += zm.ocena;
        if (st.walkower < 0) {
          z.stat.gole += zm.gole;
          z.stat.asysty += zm.asysty;
        }
        z.stat.zolte += zm.zolte;
        if (moj) dopiszWystep(s, z, st.walkower < 0 ? zm.gole : 0);
        if (moj && z.wychowanek && z.meczeKariera + z.stat.mecze === 1) {
          k.reputacja = ogranicz(k.reputacja + 1, 0, 100);
          wiadomosc(s, `Debiut wychowanka: ${nazwaZawodnika(z)}. Połowa wsi mówi, że go uczyła.`, 'dobra');
        }
      }
      z.oceny = [...z.oceny, Math.round(zm.ocena * 10) / 10].slice(-5);
      if (zm.czerwona) {
        if (!m.puchar) z.stat.czerwone++;
        z.zawieszenie = 1;
        m.kartki.push({ zawodnik: z.id, czerwona: true });
        if (moj) wiadomosc(s, `${nazwaZawodnika(z)} pauzuje w następnym meczu za czerwoną kartkę.`, 'zla');
      } else if (zm.zolte) {
        m.kartki.push({ zawodnik: z.id, czerwona: false });
        if (!m.puchar && ++z.zolte >= MECZ.pauzaPoZoltych) {
          z.zolte = 0;
          z.zawieszenie = 1;
          if (moj) wiadomosc(s, `${nazwaZawodnika(z)} pauzuje w następnym meczu za ${MECZ.pauzaPoZoltych} żółte kartki.`, 'zla');
        }
      }
      if (zm.kontuzja) {
        // +1, bo licznik spada jeszcze w tym samym tygodniu.
        z.kontuzja = zm.kontuzja + 1;
        m.kontuzje.push({ zawodnik: z.id, tygodnie: zm.kontuzja });
        if (moj) wiadomosc(s, `${nazwaZawodnika(z)} jest kontuzjowany. Przerwa: ${zm.kontuzja} tyg.`, 'zla');
      }
    }
    const zespol = kadra(s, k);
    const srednia = zespol.reduce((a, z) => a + z.potencjal, 0) / zespol.length;
    for (const z of zespol) {
      zmienMorale(z, (bilans > 0 ? STAN.wygrana : bilans < 0 ? STAN.porazka : STAN.remis) * (z.charakter === 'wrazliwy' ? CHARAKTER.wrazliwy : 1));
      const gral = zGry.has(z.id);
      if (gral) zmienMorale(z, STAN.graWSkladzie);
      else if (z.kontuzja === 0 && z.potencjal >= srednia) zmienMorale(z, STAN.lawka * (z.charakter === 'ambitny' ? CHARAKTER.ambitny : 1));
      if (z.obietnica) sprawdzObietnice(s, z.id, d.zawodnicy.some((x) => x.id === z.id && x.wszedl === 0));
    }
    if (moj) {
      if (d.rozmowa) s.tony = [...s.tony, d.rozmowa.ton].slice(-2);
      const naCzas = d.uzyteOkrzyki.filter((o) => o === 'czas').length;
      if (naCzas) {
        k.reputacja = ogranicz(k.reputacja + naCzas * OKRZYK.reputacja, 0, 100);
        wiadomosc(s, 'Kibice wygwizdali grę na czas. Reputacja klubu spadła.', 'zla');
      }
      if (!m.puchar) {
        const odPoczatku = new Set(d.zawodnicy.filter((x) => x.wszedl === 0).map((x) => x.id));
        // Umowa o derby musi zobaczyć mecz, zanim pamięć derbów się zmieni.
        umowaPoMeczu(s, m, m.wynik[nr], bilans, odPoczatku);
        wpiszMecz(s, m);
      }
      for (const [id, ile] of st.momenty?.morale ?? []) zmienMorale(s.zawodnicy[id]!, ile);
      odwetPoMeczu(s, nr === 0 ? m.gosc : m.dom, st.walkower >= 0 ? Math.min(0, bilans) : m.wynik[nr] - m.wynik[nr === 0 ? 1 : 0] || bilans);
      poDerbach(s, m, bilans);
      if (st.walkower < 0) dawniPoMeczu(s, m);
      nemezisPoMeczu(s, m, bilans);
      s.ostatniaTaktyka = kluczTaktyki(k.taktyka);
      zapamietajMecz(s, k.taktyka);
      s.odprawa = null;
      s.analiza = null;
      if (st.lawka?.wyrzucony) {
        ksieguj(s, k, -skalujKwote(LAWKA.grzywna, k.poziom), 'zdarzenie', 'Grzywna za zachowanie trenera');
        zmienZaufanie(s, LAWKA.zaufanie);
        zmienNastroj(s, LAWKA.kibice);
        wiadomosc(s, 'Sędzia odesłał trenera na trybuny. Związek przysłał grzywnę, a kibice zrobili miejsce na ławce.', 'zla');
      }
      rozpoznaj(s, klub(s, nr === 0 ? m.gosc : m.dom));
    }
  }
}

function sprawdzObietnice(s: StanGry, id: number, odPoczatku: boolean): void {
  const z = s.zawodnicy[id]!;
  const o = z.obietnica!;
  // Kto nie mógł zagrać, ten nie ma pretensji. Mecz z kontuzją albo kartką w środku nadal liczy się jako występ.
  if (!odPoczatku && !dostepny(z)) return;
  o.mecze++;
  if (odPoczatku) o.wystepy++;
  if (o.mecze < TRANSFERY.obietnicaMeczow) return;
  delete z.obietnica;
  if (o.wystepy >= TRANSFERY.obietnicaWystepow) {
    zmienMorale(z, 8);
    wiadomosc(s, `${nazwaZawodnika(z)} docenia, że dotrzymałeś słowa.`, 'dobra');
  } else {
    zmienMorale(z, TRANSFERY.moraleZlamanaObietnica);
    z.chceOdejsc = true;
    wiadomosc(s, `${nazwaZawodnika(z)} miał grać w pierwszym składzie, a wyszedł ${ile(o.wystepy, 'raz', 'razy', 'razy')} na ${o.mecze}. Chce odejść.`, 'zla');
  }
}

function zapiszRaport(s: StanGry, m: Mecz, st: StanMeczu): void {
  const ja: 0 | 1 = m.dom === s.klubGracza ? 0 : 1;
  s.raport = {
    meczId: m.id, rok: s.sezon.rok, kolejka: m.kolejka, dom: m.dom, gosc: m.gosc, wynik: m.wynik!, walkower: st.walkower >= 0,
    widzow: m.widzow, staty: [st.druzyny[0].staty, st.druzyny[1].staty],
    oceny: st.druzyny.flatMap((d, i) => d.zawodnicy.filter((z) => z.wszedl >= 0).map((z) => ({
      druzyna: i as 0 | 1, zawodnik: z.id, nazwa: nazwaZawodnika(s.zawodnicy[z.id]!), pozycja: z.pozycja,
      ocena: Math.round(z.ocena * 10) / 10, gole: z.gole, asysty: z.asysty, minuty: minutyZawodnika(st, z),
    }))),
    gole: m.gole.map((g) => ({ minuta: g.minuta, druzyna: g.druzyna, nazwa: nazwaZawodnika(s.zawodnicy[g.zawodnik]!) })),
    przyczyny: przyczynyWyniku(st, ja),
    finanse: [],
    ...(st.druzyny[ja].odprawa && { odprawa: st.druzyny[ja].odprawa }),
    ...(st.warunki && { warunki: st.warunki }), ...(m.puchar && { puchar: true }), ...(m.europa && { europa: true }),
    ...(m.karne && { karne: m.karne }), ...(st.walkower < 0 && { przebieg: st.przebieg }),
  };
}

function rozegrajKolejke(s: StanGry, kolejka: number, decyzje: readonly DecyzjaMeczu[], minuty: Map<number, number>): void {
  const sily = new Map(s.kluby.map((k) => [k.id, silaKlubu(s, k)]));
  const miejsca = new Map<number, number>();
  for (const p of new Set(s.kluby.map((k) => k.poziom))) tabelaLigi(s, p).forEach((w, i) => miejsca.set(w.klub, i + 1));
  const obce = s.kluby.slice(KLUBOW_W_POLSCE);
  for (const p of new Set(obce.map((k) => k.poziom))) tabelaLigi(s, p, obce[0]!.zagranica).forEach((w, i) => miejsca.set(w.klub, i + 1));
  const pauzujacy = Object.values(s.zawodnicy).filter((z) => z.zawieszenie > 0);
  for (const m of meczeKolejki(s.sezon.mecze, kolejka)) {
    const dom = klub(s, m.dom);
    const gosc = klub(s, m.gosc);
    przygotujAI(s, dom, gosc, sily);
    przygotujAI(s, gosc, dom, sily);
    m.widzow = widzowieMeczu(s, dom, m, miejsca);
    rozegrajJeden(s, m, decyzje, minuty);
  }
  for (const z of pauzujacy) if (!minuty.has(z.id)) z.zawieszenie--;
}

function rozegrajJeden(s: StanGry, m: Mecz, decyzje: readonly DecyzjaMeczu[], minuty: Map<number, number>): void {
  const moj = m.dom === s.klubGracza || m.gosc === s.klubGracza;
  const st = nowyMecz(skrot(s.seed, 'mecz', s.sezon.rok, m.id), m.poziom, strona(s, klub(s, m.dom), true, m), strona(s, klub(s, m.gosc), false, m), zKarnymi(m), moj ? warunkiMeczu(s, m) : undefined, zasadyMeczu(s.sezon.rok, m.poziom));
  rozegrajMecz(st, moj ? decyzje : [], m.gosc === s.klubGracza ? 1 : 0);
  poMeczu(s, m, st, minuty);
  if (moj) { zapiszRaport(s, m, st); echoKonferencji(s, m); }
}

function rozegrajRunde(s: StanGry, mecze: readonly Mecz[], decyzje: readonly DecyzjaMeczu[], minuty: Map<number, number>): void {
  const graja = mecze.flatMap((m) => [klub(s, m.dom), klub(s, m.gosc)]);
  const sily = new Map(graja.map((k) => [k.id, silaKlubu(s, k)]));
  const pauzujacy = graja.flatMap((k) => kadra(s, k)).filter((z) => z.zawieszenie > 0);
  for (const m of mecze) {
    przygotujAI(s, klub(s, m.dom), klub(s, m.gosc), sily);
    przygotujAI(s, klub(s, m.gosc), klub(s, m.dom), sily);
    m.widzow = m.europa ? widzowieEuropy(s, m) : widzowiePucharu(s, m);
    rozegrajJeden(s, m, decyzje, minuty);
  }
  for (const z of pauzujacy) if (!minuty.has(z.id)) z.zawieszenie--;
}

/** Klub AI bez pieniędzy sprzedaje poza 80 klubów, a w ostateczności obniża pensje. */
export function ratujKlubAI(s: StanGry, k: Klub): number {
  let ruchy = 0;
  // Cudzych zawodników nie wolno sprzedać.
  while (k.saldo < 0) {
    ruchy++;
    const z = kadra(s, k).sort((a, b) => b.kontrakt.pensja - a.kontrakt.pensja).find((x) => x.pozycja !== 'BR' && !x.wypozyczenie);
    if (z && k.kadra.length > 17 && ruchy < 4) {
      k.saldo += Math.round(LIGI[k.poziom].przychod * 0.04);
      usunZKadry(s, z);
      delete s.zawodnicy[z.id];
      s.lista = s.lista.filter((id) => id !== z.id);
    } else {
      for (const x of kadra(s, k)) x.kontrakt.pensja = Math.round(x.kontrakt.pensja * 0.8);
      k.saldo = 0;
    }
  }
  return ruchy;
}

/** Dostaje wynik finansowy każdego klubu z tygodnia, bez transferów. Służy skryptom balansu. */
export type Obserwator = (k: Klub, wynik: number) => void;

/** Wspólna część tygodnia wszystkich klubów: kasa, trening, transfery AI i leczenie. */
function tydzienKlubow(s: StanGry, rozegrane: readonly Mecz[], minuty: Map<number, number>, obserwuj?: Obserwator): void {
  const mecze = new Map<number, Mecz>();
  for (const m of rozegrane) mecze.set(m.dom, m).set(m.gosc, m);
  for (const k of s.kluby) {
    const m = mecze.get(k.id) ?? null;
    const przed = k.saldo;
    if (k.id !== s.klubGracza) k.trening = treningAI(k, s.sezon.tydzien);
    rozliczTydzien(s, k, m);
    obserwuj?.(k, k.saldo - przed);
    tydzienTreningu(s, k, minuty, s.strumienie.rozwoj);
    if (k.id !== s.klubGracza && k.saldo < 0) ratujKlubAI(s, k);
  }
  transferyAI(s, s.strumienie.transfery);
  const masaz = s.klubGracza > 0 && s.sezon.tydzien % 2 === 0 && maWSztabie(s, 'masazysta');
  for (const z of Object.values(s.zawodnicy)) {
    if (z.kontuzja > 0) z.kontuzja -= masaz && z.klubId === s.klubGracza && z.kontuzja > 1 ? 2 : 1;
    if (z.nieobecny > 0) z.nieobecny--;
  }
}

/** Tydzień świata bez gracza (`klubGracza` równe 0). Używany w testach stabilności lig. */
export function tydzienSwiata(s: StanGry, obserwuj?: Obserwator): void {
  const kolejka = kolejkaTygodnia(s.sezon.tydzien);
  const minuty = new Map<number, number>();
  if (kolejka) rozegrajKolejke(s, kolejka, [], minuty);
  tydzienKlubow(s, kolejka ? meczeKolejki(s.sezon.mecze, kolejka) : [], minuty, obserwuj);
  if (s.sezon.tydzien === TYGODNI - 1) zakonczSezon(s);
  else s.sezon.tydzien++;
}

/** Rozgrywa bieżący tydzień i przechodzi do następnego. Decyzje dotyczą meczu gracza. */
export function rozegrajTydzien(s: StanGry, decyzje: readonly DecyzjaMeczu[] = [], obserwuj?: Obserwator): string | null {
  if (s.koniecGry) return 'Ta kariera się skończyła.';
  if (s.ekrany.some((e) => e.typ === 'zwolnienie')) return 'Najpierw wybierz nowy klub.';
  if (s.zdarzenie) return 'Najpierw rozstrzygnij zdarzenie.';
  if (s.oferty.length) return 'Najpierw odpowiedz na oferty za zawodników.';
  const kolejka = kolejkaTygodnia(s.sezon.tydzien);
  const minuty = new Map<number, number>();
  const moj = mojKlub(s);
  const odTransakcji = s.transakcje.length;
  const puchar = rundaDoRozegrania(s);
  const m = meczGracza(s);
  if (m) {
    const bledy = bledySkladu(s);
    if (bledy.length) return bledy[0]!;
  }
  if (m?.europa) return srodekTygodnia(s, m, decyzje);
  const migawka = zrobMigawke(s);
  if (m) rozliczRady(s, m);
  if (kolejka) rozegrajKolejke(s, kolejka, decyzje, minuty);
  if (puchar.length) rozegrajRunde(s, puchar, decyzje, minuty);
  if (kolejka) meczRezerw(s, minuty);
  // Przed leczeniem, żeby uraz z hali trwał tyle samo, gdy turniej dogrywa kapitan.
  tydzienHali(s);
  tydzienKlubow(s, kolejka ? meczeKolejki(s.sezon.mecze, kolejka) : puchar, minuty, obserwuj);
  if (puchar.length) zamknijRunde(s);
  s.gazeta = null;
  tydzienOtoczenia(s, m ?? null);
  tydzienAkademii(s);
  tydzienKapitana(s);
  tydzienRelacji(s);
  tydzienNauki(s);
  tydzienWyprawy(s);
  tydzienObozu(s);
  tydzienGadzetow(s, m ?? null);
  tydzienWsi(s);
  tydzienOrganizacji(s, m ?? null);
  tydzienPrezesa(s, m ?? null);
  tydzienSponsora(s);
  tydzienJezyka(s);
  tydzienProsby(s);
  if (m) poPodrozy(s, m);
  tydzienBudowy(s, moj);
  if (m && s.raport) {
    s.raport.finanse = s.transakcje.slice(odTransakcji).map((t) => ({ opis: t.opis, kwota: t.kwota }));
    const rywal = klub(s, m.dom === moj.id ? m.gosc : m.dom);
    for (const id of rywal.kadra) if (minuty.has(id)) s.wiedza[id] = Math.min(2, (s.wiedza[id] ?? 0) + 1);
  }
  // Obietnica dotyczy najbliższego meczu, więc w wolnym tygodniu czeka dalej.
  if (m) s.efekty = { frekwencja: 1, sila: 0, bezDomu: false };
  if (sprawdzBankructwo(s)) return null;
  // Po ostatnim tygodniu zmiany pokazuje podsumowanie sezonu.
  s.skrot = s.sezon.tydzien === TYGODNI - 1 ? null : skrotTygodnia(s, migawka);
  if (m) zadajPytanie(s, m);
  if (s.sezon.tydzien === TYGODNI - 1) zakonczSezon(s);
  else {
    s.sezon.tydzien++;
    if (s.sezon.tydzien === TYGODNI - 8 && moj.poziom <= POZIOM_KONTRAKTOW) przypomnijKontrakty(s);
  }
  sprawdzOsiagniecia(s);
  if (!s.koniecGry) nowyTydzien(s);
  return null;
}

/** Mecz z klubem zagranicznym. Tydzień trwa dalej, bo czeka jeszcze liga. */
function srodekTygodnia(s: StanGry, m: Mecz, decyzje: readonly DecyzjaMeczu[]): null {
  const odTransakcji = s.transakcje.length;
  const minuty = new Map<number, number>();
  rozegrajRunde(s, [m], decyzje, minuty);
  poMeczuEuropy(s, m, new Set(minuty.keys()));
  s.raport!.finanse = s.transakcje.slice(odTransakcji).map((t) => ({ opis: t.opis, kwota: t.kwota }));
  zadajPytanie(s, m);
  zwolajKonferencje(s, meczGracza(s));
  sprawdzOsiagniecia(s);
  return null;
}

function przypomnijKontrakty(s: StanGry): void {
  const n = mojaKadra(s).filter((z) => !z.wypozyczenie && z.kontrakt.doSezonu <= s.sezon.rok).length;
  if (n) wiadomosc(s, `Po sezonie kończą się umowy zawodników: ${n}. Bez przedłużenia odejdą za darmo.`, 'zla');
}

export function nowyTydzien(s: StanGry): void {
  // Zapisy sprzed derbów nie mają jeszcze rywala.
  if (!s.derby.rywal) wyznaczRywala(s);
  pilnujNemezisa(s);
  zwrocWypozyczonych(s);
  // Zimą wypożyczeni potrafią zabrać ze sobą jedynego bramkarza.
  uzupelnijDoMinimum(s, mojKlub(s), nowyRng(skrot(s.seed, 'braki', s.sezon.rok, s.sezon.tydzien)), s.sezon.rok);
  powolania(s);
  tydzienTurnieju(s);
  tydzienOdslon(s);
  noweOferty(s);
  podbieranie(s);
  podkupywanie(s);
  telefonPrezesa(s);
  if (oknoTransferowe(s.sezon.tydzien) || s.sezon.tydzien % 4 === 0 || !s.lista.length) odswiezListe(s);
  else s.lista = s.lista.filter((id) => s.zawodnicy[id]?.klubId === null);
  losujZdarzenie(s);
  zapowiedzDawnych(s, meczGracza(s));
  tydzienPozegnania(s);
  losujProsbe(s);
  zwolajKonferencje(s, meczGracza(s));
  const m = maWSztabie(s, 'skaut') && meczGracza(s);
  if (m) rozpoznaj(s, klub(s, m.dom === s.klubGracza ? m.gosc : m.dom));
}

function sprawdzBankructwo(s: StanGry): boolean {
  const k = mojKlub(s);
  const prog = progBankructwa(k.poziom);
  if (k.saldo >= prog) {
    s.tygodniePodProgiem = 0;
    return false;
  }
  s.tygodniePodProgiem++;
  const zostalo = FINANSE.tygodniDoBankructwa - s.tygodniePodProgiem;
  if (zostalo > 0) {
    wiadomosc(s, `Dług przekroczył próg ${prog.toLocaleString('pl-PL')} zł. Bankructwo za ${zostalo} tyg.`, 'zla');
    return false;
  }
  s.koniecGry = 'bankructwo';
  s.ekrany = [{ typ: 'bankructwo', rok: s.sezon.rok, klub: `${k.nazwa} ${k.miejscowosc}`, poziom: k.poziom, saldo: k.saldo }];
  s.kariera.push({ rok: s.sezon.rok, klub: `${k.nazwa} ${k.miejscowosc}`, poziom: k.poziom, miejsce: miejsceKlubu(s, k.id), ...(k.zagranica && { kraj: k.zagranica }), punkty: 0, wydarzenie: 'bankructwo' });
  return true;
}

export function wezPozyczke(s: StanGry): string | null {
  const k = mojKlub(s);
  if (s.pozyczkaUzyta) return 'Prezes pożycza tylko raz w grze.';
  if (k.saldo >= 0) return 'Prezes pożycza dopiero, gdy klub jest pod kreską.';
  const kwota = Math.abs(progBankructwa(k.poziom));
  s.pozyczkaUzyta = true;
  s.pozyczka = { kwota, splataW: s.sezon.rok + 1 };
  ksieguj(s, k, kwota, 'pozyczka', 'Pożyczka od prezesa');
  return null;
}

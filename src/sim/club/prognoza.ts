import { EUROPA } from '../../config/kariera.ts';
import { DERBY, FINANSE, PUCHAR } from '../../config/klub.ts';
import { KLUBOW_W_LIDZE, LIGI, TYGODNI } from '../../config/ligi.ts';
import { PROGNOZA as P } from '../../config/prognoza.ts';
import { ORGANIZACJA, WPLYW_PREZESA } from '../../config/zarzad.ts';
import type { Klub, Mecz, StanGry } from '../model/typy.ts';
import { jestDerby } from '../season/derby.ts';
import { FINAL, wGrupie } from '../season/europa.ts';
import { meczeRundy, nazwaPucharu, zwyciezca } from '../season/puchar.ts';
import { tabelaKlubu } from '../season/tabela.ts';
import { klub, klubyLigi, kolejkaTygodnia } from '../stan.ts';
import { ogranicz } from '../liczby.ts';
import { frekwencja, funduszPlac, naWynajetym, pogodaMeczu } from './finanse.ts';
import { kwotaOrganizacji } from './organizacja.ts';
import { kosztSztabu, mnoznikKibicow, pensjaTrenera } from './otoczenie.ts';
import { kosztPrzejazdu } from './podroz.ts';
import { kosztRezerw, rundaRezerw } from './rezerwy.ts';
import { premiaZaWygrana, rocznaRata, udzialWKielbaskach } from './sponsorzy.ts';
import { silaKlubu } from './transfery.ts';

export interface Prognoza { saldo: number; pozycje: { opis: string; kwota: number }[] }

const procent = (x: number): string => `${Math.round(x * 100)}%`;

/** Szansa wygranej przy danej różnicy siły, zanim poprawią ją prawdziwe wyniki. */
export const szansaWygranej = (roznica: number, uSiebie: boolean): number =>
  1 / (1 + Math.exp(-((uSiebie ? P.wygrana.dom : P.wygrana.wyjazd) + P.wygrana.naPunkt * roznica)));

/**
 * Prognoza salda na koniec sezonu. Liczy to, co da się przewidzieć: ligę, puchary ważone szansą, nagrodę za obecne
 * miejsce i stałe rachunki. Nie zgaduje transferów, budowy stadionu ani zdarzeń i nie podgląda przyszłych losów.
 */
export function prognoza(s: StanGry, k: Klub): Prognoza {
  const l = LIGI[k.poziom];
  const nasz = (m: Mecz) => m.dom === k.id || m.gosc === k.id;
  const moje = s.sezon.mecze.filter(nasz);
  const zostalo = moje.filter((m) => !m.wynik);
  const domowe = zostalo.filter((m) => m.dom === k.id);
  const grane = moje.filter((m) => m.wynik);
  const tabela = tabelaKlubu(s, k.id).map((w) => w.klub);

  const sila = new Map<number, number>();
  const silaK = (id: number) => { if (!sila.has(id)) sila.set(id, silaKlubu(s, klub(s, id))); return sila.get(id)!; };
  // Na starcie sezonu tabela nic nie znaczy, więc miejsce wynika z siły kadr.
  const poSile = [...tabela].sort((a, b) => silaK(b) - silaK(a));
  const miejsce = (id: number) => (grane.length >= P.kolejekDoMiejsca ? tabela : poSile).indexOf(id) + 1;
  const zTabeli = (m: Mecz) => szansaWygranej(silaK(k.id) - silaK(m.dom === k.id ? m.gosc : m.dom), m.dom === k.id);
  const wygrane = grane.filter((m) => (m.dom === k.id ? m.wynik![0] > m.wynik![1] : m.wynik![1] > m.wynik![0])).length;
  const poprawka = ogranicz((wygrane + P.ostroznosc) / (grane.reduce((a, m) => a + zTabeli(m), 0) + P.ostroznosc), ...P.poprawka);
  const szansa = (roznica: number, uSiebie: boolean) => Math.min(0.95, szansaWygranej(roznica, uSiebie) * poprawka);
  const wygranych = zostalo.reduce((a, m) => a + Math.min(0.95, zTabeli(m) * poprawka), 0);

  /** Przeciętna frekwencja po wszystkich pogodach, jakie bywają w tym tygodniu. */
  const widzow = (tydzien: number, o: { miejsce: number; miejsceRywala: number; mnoznik: number }) => {
    let suma = 0;
    for (let i = 0; i < P.probPogody; i++) suma += frekwencja(k, { ...o, pogoda: pogodaMeczu({ ...s, seed: `prognoza-${i}` }, tydzien, k.id) });
    return suma / P.probPogody;
  };
  const tydzienKolejki = new Map<number, number>();
  for (let t = s.sezon.tydzien; t < TYGODNI; t++) if (kolejkaTygodnia(t)) tydzienKolejki.set(kolejkaTygodnia(t), t);
  const nastroj = mnoznikKibicow(s);
  const naTrybunach = domowe.reduce((a, m) => a + widzow(tydzienKolejki.get(m.kolejka) ?? s.sezon.tydzien,
    { miejsce: miejsce(k.id), miejsceRywala: miejsce(m.gosc), mnoznik: nastroj * (jestDerby(s, m) ? DERBY.frekwencja : 1) }), 0);

  const kielbaski = l.kielbaski * udzialWKielbaskach(s);
  const czynsz = naWynajetym(k) ? (l.przychod * FINANSE.czynsz) / (KLUBOW_W_LIDZE - 1) : 0;
  const przejazd = l.wyjazd * kosztPrzejazdu(s);
  const premia = l.premia * FINANSE.premiowanych;
  const czesc = (TYGODNI - s.sezon.tydzien) / TYGODNI;
  const prezes = WPLYW_PREZESA[s.prezes.typ];

  const puchar = pucharKrajowy();
  const europa = pucharEuropy();
  const nagroda = grane.length >= P.kolejekDoMiejsca ? FINANSE.nagrody[miejsce(k.id) - 1] ?? 0 : 0;
  const rezerwy = s.rezerwy.aktywne ? [...tydzienKolejki.keys()].filter((kolejka) => rundaRezerw(kolejka)).length : 0;
  const o = s.organizacja;
  const catering = ORGANIZACJA.catering[o.catering];
  const ochrona = ORGANIZACJA.ochrona[o.ochrona];
  // Zwykła ochrona nic nie zmienia. Grzywny wliczamy dopiero temu, kto na niej oszczędza.
  const burdy = ochrona.kasa <= 0 ? 0 : domowe.reduce((a, m) => a + ochrona[jestDerby(s, m) ? 'derby' : 'burda'], 0) * ORGANIZACJA.burda.grzywna;
  const splata = s.pozyczka?.splataW === s.sezon.rok ? s.pozyczka.kwota : 0;

  const pozycje = [
    { opis: `Bilety i kiełbaski (mecze u siebie: ${domowe.length}, widzów około ${Math.round(naTrybunach / Math.max(1, domowe.length))})`, kwota: naTrybunach * (k.cenaBiletu + kielbaski) },
    { opis: 'Sponsor, dotacja i telewizja', kwota: (rocznaRata(s) * (1 + (prezes.sponsor ?? 0)) + l.dotacja + l.telewizja) * czesc },
    { opis: 'Premie od sponsora za wygrane', kwota: wygranych * premiaZaWygrana(s) },
    { opis: `Nagroda za ${miejsce(k.id)}. miejsce, jeśli je utrzymamy`, kwota: nagroda * l.przychod },
    { opis: `${nazwaPucharu(s)} (szansa na wygranie najbliższej rundy: ${procent(puchar.szansa)})`, kwota: puchar.kwota },
    { opis: `Puchar w Europie (szansa na ${europa.grupa ? 'wyjście z grupy' : 'następną rundę'}: ${procent(europa.szansa)})`, kwota: europa.kwota },
    { opis: 'Sędziowie i wyjazdy', kwota: -(domowe.length * l.sedziowie + (zostalo.length - domowe.length) * przejazd) },
    { opis: 'Organizacja meczów', kwota: domowe.length * kwotaOrganizacji(s, catering.kasa + ochrona.kasa) + naTrybunach * l.kielbaski * catering.obrot - kwotaOrganizacji(s, Math.round(burdy)) },
    { opis: 'Utrzymanie boiska, sprzęt i leczenie', kwota: -(l.utrzymanie * (1 - (prezes.utrzymanie ?? 0)) + l.sprzet) * czesc },
    { opis: `Premie za około ${Math.round(wygranych)} wygranych`, kwota: -wygranych * premia },
    { opis: 'Pensje zawodników', kwota: -funduszPlac(s, k) * czesc },
    { opis: 'Pensja trenera i sztab', kwota: -(pensjaTrenera(s) + kosztSztabu(s)) * czesc },
    { opis: 'Mecze rezerw', kwota: -rezerwy * kosztRezerw(s) },
    { opis: 'Czynsz za wynajęty stadion', kwota: -czynsz * domowe.length },
    { opis: 'Spłata pożyczki', kwota: -splata * czesc },
  ].map((p) => ({ ...p, kwota: Math.round(p.kwota) })).filter((p) => p.kwota !== 0);
  return { saldo: k.saldo + pozycje.reduce((a, p) => a + p.kwota, 0), pozycje };

  /** Każda następna runda liczy się tylko tyle, ile wynosi szansa, że do niej dojdziemy. */
  function pucharKrajowy(): { kwota: number; szansa: number } {
    const nic = { kwota: 0, szansa: 0 };
    const p = s.puchar;
    if (!p || p.zwyciezca !== null) return nic;
    const teraz = meczeRundy(p, p.runda);
    const wolnyLos = !!k.zagranica && p.runda === 1;
    const mojMecz = teraz.find(nasz);
    if (!mojMecz && !wolnyLos) return nic;
    const zyja = wolnyLos ? klubyLigi(s, k.poziom, k.zagranica).map((x) => x.id) : teraz.flatMap((m) => (m.wynik ? [zwyciezca(m)] : [m.dom, m.gosc]));
    let doszlismy = 1;
    let kwota = 0;
    let najblizsza: number | null = null;
    for (let runda = p.runda; runda <= PUCHAR.tygodnie.length; runda++) {
      const znany = runda === p.runda ? mojMecz : undefined;
      if (runda === p.runda && !znany) continue;
      const rywale = znany ? [znany.dom === k.id ? znany.gosc : znany.dom] : zyja.filter((id) => id !== k.id);
      let przejdziemy = 0;
      let zMeczu = 0;
      for (const id of rywale) {
        const r = klub(s, id);
        const dom = znany ? +(znany.dom === k.id) : r.poziom < k.poziom ? 1 : r.poziom > k.poziom ? 0 : 0.5;
        const d = silaK(k.id) - silaK(id);
        const wygramy = dom * szansa(d, true) + (1 - dom) * szansa(d, false);
        const dalej = wygramy + ((1 - wygramy) * P.remis) / 2;
        const ludzi = dom ? widzow(PUCHAR.tygodnie[runda - 1]!, { miejsce: 5, miejsceRywala: r.poziom < k.poziom ? 1 : 5, mnoznik: PUCHAR.frekwencja[runda - 1]! }) : 0;
        przejdziemy += dalej / rywale.length;
        zMeczu += (dom * (ludzi * (k.cenaBiletu + kielbaski) - l.sedziowie - czynsz) - (1 - dom) * przejazd + dalej * (l.przychod * PUCHAR.nagrody[runda - 1]! - premia)) / rywale.length;
      }
      najblizsza ??= przejdziemy;
      kwota += doszlismy * zMeczu;
      doszlismy *= przejdziemy;
    }
    return { kwota, szansa: najblizsza ?? 0 };
  }

  /** Faza grupowa to rozkład punktów z pozostałych meczów, a dalej tak jak w pucharze krajowym. */
  function pucharEuropy(): { kwota: number; szansa: number; grupa: boolean } {
    const e = s.europa;
    if (!e || e.stan !== 'trwa') return { kwota: 0, szansa: 0, grupa: false };
    const stawka = LIGI[1].przychod * EUROPA.stawka[e.typ];
    const ludzi = (runda: number) => widzow(EUROPA.tygodnie[runda - 1]!, { miejsce: 2, miejsceRywala: 1, mnoznik: EUROPA.frekwencja });
    let punkty = new Map([[e.punkty, 1]]);
    let doszlismy = 1;
    let kwota = 0;
    const grupa = wGrupie(e.runda);
    let najblizsza: number | null = null;
    for (let runda = e.runda; runda <= FINAL; runda++) {
      const m = e.mecze.find((x) => x.kolejka === runda);
      const dom = m ? +(m.dom === k.id) : runda < FINAL ? 0.5 : 0;
      const d = silaK(k.id) - (m ? silaK(m.dom === k.id ? m.gosc : m.dom) : EUROPA.sila[e.typ][runda - 1]!);
      const wygramy = dom * szansa(d, true) + (1 - dom) * szansa(d, false);
      const remis = (1 - wygramy) * P.remis;
      const zWyniku = (w: number, r: number) => w * (stawka * EUROPA.wygrana - premia) + r * stawka * EUROPA.remis;
      kwota += doszlismy * (dom * (ludzi(runda) * (k.cenaBiletu + l.kielbaski) - l.sedziowie) - (1 - dom) * l.wyjazd * EUROPA.wyjazd);
      let przejdziemy: number;
      if (wGrupie(runda)) {
        kwota += zWyniku(wygramy, remis);
        const nowe = new Map<number, number>();
        for (const [pkt, x] of punkty) for (const [ile, y] of [[3, wygramy], [1, remis], [0, 1 - wygramy - remis]] as const) nowe.set(pkt + ile, (nowe.get(pkt + ile) ?? 0) + x * y);
        punkty = nowe;
        if (wGrupie(runda + 1)) continue;
        przejdziemy = [...punkty].reduce((a, [pkt, x]) => a + (pkt >= EUROPA.awansOd ? x : 0), 0);
      } else {
        // W fazie pucharowej remis rozstrzygają karne.
        przejdziemy = wygramy + remis / 2;
        kwota += doszlismy * zWyniku(przejdziemy, 0);
      }
      najblizsza ??= przejdziemy;
      doszlismy *= przejdziemy;
      kwota += doszlismy * stawka * EUROPA.dalej[runda - EUROPA.grupa]!;
    }
    return { kwota, szansa: najblizsza ?? 0, grupa };
  }
}

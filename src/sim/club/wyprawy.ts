import { LIGI } from '../../config/ligi.ts';
import { JUNIORZY, KADRA } from '../../config/zawodnicy.ts';
import { WYPRAWA, WYPRAWY } from '../../config/warsztat.ts';
import { OPIS_REGIONU, WIESCI_SKAUTA } from '../../content/warsztat.ts';
import { los, losInt, losNormalny, nowyRng, skrot, wybierz } from '../rng/rng.ts';
import { nazwaZawodnika, nowyZawodnik, pensjaRynkowa, silaZawodnika } from '../model/zawodnik.ts';
import type { Region, StanGry, Zawodnik } from '../model/typy.ts';
import { dodajDoKadry, ksieguj, mojaKadra, mojKlub, wiadomosc, zmienMorale } from '../stan.ts';
import { skalujKwote } from './finanse.ts';
import { nowyJunior } from './juniorzy.ts';
import { zakazTransferow } from './transfery.ts';

export const kosztWyprawy = (s: StanGry, r: Region): number => skalujKwote(WYPRAWY[r].koszt, mojKlub(s).poziom);
export const szanseWyprawy = (s: StanGry, r: Region): { perelka: number; solidny: number; szwagier: number } => {
  const x = s.sztab.some((o) => o.rola === 'skaut') ? WYPRAWA.skaut : 1;
  const { perelka, solidny, szwagier } = WYPRAWY[r].szanse;
  return { perelka: perelka * x, solidny: solidny * x, szwagier: szwagier / x };
};

export function powodBezWyprawy(s: StanGry, r: Region): string | null {
  if (s.wyprawa) return 'Skaut jest jeszcze w drodze.';
  if (zakazTransferow(s)) return 'W tym wyzwaniu grasz samymi wychowankami.';
  if (mojKlub(s).saldo < kosztWyprawy(s, r)) return 'Klubu nie stać na tę wyprawę.';
  return null;
}

export function wyslijSkauta(s: StanGry, r: Region): string | null {
  if (!(r in WYPRAWY)) return 'Nie ma takiego regionu.';
  const powod = powodBezWyprawy(s, r);
  if (powod) return powod;
  ksieguj(s, mojKlub(s), -kosztWyprawy(s, r), 'wyjazd', 'Wyprawa skauta');
  s.wyprawa = { region: r, zostalo: WYPRAWY[r].tygodnie };
  return null;
}

const opisz = (tekst: string, z: Zawodnik): string => tekst.replace('{z}', nazwaZawodnika(z)).replace('{wiek}', String(z.wiek));

export function tydzienWyprawy(s: StanGry): void {
  if (!s.wyprawa || --s.wyprawa.zostalo > 0) return;
  const { region } = s.wyprawa;
  s.wyprawa = null;
  const k = mojKlub(s);
  const r = nowyRng(skrot(s.seed, 'wyprawa', s.sezon.rok, s.sezon.tydzien));
  const p = szanseWyprawy(s, region);
  const x = los(r);
  const skad = `${OPIS_REGIONU[region].nazwa}: `;
  if (x < p.perelka) {
    const z = nowyJunior(s, k, r);
    z.potencjal = silaZawodnika(z) + losNormalny(r, WYPRAWY[region].talent, 2);
    s.akademia.push(z);
    if (s.akademia.length > JUNIORZY.miejsc) {
      const slaby = s.akademia.reduce((a, b) => (b.potencjal < a.potencjal ? b : a));
      s.akademia = s.akademia.filter((y) => y !== slaby);
      s.podOpieka = s.podOpieka.filter((id) => id !== slaby.id);
    }
    return wiadomosc(s, `${skad}${opisz(WIESCI_SKAUTA.perelka, z)} Czeka wśród juniorów.`, 'dobra');
  }
  const solidny = x < p.perelka + p.solidny;
  if ((solidny || x < p.perelka + p.solidny + p.szwagier) && k.kadra.length < KADRA.maksimum) {
    const sila = LIGI[k.poziom].sila + (solidny ? WYPRAWA.solidny : WYPRAWA.szwagier.sila);
    const z = nowyZawodnik(r, s.nastepnyId++, { pozycja: wybierz(r, ['OB', 'PO', 'NA'] as const), sila: losNormalny(r, sila, 1.5), wiek: solidny ? losInt(r, 22, 28) : WYPRAWA.szwagier.wiek, poziom: k.poziom, rok: s.sezon.rok });
    if (!solidny) z.charakter = 'dusza';
    z.kontrakt = { pensja: Math.round(pensjaRynkowa(silaZawodnika(z), k.poziom)), doSezonu: s.sezon.rok + 1 };
    s.zawodnicy[z.id] = z;
    dodajDoKadry(s, z, k);
    if (!solidny) for (const y of mojaKadra(s)) zmienMorale(y, WYPRAWA.szwagier.morale);
    return wiadomosc(s, `${skad}${opisz(solidny ? WIESCI_SKAUTA.solidny : WIESCI_SKAUTA.szwagier, z)} Jest już w kadrze.`, solidny ? 'dobra' : 'info');
  }
  wiadomosc(s, skad + wybierz(r, WIESCI_SKAUTA.nic));
}

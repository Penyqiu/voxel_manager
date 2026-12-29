import { LIGI } from '../../config/ligi.ts';
import { ORGANIZACJA as O } from '../../config/zarzad.ts';
import { BURDA, LOTERIA, OPIS_ATRAKCJI } from '../../content/zarzad.ts';
import { ogranicz } from '../liczby.ts';
import { losZakres, nowyRng, skrot, szansa, wybierz } from '../rng/rng.ts';
import { ATRAKCJE, type Mecz, type Organizacja, type StanGry } from '../model/typy.ts';
import { ksieguj, mojKlub, wiadomosc } from '../stan.ts';
import { jestDerby } from '../season/derby.ts';
import { skalujKwote } from './finanse.ts';
import { zmienNastroj } from './otoczenie.ts';

export const zwyklaOrganizacja = (): Organizacja => ({ catering: 1, ochrona: 1, atrakcja: 'brak', ostatnia: 'brak' });

export function ustawOrganizacje(s: StanGry, o: Partial<Pick<Organizacja, 'catering' | 'ochrona' | 'atrakcja'>>): string | null {
  const n = { ...s.organizacja, ...o };
  if (![0, 1, 2].includes(n.catering) || ![0, 1, 2].includes(n.ochrona) || !ATRAKCJE.includes(n.atrakcja)) return 'Tak się meczu nie zorganizuje.';
  s.organizacja = n;
  return null;
}

/** Ile zostaje z atrakcji: ta sama dwa razy z rzędu nudzi. */
export const swiezosc = (s: StanGry): number => (s.organizacja.atrakcja === s.organizacja.ostatnia ? O.opatrzone : 1);
export const frekwencjaAtrakcji = (s: StanGry): number => 1 + (O.atrakcja[s.organizacja.atrakcja].frekwencja ?? 0) * swiezosc(s);
export const silaOrkiestry = (s: StanGry): number => (O.atrakcja[s.organizacja.atrakcja].sila ?? 0) * swiezosc(s);
export const szansaBurdy = (s: StanGry, m: Mecz): number => O.ochrona[s.organizacja.ochrona][jestDerby(s, m) ? 'derby' : 'burda'];
export const kwotaOrganizacji = (s: StanGry, x: number): number => skalujKwote(x, mojKlub(s).poziom);

/** Rachunki i skutki po naszym meczu u siebie. Zwykłe ustawienie nic nie kosztuje i nic nie zmienia. */
export function tydzienOrganizacji(s: StanGry, m: Mecz | null): void {
  if (!m || m.dom !== s.klubGracza || m.europa) return;
  const k = mojKlub(s);
  const o = s.organizacja;
  const r = nowyRng(skrot(s.seed, 'organizacja', s.sezon.rok, m.id));
  const kasa = (kwota: number, opis: string) => ksieguj(s, k, kwotaOrganizacji(s, kwota), 'zdarzenie', opis);
  const c = O.catering[o.catering];
  kasa(c.kasa, c.kasa > 0 ? 'Oszczędność na grillu' : 'Grill, bigos i ciasta');
  if (c.obrot) ksieguj(s, k, m.widzow * LIGI[k.poziom].kielbaski * c.obrot, 'kielbaski', 'Dodatkowy utarg z bufetu');
  if (c.kibice) zmienNastroj(s, c.kibice);
  const ochrona = O.ochrona[o.ochrona];
  kasa(ochrona.kasa, ochrona.kasa > 0 ? 'Oszczędność na ochronie' : 'Firma ochroniarska');
  const burda = szansa(r, szansaBurdy(s, m));
  const a = O.atrakcja[o.atrakcja];
  const wplyw = Math.round(losZakres(r, ...(a.wplyw ?? [0, 0])));
  if (o.atrakcja !== 'brak') {
    kasa(-a.koszt, OPIS_ATRAKCJI[o.atrakcja][0]);
    if (a.wplyw) { kasa(wplyw * swiezosc(s), 'Losy na loterię'); wiadomosc(s, wybierz(r, LOTERIA)); }
    zmienNastroj(s, (a.kibice ?? 0) * swiezosc(s));
  }
  if (burda) {
    kasa(-O.burda.grzywna, 'Grzywna za burdę');
    zmienNastroj(s, O.burda.kibice);
    k.reputacja = ogranicz(k.reputacja + O.burda.reputacja, 0, 100);
    wiadomosc(s, BURDA, 'zla');
  }
  s.organizacja = { ...o, ostatnia: o.atrakcja, atrakcja: 'brak' };
}

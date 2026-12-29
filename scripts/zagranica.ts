/** Kilka sezonów pracy w każdym kraju: siła ligi, kasa i miejsca. node scripts/zagranica.ts [sezony] */
import { KRAJE } from '../src/content/zagranica.ts';
import { LIGI } from '../src/config/ligi.ts';
import { silaKlubu } from '../src/sim/club/transfery.ts';
import { KRAJE_ID } from '../src/sim/model/typy.ts';
import { nowyRng } from '../src/sim/rng/rng.ts';
import { rozegrajTydzien } from '../src/sim/season/tydzien.ts';
import { mojKlub } from '../src/sim/stan.ts';
import { zastosujAkcje } from '../src/state/akcje.ts';
import { rozsadny, testowaGra } from './automat.ts';

const sezonow = Number(process.argv[2] ?? 3);
for (const kraj of KRAJE_ID) {
  const s = testowaGra(`kraj-${kraj}`);
  s.ekrany = [{ typ: 'propozycje', rok: 1998, klub: '', poziom: 8, oferty: [{ klub: 85, kraj, nazwa: '', poziom: 1, sila: 1, miejsce: 5, mnoznik: 1.4 }] }];
  zastosujAkcje(s, { typ: 'przyjmijPropozycje', nr: 0 });
  const p = mojKlub(s).poziom;
  const obcy = () => s.kluby.slice(80);
  const sila = () => (obcy().reduce((a, k) => a + silaKlubu(s, k), 0) / 10).toFixed(1);
  const r = nowyRng(1);
  const slad: string[] = [`${sila()}`];
  for (let i = 0; i < sezonow && !s.koniecGry && mojKlub(s).zagranica; i++) {
    const { rok } = s.sezon;
    while (s.sezon.rok === rok && !s.koniecGry) {
      rozsadny(s, r);
      const blad = rozegrajTydzien(s);
      if (blad) throw new Error(blad);
    }
    const w = s.kariera.at(-1)!;
    slad.push(`${w.miejsce}. ${w.wydarzenie} siła ligi ${sila()} my ${silaKlubu(s, mojKlub(s)).toFixed(1)} kasa ${mojKlub(s).saldo}`);
    if (s.ekrany.some((e) => e.typ === 'zwolnienie')) break;
    s.ekrany = [];
  }
  console.log(`${KRAJE[kraj].nazwa} (${LIGI[p].nazwa}, ${LIGI[p].sila}, przychód ${LIGI[p].przychod}): ${slad.join(' | ')}`);
}

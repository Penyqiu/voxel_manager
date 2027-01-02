import { useState } from 'react';
import { FINANSE } from '../../config/klub.ts';
import { LIGI } from '../../config/ligi.ts';
import { frekwencja, progBankructwa, przebiegKasy, zakresCeny } from '../../sim/club/finanse.ts';
import { prognoza } from '../../sim/club/prognoza.ts';
import { miejsceKlubu } from '../../sim/season/tabela.ts';
import type { StanGry } from '../../sim/model/typy.ts';
import { mojKlub, nazwaSezonu } from '../../sim/stan.ts';
import { useGra } from '../../state/gra.ts';
import { opisTygodnia, zl, zlZnak, liczba, tygodni, x1 } from '../format.ts';
import { Licznik, WykresLinii } from '../wykresy.tsx';
import { UmowaZeSponsorem } from '../warsztat.tsx';
import { Panel, Potwierdz, Przycisk } from '../wspolne.tsx';
import { Podstrony } from '../podstrony.tsx';

export function Finanse({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  const [pytaj, setPytaj] = useState(false);
  const k = mojKlub(s);
  const p = prognoza(s, k);
  const [min, max] = zakresCeny(k.poziom);
  const prog = progBankructwa(k.poziom);
  const sezon = s.transakcje.filter((t) => t.rok === s.sezon.rok && t.kategoria !== 'saldo');
  const grupy = new Map<string, number>();
  for (const t of sezon) {
    const nazwa = t.kategoria === 'bilety' ? 'Bilety' : t.kategoria === 'transfer' ? (t.kwota > 0 ? 'Sprzedaż zawodników' : 'Zakup zawodników') : t.kategoria === 'zdarzenie' ? 'Zdarzenia' : t.kategoria === 'stadion' ? 'Rozbudowa stadionu' : t.opis;
    grupy.set(nazwa, (grupy.get(nazwa) ?? 0) + t.kwota);
  }
  const wplywy = [...grupy].filter(([, x]) => x > 0).sort((a, b) => b[1] - a[1]);
  const koszty = [...grupy].filter(([, x]) => x < 0).sort((a, b) => a[1] - b[1]);
  const suma = (t: [string, number][]) => t.reduce((a, [, x]) => a + x, 0);
  const widzow = (cena: number) => frekwencja({ ...k, cenaBiletu: cena }, { miejsce: miejsceKlubu(s, k.id), miejsceRywala: 5, pogoda: 'chmury' });
  const powodPozyczki = s.pozyczkaUzyta ? 'Prezes pożycza tylko raz w grze.' : k.saldo >= 0 ? 'Prezes pożycza dopiero, gdy klub jest pod kreską.' : null;
  const blok = (tytul: string, t: [string, number][]) => (
    <div><h3>{tytul}: {zlZnak(suma(t))}</h3><table className="dane"><tbody>{t.map(([n, x]) => <tr key={n}><td>{n}</td><td className="kwota">{zlZnak(x)}</td></tr>)}</tbody></table>{!t.length && <p className="cichy">Jeszcze nic.</p>}</div>
  );
  return (
    <>
    <Podstrony klucz="finanse" strony={[
      ['Stan kasy', <div className="siatka finanse">
        <Panel tytul="Stan kasy">
          <p className={`saldo ${k.saldo < 0 ? 'minus' : ''}`}><Licznik x={k.saldo} format={zl} odZera /></p>
          <p>Prognoza na koniec sezonu: <b className={p.saldo < 0 ? 'minus' : ''}>{zl(p.saldo)}</b></p>
          <table className="dane"><tbody>{p.pozycje.map((x) => <tr key={x.opis}><td>{x.opis}</td><td className="kwota">{zlZnak(x.kwota)}</td></tr>)}</tbody></table>
          <p className="cichy">Puchary liczą się tylko tyle, ile wynosi szansa na grę w kolejnych rundach. Prognoza nie zgaduje transferów, budowy stadionu ani zdarzeń.</p>
          <p className="cichy">Bankructwo grozi, gdy dług przekracza {zl(-prog)} przez {FINANSE.tygodniDoBankructwa} tygodnie z rzędu.{s.tygodniePodProgiem > 0 && ` Zostało: ${tygodni(FINANSE.tygodniDoBankructwa - s.tygodniePodProgiem)}.`}</p>
          <Przycisk powod={powodPozyczki} onClick={() => setPytaj(true)}>Poproś prezesa o pożyczkę {zl(-prog)}</Przycisk>
          {s.pozyczka && <p>Do spłaty w sezonie {nazwaSezonu(s.pozyczka.splataW)}: {zl(s.pozyczka.kwota)}</p>}
        </Panel>
        <Panel tytul={`Sezon ${nazwaSezonu(s.sezon.rok)}: ${zlZnak(suma([...grupy]))}`}><div className="siatka dwie">{blok('Wpływy', wplywy)}{blok('Koszty', koszty)}</div></Panel>
      </div>],
      ['Sponsor i bilety', <div className="obok-siebie">
        <UmowaZeSponsorem s={s} />
        <Panel tytul="Cena biletu">
          <label className="wiersz-ust"><span><b>{k.cenaBiletu} zł</b>, zwykle w tej lidze {LIGI[k.poziom].bilet} zł</span>
            <input type="range" min={min} max={max} value={k.cenaBiletu} onChange={(e) => zrob({ typ: 'ustawCeneBiletu', cena: +e.target.value })} aria-label="Cena biletu" /></label>
          <p>Przy zwykłej pogodzie przyjdzie około {liczba(widzow(k.cenaBiletu))} osób. Wpływ z jednego meczu: około {zl(widzow(k.cenaBiletu) * (k.cenaBiletu + LIGI[k.poziom].kielbaski))}.</p>
          <p>Prognoza na koniec sezonu przy tej cenie: <b className={p.saldo < 0 ? 'minus' : ''}>{zl(p.saldo)}</b></p>
        </Panel>
      </div>],
      ['Wykres i operacje', <div className="obok-siebie">
        <Panel tytul="Kasa przez sezon"><WykresLinii nazwa="Stan kasy" zero punkty={przebiegKasy(s).map((x) => ({ x: x.tydzien, y: x.saldo, opis: `${opisTygodnia(x.tydzien)}: ${zl(x.saldo)}` }))} os={(y) => (Math.abs(y) >= 1e6 ? `${x1(y / 1e6)} mln` : Math.abs(y) >= 10_000 ? `${Math.round(y / 1000)} tys.` : liczba(y))} etykietaX={(x) => `tydz. ${x + 1}`} podpis={`Stan na koniec tygodnia, w złotych. Teraz ${zl(k.saldo)}.`} /></Panel>
        <Panel tytul="Ostatnie operacje">
          <div className="przewijane" tabIndex={0} role="region" aria-label="Lista operacji"><table className="dane"><tbody>{s.transakcje.slice(-60).reverse().map((t, i) => <tr key={i}><td>{nazwaSezonu(t.rok)}<small>{opisTygodnia(t.tydzien)}</small></td><td>{t.opis}</td><td className={`kwota ${t.kwota < 0 ? 'minus' : 'plus'}`}>{zlZnak(t.kwota)}</td></tr>)}</tbody></table></div>
        </Panel>
      </div>],
    ]} />
      {pytaj && <Potwierdz tytul="Wziąć pożyczkę?" tak="Biorę pożyczkę" tekst={`Prezes pożyczy ${zl(-prog)} jeden jedyny raz w grze. Spłata rozłoży się na cały następny sezon.`} naNie={() => setPytaj(false)} naTak={() => { setPytaj(false); zrob({ typ: 'wezPozyczke' }); }} />}
    </>
  );
}

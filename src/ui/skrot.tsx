import type { ReactNode } from 'react';
import type { KategoriaTransakcji, SkrotTygodnia } from '../sim/model/typy.ts';
import { CECHA, ile, opisTygodnia, x1, zlZnak } from './format.ts';
import { Panel } from './wspolne.tsx';

const KASA: Record<KategoriaTransakcji, string> = {
  saldo: 'saldo', bilety: 'bilety', kielbaski: 'kiełbaski', sponsor: 'sponsor', dotacja: 'dotacja', telewizja: 'telewizja', nagroda: 'nagrody', sedziowie: 'sędziowie', wyjazd: 'wyjazd',
  utrzymanie: 'utrzymanie boiska', sprzet: 'sprzęt i leczenie', premie: 'premie', pensje: 'pensje', czynsz: 'czynsz', transfer: 'transfery', stadion: 'stadion', zdarzenie: 'zdarzenia', pozyczka: 'pożyczka', trener: 'trener', sztab: 'sztab',
};
const NAJWYZEJ = 5;

/** Strzałka i znak mówią to samo co kolor. */
const Zmiana = ({ dobra, children }: { dobra: boolean; children: ReactNode }) => <span className={dobra ? 'plus' : 'minus'}>{dobra ? '▲' : '▼'} {children}</span>;

/** Najważniejsze zmiany w jednej linijce. */
export function naglowekSkrotu(k: SkrotTygodnia): string {
  const w = k.cechy.filter((c) => c.na > c.z).length;
  return [
    `kasa ${zlZnak(k.kasa)}`,
    k.miejsce[0] !== k.miejsce[1] && `miejsce ${k.miejsce[0]} → ${k.miejsce[1]}`,
    w > 0 && ile(w, 'cecha w górę', 'cechy w górę', 'cech w górę'),
    k.urazy.length > 0 && ile(k.urazy.length, 'nowy uraz', 'nowe urazy', 'nowych urazów'),
  ].filter(Boolean).join(', ');
}

/** Co się zmieniło przez ostatni tydzień. Otwiera się w skrzynce. */
export function SkrotPanel({ skrot: k }: { skrot: SkrotTygodnia }) {
  const ludzie = <T extends { nazwa: string; z: number; na: number }>(tytul: string, t: T[], opis: (x: T) => string) => t.length > 0 && (
    <div><h3>{tytul}</h3><ul className="krotka">{t.slice(0, NAJWYZEJ).map((x, i) => <li key={i}>{x.nazwa} <Zmiana dobra={x.na > x.z}>{opis(x)}</Zmiana></li>)}{t.length > NAJWYZEJ && <li className="cichy">i jeszcze {t.length - NAJWYZEJ}</li>}</ul></div>
  );
  const para = (nazwa: string, [a, b]: readonly [number, number], dobra: boolean) => a !== b && <li>{nazwa} <Zmiana dobra={dobra}>{a} → {b}</Zmiana></li>;
  return (
    <Panel tytul="Co się zmieniło" klasa="skrot-tygodnia" obok={<span className="cichy">{opisTygodnia(k.tydzien)}</span>}>
      <div className="siatka-skrotu">
        <div><h3>Klub</h3><ul className="krotka">
          <li>Kasa {k.kasa ? <Zmiana dobra={k.kasa > 0}>{zlZnak(k.kasa)}</Zmiana> : 'bez zmian'}</li>
          {k.pozycje.map(([co, x]) => <li key={co} className="cichy">{KASA[co]} {zlZnak(x)}</li>)}
          {para('Miejsce w lidze', k.miejsce, k.miejsce[1] < k.miejsce[0])}
          {para('Nastrój kibiców', k.kibice, k.kibice[1] > k.kibice[0])}
          {para('Zaufanie zarządu', k.zaufanie, k.zaufanie[1] > k.zaufanie[0])}
        </ul></div>
        {ludzie('Umiejętności', k.cechy, (x) => `${CECHA[x.cecha].toLowerCase()} ${x.z} → ${x.na}`)}
        {ludzie('Forma', k.forma, (x) => `${x1(x.z)} → ${x1(x.na)}`)}
        {ludzie('Morale', k.morale, (x) => `${x.z} → ${x.na}`)}
        {(k.urazy.length > 0 || k.wrocili.length > 0) && <div><h3>Zdrowie</h3><ul className="krotka">{k.urazy.map((x) => <li key={x}>{x} <Zmiana dobra={false}>kontuzja</Zmiana></li>)}{k.wrocili.map((x) => <li key={x}>{x} <Zmiana dobra>znów zdrowy</Zmiana></li>)}</ul></div>}
      </div>
    </Panel>
  );
}

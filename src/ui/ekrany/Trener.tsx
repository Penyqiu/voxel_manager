import { OPIS_UMIEJETNOSCI } from '../../content/trener.ts';
import { UMIEJETNOSCI, type StanGry } from '../../sim/model/typy.ts';
import { useGra } from '../../state/gra.ts';
import { ile } from '../format.ts';
import { Panel } from '../wspolne.tsx';

export function TrenerEkran({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  const { punkty, umiejetnosci } = s.trener;
  return (
    <Panel tytul="Rozwój trenera" obok={<b>{ile(punkty, 'punkt', 'punkty', 'punktów')} do wydania</b>}>
      <p className="cichy">Po każdym sezonie dostajesz jeden punkt nauki. Umiejętności zostają z Tobą także po zmianie klubu, a wyboru nie da się cofnąć.</p>
      <div className="wybory umiejetnosci">{UMIEJETNOSCI.map((u) => {
        const ma = umiejetnosci.includes(u);
        return (
          <button type="button" key={u} aria-pressed={ma} aria-disabled={ma || punkty < 1 || undefined} onClick={() => { if (!ma && punkty > 0) zrob({ typ: 'nauczTrenera', umiejetnosc: u }); }}>
            <strong>{OPIS_UMIEJETNOSCI[u].nazwa}</strong><span>{OPIS_UMIEJETNOSCI[u].opis}</span>
            <small>{ma ? 'Już to umiesz' : punkty ? 'Naucz się za 1 punkt' : 'Potrzebny punkt po sezonie'}</small>
          </button>
        );
      })}</div>
    </Panel>
  );
}

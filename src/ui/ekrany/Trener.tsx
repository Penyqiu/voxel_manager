import { OPIS_UMIEJETNOSCI } from '../../content/trener.ts';
import { useState } from 'react';
import { OPIS_ZAKUPU } from '../../content/otoczenie.ts';
import { kosztGrilla, ma, pensjaTrenera, powodBrakuGrilla, powodBrakuPodwyzki, szansaPodwyzki } from '../../sim/club/otoczenie.ts';
import { UMIEJETNOSCI, ZAKUPY, type StanGry } from '../../sim/model/typy.ts';
import { useGra } from '../../state/gra.ts';
import { ile, zl } from '../format.ts';
import { Panel, Przycisk } from '../wspolne.tsx';

function Portfel({ s }: { s: StanGry }) {
  const { zrob, powiedz } = useGra();
  const [kwota, setKwota] = useState('');
  const mam = s.portfel.gotowka;
  const x = Math.floor(Number(kwota));
  return (
    <Panel tytul="Prywatny portfel" obok={<b>{zl(mam)}</b>}>
      <p>Klub płaci Ci {zl(pensjaTrenera(s))} za sezon, w ratach co tydzień. Po awansie prezes dokłada premię. To Twoje pieniądze: zostają z Tobą także po zmianie klubu.</p>
      <div className="w-rzedzie lewo">
        <Przycisk powod={powodBrakuPodwyzki(s)} onClick={() => { const w = zrob({ typ: 'poprosOPodwyzke' }); if (!w.blad) powiedz(w.zgoda ? 'Jest podwyżka!' : 'Zarząd odmówił i trochę się skrzywił.', w.zgoda ? 'dobry' : 'zly'); }}>Poproś o podwyżkę (szansa {Math.round(szansaPodwyzki(s) * 100)}%)</Przycisk>
        <Przycisk powod={powodBrakuGrilla(s)} onClick={() => { if (!zrob({ typ: 'grill' }).blad) powiedz('Kiełbasa zniknęła w kwadrans. Humory dopisują.'); }}>Postaw drużynie grilla: {zl(kosztGrilla(s))}, morale +5</Przycisk>
      </div>
      <form className="wplata" onSubmit={(e) => { e.preventDefault(); if (x > 0 && !zrob({ typ: 'wplacDoKlubu', kwota: x }).blad) setKwota(''); }}>
        <label>Wpłać do kasy klubu (zł)<input type="number" min={1} max={mam} value={kwota} onChange={(e) => setKwota(e.target.value)} /></label>
        <button type="submit" disabled={!(x > 0 && x <= mam)}>Wpłać</button>
      </form>
      <h3>Na co wydać</h3>
      <div className="wybory umiejetnosci zakupy">{ZAKUPY.map((z) => {
        const o = OPIS_ZAKUPU[z];
        const kupione = ma(s, z);
        const stac = mam >= o.cena;
        return (
          <button type="button" key={z} aria-pressed={kupione} aria-disabled={kupione || !stac || undefined} onClick={() => { if (!kupione && stac) zrob({ typ: 'kup', zakup: z }); }}>
            <strong>{o.nazwa}</strong><span>{o.opis}</span><small>{kupione ? 'Kupione' : stac ? `Kup za ${zl(o.cena)}` : `${zl(o.cena)}, brakuje ${zl(o.cena - mam)}`}</small>
          </button>
        );
      })}</div>
    </Panel>
  );
}

export function TrenerEkran({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  const { punkty, umiejetnosci } = s.trener;
  return (<div className="kolumna">
    <Panel tytul="Rozwój trenera" obok={<b>{ile(punkty, 'punkt', 'punkty', 'punktów')} do wydania</b>}>
      <p className="cichy">Po każdym sezonie dostajesz jeden punkt nauki, a kolejne dają kursy z prywatnego portfela. Umiejętności zostają z Tobą także po zmianie klubu, a wyboru nie da się cofnąć.</p>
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
    <Portfel s={s} />
  </div>);
}

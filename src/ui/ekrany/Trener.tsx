import { Paszport } from '../paszport.tsx';
import { OPIS_UMIEJETNOSCI } from '../../content/trener.ts';
import { useState } from 'react';
import { OPIS_ZAKUPU } from '../../content/otoczenie.ts';
import { kosztGrilla, ma, pensjaTrenera, powodBrakuGrilla, powodBrakuPodwyzki, szansaPodwyzki } from '../../sim/club/otoczenie.ts';
import { UMIEJETNOSCI, ZAKUPY, type StanGry } from '../../sim/model/typy.ts';
import { jezyk, kosztLekcji, zrozumienie } from '../../sim/club/jezyk.ts';
import { JEZYK } from '../../config/zagranica.ts';
import { klub, mojKlub, pelnaNazwa } from '../../sim/stan.ts';
import { useGra } from '../../state/gra.ts';
import { ile, zl } from '../format.ts';
import { Panel, Pasek, Przycisk } from '../wspolne.tsx';
import { Podstrony } from '../podstrony.tsx';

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

/** Język szatni. Tylko za granicą. */
function Jezyk({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  const kraj = mojKlub(s).zagranica;
  if (!kraj) return null;
  const x = jezyk(s);
  const brak = s.portfel.gotowka < kosztLekcji(s) ? 'Nie masz tylu prywatnych pieniędzy.' : null;
  return (
    <Panel tytul="Język szatni" obok={<b>{Math.round(x)} na 100</b>}>
      <Pasek x={x} opis="Znajomość języka" />
      <p>{x < 30 ? 'Znasz słowa „piłka” i „rachunek”.' : x < JEZYK.slabo ? 'Dogadasz się na rynku, ale w szatni wciąż ktoś tłumaczy.' : x < 100 ? 'Szatnia rozumie prawie wszystko, żarty też.' : 'Mówisz jak miejscowy.'} Rozmowa w przerwie działa teraz z mocą {Math.round(zrozumienie(s) * 100)}%. Język poprawia się sam, a z lekcjami trzy razy szybciej.</p>
      {x < 100 && (s.lekcje ? <button type="button" onClick={() => zrob({ typ: 'ustawLekcje', tak: false })}>Przerwij lekcje ({zl(kosztLekcji(s))} tygodniowo)</button>
        : <Przycisk powod={brak} onClick={() => zrob({ typ: 'ustawLekcje', tak: true })}>Bierz lekcje: {zl(kosztLekcji(s))} tygodniowo z Twojego portfela</Przycisk>)}
    </Panel>
  );
}

export function TrenerEkran({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  const { punkty, umiejetnosci } = s.trener;
  return (<Podstrony klucz="trener" strony={[
    ['Rozwój', <div className="kolumna">
    <Panel tytul="Nazwisko na rynku" obok={<b>Renoma: {Math.round(s.renoma)} na 100</b>}>
      <p>{s.renoma >= 60 ? 'Prezesi większych klubów mają Twój numer w notesie.' : s.renoma >= 30 ? 'Czasem ktoś pyta o Ciebie w okręgu.' : 'Na razie znają Cię głównie sąsiedzi.'} Im lepsza renoma, tym częściej latem i zimą dzwonią inne kluby. Budują ją awanse, puchary i spełnione cele, a psują spadki i zwolnienia.</p>
      {s.dawneKluby.length > 0 && <p className="cichy">Dawne kluby: {s.dawneKluby.map((id) => pelnaNazwa(klub(s, id))).join(', ')}.</p>}
    </Panel>
    <Jezyk s={s} />
    <Panel tytul="Rozwój trenera" klasa={punkty > 0 && umiejetnosci.length < UMIEJETNOSCI.length ? 'czeka' : ''} obok={<b>{ile(punkty, 'punkt', 'punkty', 'punktów')} do wydania</b>}>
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
    </div>, umiejetnosci.length < UMIEJETNOSCI.length ? punkty : 0],
    ['Prywatny portfel', <Portfel s={s} />],
    ['Paszport', <Paszport s={s} />],
  ]} />);
}

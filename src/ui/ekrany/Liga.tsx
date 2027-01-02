import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AWANSUJE, KLUBOW_W_LIDZE, KOLEJEK, LIGI, SPADA } from '../../config/ligi.ts';
import { nazwaZawodnika } from '../../sim/model/zawodnik.ts';
import { silaKlubu } from '../../sim/club/transfery.ts';
import type { Kraj, Mecz, Poziom, StanGry } from '../../sim/model/typy.ts';
import { meczeKolejki } from '../../sim/season/terminarz.ts';
import { miejscaPoKolejkach, poprzednieMiejsca, strzelcy, tabelaLigi, type WierszTabeli } from '../../sim/season/tabela.ts';
import { nazwaLigi, klub, kolejkaTygodnia, mojKlub, najnizszaLiga, najwyzszaLiga, pelnaNazwa } from '../../sim/stan.ts';
import { x1, liczba } from '../format.ts';
import { bezRuchu } from '../../state/ustawienia.ts';
import { Herb } from '../herb.tsx';
import { WykresLinii } from '../wykresy.tsx';
import { Okno, Panel, Zakladki, ZnakPozycji } from '../wspolne.tsx';
import { silaZawodnika } from '../../sim/model/zawodnik.ts';
import { PucharZagraniczny } from './Europa.tsx';
import { LigiZagraniczne } from './Zagranica.tsx';
import { nazwaPucharu } from '../../sim/season/puchar.ts';
import { PucharGminny } from './Puchar.tsx';

/** Znak i słowo strefy: kolor jest tylko dodatkiem. */
export function strefa(poziom: Poziom, miejsce: number, kraj?: Kraj): { znak: string; opis: string; klasa: string } | null {
  const liga = { poziom, zagranica: kraj };
  if (najwyzszaLiga(liga) && miejsce === 1) return { znak: '★', opis: 'mistrz', klasa: 'awans' };
  if (!najwyzszaLiga(liga) && miejsce <= AWANSUJE) return { znak: '▲', opis: 'awans', klasa: 'awans' };
  if (!najnizszaLiga(liga) && miejsce > KLUBOW_W_LIDZE - SPADA) return { znak: '▼', opis: 'spadek', klasa: 'spadek' };
  if (poziom === 8 && !kraj && miejsce === KLUBOW_W_LIDZE) return { znak: '!', opis: 'kara', klasa: 'spadek' };
  return null;
}

/** Tabele, których przetasowanie gracz już widział. */
const widziane = new Set<string>();

export function TabelaLigowa({ s, poziom, kraj, wiersze, skrocona, wybierz }: { s: StanGry; poziom: Poziom; kraj?: Kraj | undefined; wiersze: WierszTabeli[]; skrocona?: boolean; wybierz?: (id: number) => void }) {
  const ukarany = klub(s, s.sezon.karaKlub ?? s.klubGracza);
  const przedtem = useMemo(() => poprzednieMiejsca(s, poziom, kraj), [s, poziom, kraj]);
  const cialo = useRef<HTMLTableSectionElement>(null);
  const klucz = `${s.seed}|${s.sezon.rok}|${poziom}|${kraj ?? ''}|${wiersze.reduce((a, w) => a + w.mecze, 0)}|${skrocona ? 1 : 0}`;
  // Pierwszy raz po kolejce kluby przesuwają się ze starych miejsc na nowe.
  useLayoutEffect(() => {
    if (widziane.has(klucz) || !przedtem.size) return;
    widziane.add(klucz);
    if (bezRuchu()) return;
    const w = [...(cialo.current?.rows ?? [])];
    w.forEach((tr, i) => {
      const stare = w[(przedtem.get(Number(tr.dataset.klub)) ?? i + 1) - 1];
      const dy = stare ? stare.offsetTop - tr.offsetTop : 0;
      if (dy) tr.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 900, delay: 250, easing: 'cubic-bezier(.3, .8, .3, 1)', fill: 'backwards' });
    });
  }, [klucz, przedtem]);
  return (
    <div className="tabela">
      <p className="pasek-tabeli"><span>{nazwaLigi({ poziom, zagranica: kraj })}</span><span>tabela</span></p>
      <table>
        <thead><tr><th scope="col">M</th><th scope="col" className="lewo">Klub</th><th scope="col"><abbr title="Mecze">Me</abbr></th>{!skrocona && <><th scope="col"><abbr title="Wygrane">W</abbr></th><th scope="col"><abbr title="Remisy">R</abbr></th><th scope="col"><abbr title="Porażki">P</abbr></th><th scope="col">Bramki</th></>}<th scope="col">Pkt</th><th scope="col" className="lewo">Strefa</th></tr></thead>
        <tbody ref={cialo}>
          {wiersze.map((w, i) => {
            const k = klub(s, w.klub);
            const st = strefa(poziom, i + 1, kraj);
            const zmiana = (przedtem.get(w.klub) ?? i + 1) - i - 1;
            return (
              <tr key={w.klub} data-klub={w.klub} className={`${w.klub === s.klubGracza ? 'moj' : ''} ${st?.klasa ?? ''}`}>
                <td>{i + 1}{zmiana !== 0 && <i className={`ruch-w-tabeli ${zmiana > 0 ? 'plus' : 'minus'}`} title={`Przed kolejką: ${i + 1 + zmiana}. miejsce`}>{zmiana > 0 ? '▴' : '▾'}</i>}</td>
                <td className="lewo"><span className="z-herbem"><Herb k={k} barwy={k.barwy} rozmiar={20} />{wybierz ? <button type="button" onClick={() => wybierz(w.klub)}>{pelnaNazwa(k)}</button> : skrocona ? k.nazwa : pelnaNazwa(k)}</span></td>
                <td>{w.mecze}</td>
                {!skrocona && <><td>{w.wygrane}</td><td>{w.remisy}</td><td>{w.porazki}</td><td>{w.goleZa}:{w.golePrzeciw}</td></>}
                <td className="pkt">{w.punkty}</td>
                <td className="lewo strefa">{st && `${st.znak} ${st.opis}`}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {s.sezon.kara > 0 && poziom === ukarany.poziom && kraj === ukarany.zagranica && <p>{ukarany.nazwa}: odjęte punkty za korupcję: {s.sezon.kara}.</p>}
      {!skrocona && poziom === 8 && !kraj && <p>! kara: ostatni klub traci część pieniędzy od sponsora i reputację. Dwa razy z rzędu oznacza rozwiązanie.</p>}
    </div>
  );
}

const wynik = (m: Mecz): string => (m.wynik ? `${m.wynik[0]}:${m.wynik[1]}${m.walkower ? ' wo.' : ''}` : '-:-');

export function Liga({ s }: { s: StanGry }) {
  const moj = mojKlub(s);
  const [poziom, setPoziom] = useState<Poziom>(moj.poziom);
  const [puchar, setPuchar] = useState<false | 'gminny' | 'europa' | 'zagranica'>(moj.zagranica ? 'zagranica' : false);
  const nast = kolejkaTygodnia(s.sezon.tydzien);
  const ostatnia = Math.max(0, ...s.sezon.mecze.filter((m) => m.wynik).map((m) => m.kolejka));
  const [kolejka, setKolejka] = useState(ostatnia || nast || 1);
  const [karta, setKarta] = useState<number | null>(null);
  const krol = strzelcy(s, poziom, 10);
  return (
    <>
      <Zakladki nazwa="Poziom rozgrywek" opcje={[...([8, 7, 6, 5, 4, 3, 2, 1] as const).map((p) => [p, `${LIGI[p].nazwa}${p === moj.poziom && !moj.zagranica ? ' (nasza)' : ''}`] as const), [0, nazwaPucharu(s)] as const, [-1, 'Europa'] as const, [-2, moj.zagranica ? 'Zagranica (nasza)' : 'Zagranica'] as const]} wybrana={puchar === 'zagranica' ? -2 : puchar === 'europa' ? -1 : puchar ? 0 : poziom} ustaw={(x) => { setPuchar(x === 0 ? 'gminny' : x === -1 ? 'europa' : x === -2 ? 'zagranica' : false); if (x > 0) setPoziom(x as Poziom); }} />
      {puchar === 'zagranica' ? <LigiZagraniczne s={s} wybierz={setKarta} /> : puchar === 'europa' ? <PucharZagraniczny s={s} /> : puchar ? <PucharGminny s={s} /> : <div className="siatka liga">
        <div className="kolumna"><TabelaLigowa s={s} poziom={poziom} wiersze={tabelaLigi(s, poziom)} wybierz={setKarta} />
          {poziom === moj.poziom && !moj.zagranica && ostatnia > 1 && <Panel tytul="Nasza droga przez sezon"><WykresLinii nazwa="Miejsce po kolejkach" odwrocona od={1} doo={KLUBOW_W_LIDZE} punkty={miejscaPoKolejkach(s, moj.id).map((x) => ({ x: x.kolejka, y: x.miejsce, opis: `Kolejka ${x.kolejka}: ${x.miejsce}. miejsce` }))} os={(y) => `${y}.`} etykietaX={String} podpis="Miejsce w tabeli po każdej kolejce. Wyżej znaczy lepiej." /></Panel>}
        </div>
        <div className="kolumna">
          <div className="tabela">
            <p className="pasek-tabeli"><button type="button" aria-label="Poprzednia kolejka" disabled={kolejka <= 1} onClick={() => setKolejka(kolejka - 1)}>◄</button><span>Kolejka {kolejka} z {KOLEJEK}</span><button type="button" aria-label="Następna kolejka" disabled={kolejka >= KOLEJEK} onClick={() => setKolejka(kolejka + 1)}>►</button></p>
            <table><tbody>{meczeKolejki(s.sezon.mecze, kolejka, poziom).map((m) => (
              <tr key={m.id} className={m.dom === moj.id || m.gosc === moj.id ? 'moj' : ''}><td className="lewo">{pelnaNazwa(klub(s, m.dom))}</td><td className="pkt">{wynik(m)}</td><td className="lewo">{pelnaNazwa(klub(s, m.gosc))}</td></tr>
            ))}</tbody></table>
          </div>
          <div className="tabela">
            <p className="pasek-tabeli"><span>Najlepsi strzelcy</span><span>{LIGI[poziom].nazwa}</span></p>
            {krol.length ? <table><tbody>{krol.map((w) => <tr key={w.zawodnik} className={w.klub === moj.id ? 'moj' : ''}><td className="pkt">{w.gole}</td><td className="lewo">{nazwaZawodnika(s.zawodnicy[w.zawodnik]!)}</td><td className="lewo">{klub(s, w.klub).nazwa}</td></tr>)}</tbody></table> : <p>Jeszcze nikt nie trafił.</p>}
          </div>
        </div>
      </div>}
      {karta !== null && <KartaKlubu s={s} id={karta} zamknij={() => setKarta(null)} />}
    </>
  );
}

function KartaKlubu({ s, id, zamknij }: { s: StanGry; id: number; zamknij: () => void }) {
  const k = klub(s, id);
  const mecze = s.sezon.mecze.filter((m) => m.dom === id || m.gosc === id).sort((a, b) => a.kolejka - b.kolejka);
  const naj = k.kadra.map((x) => s.zawodnicy[x]!).sort((a, b) => silaZawodnika(b) - silaZawodnika(a)).slice(0, 5);
  return (
    <Okno tytul={pelnaNazwa(k)} zamknij={zamknij} szerokie>
      <div className="siatka dwie">
        <div>
          <p className="z-buzia"><Herb k={k} barwy={k.barwy} rozmiar={64} /> {nazwaLigi(k)}, siła {x1(silaKlubu(s, k))}, reputacja {Math.round(k.reputacja)}, mistrzostwa: {k.tytuly}</p>
          <Panel tytul="Najlepsi zawodnicy"><ul className="krotka">{naj.map((z) => <li key={z.id}><ZnakPozycji p={z.pozycja} /> {nazwaZawodnika(z)}, {z.wiek} l.</li>)}</ul></Panel>
          {k.historia.length > 0 && <Panel tytul="Ostatnie sezony"><ul className="krotka">{k.historia.slice(-6).reverse().map((h) => <li key={h.rok}>{h.rok}: {nazwaLigi({ poziom: h.poziom, zagranica: k.zagranica })}, {h.miejsce}. miejsce, {liczba(h.punkty)} pkt</li>)}</ul></Panel>}
        </div>
        <div className="tabela"><p className="pasek-tabeli"><span>Terminarz</span></p>
          <table><tbody>{mecze.map((m) => <tr key={m.id}><td>{m.kolejka}</td><td>{m.dom === id ? 'dom' : 'wyj.'}</td><td className="lewo">{pelnaNazwa(klub(s, m.dom === id ? m.gosc : m.dom))}</td><td className="pkt">{wynik(m)}</td></tr>)}</tbody></table>
        </div>
      </div>
    </Okno>
  );
}

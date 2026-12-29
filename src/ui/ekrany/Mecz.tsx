import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LIGI } from '../../config/ligi.ts';
import { TRANSMISJA } from '../../config/transmisja.ts';
import { MIEJSCA } from '../../config/mecz.ts';
import { dzwiek } from '../../audio/dzwiek.ts';
import { frekwencja, naWynajetym } from '../../sim/club/finanse.ts';
import { OPIS_CHARAKTERU } from '../../content/ludzie.ts';
import { OPIS_OKRZYKU, OPIS_TONU } from '../../content/lawka.ts';
import { OPIS_MURAWY, OPIS_SEDZIEGO } from '../../content/sezon.ts';
import { TEKSTY_MOMENTOW } from '../../content/momenty.ts';
import { PUCHARY_EUROPY, RUNDY_EUROPY } from '../../content/kariera.ts';
import { widzowieEuropy } from '../../sim/season/europa.ts';
import { moznaZmienic, ZE_ZMIANA } from '../../sim/match/momenty.ts';
import { minuta, szansaProtestu } from '../../sim/match/silnik.ts';
import { jestDerby } from '../../sim/season/derby.ts';
import { RUNDY, widzowiePucharu } from '../../sim/season/puchar.ts';
import { DERBY } from '../../config/klub.ts';
import { meczGracza } from '../../sim/season/tydzien.ts';
import { miejsceKlubu } from '../../sim/season/tabela.ts';
import { FORMACJE, OKRZYKI, TONY, type Barwy, type Klub, type SposobRzutu, type StanGry, type Taktyka, type ZdarzenieMeczu } from '../../sim/model/typy.ts';
import { nazwaZawodnika, silaZawodnika } from '../../sim/model/zawodnik.ts';
import { kodObrony, kodStrzalu, ulubiona } from '../../sim/match/rzuty.ts';
import { MIEJSCE_RZUTU, SPOSOB_RZUTU, W_STRONE } from '../../content/rzuty.ts';
import { jakZabladzil, zagubiony } from '../../sim/club/podroz.ts';
import { klub, pelnaNazwa } from '../../sim/stan.ts';
import { komentarz } from '../../state/komentarz.ts';
import { useGra } from '../../state/gra.ts';
import type { Transmisja } from '../../state/transmisja.ts';
import { OPIS_TRENERA } from '../../content/otoczenie.ts';
import { trenerRywala, znamyTrenera } from '../../sim/season/trenerzy.ts';
import { bezRuchu, useUstawienia } from '../../state/ustawienia.ts';
import { nazwiskaLudzi, oprawaMeczu, wygladLudzi, wygladPilkarza } from '../../state/widokMeczu.ts';
import { polozenie } from '../../state/ustawienie.ts';
import { zdjecie } from '../../view3d/figurka.ts';
import { maWebGL, type Kamera, type Scena } from '../../view3d/scena.ts';
import { liczba } from '../format.ts';
import { Plotno, type Pomiar } from '../Plotno.tsx';
import { Herb } from '../herb.tsx';
import { AkcjaNaBoisku } from '../Akcja.tsx';
import { Koszulka, Zakladki, ZnakPozycji } from '../wspolne.tsx';
import { MapaStrzalow, PrzebiegPrzewagi } from '../wykresy.tsx';
import { Buzia, Znak } from '../obrazki.tsx';
import { LawkaTrenera } from '../zarzad.tsx';
import { SzeptAsystenta } from '../zycie.tsx';
import { Porownanie } from './Raport.tsx';
import { Suwaki } from './Taktyka.tsx';

const IKONA: Partial<Record<ZdarzenieMeczu['typ'], string>> = { gol: 'GOL', zolta: 'ŻÓŁTA', czerwona: 'CZERWONA', kontuzja: 'URAZ', zmiana: 'ZMIANA', karny: 'KARNY', okrzyk: 'ŁAWKA', lawka: 'ŁAWKA', rozmowa: 'SZATNIA', moment: 'DECYZJA', karnyGol: 'TRAFIONY', karnyPudlo: 'NIETRAFIONY' };

function zagraj(z: ZdarzenieMeczu, ja: 0 | 1): void {
  if (z.typ === 'gol' || z.typ === 'karnyGol') { dzwiek.siatka(); dzwiek.tlumEmocje(z.druzyna === ja ? 1 : 0.6, 4); } else if (z.typ === 'obrona' || z.typ === 'pudlo' || z.typ === 'karnyPudlo') { if (z.slupek) dzwiek.slupek(); dzwiek.tlumEmocje(z.slupek ? 0.8 : 0.45, 1.2); }
  else if (z.typ === 'poczatek') dzwiek.gwizdek(); else if (z.typ === 'przerwa') dzwiek.gwizdek(2); else if (z.typ === 'koniec') dzwiek.gwizdek(3);
  else if (z.typ === 'faul' || z.typ === 'spalony' || z.typ === 'karny' || z.typ === 'seria') dzwiek.gwizdek();
}

export function MeczEkran() {
  const { stan, mecz } = useGra();
  if (!stan || !mecz) return null;
  return <Widok key={`${stan.sezon.rok}-${stan.sezon.tydzien}-${meczGracza(stan)?.id}`} s={stan} t={mecz} />;
}

function Widok({ s, t }: { s: StanGry; t: Transmisja }) {
  const { zakonczMecz, liczy } = useGra();
  const u = useUstawienia();
  const m = meczGracza(s)!;
  const ja = t.strona;
  const [, odswiez] = useState(0);
  const [kamera, setKamera] = useState<Kamera>('tv');
  const [zakladka, setZakladka] = useState<'relacja' | 'staty' | 'trener'>('relacja');
  const [bez3d, setBez3d] = useState(() => u.grafika === 'tekst' || !maWebGL());
  const [pomiar, setPomiar] = useState<Pomiar | null>(null);
  const scena = useRef<Scena | null>(null);
  const podpisPilki = useRef<HTMLParagraphElement>(null);
  const [dymek, setDymek] = useState<'okrzyki' | 'lawka' | null>(null);
  const pamiec = useRef({ wersja: -1, ciecia: 0, zdarzen: 0, os: null as unknown, akcja: 0 });
  const oprawa = useMemo(() => oprawaMeczu(s, m), [s, m]);
  const widzow = useMemo(() => {
    const d = klub(s, m.dom);
    if (m.europa) return widzowieEuropy(s, m);
    if (m.puchar) return widzowiePucharu(s, m);
    return frekwencja(d, { mnoznik: jestDerby(s, m) ? DERBY.frekwencja : 1, miejsce: miejsceKlubu(s, d.id), miejsceRywala: miejsceKlubu(s, m.gosc), pogoda: oprawa.pogoda });
  }, [s, m, oprawa]);
  const opcje = useMemo(() => ({
    stadion: oprawa.stadion, budowa: oprawa.budowa, pora: oprawa.pora, pogoda: oprawa.pogoda, swiatlo: oprawa.swiatlo, derby: oprawa.derby, murawa: oprawa.murawa, transparenty: oprawa.transparenty, wies: oprawa.wies, widzow,
    barwyGospodarza: klub(s, m.dom).barwy, ludzie: wygladLudzi(s, t.stan, oprawa.barwy), jakosc: u.grafika === 'niska' ? 'niska' as const : 'wysoka' as const,
    nazwiska: nazwiskaLudzi(s, t.stan), spokojnie: !u.animacje || bezRuchu(),
  }), [oprawa, widzow, s, m, t, u.grafika, u.animacje]);

  /** Jeden krok odtwarzania: czas, dźwięki i odświeżenie napisów tylko wtedy, gdy coś się zmieniło. */
  const krok = useCallback((dt: number) => {
    const p = pamiec.current;
    t.tik(dt);
    if (scena.current) scena.current.etykieta = podpisPilki.current;
    const w = t.widok();
    if (w.os !== p.os) { p.os = w.os; p.akcja = 0; }
    while (w.os && !w.powtorka && p.akcja < w.os.akcje.length && w.os.akcje[p.akcja]!.t <= w.t) {
      const a = w.os.akcje[p.akcja++]!;
      if (a.typ === 'podanie' || a.typ === 'glowka') dzwiek.kopniecie(); else if (a.typ === 'strzal' || a.typ === 'wolej' || a.typ === 'wybicie') dzwiek.kopniecie(true);
    }
    for (; p.zdarzen < t.zdarzenia.length; p.zdarzen++) {
      const z = t.zdarzenia[p.zdarzen]!;
      if (!t.waznyTryb || (z.typ !== 'faul' && z.typ !== 'spalony')) zagraj(z, ja);
      if (z.typ === 'gol') scena.current?.gol(z.druzyna); else if (z.slupek) scena.current?.uderz();
    }
    if (t.ciecia !== p.ciecia) { p.ciecia = t.ciecia; scena.current?.ciecie(); }
    if (t.wersja !== p.wersja) { p.wersja = t.wersja; odswiez((x) => x + 1); }
    return w;
  }, [t, ja]);

  useEffect(() => {
    if (!bez3d) return;
    t.bezObrazu();
    let ostatni = performance.now();
    const i = setInterval(() => { const n = performance.now(); krok(Math.min(0.5, (n - ostatni) / 1000)); ostatni = n; }, 80);
    return () => clearInterval(i);
  }, [bez3d, krok, t]);
  useEffect(() => { dzwiek.tlumStart(widzow); return () => dzwiek.tlumStop(); }, [widzow]);

  const pauza = useCallback((x: boolean) => { t.pauza = x; odswiez((n) => n + 1); }, [t]);
  const tempo = useCallback((x: 1 | 2 | 4) => { t.predkosc = x; u.ustaw({ predkosc: x }); odswiez((n) => n + 1); }, [t, u]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || (e.target instanceof Element && e.target.closest('input,select,textarea'))) return;
      const przycisk = e.target instanceof Element && e.target.closest('button');
      if (e.key === ' ' && !przycisk) { e.preventDefault(); pauza(!t.pauza); } else if (e.key === 'p') pauza(!t.pauza);
      else if (e.key === '1') tempo(1); else if (e.key === '2') tempo(2); else if (e.key === '4') tempo(4);
      else if (e.key === 's') { t.pomin(); odswiez((n) => n + 1); } else if (e.key === 'Escape') setDymek(null); else if (e.key === 'k') setKamera((k) => (k === 'tv' ? 'taktyka' : 'tv'));
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [t, pauza, tempo]);
  useEffect(() => { if (scena.current) scena.current.kamera = kamera; }, [kamera, bez3d]);

  const okrzyk = t.stan.druzyny[ja].okrzyk;
  const czekaOkrzyk = t.decyzje.find((x) => t.czeka(x) && x.okrzyk)?.okrzyk;
  const zostaloOkrzykow = t.stan.druzyny[ja].okrzykow - (czekaOkrzyk ? 1 : 0);
  const tytul = m.europa ? `${PUCHARY_EUROPY[s.europa!.typ].nazwa}, ${RUNDY_EUROPY[m.kolejka]}` : m.puchar ? `Puchar gminny, ${RUNDY[m.kolejka]}` : jestDerby(s, m) ? 'Derby' : '';
  const spozniony = zagubiony(s, m);
  const karne = t.karne && <small className="karne">karne {t.karne[0]}:{t.karne[1]}</small>;
  const [dom, gosc] = [klub(s, m.dom), klub(s, m.gosc)];
  const kluby = [m.dom, m.gosc] as const;
  const relacja = t.zdarzenia.map((z, i) => ({ z, i, tekst: komentarz(s, kluby, z, i) })).reverse();
  const ostatni = relacja[0];
  const strzelec = ostatni?.z.typ === 'gol' && ostatni.z.zawodnik !== undefined ? s.zawodnicy[ostatni.z.zawodnik] : undefined;
  const golWMeczu = t.zdarzenia.filter((z) => z.typ === 'gol' && z.zawodnik === strzelec?.id).length;
  const tablica = (
    <div className="tablica-wynikow" aria-label={`Wynik ${t.wynik[0]} do ${t.wynik[1]}`}>
      <span><Herb k={dom} barwy={oprawa.barwy[0]} rozmiar={30} />{dom.nazwa}</span><strong data-testid="wynik" key={t.wynik.join(':')}>{t.wynik[0]}:{t.wynik[1]}</strong>{karne}<span><Herb k={gosc} barwy={oprawa.barwy[1]} rozmiar={30} />{gosc.nazwa}</span>
      <time>{t.koniec ? 'koniec' : `${minuta(t.sekunda)}'`}</time>
    </div>
  );
  return (
    <main className={`mecz ${bez3d ? 'tekstowy' : ''} ${t.przyAkcji ? 'w-akcji' : ''}`}>
      <div className="ekran-meczu">
        {bez3d ? (
          <div className="tabela relacja-tekstowa">
            <p className="pasek-tabeli"><span>{tytul ? tytul.toUpperCase() : `KOLEJKA ${m.kolejka}`}</span><span>RELACJA TEKSTOWA</span><span>{t.koniec ? 'KONIEC' : `${minuta(t.sekunda)} MIN`}</span></p>
            <div className="wielki-wynik"><div>{pelnaNazwa(dom)}</div><strong data-testid="wynik">{t.wynik[0]}:{t.wynik[1]}</strong><div>{pelnaNazwa(gosc)}</div></div>
            {karne && <p>{karne}</p>}
            <ol>{relacja.slice(0, 11).map(({ z, i, tekst }) => <li key={i} className={z.typ}><b>{minuta(z.sekunda)}'</b> {tekst}</li>)}</ol>
          </div>
        ) : (
          <>
            <Plotno opcje={opcje} scenaRef={scena} klatka={krok} naBlad={() => setBez3d(true)} pomiar={u.licznikFps ? setPomiar : undefined} opis={`Mecz ${pelnaNazwa(dom)} i ${pelnaNazwa(gosc)} w widoku 3D. Przebieg opisuje relacja obok.`} />
            <p className="przy-pilce" ref={podpisPilki} aria-hidden="true" hidden />
            {tablica}
            {t.trwaPowtorka && <p className="plakietka powtorka">POWTÓRKA <button type="button" onClick={() => t.pomin()}>Pomiń</button></p>}
            {t.przewija && !t.pauza && !t.szatnia && !t.moment && !t.rzut && !t.akcja && <p className="plakietka">Przewijamy do następnej ważnej akcji</p>}
            {t.wejscie && <PrzedMeczem s={s} t={t} kluby={[dom, gosc]} barwy={oprawa.barwy} rozgrywki={tytul || `${LIGI[dom.poziom].nazwa}, kolejka ${m.kolejka}`} widzow={widzow} prosto={u.grafika === 'niska'} odswiez={() => odswiez((n) => n + 1)} />}
            {t.pauza && !t.koniec && <p className="plakietka">PAUZA</p>}
            {ostatni && !t.wejscie && (strzelec ? <div className="podpis gol belka-strzelca" key={ostatni.i}><Buzia z={strzelec} rozmiar={54} barwy={oprawa.barwy[ostatni.z.druzyna]} /><p><b>{nazwaZawodnika(strzelec)}</b><small>{minuta(ostatni.z.sekunda)}'. {ostatni.z.druzyna ? gosc.nazwa : dom.nazwa}, gol w sezonie: {strzelec.stat.gole + golWMeczu}</small><span>{ostatni.tekst}</span></p></div>
              : <p className={`podpis ${ostatni.z.typ}`} key={ostatni.i}>{ostatni.tekst}</p>)}
            {spozniony !== null && t.sekunda < 600 && !t.wejscie && !tytul && <p className="wynajem spozniony">{jakZabladzil(s, m, spozniony)}</p>}
            {tytul && <p className="wynajem tytul-meczu">{tytul}</p>}
            {!tytul && naWynajetym(dom) && t.sekunda < 600 && <p className="wynajem">Wynajęty stadion. Własny nie spełnia wymogów ligi.</p>}
            {u.licznikFps && pomiar && <p className="fps">{pomiar.fps.toFixed(0)} FPS, najdłuższa klatka {pomiar.najgorsza.toFixed(0)} ms, {pomiar.wywolania} wywołań, {(pomiar.trojkaty / 1000).toFixed(0)} tys. trójkątów</p>}
          </>
        )}
        {t.szatnia && <Szatnia t={t} odswiez={() => odswiez((n) => n + 1)} />}
        {t.akcja && !t.akcja.trwa && <AkcjaNaBoisku key={`akcja-${t.stan.faza}-${t.akcja.ruchy.length}`} t={t} s={s} scena={bez3d ? null : scena} odswiez={() => odswiez((n) => n + 1)} />}
        {t.rzut && <Rzut key={`rzut-${t.stan.faza}`} t={t} s={s} odswiez={() => odswiez((n) => n + 1)} />}
        {t.moment && <Chwila key={t.stan.faza} t={t} s={s} odswiez={() => odswiez((n) => n + 1)} />}
        <div className="dymki">
        {dymek === 'okrzyki' && <div className="sterowanie okrzyki" id="dymek-okrzyki" role="group" aria-label="Okrzyki z ławki">
          <span>Okrzyki: zostało {zostaloOkrzykow}</span>
          {OKRZYKI.map((o) => <button type="button" key={o} title={OPIS_OKRZYKU[o].opis} aria-pressed={okrzyk?.typ === o || czekaOkrzyk === o} disabled={t.koniec || t.stan.seria !== null || zostaloOkrzykow <= 0} onClick={() => { const blad = t.zdecyduj({ okrzyk: o }); if (blad) useGra.getState().powiedz(blad, 'zly'); odswiez((n) => n + 1); }}>{OPIS_OKRZYKU[o].nazwa}</button>)}
          <small>{okrzyk ? `Działa „${OPIS_OKRZYKU[okrzyk.typ].nazwa}” do ${minuta(okrzyk.do)}. minuty.` : czekaOkrzyk ? 'Drużyna usłyszy to w następnej akcji.' : 'Każdy działa 10 minut i ma swój koszt.'}</small>
        </div>}
        {dymek === 'lawka' && <LawkaTrenera t={t} odswiez={() => odswiez((n) => n + 1)} />}
        </div>
        <div className="sterowanie" role="toolbar" aria-label="Sterowanie meczem">
          <button type="button" className="znak" title={`${t.pauza ? 'Wznów' : 'Pauza'} (spacja)`} aria-label={t.pauza ? 'Wznów' : 'Pauza'} onClick={() => pauza(!t.pauza)} disabled={t.koniec}><Znak co={t.pauza ? 'graj' : 'pauza'} /></button>
          <Zakladki nazwa="Tempo" opcje={TRANSMISJA.predkosci.map((x) => [x, `x${x}`] as const)} wybrana={t.predkosc as 1 | 2 | 4} ustaw={tempo} />
          <button type="button" className="znak" aria-pressed={t.waznyTryb} aria-label="Tylko ważne akcje" title={t.waznyTryb ? 'Oglądasz tylko ważne akcje. Kliknij, żeby zobaczyć cały mecz.' : 'Oglądasz cały mecz. Kliknij, żeby zobaczyć tylko ważne akcje.'} onClick={() => { t.waznyTryb = !t.waznyTryb; u.ustaw({ wazne: t.waznyTryb }); odswiez((n) => n + 1); }}><Znak co="gwiazda" /></button>
          {!bez3d && <button type="button" className="znak" aria-pressed={kamera === 'taktyka'} aria-label="Widok z góry" title="Widok z góry (K)" onClick={() => setKamera(kamera === 'taktyka' ? 'tv' : 'taktyka')}><Znak co={kamera === 'taktyka' ? 'zGory' : 'kamera'} /></button>}
          <span className="przerwa" />
          <button type="button" className="znak" aria-expanded={dymek === 'okrzyki'} aria-pressed={dymek === 'okrzyki'} title="Okrzyki z ławki" onClick={() => setDymek(dymek === 'okrzyki' ? null : 'okrzyki')}><Znak co="tuba" /><span>Okrzyki</span><em>{zostaloOkrzykow}</em></button>
          {t.stan.lawka && <button type="button" className="znak" aria-expanded={dymek === 'lawka'} aria-pressed={dymek === 'lawka'} title="Rozmowa z sędzią i ławką rywala" onClick={() => setDymek(dymek === 'lawka' ? null : 'lawka')}><Znak co="gwizdek" /><span>Sędzia i ławka</span><em>{t.stan.lawka.zostalo - (t.decyzje.some((x) => t.czeka(x) && x.lawka) ? 1 : 0)}</em></button>}
          {!t.koniec && <button type="button" className="lekki znak" onClick={() => { t.doKonca(); odswiez((n) => n + 1); }}><Znak co="koniec" /><span>Przewiń do końca</span></button>}
          {t.koniec && <button type="button" className="glowny" aria-disabled={liczy || undefined} onClick={() => void zakonczMecz()}>{liczy ? 'Trwa kolejka…' : 'Zobacz raport ›'}</button>}
        </div>
      </div>
      <aside className="bok-meczu">
        <Zakladki nazwa="Panel boczny" opcje={[['relacja', 'Relacja'], ['staty', 'Statystyki'], ['trener', 'Zmiany i taktyka']] as const} wybrana={zakladka} ustaw={(x) => { setZakladka(x); if (x === 'trener' && !t.koniec) pauza(true); }} />
        {zakladka === 'relacja' && <ol className="relacja" aria-live="polite">{relacja.slice(0, 40).map(({ z, i, tekst }) => <li key={i} className={z.typ}><b>{minuta(z.sekunda)}'</b><span>{IKONA[z.typ] && <em>{IKONA[z.typ]}</em>} {tekst}</span></li>)}</ol>}
        {zakladka === 'staty' && <><Porownanie staty={t.staty} /><PrzebiegPrzewagi p={t.przebieg} kto={[dom.nazwa, gosc.nazwa]} gole={t.zdarzenia.filter((z) => z.typ === 'gol').map((z) => ({ minuta: Math.max(1, minuta(z.sekunda)), druzyna: z.druzyna }))} />{t.przebieg.strzaly.length > 0 && <MapaStrzalow s={s} p={t.przebieg} kto={[dom.nazwa, gosc.nazwa]} />}</>}
        {zakladka === 'trener' && <Trener s={s} t={t} wroc={() => { setZakladka('relacja'); pauza(false); }} odswiez={() => odswiez((n) => n + 1)} />}
      </aside>
    </main>
  );
}

interface Przedmecz { s: StanGry; t: Transmisja; kluby: readonly [Klub, Klub]; barwy: readonly [Barwy, Barwy]; rozgrywki: string; widzow: number; prosto: boolean; odswiez: () => void }

/** Ekran przed pierwszym gwizdkiem: herby, ustawienie obu drużyn i najlepsi zawodnicy. Znika sam, gdy drużyny stoją już na środku. */
function PrzedMeczem({ s, t, kluby, barwy, rozgrywki, widzow, prosto, odswiez }: Przedmecz) {
  const w = t.stan.warunki;
  return (
    <section className="przedmecz" aria-label="Składy">
      <header>
        {([0, 1] as const).map((d) => <div key={d}><Herb k={kluby[d]} barwy={barwy[d]} rozmiar={76} /><p><strong>{pelnaNazwa(kluby[d])}</strong><small>{t.stan.druzyny[d].taktyka.formacja}, trener: {d === t.strona ? 'Ty' : trenerRywala(s, kluby[d].id).nazwa}</small></p></div>)}
      </header>
      <p className="warunki">{rozgrywki}. Widzów: {liczba(widzow)}.{w && ` Gwiżdże ${OPIS_SEDZIEGO[w.sedzia].nazwa}. Murawa: ${OPIS_MURAWY[w.murawa].nazwa}.`}</p>
      <div className="plansza">
        <Gwiazda s={s} t={t} d={0} barwy={barwy[0]} prosto={prosto} />
        <div className="oba-sklady">{([0, 1] as const).map((d) => {
          const dr = t.stan.druzyny[d];
          return <ol key={d} aria-label={`Skład: ${kluby[d].nazwa}`}>{dr.boisko.map((i, nr) => {
            const z = dr.zawodnicy[i];
            if (!z) return null;
            const { x, y } = polozenie(dr.taktyka.formacja, nr);
            // Gospodarze grają od lewej do środka, goście w lustrzanym odbiciu.
            const lewo = 3 + (100 - y) * 0.48;
            return <li key={z.id} style={{ left: `${d ? 100 - lewo : lewo}%`, top: `${d ? 100 - x : x}%` }}><Koszulka barwy={barwy[d]} rozmiar={34} nr={i + 1} /><span>{s.zawodnicy[z.id]!.nazwisko}</span></li>;
          })}</ol>;
        })}</div>
        <Gwiazda s={s} t={t} d={1} barwy={barwy[1]} prosto={prosto} />
      </div>
      <button type="button" className="glowny" onClick={() => { t.pomin(); odswiez(); }}>Do gry ›</button>
    </section>
  );
}

/** Najlepszy zawodnik jedenastki: zdjęcie w 3D, a na słabszym sprzęcie portret. */
function Gwiazda({ s, t, d, barwy, prosto }: { s: StanGry; t: Transmisja; d: 0 | 1; barwy: Barwy; prosto: boolean }) {
  const dr = t.stan.druzyny[d];
  const z = dr.boisko.flatMap((i) => (dr.zawodnicy[i] ? [s.zawodnicy[dr.zawodnicy[i]!.id]!] : [])).sort((a, b) => silaZawodnika(b) - silaZawodnika(a))[0];
  const [obraz, setObraz] = useState<string | null>(null);
  useEffect(() => {
    if (prosto || !z) return;
    // Po pierwszej klatce meczu, żeby zdjęcie nie opóźniało wejścia drużyn.
    const nr = setTimeout(() => { try { setObraz(zdjecie(wygladPilkarza(z, barwy, d, z.pozycja === 'BR'), 300, 400, d === 1)); } catch { /* bez drugiej sceny zostaje portret */ } }, 60);
    return () => clearTimeout(nr);
  }, [z, barwy, d, prosto]);
  if (!z) return null;
  return (
    <figure className="gwiazda">
      {obraz ? <img src={obraz} alt="" width={300} height={400} /> : <Buzia z={z} rozmiar={130} barwy={barwy} />}
      <figcaption><small>Najlepszy w składzie</small><strong>{nazwaZawodnika(z)}</strong><span><ZnakPozycji p={z.pozycja} /> siła {Math.round(silaZawodnika(z))}, gole: {z.stat.gole}</span></figcaption>
    </figure>
  );
}

/** Przerwa meczu: wybór tonu rozmowy. Gra czeka, aż trener się odezwie albo zrezygnuje. */
function Szatnia({ t, odswiez }: { t: Transmisja; odswiez: () => void }) {
  const { powiedz } = useGra();
  const wybor = (ton: (typeof TONY)[number] | null) => {
    t.wyjdzZSzatni(ton);
    const r = t.stan.druzyny[t.strona].rozmowa;
    if (ton && r) powiedz(`Rozmowa podniosła na duchu ${r.wGore}, a zirytowała ${r.wDol}.`, r.wGore >= r.wDol ? 'dobry' : 'zly');
    odswiez();
  };
  const ostatnie = t.stan.druzyny[t.strona].tony;
  const nudny = ostatnie.length === 2 && ostatnie[0] === ostatnie[1] ? ostatnie[0] : null;
  return (
    <section className="szatnia" aria-label="Rozmowa w szatni">
      <h2>Przerwa. Co mówisz w szatni?</h2>
      <div className="wybory">{TONY.map((ton) => (
        <button type="button" key={ton} onClick={() => wybor(ton)}><strong>{OPIS_TONU[ton].nazwa}</strong><span>{OPIS_TONU[ton].opis}</span>{ton === nudny && <small>Trzeci raz z rzędu podziała słabiej.</small>}</button>
      ))}</div>
      <button type="button" className="lekki" onClick={() => wybor(null)}>Wyjdź bez przemowy</button>
    </section>
  );
}

/** Kluczowa chwila meczu. Gra stoi, aż trener zdecyduje. */
function Chwila({ s, t, odswiez }: { s: StanGry; t: Transmisja; odswiez: () => void }) {
  const { typ, zawodnik } = t.moment!;
  const o = TEKSTY_MOMENTOW[typ];
  // Sędziowie różnią się cierpliwością, więc podajemy szansę u tego konkretnego.
  const skutek = (tekst: string) => (typ === 'sedzia' ? tekst.replace(/\d+%/, `${Math.round(szansaProtestu(t.stan) * 100)}%`) : tekst);
  const bezZmian = ZE_ZMIANA.has(typ) && !moznaZmienic(t.stan.druzyny[t.strona]);
  return (
    <section className="szatnia chwila" aria-label="Decyzja trenera">
      <h2>{minuta(t.stan.sekunda)}'. {o.tytul}</h2>
      <p className="opowiesc">{o.opis.replaceAll('{z}', zawodnik === undefined ? '' : nazwaZawodnika(s.zawodnicy[zawodnik]!))}{typ === 'sedzia' && t.stan.warunki && ` Gwiżdże ${OPIS_SEDZIEGO[t.stan.warunki.sedzia].nazwa}, ${OPIS_SEDZIEGO[t.stan.warunki.sedzia].przydomek}.`}</p>
      <div className="wybory">{o.wybory.map((w, i) => {
        const brak = i === 2 && bezZmian;
        return <button type="button" key={w.tekst} aria-disabled={brak || undefined} onClick={() => { if (!brak) { t.wybierzWMomencie(i); odswiez(); } }}><strong>{w.tekst}</strong><span>{brak ? 'Nie ma już zmian albo rezerwowych' : skutek(w.skutek)}</span></button>;
      })}</div>
    </section>
  );
}

/** Karny albo groźny wolny: miejsce i sposób strzału albo strona, w którą rzuci się nasz bramkarz. */
function Rzut({ s, t, odswiez }: { s: StanGry; t: Transmisja; odswiez: () => void }) {
  const [sposob, setSposob] = useState<SposobRzutu>(0);
  const pierwszy = useRef<HTMLButtonElement>(null);
  useEffect(() => pierwszy.current?.focus(), []);
  const { typ, strzelec, bramkarz } = t.rzut!;
  const bronimy = typ === 'obrona';
  const zawodnicy = t.stan.druzyny.flatMap((d) => d.zawodnicy);
  const z = zawodnicy.find((x) => x.id === strzelec)!;
  const nazwa = (id: number) => nazwaZawodnika(s.zawodnicy[id]!);
  const obcy = bronimy ? strzelec : bramkarz;
  const znany = obcy !== null && (znamyTrenera(s, t.stan.druzyny[t.strona === 0 ? 1 : 0].klubId) || (s.wiedza[obcy] ?? 0) >= 2);
  const roznica = z.cechy.strzal - z.cechy.technika;
  const wybierz = (kod: number) => { t.wybierzRzut(kod); odswiez(); };
  return (
    <section className="szatnia rzut" aria-label="Wybór rzutu">
      <h2>{t.stan.seria ? `Karne ${t.stan.seria.gole.join(':')}.` : `${minuta(t.stan.sekunda)}'.`} {bronimy ? 'W którą stronę rzuca się bramkarz?' : typ === 'wolny' ? 'Groźny wolny. Gdzie uderzyć?' : 'Rzut karny. Gdzie uderzyć?'}</h2>
      <p>{bronimy ? 'Strzela' : 'Do piłki podchodzi'} {nazwa(strzelec)}. {bramkarz !== null && `Broni ${nazwa(bramkarz)}.`} {obcy === null ? 'W bramce nie ma nikogo z rękawicami.' : znany ? <b>{bronimy ? 'Strzela najczęściej' : 'Bramkarz rzuca się najczęściej'} {W_STRONE[ulubiona(obcy, bronimy ? 'strzelec' : 'bramkarz')]}.</b> : `Nie znamy nawyków ${bronimy ? 'strzelca' : 'bramkarza'}. Podgląd rywala przed meczem by pomógł.`}</p>
      {!bronimy && <>
        <Zakladki nazwa="Sposób strzału" opcje={SPOSOB_RZUTU.map((x, i) => [i as SposobRzutu, x.nazwa] as const)} wybrana={sposob} ustaw={setSposob} />
        <p className="cichy">{typ === 'wolny' ? 'Z wolnego gol pada rzadko, więc wybór znaczy tu mniej.' : SPOSOB_RZUTU[sposob].opis} {Math.abs(roznica) >= 4 && `${s.zawodnicy[strzelec]!.nazwisko} woli ${roznica > 0 ? 'uderzyć mocno' : 'podcinkę'}.`}</p>
      </>}
      <div className="bramka" role="group" aria-label={bronimy ? 'Strona bramkarza' : 'Miejsce strzału'}>
        {([0, 1, 2] as const).map((m) => <button type="button" key={m} ref={m === 0 ? pierwszy : undefined} onClick={() => wybierz(bronimy ? kodObrony(m) : kodStrzalu(m, sposob))}>{MIEJSCE_RZUTU[m]}</button>)}
      </div>
      <button type="button" className="lekki" onClick={() => wybierz(0)}>{bronimy ? 'Niech bramkarz sam zdecyduje' : 'Niech sam zdecyduje'}</button>
    </section>
  );
}

function Trener({ s, t, wroc, odswiez }: { s: StanGry; t: Transmisja; wroc: () => void; odswiez: () => void }) {
  const powiedz = useGra((g) => g.powiedz);
  const d = t.stan.druzyny[t.strona];
  const rywalId = t.stan.druzyny[t.strona === 0 ? 1 : 0].klubId;
  const czekaja = t.decyzje.filter((x) => t.czeka(x));
  const obecna: Taktyka = Object.assign({ ...d.taktyka }, ...czekaja.map((x) => x.taktyka ?? {}));
  const [plan, setPlan] = useState<Partial<Taktyka>>({});
  const [schodzi, setSchodzi] = useState<number | null>(null);
  const zmiany = czekaja.filter((x) => x.zmiana).map((x) => x.zmiana!);
  const nazwisko = (id: number) => s.zawodnicy[id]!.nazwisko;
  const zostalo = d.zmiany - zmiany.length;
  const nowa = { ...obecna, ...plan };
  const rozne = (['formacja', 'pressing', 'tempo', 'nastawienie'] as const).some((k) => nowa[k] !== obecna[k]) || (nowa.ostrosc ?? 0) !== (obecna.ostrosc ?? 0) || (nowa.linia ?? 0) !== (obecna.linia ?? 0);
  if (t.koniec) return <p>Mecz się skończył. Wnioski znajdziesz w raporcie.</p>;
  return (
    <div className="trener">
      <h3>Zmiany: zostało {zostalo}</h3>
      {zmiany.map((z) => <p key={z.schodzi} className="znacznik">Czeka: {nazwisko(z.wchodzi)} za {nazwisko(z.schodzi)}</p>)}
      <SzeptAsystenta s={s} t={t} zajete={zmiany.length > 0} odswiez={odswiez} />
      <p className="cichy">{schodzi === null ? 'Wybierz, kto schodzi.' : `Schodzi ${nazwisko(schodzi)}. Wybierz, kto wchodzi.`}</p>
      <div className="listy">
        <ul aria-label="Na boisku">{d.boisko.map((i, nr) => {
          const z = d.zawodnicy[i];
          if (!z) return null;
          return <li key={z.id}><button type="button" aria-pressed={schodzi === z.id} disabled={zostalo <= 0 || zmiany.some((x) => x.schodzi === z.id)} onClick={() => setSchodzi(schodzi === z.id ? null : z.id)}><ZnakPozycji p={MIEJSCA[d.taktyka.formacja][nr]!} /><span title={OPIS_CHARAKTERU[z.charakter].opis}>{nazwisko(z.id)}{z.zolte > 0 && <small>żółta kartka</small>}</span><b title="Kondycja">{Math.round(z.kondycja)}</b></button></li>;
        })}</ul>
        <ul aria-label="Ławka">{d.lawka.map((i) => {
          const z = d.zawodnicy[i]!;
          return <li key={z.id}><button type="button" disabled={schodzi === null || zmiany.some((x) => x.wchodzi === z.id)} onClick={() => {
            const blad = t.zdecyduj({ zmiana: { schodzi: schodzi!, wchodzi: z.id } });
            if (blad) powiedz(blad, 'zly');
            setSchodzi(null);
            odswiez();
          }}><ZnakPozycji p={z.pozycja} /><span>{nazwisko(z.id)}</span><b title="Kondycja">{Math.round(z.kondycja)}</b></button></li>;
        })}</ul>
      </div>
      <details className="na-telefon"><summary>Co robią okrzyki</summary><ul>{OKRZYKI.map((o) => <li key={o}><b>{OPIS_OKRZYKU[o].nazwa}</b> {OPIS_OKRZYKU[o].opis}</li>)}</ul></details>
      <h3>Taktyka</h3>
      <Zakladki nazwa="Formacja" opcje={FORMACJE.map((f) => [f, f] as const)} wybrana={nowa.formacja} ustaw={(formacja) => setPlan({ ...plan, formacja })} />
      {znamyTrenera(s, rywalId) && <p className="rada"><b>Trener rywala, {OPIS_TRENERA[trenerRywala(s, rywalId).typ].nazwa.toLowerCase()}: </b>{OPIS_TRENERA[trenerRywala(s, rywalId).typ].rada}</p>}
      {t.stan.warunki && <p className="cichy">Sędzia: {OPIS_SEDZIEGO[t.stan.warunki.sedzia].nazwa}, {OPIS_SEDZIEGO[t.stan.warunki.sedzia].przydomek}. Murawa: {OPIS_MURAWY[t.stan.warunki.murawa].nazwa}.</p>}
      <Suwaki t={nowa} ustaw={(x) => setPlan({ ...plan, ...x })} />
      <div className="przyciski">
        <button type="button" className="glowny" onClick={() => {
          if (rozne) t.zdecyduj({ taktyka: { formacja: nowa.formacja, pressing: nowa.pressing, tempo: nowa.tempo, nastawienie: nowa.nastawienie, ostrosc: nowa.ostrosc ?? 0, linia: nowa.linia ?? 0 } });
          setPlan({});
          wroc();
        }}>{rozne ? 'Zmień taktykę i graj dalej' : 'Graj dalej'}</button>
      </div>
      <label className="wiersz-ust"><span>Asystent robi zmiany sam</span><input type="checkbox" checked={obecna.autoZmiany} onChange={(e) => { t.zdecyduj({ taktyka: { autoZmiany: e.target.checked } }); odswiez(); }} /></label>
    </div>
  );
}

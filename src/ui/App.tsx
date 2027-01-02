import { zegnajacy } from '../sim/club/pozegnanie.ts';
import { lazy, Suspense, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { SAMOUCZEK } from '../content/samouczek.ts';
import { dzwiek } from '../audio/dzwiek.ts';
import { biezacePytanie } from '../sim/events/konferencja.ts';
import { miejsceKlubu } from '../sim/season/tabela.ts';
import { barwyKlubu } from '../sim/club/sponsorzy.ts';
import { widac, cosUkryte, nowosc, widacEkran } from '../sim/season/odslony.ts';
import { nazwaLigi, mojKlub, nazwaSezonu } from '../sim/stan.ts';
import { type StanGry } from '../sim/model/typy.ts';
import { useGra } from '../state/gra.ts';
import { nastepnyKrok, type Ekran } from '../state/krok.ts';
import { SAMOUCZEK_KONIEC } from '../state/samouczek.ts';
import { useUstawienia } from '../state/ustawienia.ts';
import { zadaniaZEkranow } from './doZrobienia.tsx';
import { opisTygodnia, zl } from './format.ts';
import { Ikona } from './obrazki.tsx';
import { Herb } from './herb.tsx';
import { Licznik } from './wykresy.tsx';
import { Finanse } from './ekrany/Finanse.tsx';
import { Historia } from './ekrany/Historia.tsx';
import { Juniorzy } from './ekrany/Juniorzy.tsx';
import { KadraEkran } from './ekrany/Kadra.tsx';
import { KlubEkran } from './ekrany/Klub.tsx';
import { Liga } from './ekrany/Liga.tsx';
import { Menu, NowaGra, UstawieniaEkran, Zapisy } from './ekrany/Menu.tsx';
import { Przelom } from './ekrany/Przelom.tsx';
import { Raport } from './ekrany/Raport.tsx';
import { TaktykaEkran } from './ekrany/Taktyka.tsx';
import { Sztab } from './ekrany/Sztab.tsx';
import { Trening } from './ekrany/Trening.tsx';
import { TrenerEkran } from './ekrany/Trener.tsx';
import { Transfery } from './ekrany/Transfery.tsx';

// Three.js jest duży, więc ekrany z 3D ładują się dopiero przy pierwszym wejściu.
const MeczEkran = lazy(() => import('./ekrany/Mecz.tsx').then((m) => ({ default: m.MeczEkran })));
const Hala = lazy(() => import('./ekrany/Hala.tsx').then((m) => ({ default: m.Hala })));
const Stadion = lazy(() => import('./ekrany/Stadion.tsx').then((m) => ({ default: m.Stadion })));

const MENU: readonly (readonly [Ekran, string])[] = [
  ['klub', 'Klub'], ['kadra', 'Kadra'], ['taktyka', 'Taktyka'], ['trening', 'Trening'], ['juniorzy', 'Juniorzy'], ['liga', 'Liga'],
  ['transfery', 'Transfery'], ['finanse', 'Finanse'], ['stadion', 'Stadion'], ['sztab', 'Sztab i kibice'], ['trener', 'Trener'], ['historia', 'Historia'],
];

/** Na telefonie te cztery ekrany są zawsze pod kciukiem, a resztę pokazuje „Więcej”. */
const POD_KCIUKIEM = new Set<Ekran>(['klub', 'kadra', 'taktyka', 'liga']);

const TYTULY: Partial<Record<Ekran, string>> = { ...Object.fromEntries(MENU), raport: 'Ostatni mecz', hala: 'Turniej w hali', zapisy: 'Zapisy', ustawienia: 'Ustawienia' };

export function App() {
  const { stan, ekran, komunikat, zamknijKomunikat } = useGra();
  const u = useUstawienia();
  useEffect(() => { document.documentElement.dataset.tekst = u.tekst; }, [u.tekst]);
  useEffect(() => { document.documentElement.dataset.ruch = u.animacje ? 'tak' : 'nie'; }, [u.animacje]);
  useEffect(() => dzwiek.ustaw(u.glosnosc / 100, u.muzyka), [u.glosnosc, u.muzyka]);
  // Długi ekran na telefonie zostawiałby następny przewinięty do połowy.
  useEffect(() => { void scrollTo(0, 0); }, [ekran]);
  useEffect(() => dzwiek.motyw(ekran === 'menu' || ekran === 'nowa'), [ekran]);
  useEffect(() => {
    // Przeglądarki pozwalają na dźwięk dopiero po pierwszym geście gracza.
    const klik = (e: Event) => { dzwiek.obudz(); if (e.target instanceof Element && e.target.closest('button')) dzwiek.klik(); };
    addEventListener('click', klik);
    return () => removeEventListener('click', klik);
  }, []);
  useEffect(() => {
    if (!komunikat) return;
    const t = setTimeout(zamknijKomunikat, komunikat.typ === 'zly' ? 7000 : 3500);
    return () => clearTimeout(t);
  }, [komunikat, zamknijKomunikat]);

  const pozaGra = ekran === 'menu' || ekran === 'nowa' || ((ekran === 'zapisy' || ekran === 'ustawienia') && !stan);
  let tresc: ReactNode;
  if (pozaGra || !stan) {
    tresc = ekran === 'nowa' ? <NowaGra /> : ekran === 'zapisy' ? <main className="poza"><Zapisy /></main>
      : ekran === 'ustawienia' ? <main className="poza"><UstawieniaEkran /></main> : <Menu />;
  } else if (ekran === 'mecz') tresc = <Suspense fallback={<p className="ladowanie">Drużyny wychodzą na boisko…</p>}><MeczEkran /></Suspense>;
  else if (stan.ekrany.length && ekran !== 'zapisy' && ekran !== 'ustawienia') tresc = <Przelom stan={stan} e={stan.ekrany[0]!} />;
  else tresc = <Powloka stan={stan} ekran={ekran} />;
  return (
    <>
      {tresc}
      <div className="komunikaty" role="status" aria-live="polite">
        {komunikat && <button type="button" key={komunikat.nr} className={`komunikat ${komunikat.typ}`} onClick={zamknijKomunikat}>
          <b>{komunikat.typ === 'zly' ? 'Uwaga' : 'Gotowe'}</b> {komunikat.tekst}
        </button>}
      </div>
    </>
  );
}

function Powloka({ stan: s, ekran }: { stan: StanGry; ekran: Ekran }) {
  const { przejdz, dalej, liczy, doMenu } = useGra();
  const [otwarte, setOtwarte] = useState(false);
  const idz = (e: Ekran): void => { setOtwarte(false); przejdz(e); };
  const k = mojKlub(s);
  const barwy = barwyKlubu(s, k);
  const krok = nastepnyKrok(s);
  // Gdy decyzja czeka już na tym ekranie, przycisk nie ma dokąd prowadzić i mówi, co zrobić.
  const stoi = krok.powod && krok.ekran === ekran ? krok.powod : '';
  const cel = SAMOUCZEK[s.samouczek]?.cel;
  const czekaja = zadaniaZEkranow(s);
  const gdzie = (e: Ekran): number => czekaja.filter((z) => z.ekran === e).length;
  // Liczba w kółku i słowa dla czytnika ekranu.
  const znaczki: Partial<Record<Ekran, readonly [number, string]>> = {
    klub: [[s.zdarzenie, s.ofertaPracy, zegnajacy(s), s.prosba, biezacePytanie(s), s.wybory, widac(s, 'sponsorzy') && s.ofertySponsorow.length].filter(Boolean).length, 'sprawy do decyzji'],
    transfery: [s.oferty.length, 'oferty za zawodników'], taktyka: [gdzie('taktyka'), 'skład do poprawy'], raport: [gdzie('raport'), 'pytania po meczu'],
    trener: [gdzie('trener') && s.trener.punkty, 'punkty nauki'],
  };
  const odznaka = (ile: number, opis: string) => ile > 0 && <em title={`${opis}: ${ile}`}><span className="ukryte">, {opis}: </span>{ile}</em>;
  // Ekran, na którym czeka sprawa albo na którym gracz już jest, widać zawsze.
  const menu = MENU.filter(([e]) => widacEkran(s, e) || e === ekran || e === krok.ekran || (znaczki[e]?.[0] ?? 0) > 0);
  const ukryte = menu.filter(([e]) => !POD_KCIUKIEM.has(e));
  return (
    <div className="powloka" style={{ '--klub': barwy.koszulka, '--klub-2': barwy.dodatek } as CSSProperties}>
      <header className="belka">
        <div className="tablica"><Herb k={k} barwy={barwy} rozmiar={48} />
          <div><h1>{TYTULY[ekran]}</h1><p><strong>{k.nazwa} {k.miejscowosc}</strong><span>{nazwaLigi(k)}, {s.sezon.mecze.some((m) => m.wynik) ? `miejsce ${miejsceKlubu(s, k.id)}` : 'przed pierwszą kolejką'}</span></p></div>
        </div>
        <dl>
          <div><dt>Sezon {nazwaSezonu(s.sezon.rok)}</dt><dd>{opisTygodnia(s.sezon.tydzien)}</dd></div>
          <div><dt>Kasa klubu</dt><dd className={k.saldo < 0 ? 'minus' : ''}><Licznik x={k.saldo} format={zl} /></dd></div>
        </dl>
        <div className={`dalej ${krok.powod ? 'czeka-na-ruch' : ''} ${cel === 'dalej' && !stoi ? 'wskazany' : ''}`}>
          <button type="button" className="glowny" aria-disabled={liczy || stoi ? true : undefined} aria-describedby="dalej-powod" onClick={() => { if (!stoi) void dalej(); }}>
            {liczy ? 'Chwila…' : krok.napis}<span aria-hidden="true"> ›</span>
          </button>
          <small id="dalej-powod">{liczy ? '' : stoi}</small>
        </div>
      </header>
      {otwarte && <button type="button" className="zaslona" aria-label="Zamknij menu" onClick={() => setOtwarte(false)} />}
      <nav className={`menu-boczne ${otwarte ? 'otwarte' : ''}`} aria-label="Ekrany klubu" onKeyDown={(e) => { if (e.key === 'Escape') setOtwarte(false); }}>
        {menu.map(([e, n]) => (
          <button type="button" key={e} aria-current={ekran === e ? 'page' : undefined} className={`${POD_KCIUKIEM.has(e) ? 'glowne-menu' : ''} ${cel === e ? 'wskazany' : ''}`} onClick={() => idz(e)}>
            <Ikona co={e} />{n}{odznaka(...(znaczki[e] ?? [0, '']))}{ekran !== e && nowosc(s, e) && <em className="nowe">nowe</em>}
          </button>
        ))}
        {s.raport && <button type="button" aria-current={ekran === 'raport' ? 'page' : undefined} onClick={() => idz('raport')}><Ikona co="raport" />Ostatni mecz{odznaka(...(znaczki.raport ?? [0, '']))}</button>}
        {cosUkryte(s) && <button type="button" className="odslon" title="Kolejne ekrany pojawiają się przez pierwszy sezon" onClick={() => useGra.getState().zrob({ typ: 'pokazWszystko' })}><Ikona co="wiecej" />Pokaż wszystko</button>}
        <hr />
        <button type="button" aria-current={ekran === 'zapisy' ? 'page' : undefined} onClick={() => idz('zapisy')}><Ikona co="zapisy" />Zapisy</button>
        <button type="button" aria-current={ekran === 'ustawienia' ? 'page' : undefined} onClick={() => idz('ustawienia')}><Ikona co="ustawienia" />Ustawienia</button>
        <button type="button" onClick={doMenu}><Ikona co="wyjscie" />Menu główne</button>
        <button type="button" className={`wiecej ${!otwarte && ukryte.some(([e]) => e === cel) ? 'wskazuje' : ''} ${!otwarte && !POD_KCIUKIEM.has(ekran) ? 'tutaj' : ''}`} aria-expanded={otwarte} onClick={() => setOtwarte(!otwarte)}>
          <Ikona co="wiecej" />{otwarte ? 'Zwiń' : 'Więcej'}{!otwarte && odznaka(ukryte.reduce((a, [e]) => a + (znaczki[e]?.[0] ?? 0), znaczki.raport?.[0] ?? 0), 'czeka')}
        </button>
      </nav>
      <main key={ekran}>
        <Samouczek s={s} />
        {ekran === 'klub' && <KlubEkran s={s} />}
        {ekran === 'kadra' && <KadraEkran s={s} />}
        {ekran === 'taktyka' && <TaktykaEkran s={s} />}
        {ekran === 'trening' && <Trening s={s} />}
        {ekran === 'juniorzy' && <Juniorzy s={s} />}
        {ekran === 'trener' && <TrenerEkran s={s} />}
        {ekran === 'sztab' && <Sztab s={s} />}
        {ekran === 'liga' && <Liga s={s} />}
        {ekran === 'transfery' && <Transfery s={s} />}
        {ekran === 'finanse' && <Finanse s={s} />}
        {ekran === 'historia' && <Historia s={s} />}
        {ekran === 'raport' && <Raport s={s} />}
        {ekran === 'stadion' && <Suspense fallback={<p className="ladowanie">Otwieramy bramę…</p>}><Stadion s={s} /></Suspense>}
        {ekran === 'hala' && <Suspense fallback={<p className="ladowanie">Woźny szuka kluczy do sali…</p>}><Hala s={s} /></Suspense>}
        {ekran === 'zapisy' && <Zapisy />}
        {ekran === 'ustawienia' && <UstawieniaEkran />}
      </main>
    </div>
  );
}

function Samouczek({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  const k = SAMOUCZEK[s.samouczek];
  if (!k) return null;
  return (
    <aside className="samouczek" aria-label="Samouczek">
      <span className="krok">{s.samouczek + 1}/{SAMOUCZEK_KONIEC}</span>
      <div><h2>{k.tytul}</h2><p>{k.tekst}</p></div>
      <div className="przyciski">
        {k.cel === null && <button type="button" onClick={() => zrob({ typ: 'ustawSamouczek', krok: s.samouczek + 1 })}>Rozumiem</button>}
        <button type="button" className="lekki" onClick={() => { zrob({ typ: 'ustawSamouczek', krok: SAMOUCZEK_KONIEC }); zrob({ typ: 'pokazWszystko' }); }}>Wyłącz samouczek</button>
      </div>
    </aside>
  );
}

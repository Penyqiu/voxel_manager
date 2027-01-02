import { coJesli } from '../sim/club/coJesli.ts';
import { tutejsze } from '../sim/club/miejscowe.ts';
import { lazy, Suspense } from 'react';
import { GADZETY } from '../config/okolica.ts';
import { OPIS_GADZETU, OPIS_WSI } from '../content/okolica.ts';
import { RUNDY_HALI, WYNIK_HALI } from '../content/hala.ts';
import { kosztGadzetu, kosztNaprawy, mojeGadzety, powodBezNaprawy, powodBezZakupu } from '../sim/club/gadzety.ts';
import { ocenaWsi } from '../sim/club/wies.ts';
import { naszaHala, powodBezHali } from '../sim/season/hala.ts';
import { HALA } from '../config/okolica.ts';
import { GADZETY_ID, MIEJSCA_WSI, type StanGry } from '../sim/model/typy.ts';
import { useGra } from '../state/gra.ts';
import { useUstawienia } from '../state/ustawienia.ts';
import { standardSzatni, trofea } from '../state/widokKlubu.ts';
import { mojKlub } from '../sim/stan.ts';
import { NAZWY_TROFEOW, OPIS_SZATNI, type Trofeum } from '../content/szatnia.ts';
import { ile, zl } from './format.ts';
import { Panel, Przycisk } from './wspolne.tsx';

/** Drobne zakupy do szatni. Należą do klubu, nie do trenera. */
const Szatnia3d = lazy(() => import('./Scenki.tsx').then((m) => ({ default: m.Szatnia3d })));

/** Szatnia rośnie razem z ligą. Pod sceną to samo zapisane słowami. */
export function WidokSzatni({ s }: { s: StanGry }) {
  const grafika = useUstawienia((u) => u.grafika);
  const o = OPIS_SZATNI[standardSzatni(mojKlub(s).poziom)];
  const zdobyte = trofea(s);
  const polka = (Object.keys(NAZWY_TROFEOW) as Trofeum[]).map((t) => [t, zdobyte.filter((x) => x === t).length] as const).filter(([, n]) => n).map(([t, n]) => { const [a, b, c] = tutejsze(mojKlub(s).zagranica, NAZWY_TROFEOW[t]); return ile(n, a, b, c); });
  const sprzet = mojeGadzety(s).map((g) => `${OPIS_GADZETU[g.co].nazwa.toLowerCase()}${g.zepsuty ? ' (zepsuty)' : ''}`);
  return (
    <Panel tytul="Szatnia" klasa="widok-szatni" obok={<span>{o.nazwa}</span>}>
      {grafika !== 'tekst' && <Suspense fallback={<div className="szatnia3d" />}><Szatnia3d s={s} opis={`Szatnia klubu: ${o.nazwa.toLowerCase()}`} /></Suspense>}
      <p>{o.opis}</p>
      <p className="cichy">{polka.length ? `Na półce: ${polka.join(', ')}.` : 'Na półce na puchary stoi wazon.'} {sprzet.length > 0 && `Ze sprzętów: ${sprzet.join(', ')}.`}</p>
    </Panel>
  );
}

export function Szatnia({ s }: { s: StanGry }) {
  const { zrob, powiedz } = useGra();
  const moje = mojeGadzety(s);
  return (
    <Panel tytul="Budżet na głupoty" klasa="gadzety" obok={<span>{moje.length} z {GADZETY_ID.length}</span>}>
      <p className="cichy">Nic z tego nie jest potrzebne, żeby wygrywać. Skarbnik zgadza się na jeden zakup co {GADZETY.coTygodni} tygodnie, a sprzęt zostaje w klubie także po Twoim odejściu.</p>
      <ul className="sztab">{GADZETY_ID.map((g) => {
        const o = OPIS_GADZETU[g];
        const mam = moje.find((x) => x.co === g);
        return (
          <li key={g} className={mam ? 'zatrudniony' : ''}>
            <div><strong>{o.nazwa}{mam?.zepsuty && <span className="znacznik uwaga"> zepsuty</span>}</strong><span>{o.opis}</span><small>{o.skutek}{!mam && !powodBezZakupu(s, g) && ` Prognoza na koniec sezonu po zakupie: ${zl(coJesli(s, { teraz: -kosztGadzetu(s, g) }).po)}`}</small></div>
            {!mam ? <Przycisk powod={powodBezZakupu(s, g)} onClick={() => { if (!zrob({ typ: 'kupGadzet', gadzet: g }).blad) powiedz(`${o.nazwa}: już w szatni.`); }}>Kup za {zl(kosztGadzetu(s, g))}</Przycisk>
              : mam.zepsuty ? <Przycisk powod={powodBezNaprawy(s, g)} onClick={() => zrob({ typ: 'naprawGadzet', gadzet: g })}>Napraw za {zl(kosztNaprawy(s, g))}</Przycisk> : <b className="mam">Działa</b>}
          </li>
        );
      })}</ul>
    </Panel>
  );
}

/** Co stoi wokół boiska i dokąd to zmierza. */
export function WiesKlubu({ s }: { s: StanGry }) {
  const { stopien, gasnie } = s.wies;
  const { cel, liga, staz, wynik } = ocenaWsi(s);
  const nastepne = MIEJSCA_WSI[stopien];
  return (
    <Panel tytul="Wieś" klasa="wies" obok={<span>{stopien} z {MIEJSCA_WSI.length}</span>}>
      <ul>{MIEJSCA_WSI.map((m, i) => {
        const niszczeje = gasnie && i === stopien - 1;
        return <li key={m} className={i >= stopien ? 'brak' : niszczeje ? 'gasnie' : ''}><b>{OPIS_WSI[m].nazwa}</b><small>{i >= stopien ? 'jeszcze nie ma' : niszczeje ? 'niszczeje, nie pomaga' : OPIS_WSI[m].skutek}</small></li>;
      })}</ul>
      <p className="cichy">{gasnie ? (cel >= stopien ? 'Wieś się podnosi. Zimą albo latem to miejsce odżyje.' : 'Bez lepszego sezonu to miejsce zniknie za pół roku.')
        : cel > stopien && nastepne ? `Szykuje się: ${OPIS_WSI[nastepne].nazwa.toLowerCase().replace('„u halinki”', '„U Halinki”')}.`
          : cel < stopien ? 'Ludzie zaczynają narzekać. Coś może podupaść.' : 'Wieś rośnie z klubem: pomaga wyższa liga, miejsce w czołówce i lata pracy.'}</p>
      <p className="cichy">Liga daje {liga}, Twój staż {staz}, ostatni sezon {wynik > 0 ? '+1' : wynik < 0 ? '−1' : '0'}.</p>
    </Panel>
  );
}

/** Zaproszenie na turniej i skrót do niego. */
export function ZaproszenieDoHali({ s }: { s: StanGry }) {
  const { zrob, przejdz } = useGra();
  if (s.sezon.tydzien !== HALA.tydzien) return null;
  const t = naszaHala(s);
  return (
    <Panel tytul="Turniej w hali o Puchar Kiełbasy" klasa="zaproszenie">
      {!t ? <>
        <p>Osiem drużyn z okolicy, sala przy szkole, pięciu na pięciu i bandy. Liczą się technika i szybkość, więc mogą błysnąć rezerwowi, a nawet juniorzy.</p>
        <p className="cichy">Udział jest dobrowolny. Do wygrania: kiełbasa, puchar, morale i trochę pieniędzy. Ryzyko: zmęczenie i drobne urazy. Turniej wyklucza obóz w tym tygodniu.</p>
        <Przycisk klasa="glowny" powod={powodBezHali(s)} onClick={() => { if (!zrob({ typ: 'zapiszNaHale' }).blad) przejdz('hala'); }}>Zgłoś drużynę</Przycisk>
      </> : <>
        <p>{t.stan === 'koniec' ? WYNIK_HALI[t.osiagniete] : `Przed nami ${RUNDY_HALI[t.runda]}. Kto ruszy tydzień bez grania, zostawia resztę turnieju kapitanowi.`}</p>
        <button type="button" className={t.stan === 'trwa' ? 'glowny' : ''} onClick={() => przejdz('hala')}>{t.stan === 'trwa' ? 'Wejdź do hali' : 'Zobacz turniej'}</button>
      </>}
    </Panel>
  );
}

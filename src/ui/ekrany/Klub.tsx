import { widac } from '../../sim/season/odslony.ts';
import { useState, type ReactNode } from 'react';
import { FINANSE } from '../../config/klub.ts';
import { definicja, wypelnij } from '../../sim/events/zdarzenia.ts';
import { biezacePytanie } from '../../sim/events/konferencja.ts';
import { jestDerby } from '../../sim/season/derby.ts';
import { meczeRundy, nazwaPucharu, nazwaRundy, rundaTygodnia } from '../../sim/season/puchar.ts';
import { OPIS_TRENERA } from '../../content/otoczenie.ts';
import { PUCHARY_EUROPY, RUNDY_EUROPY, SCENARIUSZE_TEKSTY, TEKSTY_ODWETU } from '../../content/kariera.ts';
import { barwyKlubu } from '../../sim/club/sponsorzy.ts';
import { silaOdwetu } from '../../sim/club/odwet.ts';
import { pensjaPodstawowa, pensjaTrenera } from '../../sim/club/otoczenie.ts';
import { FINAL } from '../../sim/season/europa.ts';
import { cierpliwosc, opisUmowy } from '../../sim/club/otoczenie.ts';
import { kosztPodgladu, trenerRywala, znamyTrenera } from '../../sim/season/trenerzy.ts';
import { naWynajetym, pogodaMeczu, prognoza, progBankructwa } from '../../sim/club/finanse.ts';
import { jestZawodowa } from '../../sim/model/generator.ts';
import { dostepny, nazwaZawodnika } from '../../sim/model/zawodnik.ts';
import { POZYCJE, type StanGry } from '../../sim/model/typy.ts';
import { meczGracza } from '../../sim/season/tydzien.ts';
import { miejsceKlubu, tabelaKlubu } from '../../sim/season/tabela.ts';
import { taSamaLiga, nazwaLigi, klub, mojaKadra, mojKlub, miesiac, pelnaNazwa, rokKalendarzowy } from '../../sim/stan.ts';
import { KALENDARZ } from '../../content/nawiazania.ts';
import { silaKlubu } from '../../sim/club/transfery.ts';
import { useGra } from '../../state/gra.ts';
import { ile, opisTygodnia, POZYCJA, przeszkoda, tygodni, x1, zl } from '../format.ts';
import { NazwaKlubu, Panel, Potwierdz } from '../wspolne.tsx';
import { Odprawa, Sponsorzy } from '../warsztat.tsx';
import { ObozPrzygotowawczy, PowracajacyRywal, Warunki } from '../sezon.tsx';
import { WiesKlubu, ZaproszenieDoHali } from '../okolica.tsx';
import { OrganizacjaMeczu, Prezes, WyboryPrezesa } from '../zarzad.tsx';
import { Konferencja, ProsbaOWolne, Wyjazd } from '../zycie.tsx';
import { KuponTurnieju } from '../turniej.tsx';
import { moznaTypowac } from '../../sim/season/turniej.ts';
import { Skutki, znaczek, znaczkiSkutkow } from '../skutki.tsx';
import { propozycja, umowionaPensja } from '../../sim/club/negocjacje.ts';
import { gazetaKlubu, GAZETY } from '../../sim/club/jezyk.ts';
import { Negocjacje } from '../negocjacje.tsx';
import { Podstrony } from '../podstrony.tsx';
import { naglowekSkrotu, SkrotPanel } from '../skrot.tsx';
import { Zwijane } from '../zwijane.tsx';
import { TabelaLigowa } from './Liga.tsx';

const POGODA = { slonce: 'słonecznie', chmury: 'pochmurno', deszcz: 'deszcz', mgla: 'mgła', snieg: 'śnieg' };

const wStroju = (s: StanGry, id: number) => ({ ...klub(s, id), barwy: barwyKlubu(s, klub(s, id)) });

function braki(s: StanGry): { tekst: string; zle: boolean }[] {
  const k = mojKlub(s);
  const kz = mojaKadra(s);
  const w: { tekst: string; zle: boolean }[] = [];
  const poza = kz.filter((z) => !dostepny(z));
  if (poza.length) w.push({ tekst: `Nie zagrają: ${poza.slice(0, 4).map((z) => `${z.nazwisko} (${przeszkoda(z)})`).join('; ')}${poza.length > 4 ? ` i ${poza.length - 4} innych` : ''}.`, zle: false });
  for (const p of POZYCJE) {
    const n = kz.filter((z) => z.pozycja === p && dostepny(z)).length;
    const trzeba = { BR: 1, OB: 4, PO: 3, NA: 2 }[p];
    if (n < trzeba) w.push({ tekst: `Za mało zdrowych na pozycji ${POZYCJA[p]}: ${n}, a potrzeba ${trzeba}.`, zle: true });
  }
  const zmeczeni = kz.filter((z) => dostepny(z) && z.kondycja < 60).length;
  if (zmeczeni > 3) w.push({ tekst: `${ile(zmeczeni, 'zawodnik ma', 'zawodników ma', 'zawodników ma')} kondycję poniżej 60. Pomoże lekki tydzień.`, zle: false });
  const obrazeni = kz.filter((z) => z.morale < 30);
  for (const r of s.relacje) if (r.typ === 'klotnia') w.push({ tekst: `${r.bracia ? 'Skłóceni bracia' : 'Kłótnia'}: ${nazwaZawodnika(s.zawodnicy[r.a]!)} i ${nazwaZawodnika(s.zawodnicy[r.b]!)}. Razem na boisku grają gorzej.`, zle: false });
  if (obrazeni.length) w.push({ tekst: `Fatalne nastroje: ${obrazeni.slice(0, 3).map((z) => z.nazwisko).join(', ')}.`, zle: false });
  if (naWynajetym(k)) w.push({ tekst: 'Stadion nie spełnia wymogów ligi. Gramy na wynajętym: płacimy czynsz i nie mamy przewagi własnego boiska.', zle: true });
  if (cierpliwosc(s) === 1 && !s.niespelnione) w.push({ tekst: 'Zarząd stracił do Ciebie zaufanie. Zwolni Cię już po jednym wyraźnie nieudanym sezonie.', zle: true });
  if (s.sezon.kara) w.push({ tekst: `${s.sezon.karaKlub !== undefined && s.sezon.karaKlub !== k.id ? 'Twój dawny klub ma odjęte punkty za korupcję' : 'Kara za korupcję: punkty odjęte w tym sezonie'}: ${s.sezon.kara}.`, zle: s.sezon.karaKlub === undefined || s.sezon.karaKlub === k.id });
  if (s.afera.slady) w.push({ tekst: `W notesie Golibrody jest o nas ${ile(s.afera.slady, 'wpis', 'wpisy', 'wpisów')}. Śledztwo może przyjść w każdym tygodniu.`, zle: true });
  if (s.umowa) w.push({ tekst: opisUmowy(s, s.umowa), zle: false });
  const p = prognoza(s, k).saldo;
  const prog = progBankructwa(k.poziom);
  if (s.tygodniePodProgiem) w.push({ tekst: `Dług przekroczył ${zl(prog)}. Do bankructwa: ${tygodni(FINANSE.tygodniDoBankructwa - s.tygodniePodProgiem)}.`, zle: true });
  else if (p < 0) w.push({ tekst: `Prognoza na koniec sezonu: ${zl(p)}. Trzeba ciąć wydatki albo zarobić.`, zle: true });
  if (s.niespelnione) w.push({ tekst: `Zarząd jest niezadowolony po poprzednim sezonie. ${cierpliwosc(s) - s.niespelnione > 1 ? 'Jeszcze dwie takie wpadki oznaczają' : 'Kolejna wyraźna porażka oznacza'} zwolnienie.`, zle: true });
  if (k.poziom === 8 && k.ostatniWBKlasie) w.push({ tekst: 'Klub był ostatni w lidze. Drugie ostatnie miejsce z rzędu oznacza jego rozwiązanie.', zle: true });
  if (jestZawodowa(k.poziom)) {
    const n = kz.filter((z) => z.kontrakt.doSezonu <= s.sezon.rok).length;
    if (n) w.push({ tekst: `Po sezonie kończą się ${ile(n, 'umowa', 'umowy', 'umów')}. Przedłużysz je w kadrze.`, zle: false });
  }
  return w;
}

interface Pilne { klucz: string; tytul: string; od: string; tresc: ReactNode }
const nadawca = (tekst: string): string => (GAZETY.find((g) => tekst.startsWith(g)) ?? (/[Zz]arząd|[Pp]rezes/.test(tekst) ? 'Zarząd' : /kontuzj|zdrow|uraz/i.test(tekst) ? 'Masażysta' : 'Kierownik drużyny'));

/** Tyle wiadomości widać od razu, na telefonie mniej. Starsze czekają pod przyciskiem. */
const najnowszych = (): number => (matchMedia('(max-width: 760px)').matches ? 2 : 4);

/** Skrzynka jak w biurze trenera: na górze sprawy do decyzji, pod nimi skrót tygodnia i wiadomości, obok otwarta treść. */
function Skrzynka({ s, pilne }: { s: StanGry; pilne: Pilne[] }) {
  const listy = s.wiadomosci.slice(0, 14);
  const [klucz, setKlucz] = useState<string | number>(pilne[0]?.klucz ?? (s.skrot ? 'skrot' : 0));
  const [starsze, setStarsze] = useState(false);
  const [ileNowych] = useState(najnowszych);
  const skrot = klucz === 'skrot' ? s.skrot : null;
  const p = pilne.find((x) => x.klucz === klucz);
  const w = listy[typeof klucz === 'number' ? klucz : 0];
  const od = p ? p.od : !skrot && w ? nadawca(w.tekst) : '';
  return (
    <section className={`panel skrzynka ${pilne.length ? '' : 'spokojna'}`} aria-label="Skrzynka">
      <header><h2>Skrzynka</h2><span className={pilne.length ? 'znacznik uwaga' : 'cichy'}>{pilne.length ? `do decyzji: ${pilne.length}` : 'nic nie czeka na decyzję'}</span></header>
      <div className="uklad">
        <ul className="lista">
          {pilne.map((x) => <li key={x.klucz}><button type="button" className="pilna" aria-pressed={klucz === x.klucz} onClick={() => setKlucz(x.klucz)}><b>{x.tytul}</b><small>{x.od}, czeka na decyzję</small></button></li>)}
          {s.skrot && <li><button type="button" aria-pressed={klucz === 'skrot'} onClick={() => setKlucz('skrot')}><b>Co się zmieniło</b><small>{naglowekSkrotu(s.skrot)}</small></button></li>}
          {listy.slice(0, starsze ? undefined : ileNowych).map((x, i) => <li key={i}><button type="button" className={x.typ} aria-pressed={klucz === i} onClick={() => setKlucz(i)}><b>{x.tekst}</b><small>{nadawca(x.tekst)}, {opisTygodnia(x.tydzien).toLowerCase()}</small></button></li>)}
          {!starsze && listy.length > ileNowych && <li><button type="button" className="starsze" onClick={() => setStarsze(true)}>Pokaż starsze ({listy.length - ileNowych})</button></li>}
        </ul>
        <div className="tresc">
          {od && <div className="nadawca"><span aria-hidden="true">{od[0]}</span><span><b>{od}</b><small>{p ? opisTygodnia(s.sezon.tydzien) : w && opisTygodnia(w.tydzien)}</small></span></div>}
          {p ? p.tresc : skrot ? <SkrotPanel skrot={skrot} /> : w ? <p className="opowiesc">{w.tekst}</p> : <p className="cichy">Skrzynka jest pusta.</p>}
        </div>
      </div>
    </section>
  );
}

export function KlubEkran({ s }: { s: StanGry }) {
  const { zrob, przejdz, bezOgladania, liczy } = useGra();
  const [odejscie, setOdejscie] = useState(false);
  const k = mojKlub(s);
  const m = meczGracza(s);
  const rywal = m && klub(s, m.dom === k.id ? m.gosc : m.dom);
  const zd = s.zdarzenie && definicja(s.zdarzenie.id);
  const lista = braki(s);
  const nastepny = s.sezon.mecze.filter((x) => !x.wynik && (x.dom === k.id || x.gosc === k.id)).sort((a, b) => a.kolejka - b.kolejka)[0];
  const pucharowy = s.puchar && meczeRundy(s.puchar, s.puchar.runda).find((x) => !x.wynik && (x.dom === k.id || x.gosc === k.id));
  const derby = s.derby.rywal ? klub(s, s.derby.rywal) : null;
  const [dw, dr, dp] = s.derby.bilanse[s.derby.rywal] ?? [0, 0, 0];
  const seria = s.derby.serie[s.derby.rywal] ?? 0;
  const trener = rywal && trenerRywala(s, rywal.id);
  const znany = rywal && znamyTrenera(s, rywal.id);
  const koszt = kosztPodgladu(s);
  const odwet = rywal && s.odwet[rywal.id];
  const praca = s.ofertaPracy && klub(s, s.ofertaPracy.klub);
  const doZalatwienia: Pilne[] = [];
  if (zd) doZalatwienia.push({ klucz: `zdarzenie-${zd.id}`, tytul: zd.tytul, od: 'Kierownik drużyny', tresc: (
        <section className="panel zdarzenie" aria-label="Zdarzenie">
          <header><h2>{zd.tytul}</h2>{KALENDARZ.includes(zd) && <span className="znacznik uwaga">{miesiac(s.sezon.tydzien)} {rokKalendarzowy(s.sezon.rok, s.sezon.tydzien)}</span>}</header>
          <p className="opowiesc">{wypelnij(s, zd.opis)}</p>
          <div className="wybory">
            {zd.wybory.map((w, i) => (
              <button type="button" key={w.tekst} onClick={() => { if (!zrob({ typ: 'rozstrzygnijZdarzenie', wybor: i }).blad) useGra.getState().powiedz(wypelnij(s, w.epilog)); }}>
                <strong>{w.tekst}</strong><Skutki lista={znaczkiSkutkow(s, w.skutki)} />
              </button>
            ))}
          </div>
        </section>
  ) });
  if (praca) doZalatwienia.push({ klucz: 'praca', tytul: `Dzwoni prezes: ${pelnaNazwa(praca)}`, od: praca.nazwa, tresc: (
        <section className="panel zdarzenie" aria-label="Oferta pracy">
          <header><h2>Dzwoni prezes: {pelnaNazwa(praca)}</h2></header>
          <p className="opowiesc">„Panie trenerze, obserwujemy Pana. Mamy dla Pana biurko, czajnik i drużynę.” {nazwaLigi(praca)}, {miejsceKlubu(s, praca.id)}. miejsce, siła {x1(silaKlubu(s, praca))}, kasa {zl(praca.saldo)}. Oferta jest ważna do końca tygodnia.</p>
          <Negocjacje key={praca.id} s={s} p={propozycja(s, null)!} nr={null} />
          <div className="wybory">
            <button type="button" onClick={() => setOdejscie(true)}><strong>Przyjmij pracę</strong><span>Pensja {zl(Math.round(pensjaPodstawowa(praca.poziom) * umowionaPensja(propozycja(s, null)!)))} za sezon, teraz masz {zl(pensjaTrenera(s))} · dawny klub będzie miał żal</span></button>
            <button type="button" onClick={() => zrob({ typ: 'odrzucPrace' })}><strong>Zostaję</strong><Skutki lista={[znaczek('zarzad', 'Zaufanie zarządu +5', 1), znaczek('kibice', 'Nastrój kibiców +4', 1)]} /></button>
          </div>
        </section>
  ) });
  if (s.prosba) doZalatwienia.push({ klucz: 'prosba', tytul: `Prośba o wolne: ${s.zawodnicy[s.prosba.zawodnik]!.nazwisko}`, od: 'Zawodnik', tresc: <ProsbaOWolne s={s} /> });
  if (biezacePytanie(s)) doZalatwienia.push({ klucz: 'konferencja', tytul: 'Konferencja prasowa', od: gazetaKlubu(s), tresc: <Konferencja s={s} /> });
  if (s.wybory) doZalatwienia.push({ klucz: 'wybory', tytul: 'Wybory prezesa', od: 'Komisja przy stoliku', tresc: <WyboryPrezesa s={s} /> });
  if (moznaTypowac(s)) doZalatwienia.push({ klucz: 'turniej', tytul: `Kupon na turniej ${s.turniej!.rok}`, od: 'Szatnia', tresc: <KuponTurnieju s={s} /> });
  if (s.ofertySponsorow.length && widac(s, 'sponsorzy')) doZalatwienia.push({ klucz: 'sponsorzy', tytul: 'Kto będzie na koszulkach?', od: 'Skarbnik', tresc: <Sponsorzy s={s} /> });
  const wyzwanie = s.scenariusz?.stan === 'trwa' ? s.scenariusz.typ : undefined;
  const zarzad = [wyzwanie ? 'Zarząd i wyzwanie' : 'Zarząd', <div className="obok-siebie">
      <Panel tytul="Zarząd" klasa="karteczka">{widac(s, 'sponsorzy') && <Prezes s={s} />}<p><b>Cel:</b> {s.cel.opis}.</p><p className="cichy">Zaufanie do trenera: {Math.round(s.zaufanie)} na 100. Reputacja klubu: {Math.round(k.reputacja)} na 100.</p></Panel>
      {wyzwanie && <Panel tytul={`Wyzwanie: ${SCENARIUSZE_TEKSTY[wyzwanie].nazwa}`}><p>{SCENARIUSZE_TEKSTY[wyzwanie].cel}</p><p className="cichy">{SCENARIUSZE_TEKSTY[wyzwanie].zasady}</p></Panel>}
  </div>] as const;
  const strzelcy = mojaKadra(s).filter((z) => z.stat.gole > 0).sort((a, b) => b.stat.gole - a.stat.gole).slice(0, 5);
  const sprawy = !lista.length ? s.sezon.tydzien > 0 && <p className="cichy">Wszystko gra. Nawet kret się uspokoił.</p> : <ul className="braki" aria-label="Sprawy do załatwienia">{lista.map((b) => <li key={b.tekst} className={b.zle ? 'zle' : ''}>{b.zle && <b>Pilne: </b>}{b.tekst}</li>)}</ul>;
  const bezOgladaniaPrzycisk = !s.zdarzenie && !s.oferty.length && <button type="button" className="lekki" disabled={liczy} onClick={() => void bezOgladania()}>Rozegraj bez oglądania</button>;
  return (
    <>
    {odejscie && praca && <Potwierdz tytul="Zmienić klub?" tak="Odchodzę" naNie={() => setOdejscie(false)} naTak={() => { setOdejscie(false); if (!zrob({ typ: 'przyjmijPrace' }).blad) useGra.getState().powiedz(`Od dziś prowadzisz: ${pelnaNazwa(praca)}.`); }}
      tekst={<p>Zostawiasz {pelnaNazwa(k)} z całą kadrą i kasą. Zabierasz prywatny portfel, umiejętności i renomę. Tego nie da się cofnąć.</p>} />}
      <Panel tytul={m ? 'Najbliższy mecz' : 'Przerwa w rozgrywkach'} klasa="mecz-tygodnia" obok={m && <span>{jestDerby(s, m) && <span className="znacznik uwaga">derby</span>} {m.europa ? <span className="znacznik uwaga">{PUCHARY_EUROPY[s.europa!.typ].nazwa}, {RUNDY_EUROPY[m.kolejka]}</span> : m.puchar && <span className="znacznik uwaga">{nazwaPucharu(s)}, {nazwaRundy(s, rundaTygodnia(s.sezon.tydzien))}</span>}</span>}>
        {m && rywal ? (
          <div className="przed-meczem">
          <div>
            {doZalatwienia.length > 0 && <button type="button" className="do-decyzji" onClick={() => document.querySelector('.skrzynka')?.scrollIntoView({ block: 'start' })}>Czeka na decyzję: <b>{doZalatwienia[0]!.tytul}</b>{doZalatwienia.length > 1 && ` i ${ile(doZalatwienia.length - 1, 'inna sprawa', 'inne sprawy', 'innych spraw')}`} ↓</button>}
            <div className="afisz"><NazwaKlubu k={wStroju(s, m.dom)} rozmiar={64} /><b>–</b><NazwaKlubu k={wStroju(s, m.gosc)} rozmiar={64} /></div>
            <dl className="fakty">
              <div><dt>Miejsce</dt><dd>{m.europa && m.kolejka === FINAL ? 'neutralne boisko' : m.dom === k.id ? (naWynajetym(k) || s.efekty.bezDomu ? 'u siebie, bez przewagi boiska' : 'u siebie') : 'wyjazd'}</dd></div>
              <div><dt>Pogoda</dt><dd>{POGODA[pogodaMeczu(s, s.sezon.tydzien, m.dom)]}</dd></div>
              <div><dt>Rywal</dt><dd>{'kraj' in rywal ? String(rywal.kraj) : taSamaLiga(rywal, k) ? `${miejsceKlubu(s, rywal.id)}. w tabeli` : nazwaLigi(rywal)}, siła {x1(silaKlubu(s, rywal))}</dd></div>
              <div><dt>My</dt><dd>{miejsceKlubu(s, k.id)}. w tabeli, siła {x1(silaKlubu(s, k))}</dd></div>
            </dl>
            {m.europa && <p className="cichy">Mecz w środku tygodnia. Po nim czeka jeszcze liga{m.dom === k.id ? '' : ', a po dalekim wyjeździe nogi będą cięższe'}.</p>}
            {odwet && <p className="rada"><b>Odwet: </b>{rywal.nazwa} {odwet.za === 'odejscie' ? 'to Twój dawny klub i czuje się porzucony' : TEKSTY_ODWETU[odwet.za]}. Zagra mocniej o {x1(silaOdwetu(s, rywal.id))} pkt siły.</p>}
            {sprawy}
            {bezOgladaniaPrzycisk}
          </div>
          <div>
            {trener && widac(s, 'odprawa') && <Zwijane klucz="trener" klasa="organizacja trener-rywala" tytul={<b>Trener rywala</b>} skrot={`${trener.nazwa}, ${znany ? OPIS_TRENERA[trener.typ].nazwa.toLowerCase() : 'nieznany'}`}>
              <p><b>Trener rywala: {trener.nazwa}{znany && `, ${OPIS_TRENERA[trener.typ].nazwa.toLowerCase()}`}.</b> {znany ? OPIS_TRENERA[trener.typ].opis : 'Nie wiemy, jak gra jego drużyna.'}</p>
              {znany ? <p className="rada"><b>Rada: </b>{OPIS_TRENERA[trener.typ].rada}</p>
                : <button type="button" onClick={() => zrob({ typ: 'podejrzyjRywala', klub: rywal.id })}>Wyślij kogoś na podgląd ({koszt ? zl(koszt) : 'za darmo'})</button>}
            </Zwijane>}
            <Warunki s={s} m={m} />
            {widac(s, 'odprawa') && <Odprawa s={s} rywal={rywal.id} />}
            {!m.europa && widac(s, 'organizacja') && (m.dom === k.id ? <OrganizacjaMeczu s={s} m={m} /> : <Wyjazd s={s} m={m} />)}
          </div>
          </div>
        ) : (
          <>
            <p>{opisTygodnia(s.sezon.tydzien)}. {widac(s, 'stadion') ? 'To czas na trening, transfery i rozbudowę stadionu.' : 'To czas na poznanie drużyny i pierwsze treningi.'}</p>
            {pucharowy && <p>{nazwaPucharu(s)}, {nazwaRundy(s, pucharowy.kolejka)}: <NazwaKlubu k={klub(s, pucharowy.dom)} /> – <NazwaKlubu k={klub(s, pucharowy.gosc)} />.</p>}
            {nastepny && <p>Następny mecz ligowy: kolejka {nastepny.kolejka}, <NazwaKlubu k={klub(s, nastepny.dom)} /> – <NazwaKlubu k={klub(s, nastepny.gosc)} />.</p>}
            {sprawy}
          </>
        )}
      </Panel>
    <Skrzynka key={`${s.sezon.rok}-${s.sezon.tydzien}-${doZalatwienia.map((x) => x.klucz).join()}`} s={s} pilne={doZalatwienia} />
    <ZaproszenieDoHali s={s} />
    {widac(s, 'oboz') && <ObozPrzygotowawczy s={s} />}
    <Podstrony klucz="klub" strony={[
      // Wyzwanie na starcie ma być widać od razu.
      wyzwanie && zarzad,
      // Zanim ruszy pierwsza liga, w tabeli są same zera.
      widac(s, 'sasiedzi') && ['Liga', <div className="obok-siebie">
        <TabelaLigowa s={s} poziom={k.poziom} kraj={k.zagranica} wiersze={tabelaKlubu(s, k.id)} skrocona />
        <div className="kolumna">
          <Panel tytul="Najskuteczniejsi">{strzelcy.length ? <ol className="krotka">{strzelcy.map((z) => <li key={z.id}>{nazwaZawodnika(z)} <b>{z.stat.gole}</b></li>)}</ol> : <p className="cichy">W tym sezonie nikt od nas jeszcze nie trafił.</p>}</Panel>
          <button type="button" className="lekki" onClick={() => przejdz('liga')}>Zobacz wszystkie ligi</button>
        </div>
      </div>],
      !wyzwanie && zarzad,
      widac(s, 'sasiedzi') && !!(derby || s.nemezis) && ['Rywale', <div className="obok-siebie">
        <PowracajacyRywal s={s} m={m ?? null} />
        {derby && <Panel tytul="Rywal zza miedzy"><p><NazwaKlubu k={derby} /></p><p>Derby: {dw} wygranych, {dr} remisów, {dp} porażek.</p>
          <p className="cichy">{seria < 0 ? 'Ostatnio górą byli oni, więc nasi wyjdą na boisko z zadrą.' : seria > 0 ? 'Ostatnio wygraliśmy my. Oni to pamiętają i będą groźniejsi.' : 'Derby mocniej zmieniają nastroje i reputację niż zwykły mecz.'}</p></Panel>}
      </div>],
      widac(s, 'okolica') && ['Wieś', <WiesKlubu s={s} />],
    ]} />
    </>
  );
}

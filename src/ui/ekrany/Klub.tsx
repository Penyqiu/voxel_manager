import { FINANSE } from '../../config/klub.ts';
import { definicja, opisSkutku, wypelnij } from '../../sim/events/zdarzenia.ts';
import { jestDerby } from '../../sim/season/derby.ts';
import { meczeRundy, RUNDY, rundaTygodnia } from '../../sim/season/puchar.ts';
import { OPIS_TRENERA } from '../../content/otoczenie.ts';
import { cierpliwosc, opisUmowy } from '../../sim/club/otoczenie.ts';
import { kosztPodgladu, trenerRywala, znamyTrenera } from '../../sim/season/trenerzy.ts';
import { LIGI } from '../../config/ligi.ts';
import { naWynajetym, pogodaMeczu, prognoza, progBankructwa } from '../../sim/club/finanse.ts';
import { jestZawodowa } from '../../sim/model/generator.ts';
import { dostepny, nazwaZawodnika } from '../../sim/model/zawodnik.ts';
import { POZYCJE, type StanGry } from '../../sim/model/typy.ts';
import { meczGracza } from '../../sim/season/tydzien.ts';
import { miejsceKlubu, tabelaLigi } from '../../sim/season/tabela.ts';
import { klub, mojaKadra, mojKlub } from '../../sim/stan.ts';
import { silaKlubu } from '../../sim/club/transfery.ts';
import { useGra } from '../../state/gra.ts';
import { ile, opisTygodnia, POZYCJA, przeszkoda, tygodni, x1, zl } from '../format.ts';
import { NazwaKlubu, Panel } from '../wspolne.tsx';
import { TabelaLigowa } from './Liga.tsx';

const POGODA = { slonce: 'słonecznie', chmury: 'pochmurno', deszcz: 'deszcz', mgla: 'mgła', snieg: 'śnieg' };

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
  if (s.sezon.kara) w.push({ tekst: `Wyrok za korupcję: ${s.sezon.kara} pkt odjęte w tym sezonie.`, zle: true });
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

export function KlubEkran({ s }: { s: StanGry }) {
  const { zrob, przejdz, bezOgladania, liczy } = useGra();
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
  return (
    <div className="siatka klub">
      <div className="kolumna">
        {zd && (
          <section className="panel zdarzenie" aria-label="Zdarzenie">
            <header><h2>{zd.tytul}</h2></header>
            <p className="opowiesc">{wypelnij(s, zd.opis)}</p>
            <div className="wybory">
              {zd.wybory.map((w, i) => (
                <button type="button" key={w.tekst} onClick={() => { if (!zrob({ typ: 'rozstrzygnijZdarzenie', wybor: i }).blad) useGra.getState().powiedz(wypelnij(s, w.epilog)); }}>
                  <strong>{w.tekst}</strong><span>{w.skutki.map((x) => opisSkutku(s, x)).filter(Boolean).join(' · ') || 'Bez skutków'}</span>
                </button>
              ))}
            </div>
          </section>
        )}
        <Panel tytul={m ? 'Najbliższy mecz' : 'Przerwa w rozgrywkach'} klasa="mecz-tygodnia" obok={m && <span>{jestDerby(s, m) && <span className="znacznik uwaga">derby</span>} {m.puchar && <span className="znacznik uwaga">Puchar gminny, {RUNDY[rundaTygodnia(s.sezon.tydzien)]}</span>}</span>}>
          {m && rywal ? (
            <>
              <div className="afisz"><NazwaKlubu k={klub(s, m.dom)} rozmiar={44} /><b>–</b><NazwaKlubu k={klub(s, m.gosc)} rozmiar={44} /></div>
              <dl className="fakty">
                <div><dt>Miejsce</dt><dd>{m.dom === k.id ? (naWynajetym(k) || s.efekty.bezDomu ? 'u siebie, bez przewagi boiska' : 'u siebie') : 'wyjazd'}</dd></div>
                <div><dt>Pogoda</dt><dd>{POGODA[pogodaMeczu(s, s.sezon.tydzien, m.dom)]}</dd></div>
                <div><dt>Rywal</dt><dd>{rywal.poziom === k.poziom ? `${miejsceKlubu(s, rywal.id)}. w tabeli` : LIGI[rywal.poziom].nazwa}, siła {x1(silaKlubu(s, rywal))}</dd></div>
                <div><dt>My</dt><dd>{miejsceKlubu(s, k.id)}. w tabeli, siła {x1(silaKlubu(s, k))}</dd></div>
              </dl>
              {trener && <div className="trener-rywala">
                <p><b>Trener rywala: {trener.nazwa}{znany && `, ${OPIS_TRENERA[trener.typ].nazwa.toLowerCase()}`}.</b> {znany ? OPIS_TRENERA[trener.typ].opis : 'Nie wiemy, jak gra jego drużyna.'}</p>
                {znany ? <p className="rada"><b>Rada: </b>{OPIS_TRENERA[trener.typ].rada}</p>
                  : <button type="button" onClick={() => zrob({ typ: 'podejrzyjRywala', klub: rywal.id })}>Wyślij kogoś na podgląd ({koszt ? zl(koszt) : 'za darmo'})</button>}
              </div>}
              {!s.zdarzenie && !s.oferty.length && <button type="button" className="lekki" disabled={liczy} onClick={() => void bezOgladania()}>Rozegraj bez oglądania</button>}
            </>
          ) : (
            <>
              <p>{opisTygodnia(s.sezon.tydzien)}. To czas na trening, transfery i rozbudowę stadionu.</p>
              {pucharowy && <p>Puchar gminny, {RUNDY[pucharowy.kolejka]}: <NazwaKlubu k={klub(s, pucharowy.dom)} /> – <NazwaKlubu k={klub(s, pucharowy.gosc)} />.</p>}
              {nastepny && <p>Następny mecz ligowy: kolejka {nastepny.kolejka}, <NazwaKlubu k={klub(s, nastepny.dom)} /> – <NazwaKlubu k={klub(s, nastepny.gosc)} />.</p>}
            </>
          )}
        </Panel>
        <Panel tytul="Sprawy do załatwienia">
          {lista.length ? <ul className="braki">{lista.map((b) => <li key={b.tekst} className={b.zle ? 'zle' : ''}>{b.zle && <b>Pilne: </b>}{b.tekst}</li>)}</ul> : <p className="cichy">Wszystko gra. Nawet kret się uspokoił.</p>}
        </Panel>
        <Panel tytul="Wiadomości">
          <ul className="wiadomosci">{s.wiadomosci.slice(0, 8).map((w, i) => <li key={i} className={w.typ}><time>{opisTygodnia(w.tydzien)}</time>{w.tekst}</li>)}</ul>
        </Panel>
      </div>
      <div className="kolumna waska">
        <Panel tytul="Zarząd"><p><b>Cel:</b> {s.cel.opis}.</p><p className="cichy">Zaufanie do trenera: {Math.round(s.zaufanie)} na 100. Reputacja klubu: {Math.round(k.reputacja)} na 100.</p></Panel>
        {derby && <Panel tytul="Rywal zza miedzy"><p><NazwaKlubu k={derby} /></p><p>Derby: {dw} wygranych, {dr} remisów, {dp} porażek.</p>
          <p className="cichy">{seria < 0 ? 'Ostatnio górą byli oni, więc nasi wyjdą na boisko z zadrą.' : seria > 0 ? 'Ostatnio wygraliśmy my. Oni to pamiętają i będą groźniejsi.' : 'Derby mocniej zmieniają nastroje i reputację niż zwykły mecz.'}</p></Panel>}
        <TabelaLigowa s={s} poziom={k.poziom} wiersze={tabelaLigi(s, k.poziom)} skrocona />
        <button type="button" className="lekki" onClick={() => przejdz('liga')}>Zobacz wszystkie osiem lig</button>
        {k.trening && mojaKadra(s).some((z) => z.goleKariera > 0) && <Panel tytul="Najskuteczniejsi">
          <ol className="krotka">{mojaKadra(s).filter((z) => z.stat.gole > 0).sort((a, b) => b.stat.gole - a.stat.gole).slice(0, 5).map((z) => <li key={z.id}>{nazwaZawodnika(z)} <b>{z.stat.gole}</b></li>)}</ol>
        </Panel>}
      </div>
    </div>
  );
}

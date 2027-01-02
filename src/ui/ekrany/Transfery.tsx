import { coJesli, kosztWypozyczenia } from '../../sim/club/coJesli.ts';
import { CoJesli } from '../coJesli.tsx';
import { useState } from 'react';
import { KADRA } from '../../config/zawodnicy.ts';
import { OPIS_CHARAKTERU } from '../../content/ludzie.ts';
import { funduszPlac } from '../../sim/club/finanse.ts';
import { oplataWypozyczenia, powodBezWypozyczenia, powrotZWypozyczenia } from '../../sim/club/wypozyczenia.ts';
import { cenaKlubu, kwotaZKlauzula, oczekiwania, przedzial, wartosc, zakazTransferow, type Klauzula, type Odpowiedz } from '../../sim/club/transfery.ts';
import { jestZawodowa } from '../../sim/model/generator.ts';
import { nazwaZawodnika, silaZawodnika } from '../../sim/model/zawodnik.ts';
import type { Pozycja, StanGry, Zawodnik } from '../../sim/model/typy.ts';
import { nazwaLigi, klub, mojKlub, nazwaSezonu, oknoTransferowe, pelnaNazwa } from '../../sim/stan.ts';
import { useGra } from '../../state/gra.ts';
import { ile, POZYCJA, zl } from '../format.ts';
import { Znak } from '../doZrobienia.tsx';
import { Okno, Panel, Potwierdz, Przycisk, Zakladki, ZnakPozycji } from '../wspolne.tsx';
import { StolNegocjacji } from '../zarzad.tsx';
import { Cechy } from './Kadra.tsx';

const zakres = ([a, b]: [number, number]): string => (a === b ? `${a}` : `${a}–${b}`);
export const silaWidoczna = (s: StanGry, z: Zawodnik): string => zakres(przedzial(s, z, silaZawodnika(z), 'sila'));

export function Transfery({ s }: { s: StanGry }) {
  const { zrob, powiedz } = useGra();
  const [filtr, setFiltr] = useState<'wszyscy' | Pozycja>('wszyscy');
  const [oferta, setOferta] = useState<number | null>(null);
  const [sprzedaz, setSprzedaz] = useState<number | null>(null);
  const [procent, setProcent] = useState<Klauzula>(0);
  const k = mojKlub(s);
  const okno = oknoTransferowe(s.sezon.tydzien);
  const lista = s.lista.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && (filtr === 'wszyscy' || z.pozycja === filtr)).sort((a, b) => silaZawodnika(b) - silaZawodnika(a));
  const sp = s.oferty.find((o) => o.id === sprzedaz);
  return (
    <>
      {s.oferty.map((o) => {
        const z = s.zawodnicy[o.zawodnik]!;
        return (
          <section className="panel zdarzenie czeka" key={o.id} aria-label="Oferta za zawodnika">
            <p className="od"><Znak musi /> Klub czeka na odpowiedź</p>
            <header><h2>{o.nemezis && s.nemezis ? <>{s.nemezis.nazwa} chce podkupić naszego zawodnika do klubu {pelnaNazwa(klub(s, o.klub))}</> : o.odwet ? <>{pelnaNazwa(klub(s, o.klub))} próbuje podebrać nam zawodnika</> : <>Oferta: {pelnaNazwa(klub(s, o.klub))} chce kupić naszego zawodnika</>}</h2></header>
            <p className="opowiesc"><ZnakPozycji p={z.pozycja} /> <b>{nazwaZawodnika(z)}</b>, {ile(z.wiek, 'rok', 'lata', 'lat')}, siła {Math.round(silaZawodnika(z))}. {nazwaLigi(klub(s, o.klub))} daje <b>{zl(o.kwota)}</b>, a jego wartość to {zl(wartosc(z, k.poziom, s.sezon.rok))}. Bez Twojej zgody nigdzie nie pójdzie{o.odwet ? ', ale to klub, który ma do nas żal. Po odmowie zamiesza zawodnikowi w głowie: morale −8, a może nawet zechce odejść' : klub(s, o.klub).poziom < k.poziom ? ', ale odmowa popsuje mu humor' : ''}.</p>
            <div className="przyciski"><button type="button" className="glowny" onClick={() => { setProcent(0); setSprzedaz(o.id); }}>Sprzedaj za {zl(o.kwota)}</button><button type="button" onClick={() => zrob({ typ: 'odpowiedzNaOferte', oferta: o.id, zgoda: false })}>Odrzuć ofertę</button></div>
          </section>
        );
      })}
      {zakazTransferow(s) && <p className="rada"><b>Wyzwanie „Tylko swoi”:</b> do końca sezonu nikogo nie kupisz ani nie wypożyczysz.</p>}
      <Panel tytul="Lista transferowa" obok={<Zakladki nazwa="Filtr pozycji" opcje={[['wszyscy', 'Wszyscy'], ['BR', 'Bramkarze'], ['OB', 'Obrońcy'], ['PO', 'Pomocnicy'], ['NA', 'Napastnicy']] as const} wybrana={filtr} ustaw={setFiltr} />}>
        <p className="cichy">{okno ? 'Okno transferowe jest otwarte.' : 'Okno jest zamknięte: teraz można brać tylko wolnych zawodników.'} Kadra: {k.kadra.length} z {KADRA.maksimum}. Kasa: {zl(k.saldo)}.{jestZawodowa(k.poziom) && ` Pensje: ${zl(funduszPlac(s, k))} za sezon.`} Siła obcych graczy to przedział. Zwęża się, gdy zagrasz przeciwko nim.</p>
        <table className="dane z-nazwiskiem">
          <thead><tr><th scope="col">Poz.</th><th scope="col">Zawodnik</th><th scope="col" className="szeroka">Wiek</th><th scope="col">Siła</th><th scope="col" className="szeroka">Klub</th><th scope="col" className="szeroka">Szacowana wartość</th><th scope="col">Oczekiwania</th><th scope="col"><span className="ukryte">Akcja</span></th></tr></thead>
          <tbody>{lista.map((z) => {
            const kl = z.klubId === null ? null : klub(s, z.klubId);
            return (
              <tr key={z.id}><td><ZnakPozycji p={z.pozycja} /></td><td>{nazwaZawodnika(z)}<small title={OPIS_CHARAKTERU[z.charakter].opis}>{z.zawod}{z.charakter !== 'zwykly' && `, ${OPIS_CHARAKTERU[z.charakter].nazwa}`}</small><small className="waska-tabela">{ile(z.wiek, 'rok', 'lata', 'lat')}, {kl ? `${pelnaNazwa(kl)}, wart. ${zl(wartosc(z, kl.poziom, s.sezon.rok))}` : 'wolny'}</small></td><td className="szeroka">{z.wiek}</td><td className="wazna">{silaWidoczna(s, z)}</td>
                <td className="szeroka">{kl ? <>{pelnaNazwa(kl)}<small>{nazwaLigi(kl)}</small></> : <b>wolny</b>}</td><td className="kwota szeroka">{kl ? zl(wartosc(z, kl.poziom, s.sezon.rok)) : 'za darmo'}</td>
                <td className="kwota">{zl(oczekiwania(s, z, false))}<small>{jestZawodowa(k.poziom) ? 'za sezon' : 'za podpis'}</small></td>
                <td><button type="button" onClick={() => setOferta(z.id)}>Złóż ofertę</button></td></tr>
            );
          })}</tbody>
        </table>
        {!lista.length && <p>Na tej pozycji nikt teraz nie szuka klubu.</p>}
      </Panel>
      {s.historiaTransferow.length > 0 && <Panel tytul="Ostatnie transfery">
        <table className="dane"><tbody>{s.historiaTransferow.slice(0, 15).map((h, i) => <tr key={i}><td>{nazwaSezonu(h.rok)}</td><td>{h.zawodnik}</td><td>{h.z} → {h.do}</td><td className="kwota">{h.kwota ? zl(h.kwota) : 'bez opłaty'}</td></tr>)}</tbody></table>
      </Panel>}
      {oferta !== null && s.zawodnicy[oferta] && <Oferta s={s} z={s.zawodnicy[oferta]} zamknij={() => setOferta(null)} />}
      {sp && <Potwierdz tytul="Sprzedać zawodnika?" tak="Sprzedaj" tekst={<p>{nazwaZawodnika(s.zawodnicy[sp.zawodnik]!)} odejdzie od razu. Na konto wpłynie {zl(kwotaZKlauzula(sp.kwota, procent))}. Tego nie da się cofnąć.{sp.zawodnik === s.kibice.ulubieniec && <b> To ulubieniec kibiców: jego sprzedaż wywoła protest i odstraszy ludzi od meczów.</b>}
        <span className="klauzula"><b>Udział w następnej sprzedaży</b><Zakladki nazwa="Udział w następnej sprzedaży" opcje={([0, 10, 20] as const).map((p) => [p, p ? `${p}% za ${zl(sp.kwota - kwotaZKlauzula(sp.kwota, p))} mniej` : 'bez udziału'] as const)} wybrana={procent} ustaw={setProcent} /><small>Gdy nowy klub sprzeda go dalej, dostaniemy swój procent.</small></span><CoJesli s={s} teraz={kwotaZKlauzula(sp.kwota, procent)} rocznie={s.zawodnicy[sp.zawodnik]!.kontrakt.pensja} /></p>} naNie={() => setSprzedaz(null)}
        naTak={() => { setSprzedaz(null); if (!zrob({ typ: 'odpowiedzNaOferte', oferta: sp.id, zgoda: true, procent }).blad) powiedz('Zawodnik sprzedany.'); }} />}
    </>
  );
}

function Oferta({ s, z, zamknij }: { s: StanGry; z: Zawodnik; zamknij: () => void }) {
  const { zrob, powiedz } = useGra();
  const k = mojKlub(s);
  const zawodowa = jestZawodowa(k.poziom);
  const wolny = z.klubId === null;
  const [kwota, setKwota] = useState(() => (wolny ? 0 : wartosc(z, klub(s, z.klubId!).poziom, s.sezon.rok)));
  const [obietnica, setObietnica] = useState(false);
  const [zaplata, setZaplata] = useState(() => oczekiwania(s, z, false));
  const [sezony, setSezony] = useState<1 | 2 | 3>(2);
  const [odp, setOdp] = useState<Odpowiedz | null>(null);
  const koszt = kwota + (zawodowa ? 0 : zaplata);
  const powod = !wolny && !oknoTransferowe(s.sezon.tydzien) ? 'Okno transferowe jest zamknięte.'
    : k.kadra.length >= KADRA.maksimum ? 'Kadra jest pełna.' : koszt > k.saldo ? `Brakuje ${zl(koszt - k.saldo)}.` : null;
  const liczba = (x: string) => Math.max(0, Math.round(Number(x) || 0));
  return (
    <Okno tytul={`Oferta: ${nazwaZawodnika(z)}`} zamknij={zamknij} szerokie>
      <div className="siatka dwie">
        <div>
          <p><ZnakPozycji p={z.pozycja} /> {POZYCJA[z.pozycja]}, {ile(z.wiek, 'rok', 'lata', 'lat')}, {z.zawod}. {wolny ? 'Bez klubu.' : `${pelnaNazwa(klub(s, z.klubId!))}.`} Siła {silaWidoczna(s, z)}.</p>
          {z.charakter !== 'zwykly' && <p><b>{OPIS_CHARAKTERU[z.charakter].nazwa}:</b> {OPIS_CHARAKTERU[z.charakter].opis}</p>}
          <Cechy s={s} z={z} />
        </div>
        <div className="pola">
          {!wolny && !zakazTransferow(s) && <details className="przy-stole"><summary><b>Usiądź do stołu</b><span>Potarguj się, zanim wyślesz ofertę</span></summary><StolNegocjacji s={s} z={z} cena={cenaKlubu(s, z)} poRuchu={() => { setKwota(cenaKlubu(useGra.getState().stan!, z)); setOdp(null); }} /></details>}
          {!wolny && <label>Kwota dla klubu (zł)<input type="number" min={0} step={10 ** Math.max(1, Math.floor(Math.log10(Math.max(10, kwota))) - 1)} value={kwota} onChange={(e) => { setKwota(liczba(e.target.value)); setOdp(null); }} /></label>}
          <label>{zawodowa ? 'Pensja za sezon (zł)' : 'Premia za podpis (zł)'}<input type="number" min={0} step={10} value={zaplata} onChange={(e) => { setZaplata(liczba(e.target.value)); setOdp(null); }} /><small>Oczekuje {zl(oczekiwania(s, z, obietnica))}.</small></label>
          {zawodowa && <Zakladki nazwa="Długość umowy" opcje={[[1, '1 sezon'], [2, '2 sezony'], [3, '3 sezony']] as const} wybrana={sezony} ustaw={setSezony} />}
          <label className="wiersz-ust"><span>Obiecaj miejsce w składzie<small>Zgodzi się na mniej. Złamana obietnica mocno psuje morale.</small></span><input type="checkbox" checked={obietnica} onChange={(e) => { setObietnica(e.target.checked); setZaplata(oczekiwania(s, z, e.target.checked)); setOdp(null); }} /></label>
          {odp && <div className="odpowiedz" role="status"><p>{odp.klub}</p><p>{odp.zawodnik}</p></div>}
          <CoJesli s={s} teraz={-koszt} rocznie={zawodowa ? -zaplata : 0} />
          <Przycisk klasa="glowny" powod={powod} onClick={() => {
            const w = zrob({ typ: 'zlozOferte', oferta: { zawodnik: z.id, kwota, zaplata, sezony, obietnica } });
            if (w.odpowiedz?.zgoda) { powiedz(`${nazwaZawodnika(z)} dołącza do klubu.`); zamknij(); } else if (w.odpowiedz) setOdp(w.odpowiedz);
          }}>Wyślij ofertę: {zl(koszt)}</Przycisk>
          {!wolny && !powodBezWypozyczenia(s, z) && <p className="cichy">Prognoza na koniec sezonu po wypożyczeniu: {zl(coJesli(s, { teraz: -kosztWypozyczenia(s, z) }).po)}</p>}
          {!wolny && <Przycisk powod={powodBezWypozyczenia(s, z)} onClick={() => { if (!zrob({ typ: 'wypozycz', zawodnik: z.id }).blad) { powiedz(`${nazwaZawodnika(z)} gra u nas ${powrotZWypozyczenia(s) % 26 ? 'do zimy' : 'do końca sezonu'}.`); zamknij(); } }}>Wypożycz {powrotZWypozyczenia(s) % 26 ? 'do zimy' : 'do końca sezonu'}: {zl(oplataWypozyczenia(s, z))}{zawodowa && ' i jego pensja'}</Przycisk>}
          {!wolny && s.wiedza[z.id] === 2 && <small>Znamy go dobrze: klub oddałby go za około {zl(cenaKlubu(s, z))}.</small>}
        </div>
      </div>
    </Okno>
  );
}

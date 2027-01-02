import { useState } from 'react';
import { POZEGNANIE } from '../config/powroty.ts';
import { OPIS_GOSCI, OPIS_PREZENTU } from '../content/powroty.ts';
import { opisDorobku } from '../sim/club/dawni.ts';
import { kosztPozegnania, powodBezGosci, szansaNamowy, zegnajacy } from '../sim/club/pozegnanie.ts';
import { nazwaZawodnika } from '../sim/model/zawodnik.ts';
import { GOSCIE, PREZENTY, type EkranPrzelomowy, type GoscPozegnania, type PrezentPozegnania, type StanGry } from '../sim/model/typy.ts';
import { osobaZNazwy } from '../sim/model/twarz.ts';
import { mojKlub } from '../sim/stan.ts';
import { useGra } from '../state/gra.ts';
import { liczba, zl } from './format.ts';
import { Buzia } from './obrazki.tsx';
import { Skutki, znaczek } from './skutki.tsx';
import { Przycisk } from './wspolne.tsx';

/** Weteran kończy karierę: goście, prezent albo jeszcze jeden sezon. */
export function Pozegnanie({ s }: { s: StanGry }) {
  const { zrob, powiedz } = useGra();
  const [gosc, setGosc] = useState<GoscPozegnania>('rywal');
  const [prezent, setPrezent] = useState<PrezentPozegnania>('zegarek');
  const z = zegnajacy(s);
  if (!z) return null;
  const k = mojKlub(s);
  const koszt = kosztPozegnania(s, gosc, prezent);
  const cena = (x: number) => (x > 0 ? [znaczek('kasa', `Koszt ${zl(x)}`, -1)] : []);
  const powod = powodBezGosci(s, gosc) ?? (koszt > 0 && koszt > k.saldo ? 'Klubu nie stać na takie pożegnanie.' : null);
  return (
    <section className="panel zdarzenie pozegnanie" aria-label="Pożegnanie weterana">
      <header><h2>{nazwaZawodnika(z)} kończy karierę</h2></header>
      <div className="osoba"><Buzia z={z} rozmiar={56} barwy={k.barwy} /><div><strong>{z.wiek} lat</strong><small>u nas {opisDorobku(s.kronika.ludzie[z.id] ?? { mecze: 0, gole: 0 })}</small>
        <p>„Trenerze, kolana już głosowały i przegłosowały mnie jednogłośnie. To mój ostatni sezon.”</p></div></div>
      <h3>Kto zagra</h3>
      <div className="wybory" role="group" aria-label="Goście">{GOSCIE.map((g) => {
        const [o, c, brak] = [OPIS_GOSCI[g], POZEGNANIE.goscie[g], powodBezGosci(s, g)];
        return <button type="button" key={g} aria-pressed={gosc === g} aria-disabled={brak ? true : undefined} title={brak ?? undefined} onClick={() => { if (!brak) setGosc(g); }}><strong>{o.nazwa}</strong><span>{brak ?? o.opis}</span>
          <Skutki lista={[...cena(kosztPozegnania(s, g, 'numer')), znaczek('kibice', `Trybuny ×${String(c.frekwencja).replace('.', ',')}`, 1), znaczek('morale', `Morale drużyny +${c.morale}`, 1), ...(c.burda ? [znaczek('inne', `Ryzyko awantury ${Math.round(c.burda * 100)}%`, -1)] : [])]} /></button>;
      })}</div>
      <h3>Prezent</h3>
      <div className="wybory" role="group" aria-label="Prezent">{PREZENTY.map((p) => {
        const [o, c] = [OPIS_PREZENTU[p], POZEGNANIE.prezenty[p]];
        return <button type="button" key={p} aria-pressed={prezent === p} onClick={() => setPrezent(p)}><strong>{o.nazwa}</strong><span>{o.opis}</span>
          <Skutki lista={[...cena(kosztPozegnania(s, gosc, p) - kosztPozegnania(s, gosc, 'numer')), znaczek('kibice', `Nastrój kibiców +${c.kibice}`, 1), znaczek('morale', `Morale drużyny +${c.morale}`, 1)]} /></button>;
      })}</div>
      <div className="przyciski">
        <Przycisk klasa="glowny" powod={powod} onClick={() => zrob({ typ: 'zagrajPozegnanie', gosc, prezent })}>Zagraj mecz pożegnalny{koszt > 0 && ` za ${zl(koszt)}`}</Przycisk>
        {!s.pozegnanie!.namawiany && <button type="button" onClick={() => { const w = zrob({ typ: 'namowWeterana' }); if (!w.blad) powiedz(w.zgoda ? 'Zgodził się na jeszcze jeden sezon!' : 'Podziękował i odmówił.', w.zgoda ? 'dobry' : 'zly'); }}>Namów na jeszcze jeden sezon (szansa {Math.round(szansaNamowy(z) * 100)}%)</button>}
        <button type="button" className="lekki" onClick={() => zrob({ typ: 'pozegnajSkromnie' })}>Kwiaty i uścisk dłoni, bez meczu</button>
      </div>
      <p className="cichy">Bilety na mecz pożegnalny zwrócą większość kosztów. Bez decyzji do końca rozgrywek skończy się na kwiatach, a szatni będzie przykro.</p>
    </section>
  );
}

/** Wieczór pożegnania na ekranie przełomowym. */
export function WieczorPozegnania({ s, e }: { s: StanGry; e: Extract<EkranPrzelomowy, { typ: 'pozegnanie' }> }) {
  return (
    <>
      <div className="wielki-herb"><Buzia z={s.zawodnicy[e.zawodnik] ?? osobaZNazwy(e.nazwa, 36)} rozmiar={128} barwy={mojKlub(s).barwy} /></div>
      <p className="miejsce">{e.klub} – {e.rywal} <b>{e.wynik}</b></p>
      <p>Strzelcy: {e.strzelcy.join(', ')}. Po drugiej stronie: {e.oni.join(', ')}.</p>
      {e.przebieg.map((x) => <p key={x} className="opowiesc">{x}</p>)}
      <dl className="fakty">
        <div><dt>Dorobek</dt><dd>{opisDorobku(e)}</dd></div>
        <div><dt>Widzów</dt><dd>{liczba(e.widzow)}</dd></div>
        <div><dt>Bilety i koszty</dt><dd>{zl(e.przychod)} / {zl(e.koszt)}</dd></div>
      </dl>
    </>
  );
}

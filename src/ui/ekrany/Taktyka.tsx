import { useState } from 'react';
import { MECZ, MIEJSCA } from '../../config/mecz.ts';
import { RADA_LINII, WPLYW_SUWAKOW, OPIS_FORMACJI } from '../../content/taktyka.ts';
import { przydatnosc, wybierzSklad } from '../../sim/ai/sklad.ts';
import { dostepny, silaZawodnika } from '../../sim/model/zawodnik.ts';
import { OPIS_ROZNEGO, OPIS_WOLNEGO } from '../../content/otoczenie.ts';
import { FORMACJE, WARIANTY_ROZNEGO, WARIANTY_WOLNEGO, type Formacja, type StanGry, type Suwak, type Taktyka } from '../../sim/model/typy.ts';
import { OPIS_DOPASOWANIA, OPIS_ZADANIA } from '../../content/zadaniaZawodnikow.ts';
import { jakPasuje, kandydaci, proponowaneZadania } from '../../sim/match/zadania.ts';
import { TYPY_ZADAN, type TypZadania } from '../../sim/model/typy.ts';
import { ZADANIA } from '../../config/zadania.ts';
import { bledySkladu, meczGracza } from '../../sim/season/tydzien.ts';
import { mojaKadra, mojKlub } from '../../sim/stan.ts';
import { widac } from '../../sim/season/odslony.ts';
import { barwyKlubu } from '../../sim/club/sponsorzy.ts';
import { SAMOUCZEK } from '../../content/samouczek.ts';
import { useGra } from '../../state/gra.ts';
import { polozenie, zamien, type Miejsce } from '../../state/ustawienie.ts';
import { POZYCJA, przeszkoda, SUWAK } from '../format.ts';
import { OSTROSC_OPIS } from '../../content/sezon.ts';
import { Asystent } from '../zycie.tsx';
import { Koszulka, Panel, Zakladki, ZnakPozycji } from '../wspolne.tsx';
import { Podstrony } from '../podstrony.tsx';

export function Suwaki({ t, ustaw }: { t: Pick<Taktyka, 'pressing' | 'tempo' | 'nastawienie' | 'linia' | 'ostrosc'>; ustaw: (x: Partial<Taktyka>) => void }) {
  return (['pressing', 'tempo', 'nastawienie', 'linia', 'ostrosc'] as const).map((k) => (
    <div className="suwak" key={k}>
      <span>{SUWAK[k].nazwa}</span>
      <Zakladki nazwa={SUWAK[k].nazwa} opcje={([-1, 0, 1] as const).map((x) => [x, SUWAK[k].poziomy[x]] as const)} wybrana={t[k] ?? 0} ustaw={(x: Suwak) => ustaw({ [k]: x })} />
      <small>{k === 'ostrosc' ? OSTROSC_OPIS[t.ostrosc ?? 0].opis : WPLYW_SUWAKOW[k][t[k] ?? 0]}</small>
    </div>
  ));
}

/** Porównuje szybkość naszych obrońców i napastników najbliższego rywala. */
function radaLinii(s: StanGry): string {
  const m = meczGracza(s);
  const rywal = m && s.kluby[m.dom === s.klubGracza ? m.gosc : m.dom];
  if (!rywal) return '';
  const szybkosc = (k: typeof rywal, p: 'OB' | 'NA') => {
    const z = k.taktyka.sklad.filter((id, i) => id > 0 && MIEJSCA[k.taktyka.formacja][i] === p).map((id) => s.zawodnicy[id]?.cechy.szybkosc ?? 0);
    return z.length ? z.reduce((a, b) => a + b, 0) / z.length : null;
  };
  const [nasi, ich] = [szybkosc(mojKlub(s), 'OB'), szybkosc(rywal, 'NA')];
  if (nasi === null || ich === null) return '';
  return RADA_LINII[nasi - ich > 4 ? 'szybsi' : nasi - ich < -4 ? 'wolniejsi' : 'rowni'];
}

export function TaktykaEkran({ s }: { s: StanGry }) {
  const { zrob, powiedz } = useGra();
  const [wybrane, setWybrane] = useState<Miejsce | null>(null);
  const k = mojKlub(s);
  const t = k.taktyka;
  const kz = mojaKadra(s);
  const rezerwa = kz.filter((z) => !t.sklad.includes(z.id) && !t.lawka.includes(z.id)).sort((a, b) => silaZawodnika(b) - silaZawodnika(a));
  const bledy = bledySkladu(s);
  const ustaw = (x: Partial<Taktyka>) => zrob({ typ: 'ustawTaktyke', taktyka: x });
  const zawodnik = (m: Miejsce) => s.zawodnicy[m.typ === 'rezerwa' ? m.id : (m.typ === 'sklad' ? t.sklad : t.lawka)[m.nr] ?? 0];

  const przenies = (a: Miejsce, b: Miejsce): void => {
    setWybrane(null);
    if (a.typ === 'rezerwa' && b.typ === 'rezerwa') return;
    // Kontuzjowanego ani zawieszonego nie da się wstawić: gra mówi dlaczego.
    for (const [m, cel] of [[a, b], [b, a]] as const) {
      const z = zawodnik(m);
      if (z && cel.typ !== 'rezerwa' && m.typ === 'rezerwa' && !dostepny(z)) return powiedz(`${z.nazwisko} nie zagra: ${przeszkoda(z)}.`, 'zly');
    }
    ustaw(zamien(t, a, b));
  };
  const rowne = (a: Miejsce, b: Miejsce) => a.typ === b.typ && (a.typ === 'rezerwa' ? a.id === (b as { id: number }).id : a.nr === (b as { nr: number }).nr);
  const klik = (m: Miejsce) => { if (!wybrane) { if (zawodnik(m) || m.typ !== 'rezerwa') setWybrane(m); } else if (rowne(wybrane, m)) setWybrane(null); else przenies(wybrane, m); };
  const uchwyty = (m: Miejsce) => ({
    draggable: !!zawodnik(m),
    onDragStart: (e: React.DragEvent) => { e.dataTransfer.setData('text/plain', JSON.stringify(m)); e.dataTransfer.effectAllowed = 'move'; },
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDrop: (e: React.DragEvent) => { e.preventDefault(); try { przenies(JSON.parse(e.dataTransfer.getData('text/plain')) as Miejsce, m); } catch { /* upuszczono coś spoza gry */ } },
    onClick: () => klik(m),
    'aria-pressed': wybrane ? rowne(wybrane, m) : false,
  });

  const zmienFormacje = (f: Formacja): void => {
    if (f === t.formacja) return;
    // Ta sama jedenastka na nowych miejscach, a gdy się nie da, asystent wybiera od nowa.
    const nasi = t.sklad.map((id) => s.zawodnicy[id]).filter((z) => z && dostepny(z)) as typeof kz;
    const w = nasi.length === 11 ? wybierzSklad(nasi, f) : wybierzSklad(kz, f);
    ustaw({ formacja: f, sklad: w.sklad, ...(nasi.length === 11 ? {} : { lawka: w.lawka, karny: w.karny, rozny: w.rozny, wolny: w.wolny }) });
  };

  const wykonawca = (pole: 'rozny' | 'wolny', nazwa: string, cecha: 'podania' | 'strzal') => (
    <label className="wiersz-ust"><span>{nazwa}</span>
      <select value={t.sklad.includes(t[pole]) ? t[pole] : 0} onChange={(e) => ustaw({ [pole]: +e.target.value })}><option value={0}>wybiera asystent</option>
        {t.sklad.slice(1).filter((id) => id > 0).map((id) => s.zawodnicy[id]!).sort((a, b) => b.cechy[cecha] - a.cechy[cecha]).map((z) => <option key={z.id} value={z.id}>{z.nazwisko} ({cecha === 'podania' ? 'podania' : 'strzał'} {Math.round(z.cechy[cecha])})</option>)}</select></label>
  );

  const zadania = t.zadania ?? {};
  const dajZadanie = (typ: TypZadania, id: number): void => {
    const nowe = Object.fromEntries(Object.entries(zadania).filter(([x, kto]) => x !== typ && kto !== id));
    ustaw({ zadania: id ? { ...nowe, [typ]: id } : nowe });
  };
  const zadanie = (typ: TypZadania) => {
    const ludzie = kandydaci(t, s.zawodnicy, typ);
    const id = zadania[typ] ?? 0;
    const o = OPIS_ZADANIA[typ];
    const kto = ludzie.find((x) => x.z.id === id);
    return (
      <div className="zadanie" key={typ}>
        <label className="wiersz-ust"><span><ZnakPozycji p={ZADANIA[typ].pozycja} /> {o.nazwa}</span>
          <select value={id} onChange={(e) => dajZadanie(typ, +e.target.value)}><option value={0}>nikt</option>
            {id > 0 && !kto && <option value={id}>{s.zawodnicy[id]?.nazwisko} (nie gra na tej pozycji)</option>}
            {ludzie.map(({ z, d }) => <option key={z.id} value={z.id}>{z.nazwisko} ({OPIS_DOPASOWANIA[jakPasuje(d)]})</option>)}</select></label>
        <small>{o.opis} <b>Cena:</b> {o.cena}</small>
        {id > 0 && !kto && <small className="ostrzezenie">Zadanie nie działa, bo zawodnik nie gra na tej pozycji.</small>}
      </div>
    );
  };

  const kafel = (m: Miejsce) => {
    const z = zawodnik(m);
    if (!z) return <button type="button" className="kafel pusty" {...uchwyty(m)}>wolne miejsce</button>;
    const p = przeszkoda(z);
    return (
      <button type="button" className={`kafel ${p ? 'poza-gra' : ''}`} {...uchwyty(m)}>
        <ZnakPozycji p={z.pozycja} /><span>{z.nazwisko}<small>{p || `kondycja ${Math.round(z.kondycja)}`}</small></span><b>{Math.round(silaZawodnika(z))}</b>
      </button>
    );
  };

  return (
    <div className="siatka taktyka">
      <div className="kolumna">
        <Panel tytul="Ustawienie" obok={<Zakladki nazwa="Formacja" opcje={FORMACJE.map((f) => [f, f] as const)} wybrana={t.formacja} ustaw={zmienFormacje} />}>
          <p className="cichy">{OPIS_FORMACJI[t.formacja]} {wybrane ? <b>Wybierz drugie miejsce, żeby zamienić.</b> : 'Przeciągnij zawodnika albo wskaż dwa miejsca po kolei.'}</p>
          <div className="boisko">
            {t.sklad.map((id, nr) => {
              const { x, y } = polozenie(t.formacja, nr);
              const z = s.zawodnicy[id];
              const p = MIEJSCA[t.formacja][nr]!;
              const naSwoim = z && (z.pozycja === p ? 1 : z.poboczne.includes(p) ? 0.5 : 0);
              return (
                <button type="button" key={nr} className={`gracz ${z ? '' : 'pusty'} ${z && !dostepny(z) ? 'poza-gra' : ''}`} style={{ left: `${x}%`, top: `${y}%` }} {...uchwyty({ typ: 'sklad', nr })}
                  aria-label={z ? `${POZYCJA[p]}: ${z.nazwisko}, siła na tej pozycji ${Math.round(przydatnosc(z, p))}` : `${POZYCJA[p]}: puste miejsce`}>
                  <Koszulka barwy={barwyKlubu(s, k)} rozmiar={46} nr={z ? Math.round(przydatnosc(z, p)) : '?'} />
                  <span>{z ? z.nazwisko : 'puste'}</span>
                  {z && (naSwoim !== 1 || !dostepny(z)) && <em>{!dostepny(z) ? 'nie zagra' : naSwoim ? `zwykle ${z.pozycja}` : `obca pozycja (${z.pozycja})`}</em>}
                  {z && z.kondycja < 60 && dostepny(z) && naSwoim === 1 && <em>zmęczony {Math.round(z.kondycja)}</em>}
                </button>
              );
            })}
          </div>
        </Panel>
        <Asystent s={s} />
      </div>
      <div className="kolumna">
        {bledy.length > 0 && <section className="panel blad-skladu" role="alert"><h2>Ten skład nie może zagrać</h2><ul>{bledy.map((b) => <li key={b}>{b}</li>)}</ul></section>}
        <Panel tytul={`Ławka: ${t.lawka.length} z ${MECZ.lawka}`} obok={<button type="button" className={bledy.length && s.samouczek < SAMOUCZEK.length ? 'wskazany' : ''} onClick={() => { zrob({ typ: 'automatycznySklad' }); setWybrane(null); }}>Wybierz skład za mnie</button>}>
          <div className="kafle">{Array.from({ length: MECZ.lawka }, (_, nr) => <span key={nr}>{kafel({ typ: 'lawka', nr })}</span>)}</div>
          <h3>Poza składem</h3>
          <div className="kafle">{rezerwa.length ? rezerwa.map((z) => <span key={z.id}>{kafel({ typ: 'rezerwa', id: z.id })}</span>) : <p className="cichy">Wszyscy są w składzie albo na ławce.</p>}</div>
        </Panel>
        <Podstrony klucz="taktyka" strony={[
          ['Styl gry', <Panel tytul="Styl gry">
          <Suwaki t={t} ustaw={ustaw} />
          {radaLinii(s) && <p className="rada"><b>Asystent o linii obrony: </b>{radaLinii(s)}</p>}
          <label className="wiersz-ust"><span>Rzuty karne</span>
            <select value={t.karny} onChange={(e) => ustaw({ karny: +e.target.value })}><option value={0}>wybiera asystent</option>{t.sklad.filter((id) => id > 0).map((id) => <option key={id} value={id}>{s.zawodnicy[id]!.nazwisko} (strzał {Math.round(s.zawodnicy[id]!.cechy.strzal)})</option>)}</select></label>
          <label className="wiersz-ust"><span>Asystent sam robi zmiany w meczu</span><input type="checkbox" checked={t.autoZmiany} onChange={(e) => ustaw({ autoZmiany: e.target.checked })} /></label>
        </Panel>],
          widac(s, 'zadania') && ['Zadania', <Panel tytul="Zadania zawodników" obok={<button type="button" onClick={() => ustaw({ zadania: proponowaneZadania(t, s.zawodnicy) })}>Dobierz zadania za mnie</button>}>
          <p className="cichy">Zadanie pomaga tylko temu, kto do niego pasuje. Źle dobrane szkodzi. Jeden zawodnik może mieć jedno zadanie i kończy je, gdy zejdzie z boiska.</p>
          {TYPY_ZADAN.map(zadanie)}
        </Panel>, Object.values(t.zadania ?? {}).filter(Boolean).length],
          widac(s, 'stale') && ['Stałe fragmenty', <Panel tytul="Stałe fragmenty" obok={<span>wyćwiczenie {Math.round(s.stale)} na 100</span>}>
          {wykonawca('rozny', 'Rzuty rożne', 'podania')}
          <Zakladki nazwa="Wariant rożnego" opcje={WARIANTY_ROZNEGO.map((w) => [w, OPIS_ROZNEGO[w].nazwa] as const)} wybrana={t.wariantRoznego} ustaw={(wariantRoznego) => ustaw({ wariantRoznego })} />
          <p className="cichy">{OPIS_ROZNEGO[t.wariantRoznego].opis}</p>
          {wykonawca('wolny', 'Rzuty wolne', t.wariantWolnego === 'strzal' ? 'strzal' : 'podania')}
          <Zakladki nazwa="Wariant wolnego" opcje={WARIANTY_WOLNEGO.map((w) => [w, OPIS_WOLNEGO[w].nazwa] as const)} wybrana={t.wariantWolnego} ustaw={(wariantWolnego) => ustaw({ wariantWolnego })} />
          <p className="cichy">{OPIS_WOLNEGO[t.wariantWolnego].opis} Wyćwiczenie rośnie na treningu „Stałe fragmenty”.</p>
        </Panel>],
        ]} />
      </div>
    </div>
  );
}

import { useState } from 'react';
import { celPo, budzetPo, opiszCel, pensjaPo, zwyklyCel, type Propozycja } from '../sim/club/negocjacje.ts';
import { pensjaPodstawowa } from '../sim/club/otoczenie.ts';
import { NEGOCJACJE } from '../config/zagranica.ts';
import type { RozmowaOPracy, StanGry, WarunkiPracy } from '../sim/model/typy.ts';
import { useGra } from '../state/gra.ts';
import { ile, zl } from './format.ts';
import { Zakladki } from './wspolne.tsx';

const ODPOWIEDZI: Record<RozmowaOPracy['odpowiedz'], string> = {
  zgoda: '„Umowa stoi. Czajnik też już stoi.” Ustalenia czekają na podpis.',
  blisko: '„Hm. Prawie. Gdyby Pan spuścił odrobinę, to ja już szukam długopisu.”',
  daleko: '„Panie, my tu mamy klub, a nie mennicę.” Trzeba wyraźnie zejść z życzeń.',
  koniec: 'Prezes odłożył słuchawkę. Ta propozycja jest już nieaktualna.',
};

/** Rozmowa z prezesem przed podpisaniem umowy: pensja, budżet na start i cel zarządu. */
export function Negocjacje({ s, p, nr }: { s: StanGry; p: Propozycja; nr: number | null }) {
  const zrob = useGra((g) => g.zrob);
  const [w, setW] = useState<WarunkiPracy>(p.rozmowa?.warunki ?? { pensja: 0, budzet: 0, cel: 0 });
  const odp = p.rozmowa?.odpowiedz;
  const zwykly = zwyklyCel(s, p);
  const pensja = (x: number) => zl(Math.round(pensjaPodstawowa(p.poziom) * pensjaPo(p, { ...w, pensja: x })));
  const cel = (c: WarunkiPracy['cel']) => opiszCel(p.poziom, p.kraj, celPo(zwykly, c)).opis;
  const cele = ([1, 0, -1] as const).filter((c) => !c || celPo(zwykly, c) !== zwykly);
  if (odp === 'koniec') return <p className="negocjacje rada">{ODPOWIEDZI.koniec}</p>;
  if (odp === 'zgoda') return (
    <div className="negocjacje"><p className="rada">{ODPOWIEDZI.zgoda}</p>
      <p>Pensja {pensja(w.pensja)} za sezon{budzetPo(p, w) > 0 && `, budżet na start ${zl(budzetPo(p, w))}`}. Cel: {cel(w.cel)}.</p></div>
  );
  const zostalo = NEGOCJACJE.prob - (p.rozmowa?.proby ?? 0);
  const proszeOCos = w.pensja > 0 || w.budzet > 0 || w.cel > 0;
  return (
    <section className="negocjacje" aria-label="Warunki pracy">
      <h2>Warunki</h2>
      <div className="wiersz-ust"><span>Pensja za sezon</span><Zakladki nazwa="Pensja za sezon" opcje={NEGOCJACJE.pensja.map((_, i) => [i, pensja(i)] as const)} wybrana={w.pensja} ustaw={(x) => setW({ ...w, pensja: x })} /></div>
      <div className="wiersz-ust"><span>Budżet na start</span><Zakladki nazwa="Budżet na start" opcje={NEGOCJACJE.budzet.map((_, i) => [i, i ? zl(budzetPo(p, { ...w, budzet: i })) : 'bez dodatku'] as const)} wybrana={w.budzet} ustaw={(x) => setW({ ...w, budzet: x })} /></div>
      <div className="wiersz-ust"><span>Cel zarządu<small>{cel(w.cel)}</small></span><Zakladki nazwa="Cel zarządu" opcje={cele.map((c) => [c, c > 0 ? 'łatwiejszy' : c ? 'trudniejszy' : 'zwykły'] as const)} wybrana={w.cel} ustaw={(x) => setW({ ...w, cel: x })} /></div>
      <p className="rada" aria-live="polite">{odp ? ODPOWIEDZI[odp] : 'Prezes słucha. Trudniejszy cel robi na nim wrażenie, a im większa Twoja renoma, tym więcej zniesie.'}</p>
      <div className="w-rzedzie lewo">
        <button type="button" disabled={!proszeOCos} onClick={() => zrob({ typ: 'negocjujPrace', nr, warunki: w })}>Poproś o te warunki</button>
        <small className="cichy">{zostalo === 1 ? 'Ostatnia próba. Po odmowie klub wycofa propozycję.' : `Zostały ${ile(zostalo, 'próba', 'próby', 'prób')}. Podpisać można w każdej chwili, wtedy na warunkach prezesa.`}</small>
      </div>
    </section>
  );
}

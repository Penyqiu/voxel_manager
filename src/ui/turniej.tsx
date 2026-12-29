import { useState } from 'react';
import { DOKAD, GOLE_W_FINALE, NAZWA_TURNIEJU } from '../content/turnieje.ts';
import { TURNIEJ } from '../config/epoka.ts';
import type { StanGry } from '../sim/model/typy.ts';
import { faworyci, pytanieOPolske, turniejRoku } from '../sim/season/turniej.ts';
import { useGra } from '../state/gra.ts';

/** Kupon szatni przed wielkim turniejem: trzy pytania, jedna próba. */
export function KuponTurnieju({ s }: { s: StanGry }) {
  const { zrob, powiedz } = useGra();
  const [typy, setTypy] = useState<(number | null)[]>([null, null, null]);
  const t = turniejRoku(s.seed, s.turniej!.rok)!;
  const druzyny = faworyci(t);
  const pytania: [string, readonly string[]][] = [
    ['Kto zostanie mistrzem?', druzyny],
    pytanieOPolske(t) ? ['Jak daleko zajdzie Polska?', DOKAD.slice(1)] : ['Kto przegra finał?', druzyny],
    ['Ile goli padnie w finale, bez karnych?', GOLE_W_FINALE],
  ];
  const kto = s.zawodnicy[s.turniej!.kadrowicz];
  return (
    <section className="panel zdarzenie kupon" aria-label="Kupon turnieju">
      <header><h2>{NAZWA_TURNIEJU[t.typ]} {t.rok}</h2><span className="znacznik uwaga">kupon szatni</span></header>
      <p className="opowiesc">Kierownik zbiera typy do puszki po kawie. Jego zdaniem liczą się cztery drużyny.{kto && ` Trzymamy kciuki: na turniej jedzie ${kto.imie} ${kto.nazwisko}.`}</p>
      {pytania.map(([pytanie, odpowiedzi], nr) => (
        <fieldset key={pytanie}><legend>{pytanie}</legend>
          <div className="rodzaje">{odpowiedzi.map((o, i) => <button type="button" key={o} aria-pressed={typy[nr] === i} onClick={() => setTypy(typy.map((x, j) => (j === nr ? i : x)))}>{o}</button>)}</div></fieldset>
      ))}
      <button type="button" className="glowny" disabled={typy.includes(null)} onClick={() => { if (!zrob({ typ: 'typujTurniej', typy: typy as [number, number, number] }).blad) powiedz('Kupon w puszce. Wyniki po turnieju.'); }}>Wrzuć kupon</button>
      <p className="cichy">Komplet daje drużynie morale +{TURNIEJ.morale[3]}, a Tobie nagrodę do portfela. Kupon jest dobrowolny.</p>
    </section>
  );
}

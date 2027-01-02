import { tutejsze } from '../sim/club/miejscowe.ts';
import { useState } from 'react';
import { NAZWA_TURNIEJU, REMIZA, WYSTEP } from '../content/turnieje.ts';
import { TURNIEJ } from '../config/epoka.ts';
import type { StanGry } from '../sim/model/typy.ts';
import { faworyci, turniejRoku } from '../sim/season/turniej.ts';
import { mojKlub } from '../sim/stan.ts';
import { useGra } from '../state/gra.ts';

/** Kupon szatni przed wielkim turniejem: trzy pytania, jedna próba. */
export function KuponTurnieju({ s }: { s: StanGry }) {
  const { zrob, powiedz } = useGra();
  const [typy, setTypy] = useState<(number | null)[]>([null, null, null]);
  const t = turniejRoku(s.seed, s.turniej!.rok)!;
  const kto = s.zawodnicy[s.turniej!.kadrowicz];
  const pytania: [string, readonly string[], string][] = [
    ['Kto zostanie mistrzem?', faworyci(t), ''],
    ['Kto z szatni obstawi turniej najlepiej?', s.turniej!.szatnia.typerzy, 'Starsi widzieli więcej turniejów, ale piłka bywa złośliwa.'],
    kto ? [`Jak wypadnie ${kto.imie} ${kto.nazwisko}?`, WYSTEP.map((x) => x.typ), 'Napastnik częściej strzela, a bramkarz częściej siedzi.'] : [tutejsze(mojKlub(s).zagranica, 'Ilu ludzi obejrzy finał w remizie?'), REMIZA.map((x) => x.typ), 'Im lepszy nastrój kibiców, tym ciaśniej.'],
  ];
  return (
    <section className="panel zdarzenie kupon" aria-label="Kupon turnieju">
      <header><h2>{NAZWA_TURNIEJU[t.typ]} {t.rok}</h2><span className="znacznik uwaga">kupon szatni</span></header>
      <p className="opowiesc">Kierownik zbiera typy do puszki po kawie. Jego zdaniem liczą się cztery drużyny.{kto && ` Trzymamy kciuki: na turniej jedzie ${kto.imie} ${kto.nazwisko}.`}</p>
      {pytania.map(([pytanie, odpowiedzi, podpowiedz], nr) => (
        <fieldset key={pytanie}><legend>{pytanie}</legend>
          <div className="rodzaje">{odpowiedzi.map((o, i) => <button type="button" key={o} aria-pressed={typy[nr] === i} onClick={() => setTypy(typy.map((x, j) => (j === nr ? i : x)))}>{o}</button>)}</div>{podpowiedz && <small className="cichy">{podpowiedz}</small>}</fieldset>
      ))}
      <button type="button" className="glowny" disabled={typy.includes(null)} onClick={() => { if (!zrob({ typ: 'typujTurniej', typy: typy as [number, number, number] }).blad) powiedz('Kupon w puszce. Wyniki po turnieju.'); }}>Wrzuć kupon</button>
      <p className="cichy">Komplet daje drużynie morale +{TURNIEJ.morale[3]}, a Tobie nagrodę do portfela. Kupon jest dobrowolny.</p>
    </section>
  );
}

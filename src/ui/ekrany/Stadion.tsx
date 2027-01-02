import { PrognozaPo } from '../coJesli.tsx';
import { coJesliBudowa } from '../../sim/club/coJesli.ts';
import { useMemo, useRef, useState } from 'react';
import { ROZBUDOWY, OSWIETLENIE } from '../../config/klub.ts';
import { LIGI } from '../../config/ligi.ts';
import { frekwencja, naWynajetym, pogodaMeczu, przewagaGospodarza, wymaganyStadion } from '../../sim/club/finanse.ts';
import { przeszkodaBudowy } from '../../sim/club/stadion.ts';
import { stanMurawy } from '../../sim/season/warunki.ts';
import { miejsceKlubu } from '../../sim/season/tabela.ts';
import type { Poziom, StanGry } from '../../sim/model/typy.ts';
import { mojKlub } from '../../sim/stan.ts';
import { useGra } from '../../state/gra.ts';
import { useUstawienia } from '../../state/ustawienia.ts';
import { budowaKlubu, poraRoku } from '../../state/widokMeczu.ts';
import { maWebGL, type Scena } from '../../view3d/scena.ts';
import { Plotno } from '../Plotno.tsx';
import { liczba, tygodni, zl } from '../format.ts';
import { Panel, Potwierdz, Przycisk } from '../wspolne.tsx';

export function Stadion({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  const grafika = useUstawienia((u) => u.grafika);
  const [bez3d, setBez3d] = useState(() => grafika === 'tekst' || !maWebGL());
  const [pytaj, setPytaj] = useState(false);
  const scena = useRef<Scena | null>(null);
  const k = mojKlub(s);
  const nast = ROZBUDOWY[k.stadion];
  const zysk = pytaj ? coJesliBudowa(s) : null;
  const wymagany = wymaganyStadion(k.poziom);
  const widzow = frekwencja(k, { miejsce: miejsceKlubu(s, k.id), miejsceRywala: 5, pogoda: 'chmury' });
  const opcje = useMemo(() => ({
    stadion: k.stadion, budowa: budowaKlubu(k), pora: poraRoku(s.sezon.tydzien), pogoda: pogodaMeczu(s, s.sezon.tydzien, k.id), swiatlo: 'dzien' as const, derby: false,
    murawa: stanMurawy(s, s.sezon.tydzien, k.id), transparenty: [], wies: s.wies, kraj: k.zagranica,
    widzow: 0, barwyGospodarza: k.barwy, ludzie: null, jakosc: grafika === 'niska' ? 'niska' as const : 'wysoka' as const,
  }), [s, k, grafika]);
  const obroc = (kat: number, wys = 0, odl = 0) => { const o = scena.current?.obrot; if (!o) return; o.sam = false; o.kat += kat; o.wys = Math.min(1.35, Math.max(0.16, o.wys + wys)); o.odl = Math.min(190, Math.max(60, o.odl + odl)); };
  return (
    <div className="siatka stadion">
      <div className="kolumna">
        <div className="widok-stadionu">
          {bez3d ? <p>Widok 3D jest wyłączony. Obiekt ma {k.stadion} z {ROZBUDOWY.length} rozbudów{k.stadion > 0 && `, ostatnia to ${ROZBUDOWY[k.stadion - 1]!.nazwa.toLowerCase()}`}.</p> : (
            <>
              <div className="uchwyt" onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={(e) => { if (e.buttons) obroc(-e.movementX * 0.006, e.movementY * 0.004); }}>
                <Plotno opcje={opcje} scenaRef={scena} klatka={() => null} naBlad={() => setBez3d(true)} opis={`Stadion klubu, ukończone rozbudowy: ${k.stadion}`} />
              </div>
              <div className="sterowanie" role="toolbar" aria-label="Kamera"><button type="button" onClick={() => obroc(-0.35)}>◄ Obróć</button><button type="button" onClick={() => obroc(0.35)}>Obróć ►</button><button type="button" onClick={() => obroc(0, 0, -18)}>Bliżej</button><button type="button" onClick={() => obroc(0, 0, 18)}>Dalej</button></div>
            </>
          )}
        </div>
        <Panel tytul="Obiekt w liczbach">
          <dl className="fakty">
            <div><dt>Typowa frekwencja</dt><dd>{liczba(widzow)} osób</dd></div>
            <div><dt>Przewaga własnego boiska</dt><dd>{naWynajetym(k) ? 'brak, gramy na wynajętym' : `+${przewagaGospodarza(k)} do siły`}</dd></div>
            <div><dt>Wymóg ligi</dt><dd>{k.stadion >= wymagany ? 'spełniony' : `brakuje: ${ROZBUDOWY.slice(k.stadion, wymagany).map((r) => r.nazwa.toLowerCase()).join(', ')}`}</dd></div>
          </dl>
          {naWynajetym(k) && <p className="ostrzezenie">Do czasu rozbudowy mecze domowe odbywają się na wynajętym stadionie. Klub płaci czynsz i traci przewagę własnego boiska.</p>}
        </Panel>
      </div>
      <Panel tytul="Rozbudowa">
        {k.budowa && <p className="ostrzezenie">Trwa budowa: {ROZBUDOWY[k.budowa.cel - 1]!.nazwa}. Zostało: {tygodni(k.budowa.zostalo)}.</p>}
        <ol className="rozbudowy">
          {ROZBUDOWY.map((r, i) => {
            const poziom = (7 - i) as Poziom;
            const stan = i < k.stadion ? 'gotowe' : k.budowa?.cel === i + 1 ? 'w budowie' : i === k.stadion ? 'następna' : 'później';
            return (
              <li key={r.nazwa} className={stan.replace(' ', '-')}>
                <div><b>{r.nazwa}</b><em>{stan === 'gotowe' ? '✓ gotowe' : stan}</em></div>
                <p>{r.opis} Kibice +{Math.round(r.frekwencja * 100)}%.{i + 1 === OSWIETLENIE && ' Co trzecia kolejka przy światłach.'}</p>
                <small>{zl(r.koszt)}, {tygodni(r.tygodnie)}, wymagane od: {LIGI[poziom].nazwa}</small>
                {i === k.stadion && !k.budowa && <Przycisk klasa="glowny" powod={przeszkodaBudowy(k)} onClick={() => setPytaj(true)}>Zbuduj za {zl(r.koszt)}</Przycisk>}
              </li>
            );
          })}
        </ol>
      </Panel>
      {pytaj && nast && <Potwierdz tytul={`Budujemy: ${nast.nazwa}?`} tak="Zaczynamy budowę" tekst={<><p>{`Koszt ${zl(nast.koszt)} schodzi z konta od razu. Zostanie ${zl(k.saldo - nast.koszt)}. Budowa potrwa ${tygodni(nast.tygodnie)}.`}</p>{zysk && <PrognozaPo przed={zysk.przed} po={zysk.po} {...(zysk.rocznie > 0 && { dopisek: `Większe wpływy z trybun: około ${zl(zysk.rocznie)} za pełny sezon w tej lidze.` })} />}</>} naNie={() => setPytaj(false)} naTak={() => { setPytaj(false); zrob({ typ: 'rozbudujStadion' }); }} />}
    </div>
  );
}

import { coJesli } from '../../sim/club/coJesli.ts';
import { KIBICE, SZTAB } from '../../config/otoczenie.ts';
import { OPIS_ROLI, OPIS_TRUDNOSCI } from '../../content/otoczenie.ts';
import { cierpliwosc, doping, kandydat, kosztSztabu, maWSztabie, mnoznikKibicow, odprawaRoli, opisUmowy, pensjaRoli } from '../../sim/club/otoczenie.ts';
import { nazwaZawodnika } from '../../sim/model/zawodnik.ts';
import { ROLE, type StanGry } from '../../sim/model/typy.ts';
import { mojKlub } from '../../sim/stan.ts';
import { useGra } from '../../state/gra.ts';
import { zl } from '../format.ts';
import { Wyprawy } from '../warsztat.tsx';
import { Szatnia, WidokSzatni } from '../okolica.tsx';
import { Asystent } from '../zycie.tsx';
import { Panel, Pasek, Przycisk } from '../wspolne.tsx';
import { Podstrony } from '../podstrony.tsx';

const nastroj = (n: number): string => (n >= KIBICE.doping.od ? 'Śpiewają od pierwszej minuty.' : n >= 45 ? 'Przychodzą, klaszczą i narzekają. Jak zawsze.' : n > KIBICE.gwizdy.od ? 'Coraz częściej wychodzą przed końcem.' : 'Gwiżdżą, zanim piłka się potoczy.');

export function Sztab({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  const k = mojKlub(s);
  const idol = s.zawodnicy[s.kibice.ulubieniec];
  const frekwencja = Math.round((mnoznikKibicow(s) - 1) * 100);
  const d = doping(s);
  const pelny = s.sztab.length >= SZTAB.miejsc ? `Klub stać najwyżej na ${SZTAB.miejsc} osoby w sztabie.` : k.saldo < 0 ? 'Klub jest pod kreską i nikogo nie zatrudni.' : null;
  return (
    <Podstrony klucz="sztab" strony={[
      ['Sztab', <div className="kolumna">
      <Panel tytul="Sztab" obok={<b>{s.sztab.length} z {SZTAB.miejsc}, {zl(kosztSztabu(s))} za sezon</b>}>
        <p className="cichy">Klub stać na dwie osoby. Pensje idą z kasy klubu w ratach co tydzień.</p>
        <ul className="sztab">{ROLE.map((r) => {
          const ma = maWSztabie(s, r);
          const osoba = s.sztab.find((x) => x.rola === r);
          return (
            <li key={r} className={ma ? 'zatrudniony' : ''}>
              <div><strong>{OPIS_ROLI[r].nazwa}: {osoba?.nazwa ?? kandydat(s, r)}</strong><span>{OPIS_ROLI[r].opis}</span><small>{zl(pensjaRoli(r, k.poziom))} za sezon{!ma && !pelny && `. Prognoza na koniec sezonu po zatrudnieniu: ${zl(coJesli(s, { rocznie: -pensjaRoli(r, k.poziom) }).po)}`}</small></div>
              {ma ? <button type="button" onClick={() => zrob({ typ: 'zwolnijZeSztabu', rola: r })}>Zwolnij za {zl(odprawaRoli(s, r))}</button>
                : <Przycisk powod={pelny} onClick={() => zrob({ typ: 'zatrudnij', rola: r })}>Zatrudnij</Przycisk>}
            </li>
          );
        })}</ul>
      </Panel>
      <Asystent s={s} zDziennikiem />
      </div>],
      ['Kibice i zarząd', <div className="obok-siebie">
        <Panel tytul="Kibice">
          <p><Pasek x={s.kibice.nastroj} opis="Nastrój kibiców" zle={30} dobrze={60} /> {nastroj(s.kibice.nastroj)}</p>
          <p>{frekwencja > 0 ? `Na mecze przychodzi o ${frekwencja}% ludzi więcej niż zwykle.` : frekwencja < 0 ? `Na mecze przychodzi o ${-frekwencja}% ludzi mniej niż zwykle.` : 'Na mecze przychodzi tyle ludzi, co zwykle.'} {d > 0 ? 'Doping dodaje drużynie sił u siebie.' : d < 0 ? 'Gwizdy odbierają drużynie siły u siebie.' : 'Na doping trzeba jeszcze zapracować.'}</p>
          <p>{idol ? <><b>Ulubieniec trybun: {nazwaZawodnika(idol)}.</b> Jego sprzedaż wywoła protest.</> : 'Kibice nie mają jeszcze ulubieńca.'}</p>
          <p className="cichy">Nastrój poprawiają wygrane, najmocniej w derbach. Psują go porażki i drogie bilety.</p>
        </Panel>
        <Panel tytul="Zarząd">
          <p><Pasek x={s.zaufanie} opis="Zaufanie zarządu" zle={25} dobrze={60} /> Zaufanie do trenera</p>
          <p>{cierpliwosc(s) === 1 ? 'Jeden wyraźnie nieudany sezon wystarczy do zwolnienia.' : `Zarząd zwolni Cię po wyraźnie nieudanych sezonach z rzędu: ${cierpliwosc(s)}.`}</p>
          <p>{s.umowa ? opisUmowy(s, s.umowa) : 'Nie masz teraz żadnej obietnicy do spełnienia.'}</p>
          <p className="cichy">Poziom trudności: {OPIS_TRUDNOSCI[s.trudnosc].nazwa.toLowerCase()}.</p>
        </Panel>
      </div>],
      ['Szatnia', <div className="kolumna"><WidokSzatni s={s} /><Szatnia s={s} /></div>],
      ['Wyprawy', <Wyprawy s={s} />],
    ]} />
  );
}

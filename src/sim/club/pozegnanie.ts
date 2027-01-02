import { POZEGNANIE as P } from '../../config/powroty.ts';
import { GWIAZDY, PRZEBIEG_POZEGNANIA } from '../../content/powroty.ts';
import { ogranicz } from '../liczby.ts';
import { los, losInt, nowyRng, potasuj, skrot, szansa, wybierz } from '../rng/rng.ts';
import { nazwaZawodnika } from '../model/zawodnik.ts';
import { GOSCIE, PREZENTY, type GoscPozegnania, type PrezentPozegnania, type StanGry, type Zawodnik } from '../model/typy.ts';
import { klub, kadra, ksieguj, mojaKadra, mojKlub, pelnaNazwa, wiadomosc, zmienMorale } from '../stan.ts';
import { doSztabu, miejsceWSztabie, naszeLegendy, zapamietaj } from './dawni.ts';
import { frekwencja, skalujKwote } from './finanse.ts';
import { zmienNastroj } from './otoczenie.ts';

/** Weteran, który czeka na decyzję w sprawie pożegnania. */
export const zegnajacy = (s: StanGry): Zawodnik | undefined => {
  const z = s.pozegnanie?.stan === 'czeka' ? s.zawodnicy[s.pozegnanie.zawodnik] : undefined;
  return z?.klubId === s.klubGracza ? z : undefined;
};

/** Wiosną najbardziej zasłużony weteran mówi, że to jego ostatni sezon. */
export function tydzienPozegnania(s: StanGry): void {
  const p = s.pozegnanie;
  if (p?.stan === 'czeka' && s.sezon.tydzien > P.doTygodnia) return void pozegnajSkromnie(s);
  if (p || s.sezon.tydzien !== P.tydzien) return;
  const r = nowyRng(skrot(s.seed, 'pozegnanie', s.sezon.rok, s.klubGracza));
  const z = mojaKadra(s).filter((x) => !x.wypozyczenie && x.wiek >= P.odWieku && (s.kronika.ludzie[x.id]?.mecze ?? 0) >= P.odMeczow)
    .sort((a, b) => s.kronika.ludzie[b.id]!.mecze - s.kronika.ludzie[a.id]!.mecze || a.id - b.id)[0];
  if (!z || !szansa(r, P.szansa + (z.wiek - P.odWieku) * P.naRok)) return;
  s.pozegnanie = { zawodnik: z.id, stan: 'czeka', namawiany: false };
  wiadomosc(s, `${nazwaZawodnika(z)} mówi, że to jego ostatni sezon. Czeka, co zaproponuje klub.`);
}

export const kosztPozegnania = (s: StanGry, g: GoscPozegnania, p: PrezentPozegnania): number =>
  skalujKwote(P.goscie[g].koszt + P.prezenty[p].koszt, mojKlub(s).poziom);

/** Starzy koledzy, którzy chętnie przyjadą. */
const paczka = (s: StanGry) => naszeLegendy(s).filter((d) => d.uczucie >= 0 && s.zawodnicy[d.id]?.klubId !== s.klubGracza).sort((a, b) => b.mecze - a.mecze || a.id - b.id);

export function powodBezGosci(s: StanGry, g: GoscPozegnania): string | null {
  return g === 'dawni' && paczka(s).length < P.dawnych ? `Przyjechałoby za mało dawnych zawodników. Potrzeba ${P.dawnych}, którzy dobrze Cię wspominają.` : null;
}

export const szansaNamowy = (z: Zawodnik): number => ogranicz(P.namowa + (z.morale - 50) / 200 - (z.wiek - P.odWieku) * 0.06, 0.05, 0.8);

/** Jeszcze jeden sezon? Można zapytać tylko raz. */
export function namow(s: StanGry): { blad: string | null; zgoda?: boolean } {
  const z = zegnajacy(s);
  if (!z) return { blad: 'Nikt teraz nie kończy kariery.' };
  if (s.pozegnanie!.namawiany) return { blad: 'Już raz odmówił. Nie wypada pytać ponownie.' };
  s.pozegnanie!.namawiany = true;
  const zgoda = szansa(nowyRng(skrot(s.seed, 'namowa', s.sezon.rok, z.id)), szansaNamowy(z));
  if (zgoda) {
    s.pozegnanie!.stan = 'zostaje';
    z.kontrakt.doSezonu = Math.max(z.kontrakt.doSezonu, s.sezon.rok + 1);
  }
  wiadomosc(s, zgoda ? `${nazwaZawodnika(z)} zagra jeszcze jeden sezon. Żona dowie się od nas.` : `${nazwaZawodnika(z)} dziękuje, ale kolana mają inne zdanie.`, zgoda ? 'dobra' : 'info');
  return { blad: null, zgoda };
}

export function pozegnajSkromnie(s: StanGry): string | null {
  const z = zegnajacy(s);
  if (!z) return 'Nikt teraz nie kończy kariery.';
  s.pozegnanie!.stan = 'skromnie';
  for (const x of mojaKadra(s)) zmienMorale(x, P.skromnie.morale);
  wiadomosc(s, PRZEBIEG_POZEGNANIA.skromnie.replaceAll('{z}', nazwaZawodnika(z)));
  return null;
}

/** Mecz w środku tygodnia: pełne trybuny, goście i prezent. */
export function zagrajPozegnanie(s: StanGry, gosc: GoscPozegnania, prezent: PrezentPozegnania): string | null {
  const z = zegnajacy(s);
  if (!z) return 'Nikt teraz nie kończy kariery.';
  if (!GOSCIE.includes(gosc) || !PREZENTY.includes(prezent)) return 'Nie ma takiej możliwości.';
  const powod = powodBezGosci(s, gosc);
  if (powod) return powod;
  const k = mojKlub(s);
  const koszt = kosztPozegnania(s, gosc, prezent);
  if (koszt > 0 && koszt > k.saldo) return 'Klubu nie stać na takie pożegnanie.';
  const r = nowyRng(skrot(s.seed, 'meczPozegnalny', s.sezon.rok, z.id));
  const [G, D] = [P.goscie[gosc], P.prezenty[prezent]];
  const nazwa = nazwaZawodnika(z);
  const rywal = klub(s, s.derby.rywal);
  const oni = gosc === 'dawni' ? paczka(s).slice(0, 6).map((d) => d.nazwa) : gosc === 'gwiazdy' ? potasuj(r, GWIAZDY).slice(0, 4) : kadra(s, rywal).filter((x) => x.pozycja !== 'BR').slice(-6).map(nazwaZawodnika);
  const nasi = mojaKadra(s).filter((x) => x.id !== z.id && x.pozycja !== 'BR').map(nazwaZawodnika);
  const ostatni = los(r) < P.ostatni;
  const ich = losInt(r, P.gole - 2, P.gole + 2);
  const jego = losInt(r, 0, 2) + 1;
  const naszych = Math.max(jego, losInt(r, P.gole - 2, P.gole + 3));
  const burda = szansa(r, G.burda);
  const widzow = frekwencja(k, { miejsce: 3, miejsceRywala: 1, pogoda: 'slonce', mnoznik: G.frekwencja });
  const przychod = Math.round(widzow * k.cenaBiletu * P.bilet);
  const straty = burda ? skalujKwote(P.burda.koszt, k.poziom) : 0;
  ksieguj(s, k, -koszt, 'zdarzenie', `Mecz pożegnalny: ${nazwa}`);
  ksieguj(s, k, przychod, 'bilety', `Bilety na mecz pożegnalny: ${nazwa}`);
  ksieguj(s, k, -straty, 'zdarzenie', 'Szkody po meczu pożegnalnym');
  for (const x of mojaKadra(s)) zmienMorale(x, G.morale + D.morale);
  zmienNastroj(s, G.kibice + D.kibice + (burda ? P.burda.kibice : 0));
  k.reputacja = ogranicz(k.reputacja + 1, 0, 100);
  s.pozegnanie = { zawodnik: z.id, stan: 'bylo', namawiany: true, prezent };
  const miejsce = prezent === 'posada' && miejsceWSztabie(s, { pozycja: z.pozycja });
  const przebieg = [ostatni ? 'ostatni' : 'pudlo', ...(burda ? ['burda'] : []), prezent === 'posada' && !miejsce ? 'obietnica' : prezent] as (keyof typeof PRZEBIEG_POZEGNANIA)[];
  const strzelcy = [
    `${nazwa} ${jego}`,
    ...Object.entries(Array.from({ length: naszych - jego }, () => wybierz(r, nasi)).reduce<Record<string, number>>((a, x) => ({ ...a, [x]: (a[x] ?? 0) + 1 }), {})).map(([x, n]) => `${x} ${n}`),
  ];
  const dorobek = s.kronika.ludzie[z.id]!;
  s.ekrany.push({
    typ: 'pozegnanie', rok: s.sezon.rok, klub: pelnaNazwa(k), poziom: k.poziom, zawodnik: z.id, nazwa, mecze: dorobek.mecze, gole: dorobek.gole, gosc, prezent,
    rywal: gosc === 'rywal' ? pelnaNazwa(rywal) : gosc === 'dawni' ? 'Stara paczka' : 'Gwiazdy z telewizji', oni, wynik: `${naszych}:${ich}`, strzelcy, widzow, przychod, koszt: koszt + straty,
    przebieg: przebieg.map((x) => PRZEBIEG_POZEGNANIA[x].replaceAll('{z}', nazwa)),
  });
  wiadomosc(s, `Mecz pożegnalny: ${nazwa} zszedł z boiska przy brawach. Widzów: ${widzow.toLocaleString('pl-PL')}.`, 'dobra');
  return null;
}

/** Lato: kto się pożegnał, ten odchodzi, a obiecana posada czeka. Trzeba wołać przed usunięciem z gry. */
export function odejdzPoPozegnaniu(s: StanGry, z: Zawodnik): void {
  const p = s.pozegnanie!;
  zapamietaj(s, z, p.stan === 'bylo' ? 'pozegnany' : 'koniec', p.prezent ? P.prezenty[p.prezent].uczucie : P.skromnie.uczucie);
  const d = s.dawni.find((x) => x.id === z.id);
  if (d && p.prezent) d.prezent = p.prezent;
  if (p.prezent === 'posada' && doSztabu(s, { pozycja: z.pozycja, nazwa: nazwaZawodnika(z) })) wiadomosc(s, `${nazwaZawodnika(z)} zaczyna pracę w sztabie. Przyszedł godzinę wcześniej, z własnym kubkiem.`, 'dobra');
}

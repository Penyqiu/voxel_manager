/** Dawni zawodnicy, mecz pożegnalny, dwie ligi za granicą i paszport: `node scripts/zrzuty-powrotow.ts [adres] [szerokość] [wysokość]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import type { StanGry } from '../src/sim/model/typy.ts';
import { zapamietaj } from '../src/sim/club/dawni.ts';
import { wbijPieczatki } from '../src/sim/club/paszport.ts';
import { ZDARZENIA_POWROTOW } from '../src/content/powroty.ts';
import { mojaKadra } from '../src/sim/stan.ts';
import { zastosujAkcje } from '../src/state/akcje.ts';
import { testowaGra } from './automat.ts';

const [, , adres = 'http://localhost:4299', szer = '1440', wys = '900'] = process.argv;
const b = await chromium.launch({ channel: 'msedge' });
const p = await b.newPage({ viewport: { width: +szer, height: +wys } });
p.setDefaultTimeout(8000);
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
const zdjecie = async (n: string, cala = true) => {
  await p.waitForTimeout(350);
  await p.screenshot({ path: `zrzuty/powroty-${szer}-${n}.png`, fullPage: cala });
  if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) bledy.push(`${n}: strona szersza niż ekran`);
};
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ glosnosc: 0 })));
await p.goto(adres);
const pokaz = async (x: StanGry, ekran: string) => { await p.evaluate(([stan, e]) => { (window as unknown as { __gra: typeof useGra }).__gra.setState({ stan, ekran: e as 'klub', komunikat: null, mecz: null }); scrollTo(0, 0); }, [x, ekran] as const); await p.waitForTimeout(300); };

const s = testowaGra('powroty-zrzut');
s.samouczek = 99; s.odsloniete = true; s.zdarzenie = null; s.ekrany = [];
const zPola = mojaKadra(s).filter((z) => z.pozycja !== 'BR' && !z.wypozyczenie);
zPola.forEach((z, i) => { s.kronika.ludzie[z.id] = { nazwa: z.nazwisko, klub: 'X', mecze: 20 + i * 9, gole: i * 2 }; });
for (const [i, powod] of (['koniec', 'pozegnany', 'umowa', 'zwolniony', 'koniec'] as const).entries()) { zapamietaj(s, { ...zPola[i]!, morale: 60 }, powod); s.dawni.find((d) => d.id === zPola[i]!.id)!.id = 95_000 + i; }
s.sezon.rok = 2003; s.sezon.tydzien = 18;
const weteran = zPola[6]!;
weteran.wiek = 36;
s.pozegnanie = { zawodnik: weteran.id, stan: 'czeka', namawiany: false };
await pokaz(s, 'klub'); await zdjecie('karta');
await pokaz(s, 'historia'); await p.getByRole('button', { name: 'Kronika' }).click(); await zdjecie('dawni');
const z = structuredClone(s); z.pozegnanie = null; z.zdarzenie = { id: ZDARZENIA_POWROTOW.find((x) => x.wybory.some((w) => w.skutki.some((k) => k.typ === 'doSztabu')))!.id, dawny: s.dawni[0]!.id };
await pokaz(z, 'klub'); await zdjecie('zdarzenie', false);
console.log(zastosujAkcje(s, { typ: 'zagrajPozegnanie', gosc: 'rywal', prezent: 'numer' }).blad);
await pokaz(s, 'klub'); await zdjecie('wieczor');

const t = testowaGra('paszport-zrzut');
t.samouczek = 99; t.odsloniete = true; t.zdarzenie = null;
t.ekrany = [{ typ: 'propozycje', rok: 1998, klub: '', poziom: 8, oferty: [{ klub: 95, kraj: 'wlochy', nazwa: 'X', poziom: 3, sila: 1, miejsce: 3, mnoznik: 1.2 }] }];
console.log(zastosujAkcje(t, { typ: 'przyjmijPropozycje', nr: 0 }).blad);
t.kariera.push({ rok: 1998, klub: 'X', poziom: 7, kraj: 'czechy', miejsce: 1, punkty: 40, wydarzenie: 'awans' }, { rok: 1999, klub: 'X', poziom: 6, kraj: 'czechy', miejsce: 1, punkty: 41, wydarzenie: 'mistrzostwo' });
t.puchary.push({ rok: 1999, klub: 'X', kraj: 'czechy' }); t.jezyki.czechy = 90;
wbijPieczatki(t);
t.zdarzenie = null;
await pokaz(t, 'trener'); await p.getByRole('button', { name: 'Paszport' }).click(); await zdjecie('paszport');
await pokaz(t, 'liga'); await zdjecie('liga');
await p.getByText('Puchar Spaghetti').or(p.getByRole('button', { name: /Puchar/ })).first().click().catch(() => bledy.push('brak pucharu')); await zdjecie('puchar');
t.ekrany = [{ typ: 'awans', rok: 1999, klub: 'X', poziom: 2, miejsce: 1, punkty: 44, kraj: 'wlochy' }];
await pokaz(t, 'klub'); await p.waitForTimeout(1200); await zdjecie('awans', false);
await b.close();
console.log(bledy.length ? bledy.join('\n') : 'Konsola czysta, nic nie wystaje.');

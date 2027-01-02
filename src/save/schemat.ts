import { POWROTY } from '../config/powroty.ts';
import { z } from 'zod';
import { WERSJA_ZAPISU } from '../sim/gra.ts';
import { PYTANIA } from '../content/gazeta.ts';
import { PYTANIA_KONFERENCJI } from '../content/konferencja.ts';
import { WATKI } from '../content/watki.ts';
import { OSIAGNIECIA } from '../content/osiagniecia.ts';
import { REZERWY } from '../config/zarzad.ts';
import { GOSCIE, PIECZATKI, POWODY_ROZSTANIA, PREZENTY, CECHY, KRAJE_ID, OKAZJE_KONFERENCJI, TONY_KONFERENCJI, ATRAKCJE, DIAGNOZY, POWODY_PROSB, TRANSPORTY, KTO_W_REZERWACH, RUCHY, TYPY_PREZESOW, GADZETY_ID, MIEJSCA_WSI, STYLE_HALI, TYPY_ZAGRAN, CHARAKTERY, MIEJSCA_OBOZU, NACISKI_OBOZU, POWODY_ODWETU, SEDZIOWIE_ID, SPARINGI, STANY_MURAWY, TYPY_TRENEROW, REGIONY, ROLE, SCENARIUSZE_ID, TYPY_EUROPY, TYPY_ODPRAW, TYPY_UMOW, TYPY_ZADAN, TONY, TRUDNOSCI, UMIEJETNOSCI, WARIANTY_ROZNEGO, WARIANTY_WOLNEGO, WARUNKI_FIRM, ZAKUPY, type StanGry } from '../sim/model/typy.ts';
import { KLUBOW_W_POLSCE, KLUBOW_ZA_GRANICA } from '../sim/stan.ts';
import { STRUMIENIE } from '../sim/rng/rng.ts';

const kraj = z.enum(KRAJE_ID);
/** Najwyższy numer klubu, gdy pracujemy za granicą. */
const NAJWYZSZY = KLUBOW_W_POLSCE + KLUBOW_ZA_GRANICA;
const int = z.number().int();
const id = int.nonnegative();
const poziom = z.union([1, 2, 3, 4, 5, 6, 7, 8].map((p) => z.literal(p)));
const pozycja = z.enum(['BR', 'OB', 'PO', 'NA']);
const suwak = z.union([z.literal(-1), z.literal(0), z.literal(1)]);
const cechy = z.object({
  szybkosc: z.number(), technika: z.number(), podania: z.number(), strzal: z.number(),
  obrona: z.number(), bramkarstwo: z.number(), wytrzymalosc: z.number(),
});
const rng = z.object({ stan: int });
const para = z.tuple([int, int]);

const zadanie = z.enum(TYPY_ZADAN);
const zadania = z.partialRecord(zadanie, id);
const odprawa = z.enum(TYPY_ODPRAW);
const sponsor = z.object({ typ: z.enum(TYPY_UMOW), firma: z.string(), warunek: z.enum(WARUNKI_FIRM).optional() });

const zawodnik = z.object({
  id, imie: z.string(), nazwisko: z.string(), wiek: int, pozycja, poboczne: z.array(pozycja), cechy,
  potencjal: z.number(), kondycja: z.number(), morale: z.number(), oceny: z.array(z.number()),
  kontuzja: id, zawieszenie: id, nieobecny: id, zolte: id, zawod: z.string(), charakter: z.enum(CHARAKTERY), wychowanek: z.boolean().optional(),
  nauka: z.object({ pozycja: pozycja.optional(), zadanie: zadanie.optional(), postep: z.number(), razem: z.number() }).optional(), wyuczone: z.array(zadanie).optional(),
  kontrakt: z.object({ pensja: id, doSezonu: int }),
  wyglad: z.object({ skora: id, wlosy: id, fryzura: id }),
  stat: z.object({ mecze: id, gole: id, asysty: id, zolte: id, czerwone: id, minuty: z.number(), sumaOcen: z.number() }),
  goleKariera: id, meczeKariera: id, klubId: id.nullable(), naSprzedaz: z.boolean(), chceOdejsc: z.boolean(),
  obietnica: z.object({ typ: z.literal('sklad'), mecze: id, wystepy: id }).optional(),
  powolania: id.optional(), wypozyczenie: z.object({ klub: id, powrot: int, junior: z.boolean().optional() }).optional(), klauzula: z.object({ klub: id, procent: int.min(1).max(50) }).optional(),
  trend: z.array(z.number()).optional(), cechyStart: cechy.optional(),
});

const taktyka = z.object({
  formacja: z.enum(['4-4-2', '4-3-3', '5-3-2']), pressing: suwak, tempo: suwak, nastawienie: suwak, ostrosc: suwak.optional(), linia: suwak.optional(),
  sklad: z.array(id).length(11), lawka: z.array(id), karny: id, rozny: id, wolny: id,
  wariantRoznego: z.enum(WARIANTY_ROZNEGO), wariantWolnego: z.enum(WARIANTY_WOLNEGO), autoZmiany: z.boolean(),
  zadania: zadania.optional(),
});

const klub = z.object({
  id, nazwa: z.string(), miejscowosc: z.string(), poziom, zagranica: kraj.optional(),
  barwy: z.object({ koszulka: z.string(), dodatek: z.string(), spodenki: z.string(), wzor: z.enum(['gladkie', 'pasy', 'polowki', 'szarfa']) }),
  kadra: z.array(id), taktyka, saldo: int, reputacja: z.number(), stadion: int.min(0).max(7),
  budowa: z.object({ cel: int, zostalo: int, razem: int }).nullable(), cenaBiletu: int,
  trening: z.enum(['kondycja', 'technika', 'atak', 'obrona', 'taktyka', 'stale', 'luz']), zgranie: z.number(),
  styl: z.enum(['wyrownany', 'ofensywny', 'defensywny', 'pressing']), ambicja: z.number(), ostatniWBKlasie: z.boolean(),
  sponsor: z.number(), historia: z.array(z.object({ rok: int, poziom, miejsce: int, punkty: int })), tytuly: id, herb: z.string().optional(),
});

const druzyna = z.union([z.literal(0), z.literal(1)]);
const mecz = z.object({
  id, poziom, kolejka: int.min(1).max(18), dom: id, gosc: id, wynik: para.nullable(), walkower: z.boolean().optional(), puchar: z.boolean().optional(), europa: z.boolean().optional(), karne: para.optional(),
  gole: z.array(z.object({ minuta: int, zawodnik: id, druzyna })), strzaly: para,
  kartki: z.array(z.object({ zawodnik: id, czerwona: z.boolean() })),
  kontuzje: z.array(z.object({ zawodnik: id, tygodnie: int })), widzow: id,
});

const cel = z.object({ miejsce: int, opis: z.string() });
const osoba = z.object({ nazwa: z.string(), klub: z.string(), gole: id });
const rozmowa = z.object({ proby: int, odpowiedz: z.enum(['zgoda', 'blisko', 'daleko', 'koniec']), warunki: z.object({ pensja: int.min(0).max(3), budzet: int.min(0).max(3), cel: z.union([z.literal(-1), z.literal(0), z.literal(1)]) }) });
const wspolne = { rok: int, klub: z.string(), poziom };
const ekran = z.discriminatedUnion('typ', [
  z.object({
    typ: z.literal('koniecSezonu'),
    dane: z.object({
      rok: int, poziom, kraj: kraj.optional(), miejsce: int, punkty: int, cel, ocenaZarzadu: z.enum(['spelniony', 'niespelniony', 'wyraznieNiespelniony']),
      bilans: int, krolStrzelcow: osoba.nullable(), najlepszy: z.object({ nazwa: z.string(), ocena: z.number() }).nullable(),
      odeszli: z.array(z.string()), juniorzy: z.array(z.string()),
    }),
  }),
  z.object({ typ: z.enum(['awans', 'spadek', 'mistrzostwo']), ...wspolne, miejsce: int, punkty: int, kraj: kraj.optional() }),
  z.object({ typ: z.literal('propozycje'), ...wspolne, oferty: z.array(z.object({ klub: int.min(1).max(NAJWYZSZY), kraj: kraj.optional(), nazwa: z.string(), poziom, sila: z.number(), miejsce: int, mnoznik: z.number(), rozmowa: rozmowa.optional() })).min(1) }),
  z.object({ typ: z.literal('puchar'), ...wspolne, rywal: z.string(), wynik: z.string(), kraj: kraj.optional() }),
  z.object({ typ: z.literal('europa'), ...wspolne, rywal: z.string(), wynik: z.string(), rozgrywki: z.enum(TYPY_EUROPY) }),
  z.object({
    typ: z.literal('pozegnanie'), ...wspolne, zawodnik: id, nazwa: z.string(), mecze: id, gole: id, gosc: z.enum(GOSCIE), prezent: z.enum(PREZENTY),
    rywal: z.string(), oni: z.array(z.string()), wynik: z.string(), strzelcy: z.array(z.string()), widzow: id, przychod: int, koszt: int, przebieg: z.array(z.string()),
  }),
  z.object({ typ: z.literal('scenariusz'), ...wspolne, scenariusz: z.enum(SCENARIUSZE_ID), udany: z.boolean() }),
  z.object({ typ: z.literal('zwolnienie'), ...wspolne, propozycje: z.array(id) }),
  z.object({ typ: z.enum(['bankructwo', 'rozwiazanie']), ...wspolne, saldo: int }),
]);

const staty = z.object({
  gole: id, strzaly: id, celne: id, posiadanie: z.number(), rozne: id, faule: id, zolte: id, czerwone: id, xg: z.number(),
  rozegrania: id, udaneRozegrania: id, ataki: id, odbiory: id, strzalyPo70: id, spalone: id.optional(),
});
const raport = z.object({
  meczId: id, rok: int, kolejka: int, dom: id, gosc: id, wynik: para, walkower: z.boolean(), puchar: z.boolean().optional(), europa: z.boolean().optional(), karne: para.optional(), widzow: id, staty: z.tuple([staty, staty]),
  oceny: z.array(z.object({ druzyna, zawodnik: id, nazwa: z.string(), pozycja, ocena: z.number(), gole: id, asysty: id, minuty: z.number() })),
  gole: z.array(z.object({ minuta: int, druzyna, nazwa: z.string() })),
  przyczyny: z.array(z.object({ czynnik: z.enum(['sila', 'taktyka', 'zmeczenie', 'oslabienie', 'boisko', 'skutecznosc', 'bramkarz', 'los']), tekst: z.string(), wplyw: z.number() })),
  odprawa: z.object({ typ: odprawa, trafiona: z.boolean() }).optional(),
  konferencja: z.object({ naglowek: z.string(), ton: z.enum(TONY_KONFERENCJI), skutki: z.object({ kibice: z.number().optional(), zaufanie: z.number().optional(), morale: z.number().optional() }).optional() }).optional(),
  warunki: z.object({ sedzia: z.enum(SEDZIOWIE_ID), murawa: z.enum(STANY_MURAWY) }).optional(),
  finanse: z.array(z.object({ opis: z.string(), kwota: int })),
  przebieg: z.object({ przewaga: z.array(z.number()).length(18), strzaly: z.array(z.object({ minuta: int, druzyna, zawodnik: id, xg: z.number(), wynik: z.enum(['gol', 'obrona', 'pudlo', 'blok']), karny: z.boolean().optional() })) }).optional(),
});

const kategoria = z.enum(['saldo', 'bilety', 'kielbaski', 'sponsor', 'dotacja', 'telewizja', 'nagroda', 'sedziowie', 'wyjazd', 'utrzymanie', 'sprzet', 'premie', 'pensje', 'czynsz', 'transfer', 'stadion', 'zdarzenie', 'pozyczka', 'trener', 'sztab']);
const czas = { rok: int, tydzien: int };
const dwie = z.tuple([int, int]);
const zmiana = { nazwa: z.string(), z: z.number(), na: z.number() };
const obsluga = z.union([z.literal(0), z.literal(1), z.literal(2)]);

const rekord = z.object({ rok: int, klub: z.string(), rywal: z.string(), wynik: z.string(), liczba: int }).nullable();

export const schematStanu = z.object({
  wersja: z.literal(WERSJA_ZAPISU), seed: z.string(),
  strumienie: z.object(Object.fromEntries(STRUMIENIE.map((s) => [s, rng])) as Record<(typeof STRUMIENIE)[number], typeof rng>),
  sezon: z.object({ rok: int, tydzien: int.min(0).max(25), mecze: z.array(mecz).refine((m) => m.length === 720 || m.length === 900), kara: id, karaKlub: int.min(1).max(NAJWYZSZY).optional() }),
  kluby: z.array(klub).refine((k) => k.length === KLUBOW_W_POLSCE || k.length === NAJWYZSZY), zawodnicy: z.record(z.string(), zawodnik), nastepnyId: int, klubGracza: int.min(1).max(NAJWYZSZY),
  cel, niespelnione: id, transakcje: z.array(z.object({ ...czas, kwota: int, kategoria, opis: z.string() })),
  wiadomosci: z.array(z.object({ ...czas, typ: z.enum(['info', 'dobra', 'zla']), tekst: z.string() })),
  lista: z.array(id), oferty: z.array(z.object({ id, zawodnik: id, klub: id, kwota: int, odwet: z.boolean().optional(), nemezis: z.boolean().optional() })),
  historiaTransferow: z.array(z.object({ ...czas, zawodnik: z.string(), z: z.string(), do: z.string(), kwota: int })),
  wiedza: z.record(z.string(), int), zdarzenie: z.object({ id: z.string(), zawodnik: id.optional(), zawodnik2: id.optional(), dawny: id.optional() }).nullable(),
  ostatnieZdarzenia: z.record(z.string(), int), efekty: z.object({ frekwencja: z.number(), sila: z.number(), bezDomu: z.boolean() }),
  tygodniePodProgiem: id, pozyczka: z.object({ kwota: int, splataW: int }).nullable(), pozyczkaUzyta: z.boolean(),
  ekrany: z.array(ekran), raport: raport.nullable(), koniecGry: z.enum(['bankructwo', 'rozwiazanie']).nullable(),
  archiwum: z.array(z.object({ rok: int, ligi: z.array(z.object({ poziom, tabela: z.array(z.tuple([int, int, int, int])), krol: z.object({ nazwa: z.string(), klub: id, gole: id }).nullable() })) })),
  kariera: z.array(z.object({ rok: int, klub: z.string(), poziom, kraj: kraj.optional(), miejsce: int, punkty: int, wydarzenie: z.enum(['', 'awans', 'spadek', 'mistrzostwo', 'zwolnienie', 'bankructwo', 'rozwiazanie']) })),
  samouczek: int, odsloniete: z.boolean(),
  puchar: z.object({ runda: int.min(1).max(5), mecze: z.array(mecz).max(15), zwyciezca: id.nullable() }).nullable(),
  puchary: z.array(z.object({ rok: int, klub: z.string(), kraj: kraj.optional() })),
  derby: z.object({ rywal: id, bilanse: z.record(z.string(), z.tuple([id, id, id])), serie: z.record(z.string(), int) }),
  relacje: z.array(z.object({ a: id, b: id, typ: z.enum(['klotnia', 'przyjazn']), bracia: z.boolean().optional() })),
  poRozmowie: z.boolean(), tony: z.array(z.enum(TONY)).max(2), akademia: z.array(zawodnik), podOpieka: z.array(id),
  trener: z.object({ punkty: id, umiejetnosci: z.array(z.enum(UMIEJETNOSCI)) }),
  europa: z.object({
    typ: z.enum(TYPY_EUROPY), runda: int.min(1).max(8), punkty: id, stan: z.enum(['trwa', 'odpadl', 'wygrany']),
    mecze: z.array(mecz).max(7), kluby: z.array(klub.extend({ kraj: z.string() })).max(7),
  }).nullable(),
  pucharyEuropy: z.array(z.object({ rok: int, klub: z.string(), typ: z.enum(TYPY_EUROPY) })),
  renoma: z.number().min(0).max(100), ofertaPracy: z.object({ klub: int.min(1).max(NAJWYZSZY), mnoznik: z.number(), rozmowa: rozmowa.optional() }).nullable(),
  jezyki: z.partialRecord(kraj, z.number().min(0).max(100)), lekcje: z.boolean(), dawneKluby: z.array(id),
  mistrzowieZagranicy: z.array(z.object({ rok: int, kraj, klub: z.string() })),
  skladyLig: z.array(z.object({ kraj, rok: int, gora: z.array(int.min(KLUBOW_W_POLSCE + 1).max(NAJWYZSZY)).length(10) })),
  pieczatki: z.array(z.object({ kraj, za: z.enum(PIECZATKI), rok: int })),
  dawni: z.array(z.object({ id, nazwa: z.string(), klub: z.string(), rok: int, wiek: int, pozycja, mecze: id, gole: id, uczucie: int.min(-100).max(100), powod: z.enum(POWODY_ROZSTANIA), ostatnio: id, prezent: z.enum(PREZENTY).optional() })).max(POWROTY.najwyzej),
  pozegnanie: z.object({ zawodnik: id, stan: z.enum(['czeka', 'skromnie', 'bylo', 'zostaje']), namawiany: z.boolean(), prezent: z.enum(PREZENTY).optional() }).nullable(),
  skrot: z.object({
    ...czas, kasa: int, pozycje: z.array(z.tuple([kategoria, int])), miejsce: dwie, kibice: dwie, zaufanie: dwie,
    cechy: z.array(z.object({ ...zmiana, cecha: z.enum(CECHY) })), forma: z.array(z.object(zmiana)), morale: z.array(z.object(zmiana)), urazy: z.array(z.string()), wrocili: z.array(z.string()),
  }).nullable(),
  odwet: z.record(z.string(), z.object({ zlosc: z.number(), za: z.enum(POWODY_ODWETU) })),
  scenariusz: z.object({ typ: z.enum(SCENARIUSZE_ID), stan: z.enum(['trwa', 'udany', 'nieudany']) }).nullable(),
  trudnosc: z.enum(TRUDNOSCI),
  portfel: z.object({ gotowka: id, mnoznik: z.number(), zakupy: z.array(z.enum(ZAKUPY)), grill: int, prosbaRok: int }),
  zaufanie: z.number().min(0).max(100),
  umowa: z.object({ typ: z.enum(['siostrzeniec', 'derby', 'gole']), zawodnik: id.optional(), cel: int, licznik: id, zostalo: id }).nullable(),
  sztab: z.array(z.object({ rola: z.enum(ROLE), nazwa: z.string() })), stale: z.number().min(0).max(100),
  kibice: z.object({ nastroj: z.number().min(0).max(100), ulubieniec: id }),
  gazeta: z.enum(PYTANIA.map((p) => p.id) as [string, ...string[]]).nullable(),
  znaniTrenerzy: z.array(id), ostatniaTaktyka: z.string(),
  pamiecRywali: z.array(z.object({ ustawienie: z.string(), zadania: zadania.optional() })), odprawa: odprawa.nullable(), kapitan: id,
  watek: z.object({ id: z.enum(WATKI.map((w) => w.id) as [string, ...string[]]), zawodnik: id.optional(), zawodnik2: id.optional(), kiedy: int }).nullable(),
  wyprawa: z.object({ region: z.enum(REGIONY), zostalo: int.min(1) }).nullable(),
  nemezis: z.object({
    nazwa: z.string(), typ: z.enum(TYPY_TRENEROW), klub: int.min(1).max(NAJWYZSZY), napiecie: z.number().min(0).max(3), bilans: z.tuple([id, id, id]), slowa: z.string(), podkupil: id,
    historia: z.array(z.object({ rok: int, klub: z.string(), poziom, miejsce: int })),
  }).nullable(),
  oboz: z.object({
    miejsce: z.enum(MIEJSCA_OBOZU), nacisk: z.enum(NACISKI_OBOZU), sparing: z.enum(SPARINGI), rok: int, pora: z.enum(['lato', 'zima']), byl: z.boolean(),
    sila: z.number(), regeneracja: z.number(), zostalo: id, relacja: z.array(z.string()),
  }).nullable(),
  gadzety: z.record(z.string(), z.array(z.object({ co: z.enum(GADZETY_ID), zepsuty: z.boolean() }))), ostatniGadzet: int,
  wies: z.object({ stopien: int.min(0).max(MIEJSCA_WSI.length), gasnie: z.boolean() }),
  hala: z.object({
    rok: int, runda: int.min(1).max(5), stan: z.enum(['trwa', 'koniec']), grupy: z.tuple([z.array(id), z.array(id)]), style: z.record(z.string(), z.enum(STYLE_HALI)),
    mecze: z.array(z.object({ runda: int, grupa: druzyna.nullable(), a: id, b: id, wynik: para.nullable(), karne: para.optional() })),
    piatka: z.array(id), styl: z.enum(STYLE_HALI), strzelcy: z.record(z.string(), id), osiagniete: int.min(0).max(3),
    ostatni: z.object({
      mecz: id, ludzie: z.tuple([z.array(id), z.array(id)]),
      zagrania: z.array(z.object({ typ: z.enum(TYPY_ZAGRAN), s: id, d: druzyna, kto: id, do: id.optional(), z: id.optional(), udany: z.boolean().optional() })),
    }).nullable(),
  }).nullable(),
  prezes: z.object({ nazwa: z.string(), typ: z.enum(TYPY_PREZESOW), od: int }),
  wybory: z.object({ kandydaci: z.array(z.object({ nazwa: z.string(), typ: z.enum(TYPY_PREZESOW) })).length(3), poparcie: int.min(0).max(2).nullable() }).nullable(),
  stoly: z.record(z.string(), z.object({ mnoznik: z.number(), cierpliwosc: id, stan: z.enum(['trwa', 'koniec', 'zerwany']), log: z.array(z.object({ ruch: z.enum([...RUCHY, 'wstan']), udany: z.boolean() })) })),
  rezerwy: z.object({
    aktywne: z.boolean(), kto: z.enum(KTO_W_REZERWACH), tabela: z.array(z.tuple([id, id, id, id])).length(REZERWY.druzyn),
    ostatni: z.object({ rywal: int.min(1).max(REZERWY.druzyn - 1), wynik: para, strzelcy: z.array(z.string()) }).nullable(), objawienie: zawodnik.nullable(),
  }),
  organizacja: z.object({ catering: obsluga, ochrona: obsluga, atrakcja: z.enum(ATRAKCJE), ostatnia: z.enum(ATRAKCJE) }),
  analiza: z.object({ wybor: z.enum(DIAGNOZY), trafnosc: obsluga }).nullable(),
  konferencja: z.object({ mecz: id, okazja: z.enum(OKAZJE_KONFERENCJI), pytania: z.array(z.enum(PYTANIA_KONFERENCJI.map((p) => p.id) as [string, ...string[]])).length(2), odpowiedzi: z.array(int.min(0).max(2)).max(2) }).nullable(),
  prasa: z.object({ tydzien: int, pytania: z.array(z.string()) }),
  prosba: z.object({ zawodnik: id, powod: z.enum(POWODY_PROSB) }).nullable(), prosbyByly: z.array(z.enum(POWODY_PROSB)), transport: z.enum(TRANSPORTY),
  asystent: z.object({
    mecze: id, razem: id, trafne: id, posluchane: z.array(z.object({ miejsce: int.min(0).max(10), schodzi: id, wchodzi: id, slowa: z.string() })),
    dziennik: z.array(z.object({ wchodzi: z.string(), schodzi: z.string(), trafna: z.boolean(), posluchana: z.boolean() })),
  }),
  pucharyHali: z.array(z.object({ rok: int, klub: z.string() })),
  umowaSponsora: sponsor.nullable(), ofertySponsorow: z.array(sponsor),
  turniej: z.object({ rok: int, typy: z.tuple([int, int, int]).nullable(), kadrowicz: id, szatnia: z.object({ typerzy: z.array(z.string()).length(4), najlepszy: int.min(0).max(3), trzecie: int.min(0).max(2) }) }).nullable(), turnieje: z.array(z.object({ rok: int, trafione: int.nullable(), kadrowicz: z.string().nullable() })),
  osiagniecia: z.array(z.object({ id: z.enum(Object.keys(OSIAGNIECIA) as [string, ...string[]]), rok: int })),
  afera: z.object({ slady: id, zgloszenia: id }),
  kronika: z.object({
    zwyciestwo: rekord, porazka: rekord, widownia: rekord, seria: id, najSeria: id, slowa: id,
    ludzie: z.record(z.string(), z.object({ nazwa: z.string(), klub: z.string(), mecze: id, gole: id })),
  }),
});

/** Zgodność danych między sobą, której sam kształt nie wykryje. Zwraca opis pierwszego problemu. */
export function niespojnosc(s: StanGry): string | null {
  const wKadrach = new Set<number>();
  if (s.kluby.some((k, i) => k.id !== i + 1)) return 'pomieszane kluby';
  if (s.kluby.some((k, i) => !!k.zagranica !== i >= KLUBOW_W_POLSCE) || (s.kluby.length > KLUBOW_W_POLSCE) !== (s.sezon.mecze.length > 720)) return 'liga zagraniczna';
  if (!s.kluby[s.klubGracza - 1]) return 'klub gracza nie istnieje';
  for (const k of [...s.kluby, ...(s.europa?.kluby ?? [])]) {
    for (const z of k.kadra) {
      if (s.zawodnicy[z]?.klubId !== k.id || wKadrach.has(z)) return `kadra klubu ${k.nazwa}`;
      wKadrach.add(z);
    }
  }
  for (const z of Object.values(s.zawodnicy)) {
    if (z.klubId !== null && !wKadrach.has(z.id)) return 'zawodnik bez miejsca w kadrze';
    if (z.wypozyczenie && (z.klubId === null || z.klubId === z.wypozyczenie.klub)) return 'wypożyczenie donikąd';
  }
  if (s.pozegnanie && s.zawodnicy[s.pozegnanie.zawodnik]?.klubId !== s.klubGracza) return 'pożegnanie spoza kadry';
  if (s.kapitan && s.zawodnicy[s.kapitan]?.klubId !== s.klubGracza) return 'kapitan spoza kadry';
  for (const r of s.relacje) if ([r.a, r.b].some((id) => s.zawodnicy[id]?.klubId !== s.klubGracza)) return 'relacje w szatni';
  if ([...s.akademia, ...(s.rezerwy.objawienie ? [s.rezerwy.objawienie] : [])].some((z) => s.zawodnicy[z.id])) return 'junior jest jednocześnie w kadrze';
  const saldo = s.kluby[s.klubGracza - 1]!.saldo;
  if (s.transakcje.reduce((a, t) => a + t.kwota, 0) !== saldo) return 'suma transakcji nie zgadza się z saldem';
  return null;
}

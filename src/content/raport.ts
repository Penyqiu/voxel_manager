import type { DruzynaMeczu, Formacja, Suwak } from '../sim/model/typy.ts';

interface Dane {
  ja: DruzynaMeczu;
  rywal: DruzynaMeczu;
  kondycjaJa: number;
  kondycjaRywal: number;
}
const x1 = (n: number) => n.toFixed(1).replace('.', ',');
const pct = (a: number, b: number) => `${b ? Math.round((100 * a) / b) : 0}%`;
const ile = (n: number, jeden: string, dwa: string, piec: string) =>
  `${n} ${n === 1 ? jeden : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? dwa : piec}`;
const strzaly = (n: number) => ile(n, 'strzał', 'strzały', 'strzałów');

const POZIOM = { '-1': 'nisko', 0: 'średnio', 1: 'wysoko' } as const satisfies Record<Suwak, string>;
const opisTaktyki = (d: DruzynaMeczu): string => {
  const t = d.taktyka as { formacja: Formacja; pressing: Suwak; tempo: Suwak; nastawienie: Suwak };
  return `${t.formacja}, pressing ${POZIOM[t.pressing]}, tempo ${POZIOM[t.tempo]}, ryzyko ${POZIOM[t.nastawienie]}`;
};

export const TEKSTY_RAPORTU = {
  sila: (plus: boolean, { ja, rywal }: Dane) => plus
    ? `Mieliśmy lepszych piłkarzy: udało się ${pct(ja.staty.udaneRozegrania, ja.staty.rozegrania)} naszych rozegrań, rywalowi ${pct(rywal.staty.udaneRozegrania, rywal.staty.rozegrania)}.`
    : `Rywal miał lepszych piłkarzy: udało mu się ${pct(rywal.staty.udaneRozegrania, rywal.staty.rozegrania)} rozegrań, nam ${pct(ja.staty.udaneRozegrania, ja.staty.rozegrania)}.`,
  taktyka: (plus: boolean, { ja, rywal }: Dane) => plus
    ? `Taktyka zadziałała (${opisTaktyki(ja)}): ${strzaly(ja.staty.strzaly)} przy ${rywal.staty.strzaly} rywala.`
    : `Rywal lepiej się ustawił (${opisTaktyki(rywal)}): ${strzaly(rywal.staty.strzaly)} przy ${ja.staty.strzaly} naszych.`,
  zmeczenie: (plus: boolean, { ja, rywal, kondycjaJa, kondycjaRywal }: Dane) => plus
    ? `Rywal opadł z sił: skończył mecz ze średnią kondycją ${kondycjaRywal}, my z ${kondycjaJa}. Po 70. minucie oddaliśmy ${strzaly(ja.staty.strzalyPo70)}.`
    : `Po 70. minucie pomoc miała średnio ${Math.round(ja.pomoc70)} kondycji. Rywal oddał wtedy ${rywal.staty.strzalyPo70} z ${rywal.staty.strzaly} strzałów.`,
  oslabienie: (plus: boolean, { ja, rywal }: Dane) => {
    const d = plus ? rywal : ja;
    const powod = d.staty.czerwone ? ile(d.staty.czerwone, 'czerwona kartka', 'czerwone kartki', 'czerwonych kartek') : 'brak zmiennika po kontuzji';
    return plus ? `Graliśmy w przewadze: ${powod} u rywala.` : `Graliśmy w osłabieniu: ${powod}.`;
  },
  boisko: (plus: boolean) => plus
    ? 'Pomogły własne boisko, zgranie z treningu i zawziętość.'
    : 'Rywalowi pomogły własne boisko, zgranie i zawziętość.',
  skutecznosc: (plus: boolean, { ja, rywal }: Dane) => {
    // Wkład dotyczy obu drużyn, więc opisujemy tę, która odbiegła od normy bardziej.
    const nasza = Math.abs(ja.wklad.skutecznosc) >= Math.abs(rywal.wklad.skutecznosc);
    const d = nasza ? ja : rywal;
    const dane = `${d.staty.celne} z ${d.staty.strzaly} strzałów poszło w bramkę`;
    if (plus) return nasza ? `Byliśmy skuteczni: ${dane}.` : `Rywal marnował okazje: ${dane}.`;
    return nasza ? `Marnowaliśmy okazje: ${dane}.` : `Rywal był bardzo skuteczny: ${dane}.`;
  },
  bramkarz: (plus: boolean, { ja, rywal }: Dane) => {
    const nasz = Math.abs(ja.wklad.bramkarz) >= Math.abs(rywal.wklad.bramkarz);
    const strzelcy = nasz ? rywal : ja;
    const dane = `${strzelcy.staty.celne - strzelcy.staty.gole} z ${strzelcy.staty.celne} celnych strzałów`;
    if (plus) return nasz ? `Nasz bramkarz miał dobry dzień: obronił ${dane}.` : `Bramkarz rywala nie pomógł: obronił ${dane}.`;
    return nasz ? `Nasz bramkarz miał słabszy dzień: obronił ${dane}.` : `Bramkarz rywala bronił świetnie: ${dane}.`;
  },
  los: (ja: number, rywal: number) => `O wyniku zdecydował głównie los: z okazji wychodziło ${x1(ja)} do ${x1(rywal)} gola.`,
  wyrownany: (ja: number, rywal: number) => `Mecz był wyrównany: z okazji wychodziło ${x1(ja)} do ${x1(rywal)} gola.`,
  strzaly: (ja: DruzynaMeczu, rywal: DruzynaMeczu) => `Strzały: ${ja.staty.strzaly} nasze, ${rywal.staty.strzaly} rywala.`,
  walkower: (nasz: boolean, minimum: number) => nasz
    ? `Zostało nam mniej niż ${minimum} zawodników. Sędzia przerwał mecz i przyznał walkower.`
    : `Rywalowi zostało mniej niż ${minimum} zawodników. Wygraliśmy walkowerem.`,
};

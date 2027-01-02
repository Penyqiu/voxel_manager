import { JEZYK } from '../../config/zagranica.ts';
import { OPIS_PIECZATKI } from '../../content/paszport.ts';
import { KRAJE } from '../../content/zagranica.ts';
import { KRAJE_ID, PIECZATKI, type Kraj, type Pieczatka, type StanGry } from '../model/typy.ts';
import { mojKlub, wiadomosc } from '../stan.ts';

/** Czy pieczątka już się należy. Wszystko wynika z przebiegu kariery, więc dawne sezony też się liczą. */
function nalezySie(s: StanGry, kraj: Kraj, za: Pieczatka): boolean {
  const sezony = s.kariera.filter((w) => w.kraj === kraj);
  switch (za) {
    case 'wjazd': return mojKlub(s).zagranica === kraj || sezony.length > 0;
    case 'sezon': return sezony.length > 0;
    case 'jezyk': return (s.jezyki[kraj] ?? 0) >= JEZYK.dobrze;
    case 'awans': return sezony.some((w) => w.wydarzenie === 'awans');
    case 'puchar': return s.puchary.some((p) => p.kraj === kraj);
    case 'mistrz': return sezony.some((w) => w.wydarzenie === 'mistrzostwo');
  }
}

export const maPieczatke = (s: StanGry, kraj: Kraj, za: Pieczatka) => s.pieczatki.find((p) => p.kraj === kraj && p.za === za);

export function wbijPieczatki(s: StanGry): void {
  for (const kraj of KRAJE_ID) for (const za of PIECZATKI) {
    if (maPieczatke(s, kraj, za) || !nalezySie(s, kraj, za)) continue;
    s.pieczatki.push({ kraj, za, rok: s.sezon.rok });
    wiadomosc(s, `Nowa pieczątka w paszporcie: ${KRAJE[kraj].nazwa}, ${OPIS_PIECZATKI[za].nazwa.toLowerCase()}.`, 'dobra');
  }
}

export const krajeZPieczatka = (s: StanGry): number => new Set(s.pieczatki.map((p) => p.kraj)).size;
export const pelnyKraj = (s: StanGry): boolean => KRAJE_ID.some((k) => PIECZATKI.every((za) => maPieczatke(s, k, za)));

import { BRAMKARZ } from '../../config/bramkarz.ts';
import { BOISKO } from '../../config/transmisja.ts';
import { ogranicz } from '../liczby.ts';

const POL = BOISKO.dlugosc / 2;

/** Miejsce bramkarza w układzie jego drużyny: na linii między piłką a środkiem bramki, tym wyżej, im dalej jest piłka. */
export function miejsceBramkarza(pu: number, pv: number, samNaSam = false): [u: number, v: number] {
  const [du, dv] = [Math.max(0.5, pu + POL), pv];
  const d = Math.hypot(du, dv);
  const B = BRAMKARZ.ustawienie;
  const wyjscie = samNaSam ? ogranicz(d * B.samNaSam, B.przyLinii, B.najdalejSam) : Math.min(B.najwyzej, B.przyLinii + d * d * B.zDystansem);
  return [-POL + (du / d) * wyjscie, ogranicz((dv / d) * wyjscie, -B.wBok, B.wBok)];
}

export interface Interwencja {
  /** Łapie na stojąco albo klęcząc, zamiast się rzucać. */
  lapie: boolean;
  /** Pochylenie ciała w rzucie: kąt między pionem a linią od stóp do piłki. */
  kat: number;
  /** Gdzie ma stać w chwili kontaktu. */
  x: number;
  z: number;
  /** W którą stronę się rzuca: znak wzdłuż osi `bok`. */
  strona: 1 | -1;
}

/**
 * Bramkarz stoi twarzą do strzelca, więc rzuca się w poprzek linii strzału. Ciało w rzucie to prosta od stóp przez wyciągnięte ręce:
 * stopy i kąt dobieramy tak, żeby ta prosta przeszła przez piłkę. `brakuje`: ile metrów nie sięgnie.
 */
export function interwencja(stoi: readonly [number, number], pilka: readonly [number, number, number], strzelec: readonly [number, number], brakuje = 0): Interwencja {
  const B = BRAMKARZ.rzut;
  const [px, wys, pz] = pilka;
  const f = Math.max(0.01, Math.hypot(strzelec[0] - px, strzelec[1] - pz));
  const [fx, fz] = [(strzelec[0] - px) / f, (strzelec[1] - pz) / f];
  const [bx, bz] = [-fz, fx];
  const wBok = (px - stoi[0]) * bx + (pz - stoi[1]) * bz;
  const strona = wBok < 0 ? -1 : 1;
  const d = Math.abs(wBok);
  if (!brakuje && d < B.odKiedy) return { lapie: true, kat: 0, x: px - fx * B.przedSoba, z: pz - fz * B.przedSoba, strona };
  const pion = Math.min(Math.max(0.1, wys - B.wyskok), B.zasieg * 0.95);
  const najdalej = Math.sqrt(B.zasieg ** 2 - pion ** 2);
  // Do bliskiej piłki robi pół kroku w tył, żeby trafić w nią rękami, a nie tułowiem.
  const poziom = d >= najdalej ? najdalej : d + Math.min(B.cofa, (najdalej - d) * 0.7);
  const od = (poziom + brakuje) * strona;
  return { lapie: false, kat: Math.atan2(poziom, pion), x: px - bx * od, z: pz - bz * od, strona };
}

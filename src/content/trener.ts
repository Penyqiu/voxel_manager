import type { Umiejetnosc } from '../sim/model/typy.ts';

export const OPIS_UMIEJETNOSCI: Record<Umiejetnosc, { nazwa: string; opis: string }> = {
  motywator: { nazwa: 'Motywator', opis: 'Dobre reakcje na rozmowę w przerwie są o połowę mocniejsze.' },
  krzykacz: { nazwa: 'Donośny głos', opis: 'Cztery okrzyki z ławki w meczu zamiast trzech.' },
  taktyk: { nazwa: 'Taktyk', opis: 'Trening taktyczny daje w meczu o 60% większą premię.' },
  fizjo: { nazwa: 'Dobre ręce', opis: 'Jedna trzecia kontuzji w meczu kończy się na strachu.' },
  wychowawca: { nazwa: 'Wychowawca', opis: 'Juniorzy rozwijają się o 30% szybciej.' },
  oko: { nazwa: 'Oko do transferów', opis: 'Dokładniej widzisz cechy obcych zawodników.' },
  negocjator: { nazwa: 'Negocjator', opis: 'Zawodnicy żądają o 10% mniej przy podpisie i nowej umowie.' },
  mediator: { nazwa: 'Mediator', opis: 'Kłótnie zdarzają się dwa razy rzadziej i łatwiej je zażegnać.' },
};

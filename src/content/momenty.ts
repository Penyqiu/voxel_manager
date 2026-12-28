import { MOMENTY as M } from '../config/kariera.ts';
import type { TypMomentu } from '../sim/model/typy.ts';

const proc = (x: number): string => `${Math.round(x * 100)}%`;
const cechy = (x: number): string => `${x > 1 ? '+' : '−'}${Math.round(Math.abs(x - 1) * 100)}% cech`;

interface WyborMomentu {
  tekst: string;
  /** Uczciwa zapowiedź skutku pokazywana przed decyzją. */
  skutek: string;
  /** Zdanie komentatora. Drugie, gdy ryzyko się nie opłaciło. */
  relacja: readonly [string, string?];
}

const ZMIANA = 'Wchodzi najlepszy rezerwowy';

/** {z} to zawodnik, o którego chodzi. Pierwszy wybór jest ostrożny. */
export const TEKSTY_MOMENTOW: Record<TypMomentu, { tytul: string; opis: string; wybory: readonly WyborMomentu[] }> = {
  lider: {
    tytul: 'Lider kuleje', opis: '{z} dostał w kostkę, ale krzyczy, że gra dalej. Skarpeta ma już inny kolor niż rano.',
    wybory: [
      { tekst: 'Graj, ale oszczędzaj nogę', skutek: `${cechy(M.lider.spokoj)} do końca meczu, bez ryzyka`, relacja: ['{z} zostaje na boisku i oszczędza nogę.'] },
      { tekst: 'Zaciśnij zęby i na całego', skutek: `${cechy(M.lider.premia)}, ryzyko urazu ${proc(M.lider.uraz)}`, relacja: ['{z} zaciska zęby i gra jak o ostatni kotlet!', '{z} zacisnął zęby, ale kostka nie posłuchała.'] },
      { tekst: 'Zdejmij go', skutek: ZMIANA, relacja: ['Trener nie ryzykuje. {z} schodzi i kopie bidon zdrową nogą.'] },
    ],
  },
  skurcze: {
    tytul: 'Skurcze', opis: '{z} trzyma się za łydkę. Masażysta ma jeden okład i dwie teorie.',
    wybory: [
      { tekst: 'Niech truchta', skutek: `${cechy(M.lider.spokoj)} do końca meczu, bez ryzyka`, relacja: ['{z} rozciąga łydkę i dalej truchta.'] },
      { tekst: 'Masaż i pełny gaz', skutek: `Kondycja +${M.skurcze.kondycja}, ryzyko urazu ${proc(M.skurcze.uraz)}`, relacja: ['Masaż pomógł! {z} biega, jakby dopiero wstał.', 'Masaż nie pomógł. {z} zrobił trzy kroki i usiadł.'] },
      { tekst: 'Zdejmij go', skutek: ZMIANA, relacja: ['{z} ma dość. Schodzi prosto pod kran.'] },
    ],
  },
  kartka: {
    tytul: 'Gorąca głowa', opis: '{z} ma żółtą kartkę i właśnie tłumaczy rywalowi, gdzie ten może sobie pójść.',
    wybory: [
      { tekst: 'Uspokój się i nie wchodź ostro', skutek: `${cechy(M.kartka.spokoj)} do końca meczu, bez ryzyka`, relacja: ['{z} bierze trzy głębokie oddechy i odsuwa się od rywala.'] },
      { tekst: 'Graj swoje', skutek: `${cechy(M.kartka.premia)}, ryzyko drugiej żółtej ${proc(M.kartka.czerwona)}`, relacja: ['{z} gra na granicy, ale z głową!', '{z} grał swoje. Sędzia też.'] },
      { tekst: 'Zdejmij go', skutek: ZMIANA, relacja: ['Trener woli dmuchać na zimne. {z} schodzi obrażony na cały świat.'] },
    ],
  },
  sedzia: {
    tytul: 'Co on gwiżdże?', opis: 'Sędzia pokazał aut w złą stronę. Cała ławka stoi, kierownik drużyny trzyma chorągiewkę jak włócznię.',
    wybory: [
      { tekst: 'Siadamy, gramy dalej', skutek: 'Nic się nie zmienia', relacja: ['Ławka siada. Kierownik oddaje chorągiewkę.'] },
      { tekst: 'Idź mu to wytłumaczyć', skutek: `${proc(M.sedzia.szansa)}: +${M.sedzia.zysk} siły do końca, inaczej −${String(-M.sedzia.strata).replace('.', ',')}`, relacja: ['Trener krzyczy, sędzia mięknie, a drużyna rośnie w oczach!', 'Trener krzyczy, sędzia się obraził. Teraz każdy aut jest dla rywala.'] },
    ],
  },
  prowadzimy: {
    tytul: 'Jeden gol przewagi', opis: 'Prowadzimy jednym golem. Kapitan patrzy na ławkę: co dalej?',
    wybory: [
      { tekst: 'Gramy tak samo', skutek: 'Nic się nie zmienia', relacja: ['Trener pokazuje: spokojnie, gramy swoje.'] },
      { tekst: 'Zwolnić grę', skutek: 'Na 10 minut mniej się dzieje pod obiema bramkami', relacja: ['Piłka wędruje do narożnika i tam mieszka.'] },
      { tekst: 'Idziemy po drugiego', skutek: 'Na 10 minut mocniejszy atak i dziury z tyłu', relacja: ['Trener macha rękami. Wszyscy do przodu po drugiego gola!'] },
    ],
  },
  przegrywamy: {
    tytul: 'Głowy w dół', opis: 'Przegrywamy i nikt nie woła o piłkę. Bramkarz ogląda chmury.',
    wybory: [
      { tekst: 'Spokojnie, jest czas', skutek: `Cała drużyna +${((M.przegrywamy.spokoj - 1) * 100).toFixed(1).replace('.', ',')}% cech`, relacja: ['Trener klaszcze i pokazuje na zegarek. Jest czas.'] },
      { tekst: 'Porządnie nimi potrząśnij', skutek: `${proc(M.przegrywamy.szansa)}: cała drużyna +${((M.przegrywamy.zysk - 1) * 100).toFixed(1).replace('.', ',')}% cech, inaczej −${((1 - M.przegrywamy.strata) * 100).toFixed(0)}%`, relacja: ['Trener ryknął tak, że wstał pies sołtysa. Drużyna też!', 'Trener ryknął. Drużyna spuściła głowy jeszcze niżej.'] },
    ],
  },
  karny: {
    tytul: 'Daj mi strzelić!', opis: 'Mamy karnego, a {z} już trzyma piłkę pod pachą. Prosi jak dziecko o drugie lody.',
    wybory: [
      { tekst: 'Strzela wyznaczony', skutek: 'Zwykły wykonawca, bez dodatkowych skutków', relacja: ['Trener kręci głową. {z} oddaje piłkę starszemu.'] },
      { tekst: 'Strzelaj, synu', skutek: `Gol: ${cechy(M.karny.gol)} i morale +${M.karny.morale}. Pudło: ${cechy(M.karny.pudlo)} i morale −${-M.karny.moralePudlo}`, relacja: ['{z} ustawia piłkę. Mama na trybunie zamyka oczy.'] },
    ],
  },
  bramkarz: {
    tytul: 'Bramkarz idzie do przodu', opis: 'Ostatnie minuty, przegrywamy jednym golem i mamy stały fragment. {z} macha z własnej bramki: idę!',
    wybory: [
      { tekst: 'Zostań w bramce', skutek: 'Zwykły stały fragment', relacja: ['{z} zostaje. Kopie słupek, ale zostaje.'] },
      { tekst: 'Idź, raz się żyje', skutek: 'Dużo większa szansa na strzał, ale strata oznacza kontrę na pustą bramkę', relacja: ['{z} biegnie w pole karne! Bramka stoi pusta jak lodówka w niedzielę.'] },
    ],
  },
};

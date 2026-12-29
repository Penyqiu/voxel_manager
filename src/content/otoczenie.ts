import type { Rola, Trudnosc, TypTrenera, WariantRoznego, WariantWolnego, Zakup } from '../sim/model/typy.ts';

export const OPIS_TRUDNOSCI: Record<Trudnosc, { nazwa: string; opis: string }> = {
  spokojny: { nazwa: 'Spokojny', opis: 'Więcej pieniędzy, słabsi rywale i cierpliwy zarząd.' },
  zwykly: { nazwa: 'Zwykły', opis: 'Każda decyzja się liczy, ale jeden błąd nie kończy kariery.' },
  twardy: { nazwa: 'Twardy', opis: 'Pusta kasa, mocni rywale i prezes, który już szuka Twojego następcy.' },
};

/** `rada` pokazujemy dopiero po podglądzie albo po meczu. */
export const OPIS_TRENERA: Record<TypTrenera, { nazwa: string; opis: string; rada: string }> = {
  rzemieslnik: { nazwa: 'Rzemieślnik', opis: 'Gra swoje, bez sztuczek. Od lat w tym samym dresie.', rada: 'Nie ma słabego punktu. Graj tym, w czym Twoja drużyna jest najlepsza.' },
  murarz: { nazwa: 'Murarz', opis: 'Stawia dziesięciu ludzi przed bramką i modli się o remis.', rada: 'Zwolnij tempo. Cierpliwe rozgrywanie wyciąga ich z pola karnego.' },
  ostry: { nazwa: 'Kosiarz', opis: 'Jego drużyna fauluje, zanim zapyta o nazwisko.', rada: 'Graj szybko. Piłka odejdzie, zanim dojdą do nogi.' },
  hazardzista: { nazwa: 'Hazardzista', opis: 'Rzuca wszystkich do ataku. O obronie słyszał, że podobno jest.', rada: 'Ustaw się ostrożnie i czekaj. Za ich plecami jest mnóstwo miejsca.' },
  kameleon: { nazwa: 'Kameleon', opis: 'Ogląda Twoje mecze i przygotowuje się na to, co grałeś ostatnio.', rada: 'Zmień pressing, tempo albo nastawienie względem ostatniego meczu. Powtórkę ma rozpisaną.' },
};

export const OPIS_ROLI: Record<Rola, { nazwa: string; opis: string }> = {
  asystent: { nazwa: 'Asystent', opis: 'Drużyna jest co tydzień lepiej zgrana, a stałe fragmenty ćwiczą się same. Podpowiada też skład i zmiany, choć ma swoje słabości.' },
  bramkarze: { nazwa: 'Trener bramkarzy', opis: 'Bramkarze rozwijają się o 60% szybciej i pewniej bronią w meczu.' },
  masazysta: { nazwa: 'Masażysta', opis: 'Szybszy powrót kondycji i krótsze kontuzje.' },
  skaut: { nazwa: 'Skaut', opis: 'Co tydzień sam rozpoznaje trenera rywala. Lepiej ocenia też obcych zawodników.' },
};

export const OPIS_ZAKUPU: Record<Zakup, { nazwa: string; cena: number; opis: string }> = {
  garnitur: { nazwa: 'Garnitur z komisu', cena: 300, opis: 'Łatwiej o podwyżkę, a zaufanie zarządu spada wolniej.' },
  maluch: { nazwa: 'Mały fiat', cena: 900, opis: 'Na podgląd rywali jeździsz sam, więc klub nic nie płaci.' },
  licencja2: { nazwa: 'Kurs trenerski, stopień 2', cena: 1_200, opis: 'Jeden punkt nauki.' },
  telefon: { nazwa: 'Telefon komórkowy', cena: 2_500, opis: 'Dzwonisz do zawodników pierwszy. Żądają o 3% mniej.' },
  licencja1: { nazwa: 'Kurs trenerski, stopień 1', cena: 12_000, opis: 'Jeden punkt nauki.' },
  mieszkanie: { nazwa: 'Mieszkanie w bloku', cena: 40_000, opis: 'Zarząd widzi, że zostajesz na dłużej, i bardziej Ci ufa.' },
  licencjaPro: { nazwa: 'Kurs mistrzowski za granicą', cena: 110_000, opis: 'Jeden punkt nauki.' },
  dom: { nazwa: 'Dom z pokojem dla juniorów', cena: 350_000, opis: 'Juniorzy rozwijają się o 10% szybciej.' },
  willa: { nazwa: 'Willa z boiskiem', cena: 1_500_000, opis: 'Nic nie daje. Za to sąsiad zzielenieje.' },
};

export const OPIS_ROZNEGO: Record<WariantRoznego, { nazwa: string; opis: string }> = {
  bliski: { nazwa: 'Bliższy słupek', opis: 'Częściej kończy się strzałem, ale z trudnej pozycji.' },
  daleki: { nazwa: 'Dalszy słupek', opis: 'Rzadziej dochodzi do strzału, za to groźniejszego. Lubi wysokich obrońców.' },
  krotki: { nazwa: 'Krótko', opis: 'Mało strzałów, ale piłka zwykle zostaje przy nas.' },
};
export const OPIS_WOLNEGO: Record<WariantWolnego, { nazwa: string; opis: string }> = {
  strzal: { nazwa: 'Strzał', opis: 'Wykonawca uderza sam. Liczy się jego strzał.' },
  wrzutka: { nazwa: 'Wrzutka', opis: 'Dośrodkowanie na głowę. Liczą się podania wykonawcy.' },
};

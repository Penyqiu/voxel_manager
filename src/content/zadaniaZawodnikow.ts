import type { TypZadania } from '../sim/model/typy.ts';

export const OPIS_ZADANIA: Record<TypZadania, { nazwa: string; opis: string; cena: string }> = {
  plaster: { nazwa: 'Plaster', opis: 'Chodzi krok w krok za najgroźniejszym rywalem, który gra przez to słabiej.', cena: 'Dziura w linii obrony, gorsze wyprowadzenie piłki, więcej biegania.' },
  wahadlo: { nazwa: 'Biega po skrzydle', opis: 'Obrońca, który dołącza do każdego ataku.', cena: 'Zostawia miejsce za plecami i szybko się męczy.' },
  rozgrywajacy: { nazwa: 'Rozgrywający', opis: 'Każda piłka idzie przez niego: więcej posiadania i lepsze rozegranie.', cena: 'Nie wraca do obrony, więc rywal łatwiej rozgrywa.' },
  schodzacy: { nazwa: 'Schodzi do środka', opis: 'Skrzydłowy ścina do środka, częściej strzela i wzmacnia atak.', cena: 'Gra się zwęża i trudniej ją rozegrać.' },
  lis: { nazwa: 'Lis pola karnego', opis: 'Czeka na piłkę pod bramką i oddaje większość strzałów.', cena: 'Nie cofa się po piłkę: mniej posiadania i rozegrania.' },
  falszywa: { nazwa: 'Fałszywa dziewiątka', opis: 'Napastnik cofa się do pomocy i pomaga rozgrywać.', cena: 'Z przodu zostaje pusto, więc atak jest słabszy.' },
};
export const OPIS_DOPASOWANIA = { swietnie: 'pasuje świetnie', dobrze: 'pasuje', srednio: 'pasuje średnio', slabo: 'nie pasuje' } as const;

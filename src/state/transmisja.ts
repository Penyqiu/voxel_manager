import { TRANSMISJA } from '../config/transmisja.ts';
import { interpoluj, klatkiFazy, LUDZI, nowaOs, ustawkaRzutu, wejscieDruzyn, type OsFazy, type StanOsi } from '../sim/match/os.ts';
import { MECZ } from '../config/mecz.ts';
import { akcjaPrzedNami, krokMeczu, rzutPrzedNami, sprawdzOkrzyk, sprawdzRozmowe, sprawdzZmiane } from '../sim/match/silnik.ts';
import type { CzekaRzut } from '../sim/match/rzuty.ts';
import { rozegrajAkcje } from '../sim/match/akcje.ts';
import { klatkiRuchu, ustawkaAkcji } from '../sim/match/osAkcji.ts';
import { RZUTY } from '../config/rzuty.ts';
import type { Akcja, DecyzjaMeczu, Moment, OpisFazy, PrzebiegMeczu, RuchAkcji, StanMeczu, StatyDruzyny, Ton, Uklad, ZdarzenieMeczu } from '../sim/model/typy.ts';

const WAZNE = new Set(['gol', 'obrona', 'karny', 'czerwona', 'kontuzja', 'seria', 'karnyGol', 'karnyPudlo', 'cofniety', 'reka']);

const SPOKOJNE = new Set(['faul', 'spalony', 'rozny', 'wolny', 'poczatek', 'taktyka', 'okrzyk', 'rozmowa', 'lawka', 'moment']);

const ZWIDEO = new Set(['cofniety', 'reka']);

export interface WidokTransmisji {
  ludzie: Float32Array;
  pilka: [number, number, number];
  os: OsFazy | null;
  t: number;
  powtorka: boolean;
  /** Numer powtórki: kolejne gole widać z innych stron. */
  ujecie: number;
  /** Jaka część meczu minęła. */
  postep?: number;
  /** Sędzia ogląda powtórkę przy monitorze, a gra stoi. */
  wideo?: boolean;
}

/**
 * Odtwarza mecz fazę po fazie. Silnik liczy najwyżej jedną fazę do przodu, a wynik na ekranie
 * zmienia się dopiero, gdy odtwarzanie dojdzie do zdarzenia. Nie zna Reacta ani Three.js.
 */
export class Transmisja {
  readonly stan: StanMeczu;
  readonly strona: 0 | 1;
  readonly decyzje: DecyzjaMeczu[] = [];
  /** Zdarzenia, które widz już zobaczył. */
  readonly zdarzenia: ZdarzenieMeczu[] = [];
  wynik: [number, number] = [0, 0];
  sekunda = 0;
  koniec = false;
  pauza = false;
  predkosc = 1;
  waznyTryb = true;
  powtorki = true;
  /** Stan serii rzutów karnych, gdy już trwa. */
  karne: [number, number] | null = null;
  /** Czy przed drugą połową czekać na rozmowę w szatni. Włącza to ekran meczu. */
  zSzatnia = false;
  /** Trwa przerwa i gra czeka na wybór tonu rozmowy. */
  szatnia = false;
  /** Czy stawać w kluczowych chwilach. Bez tego rozstrzyga je ostrożny asystent. */
  zMomentami = false;
  /** Gra stoi i czeka na decyzję trenera. */
  moment: Moment | null = null;
  /** Czy pytać o karne i groźne wolne. Bez tego strzał liczy się sam. */
  zRzutami = false;
  /** Piłka stoi na wapnie i czeka na wybór trenera. */
  rzut: CzekaRzut | null = null;
  /** Czy oddawać graczowi kluczowe akcje na boisku. Bez tego zawodnicy decydują sami. */
  zAkcjami = false;
  /** Kluczowa akcja: dotychczasowe zagrania i to, co jest teraz na boisku. `trwa` oznacza, że zawodnicy jeszcze biegną. */
  akcja: { a: Akcja; ruchy: RuchAkcji[]; uklad: Uklad; trwa: boolean } | null = null;
  private wolnych = 0;
  /** Statystyki sprzed bieżącej fazy, żeby liczby nie zdradzały strzału przed strzałem. */
  staty: [StatyDruzyny, StatyDruzyny];
  przebieg: PrzebiegMeczu = { przewaga: Array<number>(18).fill(0), strzaly: [] };
  /** Rośnie przy każdej zmianie widocznej w interfejsie. */
  wersja = 0;
  /** Rośnie przy cięciu montażowym: widok nie łączy wtedy pozycji. */
  ciecia = 0;

  private bezKlatek: boolean;
  private readonly osStan: StanOsi;
  /** Drużyny wychodzą na boisko: czas stoi, a widz ogląda składy. */
  wejscie: { os: OsFazy; t: number } | null = null;
  /** Sekundy, które zostały sędziemu przy monitorze. Null, gdy gra się toczy. */
  private wideo: number | null = null;
  private nrPowtorki = 0;
  private os: OsFazy | null = null;
  private opis: OpisFazy | null = null;
  private t = 0;
  private tempo = 1;
  private dlugosc = 0;
  private ujawnione = 0;
  private najpozniejsze = -1;
  private znaczniki: { t: number; zdarzenie: ZdarzenieMeczu }[] = [];
  private powtorka: { t: number; do: number } | null = null;
  private poSkoku = false;
  private poPrzerwie = false;
  private readonly bufor = new Float32Array(LUDZI * 2);

  constructor(stan: StanMeczu, strona: 0 | 1, seed: number, bezKlatek = false) {
    this.stan = stan;
    this.staty = this.kopiaStatow();
    this.strona = strona;
    this.bezKlatek = bezKlatek;
    this.osStan = nowaOs(seed);
    // Zdarzenia sprzed pierwszej fazy: gwizdek albo walkower.
    for (const z of stan.zdarzenia) this.ujawnij(z);
    if (stan.koniec) this.koniec = true;
    else this.nastepnaFaza();
  }

  private kopiaStatow(): [StatyDruzyny, StatyDruzyny] {
    return [{ ...this.stan.druzyny[0].staty }, { ...this.stan.druzyny[1].staty }];
  }
  /** Karta graficzna odmówiła współpracy: dalej idzie sama relacja tekstowa. */
  bezObrazu(): void {
    this.wejscie = null;
    this.wideo = null;
    this.bezKlatek = true;
  }

  private ujawnij(z: ZdarzenieMeczu): void {
    this.zdarzenia.push(z);
    // Kartka albo zmiana sprzed gola bywa pokazana po nim: wynik bierzemy z najpóźniejszego zdarzenia silnika.
    const nr = this.stan.zdarzenia.indexOf(z);
    if (nr >= this.najpozniejsze) {
      this.najpozniejsze = nr;
      this.wynik = [...z.wynik];
      if (z.karne) this.karne = [...z.karne];
      this.sekunda = Math.min(5400, Math.max(this.sekunda, z.sekunda));
    }
    this.wersja++;
  }

  /** Czy fazę warto pokazać w trybie ważnych akcji. */
  private wazna(z: readonly ZdarzenieMeczu[]): boolean {
    return z.some((x) => WAZNE.has(x.typ));
  }

  private nastepnaFaza(): void {
    if (this.zSzatnia && !this.stan.lawka?.wyrzucony && !this.poPrzerwie && !this.stan.koniec && this.stan.sekunda >= MECZ.sekund / 2) {
      this.szatnia = true;
      this.wersja++;
      return;
    }
    if (this.zMomentami && this.stan.moment && !this.decyzje.some((d) => d.faza === this.stan.faza && d.moment !== undefined)) {
      this.moment = this.stan.moment;
      this.wersja++;
      return;
    }
    if (this.zRzutami && !this.decyzje.some((d) => d.faza === this.stan.faza && d.rzut !== undefined)) {
      const mlody = this.stan.moment?.typ === 'karny' && this.decyzje.some((d) => d.faza === this.stan.faza && d.moment === 1) ? this.stan.moment.zawodnik : undefined;
      const r = rzutPrzedNami(this.stan, mlody);
      if (r && (r.typ !== 'wolny' || this.wolnych < RZUTY.wolnychWMeczu)) {
        if (r.typ === 'wolny') this.wolnych++;
        this.rzut = r;
        if (!this.bezKlatek) {
          this.os = ustawkaRzutu(this.osStan, this.stan, r.strzelec);
          this.t = 0;
          this.poSkoku = false;
          this.ciecia++;
        }
        this.wersja++;
        return;
      }
    }
    if (this.zAkcjami && !this.decyzje.some((d) => d.faza === this.stan.faza && d.akcja !== undefined)) {
      const a = akcjaPrzedNami(this.stan, this.decyzje, this.strona);
      if (a) {
        this.akcja = { a, ruchy: [], uklad: a.uklad, trwa: !this.bezKlatek };
        if (!this.bezKlatek) this.pokazRuch(ustawkaAkcji(this.osStan, this.stan, this.atakuje(a), a));
        this.poSkoku = false;
        this.wersja++;
        return;
      }
    }
    this.staty = this.kopiaStatow();
    this.przebieg = { przewaga: [...this.stan.przebieg.przewaga], strzaly: [...this.stan.przebieg.strzaly] };
    const od = this.stan.zdarzenia.length;
    const opis = krokMeczu(this.stan, this.decyzje, this.strona);
    if (!opis) {
      for (const z of this.stan.zdarzenia.slice(od)) this.ujawnij(z);
      this.koniec = true;
      this.przebieg = this.stan.przebieg;
      this.os = null;
      this.wersja++;
      return;
    }
    this.opis = opis;
    const nowe = this.stan.zdarzenia.slice(od);
    this.t = 0;
    this.ujawnione = 0;
    this.tempo = 1;
    // Pierwszą fazę widać zawsze, żeby drużyny wyszły na boisko.
    const pomin = this.waznyTryb && !this.wazna(nowe) && !opis.akcja && (opis.nr > 0 || this.bezKlatek);
    if (this.bezKlatek || pomin) {
      this.os = null;
      this.dlugosc = pomin ? TRANSMISJA.pominieta : TRANSMISJA.tekstFaza + (this.wazna(nowe) ? TRANSMISJA.tekstZdarzenie : 0);
      this.znaczniki = nowe.map((zdarzenie, i) => ({ t: pomin ? 0 : (this.dlugosc * i) / nowe.length, zdarzenie }));
      this.poSkoku = true;
      return;
    }
    if (this.poSkoku) {
      // Po pominiętych fazach nie ma czego łączyć: scena zaczyna się od nowego ustawienia.
      this.osStan.start = true;
      this.poSkoku = false;
    }
    this.os = klatkiFazy(this.osStan, this.stan, opis, nowe);
    if (this.os.ciecie) this.ciecia++;
    this.dlugosc = this.os.dlugosc;
    if (nowe.every((z) => SPOKOJNE.has(z.typ))) this.tempo = TRANSMISJA.tempoSpokojnej;
    this.znaczniki = this.os.znaczniki;
  }

  private atakuje(a: Akcja): 0 | 1 {
    return a.strona === 'atak' ? this.strona : this.strona === 0 ? 1 : 0;
  }
  private pokazRuch(os: OsFazy): void {
    this.os = os;
    this.t = 0;
    this.dlugosc = os.dlugosc;
    this.tempo = 1;
    if (os.ciecie) this.ciecia++;
  }

  /** Zagranie w kluczowej akcji. Bez zagrania resztę robią zawodnicy. */
  zagraj(r: RuchAkcji | null): void {
    const k = this.akcja;
    if (!k || k.trwa) return;
    if (r) {
      const w = rozegrajAkcje(k.a, [...k.ruchy, r]);
      const x = w.wyniki[k.ruchy.length];
      if (!x) return;
      const przed = k.uklad;
      k.ruchy.push(r);
      if (x.stan === 'dalej') {
        k.uklad = x.uklad;
        if (!this.bezKlatek) { k.trwa = true; this.pokazRuch(klatkiRuchu(this.osStan, this.stan, this.atakuje(k.a), przed, x.uklad, r)); }
        this.wersja++;
        return;
      }
    }
    this.decyzje.push({ faza: this.stan.faza, akcja: k.ruchy });
    this.akcja = null;
    this.wersja++;
    this.nastepnaFaza();
  }

  /** Pokazuje wejście drużyn przed pierwszą fazą. Wołane raz, przez ekran meczu. */
  pokazWejscie(): void {
    if (this.koniec || this.bezKlatek || this.stan.faza > 1) return;
    this.wejscie = { os: wejscieDruzyn(this.stan), t: 0 };
    this.ciecia++;
  }

  private koniecWejscia(): void {
    this.wejscie = null;
    this.ciecia++;
    this.wersja++;
  }

  /** Posuwa odtwarzanie o `dt` sekund rzeczywistych. */
  tik(dt: number): void {
    if (this.pauza || this.koniec || this.stoi) return;
    if (this.wejscie) {
      this.wejscie.t += dt * this.predkosc;
      if (this.wejscie.t >= this.wejscie.os.dlugosc) this.koniecWejscia();
      return;
    }
    let zostalo = dt * this.predkosc;
    while (zostalo > 0 && !this.koniec && !this.stoi) {
      if (this.akcja) {
        const krok = Math.min(zostalo, this.dlugosc - this.t);
        this.t += krok;
        zostalo -= krok;
        if (this.t < this.dlugosc - 1e-6) return;
        this.akcja.trwa = false;
        this.wersja++;
        return;
      }
      if (this.powtorka) {
        const krok = Math.min(zostalo * TRANSMISJA.powtorkaTempo, this.powtorka.do - this.powtorka.t);
        this.powtorka.t += krok;
        zostalo -= krok / TRANSMISJA.powtorkaTempo;
        if (this.powtorka.t < this.powtorka.do - 1e-6) return;
        this.powtorka = null;
        this.ciecia++;
        this.wersja++;
        this.nastepnaFaza();
        continue;
      }
      if (this.wideo !== null) {
        const krok = Math.min(zostalo, this.wideo);
        this.wideo -= krok;
        zostalo -= krok;
        if (this.wideo > 1e-6) return;
        this.wideo = null;
        this.ciecia++;
        this.ujawnij(this.znaczniki[this.ujawnione++]!.zdarzenie);
        continue;
      }
      const krok = Math.min(zostalo * this.tempo, this.dlugosc - this.t);
      this.t += krok;
      zostalo -= krok / this.tempo;
      while (this.ujawnione < this.znaczniki.length && this.znaczniki[this.ujawnione]!.t <= this.t + 1e-6) {
        if (this.os && ZWIDEO.has(this.znaczniki[this.ujawnione]!.zdarzenie.typ)) {
          // Decyzja zapada dopiero po scenie przy monitorze.
          this.wideo = TRANSMISJA.wideo;
          this.ciecia++;
          this.wersja++;
          break;
        }
        this.ujawnij(this.znaczniki[this.ujawnione++]!.zdarzenie);
      }
      if (this.wideo !== null) continue;
      const o = this.opis!;
      const nowa = Math.max(this.sekunda, o.odSekundy + (o.doSekundy - o.odSekundy) * (this.dlugosc ? this.t / this.dlugosc : 1));
      if (Math.floor(nowa / 60) !== Math.floor(this.sekunda / 60)) this.wersja++;
      this.sekunda = Math.min(5400, nowa);
      if (this.t < this.dlugosc - 1e-6) return;
      const gol = this.os?.znaczniki.find((z) => z.zdarzenie.typ === 'gol');
      if (gol && this.powtorki) {
        this.nrPowtorki++;
        this.powtorka = { t: Math.max(0, gol.t - TRANSMISJA.powtorkaPrzed), do: Math.min(this.dlugosc, gol.t + TRANSMISJA.powtorkaPo) };
        this.ciecia++;
        this.wersja++;
      } else this.nastepnaFaza();
    }
  }

  /** Pomija powtórkę albo resztę bieżącej sceny. */
  pomin(): void {
    if (this.koniec) return;
    if (this.wejscie) return this.koniecWejscia();
    if (this.wideo !== null) this.wideo = 0;
    else if (this.powtorka) this.powtorka.t = this.powtorka.do;
    else this.t = this.dlugosc;
    const pauza = this.pauza;
    this.pauza = false;
    this.tik(1e-4);
    this.pauza = pauza;
  }

  /** Dogrywa mecz do końca bez oglądania. */
  doKonca(): void {
    this.wejscie = null;
    this.pauza = false;
    this.zMomentami = false;
    this.zRzutami = false;
    this.zAkcjami = false;
    if (this.akcja) { this.akcja.trwa = false; this.zagraj(null); }
    if (this.rzut) this.wybierzRzut(0);
    if (this.moment) this.wybierzWMomencie(0);
    if (this.szatnia) this.wyjdzZSzatni(null);
    this.zSzatnia = false;
    this.waznyTryb = true;
    this.powtorki = false;
    this.powtorka = null;
    while (!this.koniec) this.tik(1000);
  }

  /** Kończy przerwę. Bez wybranego tonu drużyna wychodzi na drugą połowę bez rozmowy. */
  wyjdzZSzatni(ton: Ton | null): void {
    if (!this.szatnia) return;
    if (ton) this.decyzje.push({ faza: this.fazaDecyzji, rozmowa: ton });
    this.szatnia = false;
    this.poPrzerwie = true;
    this.wersja++;
    this.nastepnaFaza();
  }

  /** Odpowiedź w kluczowej chwili. Gra rusza dalej. */
  wybierzWMomencie(wybor: number): void {
    if (!this.moment) return;
    this.decyzje.push({ faza: this.fazaDecyzji, moment: wybor });
    this.moment = null;
    this.wersja++;
    this.nastepnaFaza();
  }

  /** Wybór przy karnym albo wolnym. Zero zostawia strzał zawodnikom. */
  wybierzRzut(kod: number): void {
    if (!this.rzut) return;
    this.decyzje.push({ faza: this.fazaDecyzji, rzut: kod });
    this.rzut = null;
    this.wersja++;
    this.nastepnaFaza();
  }

  private get stoi(): boolean {
    return this.szatnia || this.moment !== null || this.rzut !== null || (this.akcja !== null && !this.akcja.trwa);
  }

  /** Czy kamera stoi jeszcze przy kluczowej akcji: od jej początku do skutku. */
  get przyAkcji(): boolean {
    return this.akcja !== null || (this.os?.kadr !== undefined && this.t < this.os.kadr.do);
  }
  get trwaPowtorka(): boolean {
    return this.powtorka !== null;
  }
  get trwaWideo(): boolean {
    return this.wideo !== null;
  }
  get przewija(): boolean {
    return !this.koniec && !this.wejscie && !this.powtorka && this.os === null && !this.bezKlatek;
  }

  widok(): WidokTransmisji {
    if (this.wejscie) return { ludzie: this.bufor, pilka: interpoluj(this.wejscie.os, this.wejscie.t, this.bufor), os: this.wejscie.os, t: this.wejscie.t, powtorka: false, ujecie: 0 };
    const t = this.powtorka?.t ?? this.t;
    const pilka = this.os ? interpoluj(this.os, t, this.bufor) : ([0, 0.2, 0] as [number, number, number]);
    return { ludzie: this.bufor, pilka, os: this.os, t, powtorka: this.powtorka !== null, ujecie: this.nrPowtorki, postep: this.sekunda / MECZ.sekund, wideo: this.wideo !== null };
  }

  /** Numer fazy, od której zadziała następna decyzja. Trwająca akcja jest już rozpisana, więc krzyk z ławki trafi do następnej. */
  get fazaDecyzji(): number {
    return this.stan.faza + (this.akcja ? 1 : 0);
  }

  /** Czy decyzja jest już wydana, ale silnik jeszcze jej nie wykonał. */
  czeka(d: DecyzjaMeczu): boolean {
    return d.faza >= this.stan.faza;
  }

  /** Dodaje korektę. Działa od następnej fazy; wcześniejszy przebieg się nie zmienia. */
  zdecyduj(d: Omit<DecyzjaMeczu, 'faza'>): string | null {
    if (this.koniec || this.stan.koniec) return 'Mecz się skończył.';
    if (d.zmiana) {
      const moja = this.stan.druzyny[this.strona];
      const czekajace = this.decyzje.filter((x) => this.czeka(x) && x.zmiana).map((x) => x.zmiana!);
      if (czekajace.length >= moja.zmiany) return 'Nie masz już zmian.';
      if (czekajace.some((x) => x.schodzi === d.zmiana!.schodzi || x.wchodzi === d.zmiana!.wchodzi)) return 'Ten zawodnik już czeka na zmianę.';
      const blad = sprawdzZmiane(moja, d.zmiana.schodzi, d.zmiana.wchodzi);
      if (blad) return { brakZmian: 'Nie masz już zmian.', niedostepny: 'Tego zawodnika nie ma na ławce.', nieNaBoisku: 'Tego zawodnika nie ma na boisku.' }[blad];
    }
    if (d.okrzyk) {
      if (this.stan.seria) return 'W karnych krzyk nie pomoże.';
      if (this.decyzje.some((x) => this.czeka(x) && x.okrzyk)) return 'Drużyna już to słyszała.';
      const blad = sprawdzOkrzyk(this.stan.druzyny[this.strona], this.stan.sekunda);
      if (blad) return { brak: 'Głos już zdarty: nie masz więcej okrzyków w tym meczu.', trwa: 'Poprzedni okrzyk jeszcze działa.', zaWczesnie: 'Drużyna musi odetchnąć. Spróbuj za kilka minut.' }[blad];
    }
    if (d.lawka) {
      if (this.decyzje.some((x) => this.czeka(x) && x.lawka)) return 'Jedna rozmowa naraz.';
      const blad = sprawdzRozmowe(this.stan);
      if (blad) return { brak: 'Sędzia nie chce już z Tobą rozmawiać.', trybuny: 'Z trybun nikt Cię nie usłyszy.', zaWczesnie: 'Dopiero co rozmawialiście. Odczekaj kilka minut.' }[blad];
    }
    this.decyzje.push({ faza: this.fazaDecyzji, ...d });
    this.wersja++;
    return null;
  }
}

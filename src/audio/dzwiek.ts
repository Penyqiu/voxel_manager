/** Wszystkie dźwięki powstają w kodzie (WebAudio), więc gra nie zawiera cudzych nagrań. */
class Dzwiek {
  private ctx: AudioContext | null = null;
  private glowny: GainNode | null = null;
  private szum: AudioBuffer | null = null;
  private tlum: { gain: GainNode; filtr: BiquadFilterNode; zrodlo: AudioBufferSourceNode } | null = null;
  private glosnosc = 0.6;
  private muzyka = true;
  private chceMotyw = false;
  private melodia: ReturnType<typeof setTimeout> | null = null;

  /** Wywoływane przy geście gracza: wcześniej przeglądarka blokuje dźwięk. */
  obudz(): void {
    if (!this.ctx) {
      if (typeof AudioContext === 'undefined') return;
      this.ctx = new AudioContext();
      this.glowny = this.ctx.createGain();
      this.glowny.gain.value = this.glosnosc;
      this.glowny.connect(this.ctx.destination);
      this.szum = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
      const d = this.szum.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    if (this.chceMotyw && !this.melodia) this.graj(0);
  }
  ustaw(glosnosc: number, muzyka: boolean): void {
    this.glosnosc = glosnosc;
    this.muzyka = muzyka;
    if (this.glowny) this.glowny.gain.value = glosnosc;
  }

  private ton(f: number, od: number, czas: number, sila: number, typ: OscillatorType = 'sine', doF = f): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + od;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = typ;
    o.frequency.setValueAtTime(f, t);
    if (doF !== f) o.frequency.exponentialRampToValueAtTime(doF, t + czas);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(sila, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + czas);
    o.connect(g).connect(this.glowny!);
    o.start(t);
    o.stop(t + czas + 0.05);
  }
  private szmer(od: number, czas: number, sila: number, f: number, q = 1): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + od;
    const z = this.ctx.createBufferSource();
    z.buffer = this.szum;
    const b = this.ctx.createBiquadFilter();
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(sila, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + czas);
    z.connect(b).connect(g).connect(this.glowny!);
    z.start(t, Math.random());
    z.stop(t + czas);
  }

  klik(): void { this.ton(620, 0, 0.05, 0.05, 'triangle', 430); }
  kopniecie(mocne = false): void { this.ton(mocne ? 170 : 130, 0, 0.11, mocne ? 0.5 : 0.22, 'sine', 50); this.szmer(0, 0.04, mocne ? 0.2 : 0.08, 1800); }
  slupek(): void { this.ton(740, 0, 0.5, 0.16, 'triangle', 700); this.ton(1130, 0, 0.3, 0.08, 'sine', 1090); }
  siatka(): void { this.szmer(0, 0.4, 0.3, 3200, 0.7); }
  gwizdek(razy = 1): void {
    for (let i = 0; i < razy; i++) for (const f of [2280, 2350]) this.ton(f, i * 0.32, i === razy - 1 && razy > 1 ? 0.7 : 0.26, 0.07, 'square');
  }
  fanfara(): void { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => this.ton(f, i * 0.17, i === 6 ? 1 : 0.26, 0.16, 'sawtooth')); }

  /** Szum trybun. `ilu` ustala głośność, `emocje` 0-1 chwilowy zryw. */
  tlumStart(ilu: number): void {
    this.tlumStop();
    if (!this.ctx) return;
    const zrodlo = this.ctx.createBufferSource();
    zrodlo.buffer = this.szum;
    zrodlo.loop = true;
    const filtr = this.ctx.createBiquadFilter();
    filtr.type = 'bandpass';
    filtr.frequency.value = 480;
    filtr.Q.value = 0.6;
    const gain = this.ctx.createGain();
    // Sto osób słychać jak pojedyncze głosy, osiem tysięcy jak ścianę.
    const baza = Math.min(0.16, 0.012 + Math.log10(Math.max(10, ilu)) * 0.03 - 0.03);
    gain.gain.value = baza;
    zrodlo.connect(filtr).connect(gain).connect(this.glowny!);
    zrodlo.start();
    this.tlum = { gain, filtr, zrodlo };
    this.baza = baza;
  }
  private baza = 0;
  tlumEmocje(sila: number, czas = 2.5): void {
    if (!this.ctx || !this.tlum) return;
    const t = this.ctx.currentTime;
    const g = this.tlum.gain.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(this.baza * (1 + 2.5 * sila), t, 0.12);
    g.setTargetAtTime(this.baza, t + czas, 0.9);
    this.tlum.filtr.frequency.setTargetAtTime(480 + 500 * sila, t, 0.1);
    this.tlum.filtr.frequency.setTargetAtTime(480, t + czas, 0.8);
  }
  tlumStop(): void {
    this.tlum?.zrodlo.stop();
    this.tlum = null;
  }

  motyw(gra: boolean): void {
    this.chceMotyw = gra;
    if (!gra && this.melodia) { clearTimeout(this.melodia); this.melodia = null; } else if (gra && this.ctx && !this.melodia) this.graj(0);
  }
  /** Krótki motyw na remizową trąbkę i bas. */
  private graj(i: number): void {
    const N = [392, 0, 440, 494, 0, 587, 494, 0, 440, 392, 0, 330, 392, 0, 0, 0, 392, 0, 440, 494, 0, 587, 659, 0, 587, 494, 0, 440, 392, 0, 0, 0];
    const BAS = [98, 147, 131, 147];
    const f = N[i % N.length]!;
    if (this.muzyka) {
      if (f) this.ton(f, 0, 0.3, 0.045, 'square');
      if (i % 4 === 0) this.ton(BAS[(i / 4) % 4]!, 0, 0.4, 0.09, 'triangle');
      if (i % 4 === 2) this.szmer(0, 0.05, 0.03, 5000);
    }
    this.melodia = setTimeout(() => this.graj(i + 1), 190);
  }
}

export const dzwiek = new Dzwiek();

import { BOISKO, OS } from '../../config/transmisja.ts';
import { MECZ } from '../../config/mecz.ts';
import type { Akcja, RuchAkcji, StanMeczu, Uklad } from '../model/typy.ts';
import { droga, poZiemi, probki, wysokoscLotu } from './pilka.ts';
import { kierunek, LUDZI, numer, obsada, type AkcjaOsi, type Klatka, type OsFazy, type StanOsi } from './os.ts';

const DT = 1 / OS.klatekNaSekunde;
const POL = BOISKO.dlugosc / 2;

export const stronaAtaku = (st: StanMeczu, at: 0 | 1): 1 | -1 => kierunek(at, st.poPrzerwie || st.sekunda >= MECZ.sekund / 2);

/** Skąd i na co patrzy kamera, gdy gracz decyduje: zza pleców zawodnika z piłką albo zza naszej bramki. */
export function kadrAkcji(strona: Akcja['strona'], uk: Uklad, ka: 1 | -1): NonNullable<OsFazy['kadr']> {
  const { u, v } = uk.kto;
  let [cu, cv] = [Math.min(u, POL - 14) - 2, v * 0.7];
  if (strona === 'atak') {
    // Kadr dzieli kąt między bramkę a kolegów z przodu, żeby było widać i jedno, i drugich.
    const doBramki = Math.atan2(-v, POL - u);
    const zaPlecami = [u - Math.cos(doBramki) * 13, v - Math.sin(doBramki) * 13] as const;
    const katy = [[POL, 0] as const, ...uk.koledzy.filter((k) => k.u > u - 7).map((k) => [k.u, k.v] as const)].map(([a, b]) => Math.atan2(b - zaPlecami[1], a - zaPlecami[0]));
    const kat = doBramki + Math.max(-0.35, Math.min(0.35, (Math.min(...katy) + Math.max(...katy)) / 2 - doBramki));
    const d = Math.max(9, Math.hypot(POL - 2 - u, v));
    [cu, cv] = [u + Math.cos(kat) * d, v + Math.sin(kat) * d];
  }
  return { strona, x: u * ka, z: v * ka, px: cu * ka, pz: cv * ka, ka, do: 99 };
}

const nrWMeczu = (st: StanMeczu, id: number): number => {
  for (const d of [0, 1] as const) { const i = st.druzyny[d].zawodnicy.findIndex((z) => z.id === id); if (i >= 0) return numer(d, i); }
  return -1;
};
/** Numery i miejsca wszystkich, których widać w układzie. */
const wUkladzie = (st: StanMeczu, uk: Uklad, ka: number): [nr: number, x: number, z: number][] =>
  [uk.kto, ...uk.koledzy, ...uk.obroncy, ...(uk.bramkarz ? [uk.bramkarz] : [])].map((o) => [nrWMeczu(st, o.id), o.u * ka, o.v * ka]);

function klatka(os: StanOsi): Klatka {
  const ludzie = new Float32Array(LUDZI * 2);
  for (let i = 0; i < LUDZI; i++) { ludzie[i * 2] = os.x[i]!; ludzie[i * 2 + 1] = os.z[i]!; }
  return { ludzie, pilka: [...os.pilka] };
}

/** Drużyny wbiegają w ustawienie kluczowej akcji i na końcu czas staje. */
export function ustawkaAkcji(os: StanOsi, st: StanMeczu, at: 0 | 1, a: Akcja): OsFazy {
  const ka = stronaAtaku(st, at);
  const meta = new Map(wUkladzie(st, a.uklad, ka).map(([nr, x, z]) => [nr, [x, z] as const]));
  let i = 0;
  const cele = obsada(st, { boisko: a.boisko ?? [st.druzyny[0].boisko, st.druzyny[1].boisko] }).map((o) => {
    const m = meta.get(o.nr);
    // Reszta została z tyłu, żeby na boisku liczyli się tylko ci, od których coś zależy.
    const [x, z] = m ?? (o.p === 'BR' ? [-(POL - 10) * ka, 0] : [(18 - (i % 4) * 5 - (i % 3)) * ka, (((i++ * 7) % 11) - 5) * 5.6]);
    return { nr: o.nr, x, z, bieg: m && o.p === 'BR' ? 0.8 : 5.5 };
  });
  const [bu, bv] = a.uklad.bieg;
  const n = 6;
  const klatki: Klatka[] = [];
  os.x.fill(NaN); os.z.fill(NaN); os.naBoisku.fill(0);
  for (let k = 0; k <= n; k++) {
    const wstecz = 1 - k / n;
    for (const c of cele) {
      os.x[c.nr] = c.x - bu * ka * c.bieg * wstecz;
      os.z[c.nr] = c.z - bv * ka * c.bieg * wstecz;
      os.vx[c.nr] = 0; os.vz[c.nr] = 0; os.naBoisku[c.nr] = 1;
    }
    const kto = nrWMeczu(st, a.uklad.kto.id);
    os.pilka = [os.x[kto]! + bu * ka * 0.6, 0.2, os.z[kto]! + bv * ka * 0.6];
    klatki.push(klatka(os));
  }
  os.posiadacz = nrWMeczu(st, a.uklad.kto.id);
  os.start = false;
  os.drugaPolowa = st.poPrzerwie || st.sekunda >= MECZ.sekund / 2;
  return { klatki, akcje: [], znaczniki: [], ciecie: true, dlugosc: n * DT, czeka: true, kadr: kadrAkcji(a.strona, a.uklad, ka) };
}

/** Udane podanie, dośrodkowanie albo drybling w środku akcji. Na końcu czas znowu staje. */
export function klatkiRuchu(os: StanOsi, st: StanMeczu, at: 0 | 1, przed: Uklad, po: Uklad, r: RuchAkcji): OsFazy {
  const ka = stronaAtaku(st, at);
  const [od, doKogo] = [nrWMeczu(st, przed.kto.id), nrWMeczu(st, po.kto.id)];
  const cele = wUkladzie(st, po, ka).map(([nr, x, z]) => ({ nr, x, z, sx: os.x[nr]!, sz: os.z[nr]! }));
  const [bx, by, bz] = os.pilka;
  const [cx, cz] = [po.kto.u * ka, po.kto.v * ka];
  const d = Math.hypot(cx - bx, cz - bz);
  const wrzutka = r.typ === 'dosrodkowanie';
  const bieg = r.typ === 'drybling';
  // Przy krótkim podaniu liczy się też to, ile mają do przebiegnięcia pozostali.
  const najdalej = Math.max(...cele.map((c) => Math.hypot(c.x - c.sx, c.z - c.sz) || 0));
  const n = Math.max(3, Math.ceil(d / (bieg ? 7 : wrzutka ? 19 : OS.podanie) / DT) + 1, Math.ceil(najdalej / 8.5 / DT));
  const klatki: Klatka[] = [klatka(os)];
  const [gx, gz] = [POL * ka - cx, -cz];
  const g = Math.hypot(gx, gz) || 1;
  // Na końcu piłka leży przed nowym posiadaczem, od strony bramki.
  const [ex, ey, ez] = wrzutka ? [cx + (gx / g) * 0.3, OS.wysokosc.glowa, cz + (gz / g) * 0.3] : [cx + (gx / g) * 0.6, 0.2, cz + (gz / g) * 0.6];
  for (let k = 1; k <= n; k++) {
    const u = k / n;
    for (const c of cele) if (c.nr >= 0) { os.x[c.nr] = c.sx + (c.x - c.sx) * u; os.z[c.nr] = c.sz + (c.z - c.sz) * u; }
    // Pierwsza klatka to zamach: piłka rusza dopiero po niej.
    const w = bieg ? u : Math.max(0, (k - 1) / (n - 1));
    if (bieg) { os.pilka = [bx + (ex - bx) * w, by + (ey - by) * w, bz + (ez - bz) * w]; klatki.push(klatka(os)); continue; }
    const T = (n - 1) * DT;
    const { tor, koniec } = probki((q) => {
      const t = Math.max(0, (k - 2 + q) * DT);
      const s = droga(t / T);
      return [bx + (ex - bx) * s, wrzutka ? wysokoscLotu(by, ey, T, t) : poZiemi(t / T), bz + (ez - bz) * s];
    });
    os.pilka = koniec;
    klatki.push({ ...klatka(os), tor });
  }
  os.posiadacz = doKogo;
  const akcje: AkcjaOsi[] = bieg ? [{ t: (n * DT) / 3, typ: 'zwod', kto: od, strona: r.kat > 0 ? 1 : -1 }]
    : [{ t: DT, typ: 'podanie', kto: od, ku: [cx, cz] }, ...(wrzutka ? [] : [{ t: n * DT, typ: 'przyjecie' as const, kto: doKogo, ku: [bx, bz] as [number, number] }])];
  return { klatki, akcje, znaczniki: [], ciecie: false, dlugosc: n * DT, czeka: true, kadr: kadrAkcji('atak', po, ka) };
}


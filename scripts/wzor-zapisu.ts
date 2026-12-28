/** Tworzy wzorcowy zapis bieżącej wersji do testów migracji: node scripts/wzor-zapisu.ts */
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { WERSJA_ZAPISU } from '../src/sim/gra.ts';
import { kariera, rozsadny } from './automat.ts';

let tygodni = 0;
const s = kariera({ seed: 'wzor', gracz: rozsadny, sezony: 2, poTygodniu: () => { tygodni++; } });
const plik = new URL(`../tests/dane/zapis-v${WERSJA_ZAPISU}.json.gz`, import.meta.url);
writeFileSync(plik, gzipSync(JSON.stringify(s)));
console.log(`Zapisano wersję ${WERSJA_ZAPISU} po ${tygodni} tygodniach.`);

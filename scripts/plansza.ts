/** Skleja zrzuty w jedną planszę do obejrzenia: `node scripts/plansza.ts wynik.png kolumny plik...`. */
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const [, , wynik, kol, ...pliki] = process.argv;
const b = await chromium.launch({ channel: 'msedge' });
const p = await b.newPage({ viewport: { width: 1800, height: 600 } });
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${kol},1fr);gap:4px">${pliki.map((f) => `<img style="width:100%" src="data:image/png;base64,${readFileSync(f).toString('base64')}">`).join('')}`);
await p.screenshot({ path: wynik!, fullPage: true });
await b.close();

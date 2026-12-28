import { defineConfig } from '@playwright/test';

/** Testy w przeglądarce idą na zbudowanej grze, tak jak zobaczy ją gracz. Używają zainstalowanego Edge albo Chrome. */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  fullyParallel: true,
  workers: 4,
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    baseURL: 'http://localhost:4199',
    channel: process.env.PRZEGLADARKA ?? 'msedge',
    viewport: { width: 1280, height: 800 },
    launchOptions: { args: ['--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] },
  },
  webServer: { command: 'npx vite build && npx vite preview --port 4199 --strictPort', url: 'http://localhost:4199', reuseExistingServer: false, timeout: 60_000 },
});

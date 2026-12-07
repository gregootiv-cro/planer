// Iscrta PNG ikone iz public/icon.svg. Pokreće se ručno kad se ikona promijeni:
//   node scripts/ikone.mjs
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const svg = await readFile(new URL('../public/icon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch();
for (const [ime, velicina] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  const page = await browser.newPage({ viewport: { width: velicina, height: velicina } });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
  await page.screenshot({ path: new URL(`../public/${ime}`, import.meta.url).pathname });
  await page.close();
}
await browser.close();

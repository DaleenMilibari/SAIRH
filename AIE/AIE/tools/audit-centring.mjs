// Centring audit for the SAIRH site (run it before showing any page; the round is not done until the list is empty).
//   npm i playwright   (once, anywhere)   then:   node tools/audit-centring.mjs [baseUrl]
// Visits every page in English and Arabic, Dark and Light, at six widths, and prints each control whose content
// is more than 1.5 px off the centre of its box (see audit-centring.page.js for the rules).
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const base = (process.argv[2] || 'http://localhost:52541').replace(/\/$/, '');
const probe = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'audit-centring.page.js'), 'utf8');
const pages = ['', 'Ceremony', 'Speakers', 'Sponsors', 'ContactUs', 'Schedules', 'Publication'];
const sizes = [[320, 700], [390, 844], [768, 1024], [1272, 554], [1440, 900], [1920, 1080]];

const browser = await chromium.launch();
let bad = 0;
for (const lang of ['', 'Ar_Sa/']) for (const theme of ['dark', 'light']) for (const [w, h] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  for (const p of pages) {
    await page.goto(`${base}/${lang}${p}`, { waitUntil: 'networkidle' }).catch(() => {});
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    await page.waitForTimeout(400);
    await page.evaluate(probe);
    const list = await page.evaluate(() => window.__centringAudit());
    for (const x of list) { bad++; console.log(`${lang || 'En/'}${p || 'Home'} ${theme} ${w}px  ${x.sel} "${x.text}" dx=${x.dx} dy=${x.dy} box=${x.box}`); }
  }
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} controls off-centre` : 'Clean: every control is centred.');
process.exit(bad ? 1 : 0);

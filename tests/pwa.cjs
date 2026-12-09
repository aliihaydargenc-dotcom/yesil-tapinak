const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const legacySave = require('./fixtures/v8-save.json');
const base = process.env.BASE_URL || 'http://127.0.0.1:3000/';

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  try {
    const context = await browser.newContext({
      ...devices['Pixel 7'], viewport: { width: 844, height: 390 }, deviceScaleFactor: 1
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(save => {
      if (localStorage.getItem('pwa-fixture-seeded')) return;
      for (const [key, value] of Object.entries(save)) localStorage.setItem(key, JSON.stringify(value));
      localStorage.setItem('pwa-fixture-seeded', '1');
    }, legacySave);
    await page.goto(base);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), { timeout: 45000 });
    const session = await context.newCDPSession(page);
    const { installabilityErrors: eligibility } = await session.send('Page.getInstallabilityErrors');
    assert.deepEqual(eligibility, []);
    const installed = await page.evaluate(async () => {
      const names = await caches.keys();
      const cache = await caches.open(names.find(name => name.startsWith('yesil-tapinak-pwa-')));
      return (await cache.keys()).map(request => new URL(request.url).pathname);
    });
    assert(installed.includes('/index.html'));
    for (let i = 1; i <= 6; i++) assert(installed.includes('/assets/v10/map-detail-' + i + '.webp'));
    await context.setOffline(true);
    await page.reload({ waitUntil: 'load' });
    await page.locator('#game-canvas[data-animation="dl5-isometric-rig-v19"]').waitFor();
    await page.locator('#btn-resume-run').tap();
    await page.locator('#start-modal').waitFor({ state: 'hidden' });
    assert.equal(Number(await page.locator('#gold-val').textContent()), legacySave.ytg_v7_run.gold);
    await page.locator('#btn-wave').tap();
    await page.waitForFunction(() => document.querySelector('#wave-val').textContent.startsWith('1/'));
    assert.deepEqual(errors, []);
    console.log('PASS Chrome installability, six cached maps and V19 offline battle with an existing save.');
    await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

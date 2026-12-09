const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright');
const { PNG } = require('pngjs');
const { execFileSync } = require('node:child_process');
const legacySave = require('./fixtures/v8-save.json');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000/';
const ARTIFACTS = path.resolve(process.env.ARTIFACTS || 'test-results');
const BASELINES = path.join(__dirname, 'visual', 'v12');
const UPDATE_VISUALS = process.env.UPDATE_VISUALS === '1';
const software = process.env.SOFTWARE_GPU === '1';
const chromiumPath = process.env.CHROMIUM_PATH;
const benchmark = process.env.BENCHMARK === '1';
const record = process.env.RECORD === '1';
const fallback = process.env.CANVAS_FALLBACK === '1';
const profiles = {
  desktop: { viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1 },
  mobile: { ...devices['Pixel 7'], viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 },
};
fs.mkdirSync(ARTIFACTS, { recursive: true });

async function open(browser, profile, save) {
  const context = await browser.newContext(profiles[profile]);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400 && response.url().startsWith(BASE)) {
      errors.push(`${response.status()} ${response.url()}`);
    }
  });
  await page.addInitScript(seed => {
    let random = 61723;
    Math.random = () => ((random = (Math.imul(random, 1664525) + 1013904223) >>> 0) / 0x100000000);
    if (seed && !localStorage.getItem('ytg-test-fixture-loaded')) {
      for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, JSON.stringify(value));
      localStorage.setItem('ytg-test-fixture-loaded', '1');
    }
  }, save);
  await page.goto(BASE, { waitUntil: 'load' });
  await page.locator('#map-grid .map-card').nth(5).waitFor({state:'attached'});
  await page.locator('#game-canvas[data-region="1"]').waitFor({ timeout: 15000 });
  const canvas = page.locator('#game-canvas');
  assert.equal(await canvas.getAttribute('data-phaser'), '4.2.1');
  assert.equal(await canvas.getAttribute('data-renderer'), fallback ? 'canvas' : 'webgl');
  assert.equal(await canvas.getAttribute('data-animation'), 'sprite-frames');
  return { context, page, canvas, errors };
}

async function startRegion(page, region) {
  if (await page.locator('#home-campaign').isVisible()) await page.locator('#home-campaign').click();
  await page.locator('#map-grid .map-card').nth(region - 1).click();
  await page.locator('#btn-start-game').click();
  await page.locator('#game-canvas[data-region="' + region + '"]').waitFor();
  await page.locator('#start-modal').waitFor({ state: 'hidden' });
}

async function placeArcher(page, canvas, profile, x = .578, y = .58) {
  const gold = Number(await page.locator('#gold-val').textContent());
  if (profile === 'mobile') await page.locator('.u-card[data-unit="archer"]').tap();
  else await page.keyboard.press('2');
  const box = await canvas.boundingBox();
  const size=page.viewportSize(); const horizontal=!!size&&size.width>size.height;
   const args = [box.x + box.width * (horizontal?y:x), box.y + box.height * (horizontal?1-x:y)];
  if (profile === 'mobile') await page.touchscreen.tap(...args);
  else await page.mouse.click(...args);
  await page.waitForFunction(value => Number(document.querySelector('#gold-val').textContent) === value - 75, gold);
  await page.locator('#btn-close-panel').click();
}

async function startWave(page, wave = 1) {
  await page.locator('#btn-wave').click();
  await page.waitForFunction(number => document.querySelector('#wave-val').textContent.startsWith(number + '/'), wave);
}

function compare(name, actual) {
  const expected = path.join(BASELINES, name + '.png');
  fs.writeFileSync(path.join(ARTIFACTS, name + '.png'), actual);
  if (UPDATE_VISUALS) {
    fs.mkdirSync(BASELINES, { recursive: true });
    fs.writeFileSync(expected, actual);
    return;
  }
  if (!fs.existsSync(expected)) {
    console.warn(`UNVERIFIED visual ${name}: new V12 baseline requires approval; screenshot saved`);
    return;
  }
  const image = PNG.sync.read(actual);
  const baseline = PNG.sync.read(fs.readFileSync(expected));
  assert.equal(image.width, baseline.width);
  assert.equal(image.height, baseline.height);
  const difference = new PNG({ width: image.width, height: image.height });
  let changed = 0;
  for (let i = 0; i < image.data.length; i += 4) {
    const distance = Math.max(
      Math.abs(image.data[i] - baseline.data[i]),
      Math.abs(image.data[i + 1] - baseline.data[i + 1]),
      Math.abs(image.data[i + 2] - baseline.data[i + 2])
    );
    const changedPixel = distance > 42;
    if (changedPixel) changed++;
    difference.data[i] = changedPixel ? 255 : baseline.data[i] >> 2;
    difference.data[i + 1] = changedPixel ? 50 : baseline.data[i + 1] >> 2;
    difference.data[i + 2] = changedPixel ? 110 : baseline.data[i + 2] >> 2;
    difference.data[i + 3] = 255;
  }
  const fraction = changed / (image.width * image.height);
  if (fraction > .035) {
    fs.writeFileSync(path.join(ARTIFACTS, name + '-diff.png'), PNG.sync.write(difference));
  }
  assert(fraction <= .035, `${name}: ${(fraction * 100).toFixed(2)}% above per-pixel threshold`);
  console.log(`PASS visual ${name} (${(fraction * 100).toFixed(2)}% changed)`);
}

async function checkRegions(browser) {
  for (let region = 1; region <= 6; region++) {
    const { context, page, canvas, errors } = await open(browser, 'desktop');
    try {
      await startRegion(page, region);
      const positions = [[.578, .58], [.285, .198], [.275, .248], [.642, .162], [.485, .205], [.675, .27]];
      await placeArcher(page, canvas, 'desktop', ...positions[region - 1]);
      await startWave(page);
      await page.waitForTimeout(950);
      const checkpoint = await page.evaluate(() => JSON.parse(localStorage.getItem('ytg_v7_run')));
      assert.equal(checkpoint.regionId, region);
      assert.equal(checkpoint.units[0].type, 'archer');
      await page.screenshot({ path: path.join(ARTIFACTS, `region-${region}.png`) });
      assert.deepEqual(errors, []);
      console.log(`PASS region ${region}: map texture, archer, wave 1 and checkpoint`);
    } finally { await context.close(); }
  }
}

async function checkProfile(browser, profile) {
  const { context, page, canvas, errors } = await open(browser, profile, legacySave);
  try {
    await page.locator('#btn-resume-run').click();
    await page.locator('#start-modal').waitFor({ state: 'hidden' });
    assert.equal(Number(await page.locator('#gold-val').textContent()), legacySave.ytg_v7_run.gold);
    const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem('ytg_v7_run')));
    assert.equal(persisted.units[0].type, 'archer');
    assert.equal(persisted.units[0].padId, legacySave.ytg_v7_run.units[0].padId);
    const field = await canvas.boundingBox();
    const shell = await page.locator('#game-shell').boundingBox();
    const deck = await page.locator('#bottom-deck').boundingBox();
    assert(field.width > field.height, 'Landscape field must be wider than tall');
    assert(shell.width >= page.viewportSize().width - 2, 'Game uses full viewport width');
    assert(deck.x >= field.x + field.width - 2, 'Deck must not cover battlefield');
    assert(await page.locator('#side-panel').isHidden(), 'Legacy side panel is hidden');
    if (!fallback) compare(`battle-${profile}`, await page.screenshot());
    if (profile === 'mobile') {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('#orientation-gate').waitFor({ state: 'visible' });
      assert(await page.locator('#workspace-layout').evaluate(el => el.inert));
      await page.setViewportSize({ width: 844, height: 390 });
      await page.locator('#orientation-gate').waitFor({ state: 'hidden' });
      assert(!(await page.locator('#workspace-layout').evaluate(el => el.inert)));
      await page.locator('#pause-overlay').click();
    }

    await startWave(page);
    await page.locator('#btn-pause').click();
    await page.locator('#pause-overlay').waitFor({ state: 'visible' });
    await page.locator('#pause-overlay').click();
    await page.locator('#pause-overlay').waitFor({ state: 'hidden' });
    await page.reload();
    await page.locator('#btn-resume-run').click();
    await page.locator('#start-modal').waitFor({ state: 'hidden' });
    assert.equal(Number(await page.locator('#gold-val').textContent()), legacySave.ytg_v7_run.gold);
    const sizes = await canvas.evaluate(element => ({ width: element.width, height: element.height }));
    assert(sizes.width > 0 && sizes.height > 0);
    assert.deepEqual(errors, []);
    console.log(`PASS ${profile}: authentic V8 save, pause, reload and checkpoint`);
  } finally { await context.close(); }
}

async function measure(browser, profile) {
  const { context, page, canvas, errors } = await open(browser, profile);
  try {
    const cdp = await context.newCDPSession(page);
    const before = await cdp.send('Runtime.getHeapUsage');
    const renderer = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl');
      const info = gl?.getExtension('WEBGL_debug_renderer_info');
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unreported';
    });
    await startRegion(page, 1);
    await placeArcher(page, canvas, profile);
    await startWave(page);
    const intervals = await page.evaluate(() => new Promise(resolve => {
      let start;
      let last;
      const samples = [];
      function tick(now) {
        start ??= now;
        if (last !== undefined) samples.push(now - last);
        last = now;
        if (now - start < 12000) requestAnimationFrame(tick);
        else resolve(samples);
      }
      requestAnimationFrame(tick);
    }));
    const after = await cdp.send('Runtime.getHeapUsage');
    const sorted = intervals.toSorted((a, b) => a - b);
    const total = intervals.reduce((sum, value) => sum + value, 0);
    const remainingHp = Number(await page.locator('#hp-val').textContent());
    const summary = {
      profile, renderer, viewport: profiles[profile].viewport, sampleCount: intervals.length,
      seconds: +(total / 1000).toFixed(2), averageFps: +(intervals.length * 1000 / total).toFixed(1),
      p50FrameMs: +sorted[Math.ceil(sorted.length * .5) - 1].toFixed(2),
      p99FrameMs: +sorted[Math.ceil(sorted.length * .99) - 1].toFixed(2),
      longFrameFraction: intervals.filter(v => v > 33.3).length / intervals.length,
      devicePixelRatio: 1,
      enemyCountScenario: 'first wave; one archer; 12-second sample',
      p95FrameMs: +sorted[Math.ceil(sorted.length * .95) - 1].toFixed(2),
      jsHeapMiB: +(after.usedSize / 1048576).toFixed(2),
      jsHeapBeforeMiB: +(before.usedSize / 1048576).toFixed(2),
      backingStorageMiB: +(after.backingStorageSize / 1048576).toFixed(2),
      quality: Number(await canvas.getAttribute('data-quality')),
      chromium: browser.version(), remainingHp,
    };
    assert(intervals.length > 15);
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(ARTIFACTS, `performance-${profile}.json`),
      JSON.stringify({ ...summary, frameIntervalsMs: intervals }, null, 2) + '\n');
    console.log('MEASURED', JSON.stringify(summary));
  } finally { await context.close(); }
}

async function capture(browser, profile) {
  const { context, page, canvas, errors } = await open(browser, profile);
  const directory = fs.mkdtempSync(path.join(ARTIFACTS, 'frames-'));
  try {
    const cdp = await context.newCDPSession(page);
    const frames = [];
    cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
      const file = `frame-${String(frames.length).padStart(5, '0')}.jpg`;
      fs.writeFileSync(path.join(directory, file), Buffer.from(data, 'base64'));
      frames.push({ file, time: metadata.timestamp });
    });
    await page.evaluate(() => {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio || !MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) return;
      const createCompressor = Audio.prototype.createDynamicsCompressor;
      Audio.prototype.createDynamicsCompressor = function () {
        const compressor = createCompressor.call(this);
        const destination = this.createMediaStreamDestination();
        compressor.connect(destination);
        const recorder = new MediaRecorder(destination.stream, { mimeType: 'audio/webm;codecs=opus' });
        const chunks = [];
        recorder.ondataavailable = event => chunks.push(event.data);
        const startTime = (performance.timeOrigin + performance.now()) / 1000;
        recorder.start();
        window.finishCaptureAudio = () => new Promise(resolve => {
          recorder.onstop = () => {
            const reader = new FileReader();
            reader.onload = () => resolve({ data: reader.result.split(',')[1], startTime });
            reader.readAsDataURL(new Blob(chunks, { type: recorder.mimeType }));
          };
          recorder.stop();
        });
        return compressor;
      };
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 84, maxWidth: 1280, maxHeight: 900 });
    await startRegion(page, 1);
    await placeArcher(page, canvas, profile);
    await startWave(page);
    await page.waitForTimeout(12000);
    await cdp.send('Page.stopScreencast');
    assert(frames.length > 15, 'Screencast has battle frames');
    assert.deepEqual(errors, []);
    const manifest = frames.map((item, index) => {
      const next = frames[index + 1];
      return `file '${item.file}'\nduration ${next ? Math.max(.01, next.time - item.time) : .05}`;
    }).join('\n');
    const list = path.join(directory, 'video.ffconcat');
    fs.writeFileSync(list, `ffconcat version 1.0\n${manifest}\nfile '${frames.at(-1).file}'\n`);
    const audio = await page.evaluate(() => window.finishCaptureAudio?.());
    assert(audio?.data.length > 1000, 'Capture contains game audio');
    const sound = path.join(directory, 'audio.webm');
    fs.writeFileSync(sound, Buffer.from(audio.data, 'base64'));
    const offset = Math.max(0, audio.startTime - frames[0].time).toFixed(3);
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', list,
      '-itsoffset', offset, '-i', sound, '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2',
      '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac',
      '-movflags', '+faststart', path.join(ARTIFACTS, `gameplay-${profile}.mp4`)]);
    console.log(`RECORDED ${profile}: ${frames.length} captured frames and game audio`);
  } finally {
    await context.close();
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

(async () => {
  const args = fallback ? ['--disable-webgl'] : software ?
    ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];
  const browser = await chromium.launch({ executablePath: chromiumPath, args });
  try {
    if (!benchmark && !record) {
      for (const profile of Object.keys(profiles)) await checkProfile(browser, profile);
      if (!fallback) await checkRegions(browser);
    }
    if (benchmark) for (const profile of Object.keys(profiles)) await measure(browser, profile);
    if (record) for (const profile of Object.keys(profiles)) await capture(browser, profile);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

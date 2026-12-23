// Loads the exported build with throttled network and CPU and reports Core Web Vitals.
// Run `npm run export:web` first.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';

import { chromium } from '@playwright/test';

const LIMITS = { lcp: 2500, cls: 0.1, inp: 200 };
const PROFILES = [
  { name: 'desktop', width: 1280, height: 800, cpu: 1, mbps: 10, latency: 40 },
  { name: 'phone 4G', width: 390, height: 844, cpu: 4, mbps: 9, latency: 60 },
  { name: 'phone slow 4G', width: 390, height: 844, cpu: 4, mbps: 1.6, latency: 150 },
];
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };

const handler = createRequire(import.meta.url)('../../api/index.js');
const server = http.createServer((req, res) => {
  const file = path.join('dist/client', decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(file) && fs.statSync(file).isFile()) {
    res.setHeader('content-type', TYPES[path.extname(file)] ?? 'application/octet-stream');
    res.setHeader('content-encoding', 'gzip');
    res.end(zlib.gzipSync(fs.readFileSync(file)));
    return;
  }
  handler(req, res).catch(() => {
    res.statusCode = 500;
    res.end();
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
let failed = false;

for (const profile of PROFILES) {
  for (const route of ['/', '/trips', '/trip/new']) {
    const context = await browser.newContext({ viewport: { width: profile.width, height: profile.height }, locale: 'vi-VN' });
    const page = await context.newPage();
    const devtools = await context.newCDPSession(page);
    await devtools.send('Network.enable');
    await devtools.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: profile.latency,
      downloadThroughput: (profile.mbps * 1e6) / 8,
      uploadThroughput: 750e3 / 8,
    });
    await devtools.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
    await page.addInitScript(() => {
      window.__vitals = { lcp: 0, cls: 0, inp: 0 };
      const watch = (type, read, extra) =>
        new PerformanceObserver((list) => list.getEntries().forEach(read)).observe({ type, buffered: true, ...extra });
      watch('largest-contentful-paint', (entry) => (window.__vitals.lcp = entry.startTime));
      watch('layout-shift', (entry) => (window.__vitals.cls += entry.hadRecentInput ? 0 : entry.value));
      watch('event', (entry) => entry.interactionId && (window.__vitals.inp = Math.max(window.__vitals.inp, entry.duration)), { durationThreshold: 16 });
    });
    let script = 0;
    const scripts = new Set();
    devtools.on('Network.responseReceived', (event) => event.type === 'Script' && scripts.add(event.requestId));
    devtools.on('Network.loadingFinished', (event) => scripts.has(event.requestId) && (script += event.encodedDataLength));
    await page.goto(base + route);
    await page.waitForLoadState('networkidle').catch(() => undefined);
    await page.waitForTimeout(2000);
    const loaded = await page.evaluate(() => ({ ...window.__vitals }));
    if (route === '/') {
      await page.getByRole('button', { name: /^Bộ lọc/ }).click();
      await page.waitForTimeout(800);
      loaded.inp = await page.evaluate(() => window.__vitals.inp);
    }
    const over = Object.keys(LIMITS).filter((key) => loaded[key] > LIMITS[key]);
    failed ||= over.length > 0;
    console.log(
      `${profile.name.padEnd(14)} ${route.padEnd(10)} LCP ${Math.round(loaded.lcp)} ms, CLS ${loaded.cls.toFixed(3)}, INP ${loaded.inp} ms, scripts ${Math.round(script / 1024)} KB ${over.length ? `OVER: ${over.join(', ')}` : 'ok'}`,
    );
    await context.close();
  }
}

await browser.close();
server.closeAllConnections();
server.close();
if (failed) process.exitCode = 1;

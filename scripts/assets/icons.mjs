// Draws every app icon from one shape. Run: node scripts/assets/icons.mjs
import { chromium } from '@playwright/test';

const TEAL = '#0F766E';
const pin = (color, hole) => `<path fill="${color}" d="M50 14c-14.4 0-26 11.6-26 26 0 19 26 46 26 46s26-27 26-46c0-14.4-11.6-26-26-26z"/><path fill="${hole}" d="M50 26l5 11 11 3-11 4-5 11-5-11-11-4 11-3z"/>`;
const svg = (body, scale = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%"><g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${body}</g></svg>`;

// Android crops adaptive icons to the middle two thirds, so that artwork is smaller.
const files = [
  ['icon.png', 1024, TEAL, svg(pin('#FFFFFF', TEAL), 0.85)],
  ['android-icon-foreground.png', 1024, 'transparent', svg(pin('#FFFFFF', TEAL), 0.6)],
  ['android-icon-background.png', 1024, TEAL, ''],
  ['android-icon-monochrome.png', 1024, 'transparent', svg(`<path fill="#FFFFFF" fill-rule="evenodd" d="M50 14c-14.4 0-26 11.6-26 26 0 19 26 46 26 46s26-27 26-46c0-14.4-11.6-26-26-26zM50 26l5 11 11 3-11 4-5 11-5-11-11-4 11-3z"/>`, 0.6)],
  ['splash-icon.png', 512, 'transparent', svg(pin(TEAL, '#FFFFFF'))],
  ['favicon.png', 48, 'transparent', svg(pin(TEAL, '#FFFFFF'), 1.2)],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, background, body] of files) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;height:100%;background:${background}}svg{display:block}</style>${body}`);
  await page.screenshot({ path: `assets/images/${name}`, omitBackground: true });
}
await browser.close();

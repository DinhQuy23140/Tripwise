import { expect, test } from '@playwright/test';

// Zooms towards each archipelago in every theme and language, and stores screenshots for visual review.
for (const theme of ['light', 'dark']) {
  for (const locale of ['vi', 'en', 'ja']) {
    test(`map labels in ${theme} ${locale}`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.addInitScript(
        ([savedTheme, savedLocale]) => {
          const raw = JSON.stringify({ theme: savedTheme, locale: savedLocale });
          localStorage.setItem('tripwise-state-v1', raw);
        },
        [theme, locale],
      );
      await page.goto('/profile');
      const labels = { light: /^(Sáng|Light|ライト)$/, dark: /^(Tối|Dark|ダーク)$/ };
      const languages = { vi: /Tiếng Việt|Vietnamese|ベトナム語/, en: /English|英語/, ja: /日本語|Japanese/ };
      await page.getByRole('button', { name: labels[theme as 'light'] }).click();
      await page.getByRole('button', { name: languages[locale as 'vi'] }).click();
      await page.goto('/trip/new');
      const canvas = page.locator('canvas.maplibregl-canvas');
      await expect(canvas).toBeVisible();
      const map = (await canvas.boundingBox())!;

      for (const name of ['Quần đảo Hoàng Sa', 'Quần đảo Trường Sa']) {
        const label = page.getByText(name, { exact: true });
        await expect(label).toBeVisible();
        for (const step of [0, 1, 2]) {
          for (let tick = 0; step > 0 && tick < 5; tick += 1) {
            const box = (await label.boundingBox())!;
            await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
            await page.mouse.wheel(0, -300);
            await page.waitForTimeout(350);
          }
          await page.waitForTimeout(1500);
          await expect(label).toBeVisible();
          await page.screenshot({
            path: info.outputPath(`${name.endsWith('Hoàng Sa') ? 'hoang-sa' : 'truong-sa'}-${step}.png`),
            clip: map,
          });
        }
        await page.reload();
        await expect(canvas).toBeVisible();
      }
    });
  }
}

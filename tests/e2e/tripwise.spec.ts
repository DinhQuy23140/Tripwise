import { readFileSync } from 'node:fs';

import { expect, test, type Page } from '@playwright/test';

const ja = JSON.parse(readFileSync('locales/ja.json', 'utf8')) as Record<string, string>;
const viewports = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 834, height: 1112 },
  { name: 'desktop', width: 1280, height: 800 },
];
const disclaimer = 'Kết quả mô phỏng, giá và giờ mở cửa chỉ mang tính tham khảo.';

// The router keeps earlier screens mounted but hidden.
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true }).filter({ visible: true });
const radio = (page: Page, name: string | RegExp) => page.getByRole('radio', { name, exact: true }).filter({ visible: true });

async function menu(page: Page, name: string) {
  await button(page, 'Thao tác khác').click();
  await button(page, name).click();
}

async function save(page: Page) {
  await button(page, 'Lưu lịch trình').click();
  await expect(page.getByText('Đã lưu lịch trình')).toBeVisible();
}

async function createTrip(page: Page) {
  await page.goto('/');
  await expect(page.getByText('Khám phá điểm đến')).toBeVisible();
  await button(page, 'Thêm vào lịch').first().click();
  await expect(button(page, 'Lưu lịch trình')).toBeVisible();
}

async function addStop(page: Page, name: string, kind: string) {
  await button(page, 'Thêm điểm').click();
  await field(page, 'Tìm địa điểm').fill(name);
  await button(page, kind).click();
  await expect(page.getByTestId('stop-row').filter({ hasText: name })).toBeVisible();
}

for (const viewport of viewports) {
  test(`plan, simulate and share on ${viewport.name}`, async ({ page }, info) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await createTrip(page);

    await addStop(page, 'Khach san A', 'Ngủ đêm');
    await addStop(page, 'Dai Noi', 'Tham quan');
    await addStop(page, 'Bun bo', 'Ăn uống');
    const rows = page.getByTestId('stop-row');
    await expect(rows).toHaveText([/Dai Noi/, /Bun bo/, /Khach san A/]);

    await rows.filter({ hasText: 'Dai Noi' }).getByRole('button').first().click();
    // The sheet moves the focus into itself once it has opened.
    await page.waitForTimeout(400);
    await button(page, 'Chuyển xuống').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(rows).toHaveText([/Bun bo/, /Dai Noi/, /Khach san A/]);

    // Away from the screen edges, where dragging scrolls the page.
    await rows.nth(1).evaluate((node) => node.scrollIntoView({ block: 'center' }));
    const from = (await rows.nth(0).boundingBox())!;
    const to = (await rows.nth(1).boundingBox())!;
    await page.mouse.move(from.x + 40, from.y + 15);
    await page.mouse.down();
    await page.mouse.move(to.x + 40, to.y + 30, { steps: 12 });
    await page.waitForTimeout(300);
    await page.mouse.up();
    await expect(rows).toHaveText([/Dai Noi/, /Bun bo/, /Khach san A/]);

    await button(page, 'Nhóm và chi phí').click();
    await field(page, 'Khoản chi thực tế').fill('120000');
    await expect(field(page, 'Khoản chi thực tế')).toHaveValue('120.000');
    await button(page, 'Lưu khoản chi').click();
    await expect(page.getByText('Chi phí thực tế', { exact: true })).toBeVisible();
    await expect(page.getByText(/^120\.000/).first()).toBeVisible();
    await button(page, 'Quay lại').click();
    await expect(rows.first()).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await page.screenshot({ path: info.outputPath('editor.png') });

    await save(page);
    await button(page, 'Mô phỏng').click();
    await expect(page.getByText(disclaimer).filter({ visible: true })).toHaveCount(1);

    const canvas = page.locator('canvas.maplibregl-canvas').last();
    await expect(canvas).toBeVisible();
    await canvas.evaluate((node) => node.setAttribute('data-original', 'yes'));
    const clock = page.getByText(/^Đồng hồ chuyến đi/);
    const before = await clock.textContent();
    await button(page, 'Phát').click();
    await expect(clock).not.toHaveText(before ?? '');
    await page.waitForTimeout(500);
    await expect(page.locator('canvas[data-original="yes"]')).toHaveCount(1);
    await button(page, 'Tạm dừng').click();
    await page.screenshot({ path: info.outputPath('simulate.png') });

    await page.goBack();
    await menu(page, 'Tạo link chia sẻ');
    await expect(page).toHaveURL(/\/share\/share-/);
    await expect(button(page, 'Sao chép lịch')).toBeVisible();
    const shares = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('tripwise-state-v1') ?? '{}').shares));
    expect(shares).toContain('Dai Noi');
    expect(shares).not.toContain('120000');
    expect(errors).toEqual([]);
  });
}

test('exports calendar, tracks and PDF', async ({ page }, info) => {
  test.setTimeout(90_000);
  await createTrip(page);
  await addStop(page, 'Đại Nội 東京', 'Tham quan');
  for (const [label, extension, marker] of [
    ['Xuất ICS', 'ics', 'BEGIN:VCALENDAR'],
    ['Xuất GPX', 'gpx', '<gpx'],
    ['Xuất KML', 'kml', '<kml'],
    ['Xuất PDF', 'pdf', '%PDF'],
  ]) {
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), menu(page, label)]);
    const target = info.outputPath(`trip.${extension}`);
    await download.saveAs(target);
    expect(readFileSync(target, 'latin1')).toContain(marker);
  }
});

test('dark theme and Japanese survive a reload', async ({ page }, info) => {
  await page.goto('/profile');
  await radio(page, 'Tối').click();
  await radio(page, '日本語').click();
  await page.reload();
  await expect(radio(page, '日本語')).toBeChecked();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tripwise-state-v1') ?? '{}'));
  expect(saved.theme).toBe('dark');
  expect(saved.locale).toBe('ja');
  await page.goto('/');
  await expect(page.getByText(ja['nav.explore'], { exact: true }).last()).toBeVisible();
  await page.screenshot({ path: info.outputPath('dark-ja.png') });
});

test('journal, tickets and trip comparison', async ({ page }) => {
  test.setTimeout(90_000);
  await createTrip(page);
  await addStop(page, 'Dai Noi', 'Tham quan');
  await button(page, 'Nhật ký và vé').click();
  await field(page, 'Ghi chú').fill('Trời đẹp');
  await button(page, 'Thêm ghi chú').click();
  await field(page, 'Tên vé').fill('Tàu SE1');
  await field(page, 'Mã đặt chỗ').fill('ABC123');
  await button(page, 'Thêm vé').click();
  await page.reload();
  await expect(page.getByText('Trời đẹp')).toBeVisible();
  await expect(page.getByText('Tàu SE1')).toBeVisible();
  await expect(page.getByText('ABC123')).toBeVisible();

  await createTrip(page);
  await field(page, 'Tên chuyến đi').fill('Chuyen hai');
  await save(page);
  await page.goto('/compare');
  const choices = page.getByRole('group', { name: 'Chọn hai lịch trình' }).getByRole('checkbox');
  await choices.first().click();
  await choices.last().click();
  await expect(page.getByText('Quãng đường')).toBeVisible();
  await expect(page.getByText('Chuyen hai', { exact: true })).toBeVisible();
});

test('public library stays gated', async ({ page }) => {
  await page.goto('/library');
  await expect(page.getByText('Thư viện công khai chưa mở cho đến khi hoàn tất rà soát pháp lý.')).toBeVisible();
});

test('the start date moves the days and Today follows the calendar', async ({ page }) => {
  const now = new Date();
  const iso = (offset: number) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  };
  const short = (offset: number) => `${Number(iso(offset).slice(8))}/0?${Number(iso(offset).slice(5, 7))}`;
  await createTrip(page);
  await button(page, 'Thêm ngày').click();
  await page.getByLabel('Ngày đi').fill(iso(-1));
  await expect(radio(page, new RegExp(`^Ngày 1 .*${short(-1)}`))).toBeVisible();
  await radio(page, new RegExp(`^Ngày 2 .*${short(0)}`)).click();
  await addStop(page, 'Cho Dong Ba', 'Tham quan');
  await save(page);

  await page.goto('/today');
  await expect(page.getByText('Cho Dong Ba')).toBeVisible();
  await expect(page.getByText(new RegExp(`· .*${short(0)}$`)).first()).toBeVisible();
  await button(page, 'Đã đến').click();
  await expect(page.getByText('Cho Dong Ba', { exact: true })).toBeHidden();
  await page.reload();
  await expect(page.getByText('Bạn đã đi hết các điểm trong ngày')).toBeVisible();
});

test('filters explain suggestions and pass their values to a new trip', async ({ page }) => {
  await page.route('**/api/places?*', (route) => route.fulfill({ json: { features: [{ geometry: { coordinates: [108.2, 16.05] } }] } }));
  await page.goto('/');
  await page.getByRole('button', { name: /^Bộ lọc/ }).click();
  await field(page, 'Số người').fill('3');
  await field(page, 'Ngân sách').fill('9000000');
  await field(page, 'Số ngày').fill('3');
  await field(page, 'Điểm xuất phát').fill('Đà Nẵng');
  await expect(page.getByText(/Cách điểm xuất phát khoảng \d+ km/)).toBeVisible();
  await radio(page, 'Tháng 10').click();
  await expect(page.getByText(/Tháng này dễ mưa/)).toBeVisible();
  await radio(page, 'Tháng 3').click();
  await expect(page.getByText(/Tháng này dễ mưa/)).toBeHidden();
  await button(page, 'Thêm vào lịch').click();
  await expect(field(page, 'Số người')).toHaveValue('3');
  await expect(field(page, 'Ngân sách')).toHaveValue('9.000.000');
  await expect(radio(page, /^Ngày \d+ · /)).toHaveCount(3);
});

test('a draft is checked, saved and opened', async ({ page }) => {
  await page.goto('/draft');
  await field(page, 'Số ngày').fill('20');
  await button(page, 'Tạo và kiểm tra ràng buộc').click();
  await expect(page.getByText('Nhập số ngày từ 1 đến 14.')).toBeVisible();
  await field(page, 'Số ngày').fill('2');
  await button(page, 'Tạo và kiểm tra ràng buộc').click();
  await expect(page.getByText(/Cảnh báo trước khi sửa: \d+/)).toBeVisible();
  await button(page, 'Mở lịch nháp').click();
  await expect(page.getByTestId('stop-row').filter({ hasText: 'Đại Nội' })).toBeVisible();
});

test('deleting a trip asks first', async ({ page }) => {
  await createTrip(page);
  await save(page);
  await page.goto('/trips');
  page.once('dialog', (dialog) => void dialog.dismiss());
  const more = page.getByRole('button', { name: /^Thao tác khác: / });
  await more.click();
  await button(page, 'Xóa lịch').click();
  await expect(more).toBeVisible();
  page.once('dialog', (dialog) => void dialog.accept());
  await more.click();
  await button(page, 'Xóa lịch').click();
  await expect(page.getByText('Chưa có chuyến đi nào')).toBeVisible();
});

test('losing the network shows the offline notice', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByText('Khám phá điểm đến')).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByText(/^Đang ngoại tuyến/)).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText(/^Đang ngoại tuyến/)).toBeHidden();
});

test('a warning offers a fix that can be undone', async ({ page }) => {
  await createTrip(page);
  await addStop(page, 'Dai Noi', 'Tham quan');
  await field(page, 'Ngân sách').fill('1000');
  await page.getByTestId('stop-row').getByRole('button').first().click();
  await field(page, 'Chi phí').fill('400');
  await expect(page.getByText(/^Còn .*₫ trong ngân sách .*₫$/)).toBeVisible();
  await field(page, 'Chi phí').fill('500000');
  await page.keyboard.press('Escape');
  await button(page, '2 cảnh báo').click();
  await expect(page.getByText(/^Chi phí ước tính .*vượt ngân sách/)).toBeVisible();
  await page.getByRole('button', { name: /^Nâng ngân sách lên/ }).click();
  await expect(page.getByText(/^Chi phí ước tính .*vượt ngân sách/)).toBeHidden();
  await button(page, 'Hoàn tác').click();
  await expect(page.getByText(/^Chi phí ước tính .*vượt ngân sách/)).toBeVisible();
});

test('each tab keeps its place and scrolls to the top when pressed again', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto('/');
  await button(page, 'Lịch mẫu').click();
  await expect(page).toHaveURL(/\/samples$/);
  const tab = (name: string) => page.getByRole('tab', { name, exact: true });
  await tab('Tài khoản').click();
  await expect(page).toHaveURL(/\/profile$/);
  await tab('Khám phá').click();
  await expect(page).toHaveURL(/\/samples$/);
  await tab('Khám phá').click();
  await expect(page.getByText('Khám phá điểm đến').filter({ visible: true }).first()).toBeVisible();
  await page.mouse.move(200, 300);
  await page.mouse.wheel(0, 600);
  const search = field(page, 'Lọc theo tên, ngân sách hoặc sở thích');
  await expect(search).not.toBeInViewport();
  await tab('Khám phá').click();
  await expect(search).toBeInViewport();
});

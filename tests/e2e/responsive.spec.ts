import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll } from './helpers';

const PATHS = ['/', '/?topic=ux', '/feedback', '/diagnostics', '/nope'];

for (const width of [320, 375, 768, 1024, 1280]) {
  test(`no horizontal scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PATHS) {
      await page.goto(path);
      await expectNoHorizontalScroll(page);
    }
    await page.goto('/?topic=a11y');
    await page.locator('.tip-card__link').first().click();
    await expect(page).toHaveURL(/\/tips\//);
    await expectNoHorizontalScroll(page);
    // Error states add content: still no sideways scroll.
    await page.goto('/');
    await page.getByRole('button', { name: 'Add tip' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
}

test('320px: header fits, long words wrap, touch targets are at least 24px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/');
  const body = `Supercalifragilisticexpialidociousfunctionnamesareabadidea_${Date.now()} avoid them.`;
  await page.getByLabel('Your tip').fill(body);
  await page.getByLabel('Topic', { exact: true }).selectOption('js');
  await page.getByLabel('Your name').fill('Wordy McLongname');
  await page.getByRole('button', { name: 'Add tip' }).click();
  await expect(page.locator('.tip-card--new')).toBeVisible();
  await expectNoHorizontalScroll(page);
  for (const name of ['Tips', 'Feedback', 'Stats']) {
    await expect(
      page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }),
    ).toBeInViewport();
  }
  const sizes = await page
    .locator('main a, main button, main select, main input, header a, header label')
    .evaluateAll((els) =>
      els
        .filter((el) => (el as HTMLElement).offsetParent !== null && !el.closest('.hp'))
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { w: r.width, h: r.height, text: el.textContent?.trim() || el.id };
        }),
    );
  expect(sizes.length).toBeGreaterThan(10);
  for (const s of sizes) {
    expect(s.h, s.text).toBeGreaterThanOrEqual(24);
    expect(s.w, s.text).toBeGreaterThanOrEqual(24);
  }
});

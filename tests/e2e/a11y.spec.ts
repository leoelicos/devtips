import { expect, test } from '@playwright/test';
import { expectNoAxeViolations } from './helpers';

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`axe (${scheme})`, () => {
    test.use({ colorScheme: scheme });

    test('every page has no WCAG 2.2 AA violations @mobile', async ({ page }) => {
      for (const path of ['/', '/?topic=css&q=gap', '/feedback', '/diagnostics', '/missing-page']) {
        await page.goto(path);
        await expectNoAxeViolations(page);
      }
      await page.goto('/?topic=a11y');
      await page.locator('.tip-card__link').first().click();
      await expect(page).toHaveURL(/\/tips\//);
      await expectNoAxeViolations(page);
    });

    test('error and success states have no violations @mobile', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Add tip' }).click();
      await expect(page.getByRole('alert')).toBeVisible();
      await expectNoAxeViolations(page);
      await page.goto('/feedback');
      await page.getByRole('button', { name: 'Send feedback' }).click();
      await expect(page.getByRole('alert')).toBeVisible();
      await expectNoAxeViolations(page);
      await page.goto('/feedback?sent=1');
      await expectNoAxeViolations(page);
    });
  });
}

test('keyboard: skip link, then share a tip without a mouse', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  const tip = page.getByLabel('Your tip');
  for (let i = 0; i < 10 && !(await tip.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(tip).toBeFocused();
  const body = `Keyboard flow: every control reachable by Tab (${Date.now()})`;
  await page.keyboard.type(body);
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Topic', { exact: true })).toBeFocused();
  await page.getByLabel('Topic', { exact: true }).selectOption('a11y');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Your name')).toBeFocused();
  await page.keyboard.type('Keyboard Kim');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'Tip added' })).toBeFocused();
  await expect(page.locator('.tip-card--new')).toContainText(body);
});

test('theme radios work with arrow keys', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'System' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('WCAG 1.4.12 text spacing at 320px keeps content usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of ['/', '/feedback', '/diagnostics']) {
    await page.goto(path);
    await page.addStyleTag({
      content:
        '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-block-end: 2em !important; }',
    });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Add tip' })).toBeVisible();
});

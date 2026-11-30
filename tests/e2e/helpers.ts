import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** A tip body that is unique per test run so parallel tests never collide. */
export function uniqueTip(label: string) {
  return `${label}: keep functions small and name them well (${Date.now()}-${Math.random().toString(36).slice(2, 8)})`;
}

/** Fill and submit the home page "Share a tip" form. */
export async function shareTip(page: Page, tip: { body: string; topic: string; name: string }) {
  await page.getByLabel('Your tip').fill(tip.body);
  await page.getByLabel('Topic', { exact: true }).selectOption({ label: tip.topic });
  await page.getByLabel('Your name').fill(tip.name);
  await page.getByRole('button', { name: 'Add tip' }).click();
}

export async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
  ).toEqual([]);
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

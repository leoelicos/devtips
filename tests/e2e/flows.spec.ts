import { expect, test } from '@playwright/test';
import { shareTip, uniqueTip } from './helpers';

test.describe('tips', () => {
  test('home shows the seeded board, stats and original tips @mobile', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/DevTips/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Practical advice');
    await expect(page.getByRole('heading', { name: 'Latest tips' })).toBeVisible();
    await expect(page.locator('.tip-card').first()).toBeVisible();
    await expect(page.getByRole('term').filter({ hasText: 'Contributors' })).toBeVisible();
    // The original 2022 tips are still on the board.
    await page.goto('/?q=Comic%20Sans');
    await expect(page.getByRole('heading', { name: 'Tip from j', exact: true })).toBeVisible();
  });

  test('share a tip: it appears first, highlighted, and the form resets @mobile', async ({
    page,
  }) => {
    const body = uniqueTip('Share flow');
    await page.goto('/');
    await shareTip(page, { body, topic: 'Testing', name: 'Playwright Pat' });
    await expect(page).toHaveURL(/\?added=/);
    const status = page.getByRole('status').filter({ hasText: 'Tip added' });
    await expect(status).toBeVisible();
    await expect(status).toBeFocused();
    const card = page.locator('.tip-card--new');
    await expect(card).toContainText(body);
    await expect(card).toContainText('Playwright Pat');
    await expect(card).toContainText('Testing');
    await expect(page.getByLabel('Your tip')).toHaveValue('');
  });

  test('invalid tip: error summary, inline errors, and a logged diagnostic', async ({ page }) => {
    await page.goto('/');
    // The 2022 README's example: a 3-letter name and a short tip.
    await page.getByLabel('Your tip').fill('Use kebab-case');
    await page.getByLabel('Your name').fill('Leo');
    await page.getByRole('button', { name: 'Add tip' }).click();

    const summary = page.getByRole('alert');
    await expect(summary).toBeFocused();
    await expect(summary).toContainText('Fix these 3 to continue');
    await expect(summary).toContainText('Invalid username! Min. 4 characters');
    await expect(summary).toContainText('Tip must be at least 15 characters');
    await expect(page.getByLabel('Your name')).toHaveAttribute('aria-invalid', 'true');
    // Values are kept so nothing typed is lost.
    await expect(page.getByLabel('Your tip')).toHaveValue('Use kebab-case');

    // Summary links jump to the field.
    await summary.getByRole('link', { name: /Topic:/ }).click();
    await expect(page.getByLabel('Topic', { exact: true })).toBeFocused();

    const diagLink = summary.getByRole('link', { name: /^[0-9a-f]{8}$/ });
    const shortId = (await diagLink.textContent())?.trim() ?? '';
    await diagLink.click();
    await expect(page).toHaveURL(/\/diagnostics#d-/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Where people get stuck');
    const item = page.locator('.diag-item', { hasText: shortId });
    await expect(item).toContainText('Invalid username! Min. 4 characters');
  });

  test('duplicate tips are rejected', async ({ page }) => {
    await page.goto('/');
    await shareTip(page, { body: "Don't use Comic Sans.", topic: 'UX', name: 'Copy Cat' });
    await expect(page.getByRole('alert')).toContainText('That exact tip is already on the board');
  });

  test('filter by topic, search, sort and clear', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Filter by topic' });
    await nav.getByRole('link', { name: /^CSS/ }).click();
    await expect(page).toHaveURL(/topic=css/);
    await expect(page.getByRole('heading', { name: 'CSS tips' })).toBeVisible();
    await expect(nav.getByRole('link', { name: /^CSS/ })).toHaveAttribute('aria-current', 'page');
    const topics = await page.locator('.tip-card .topic-chip').allTextContents();
    expect(topics.length).toBeGreaterThan(0);
    expect(new Set(topics)).toEqual(new Set(['CSS']));

    await page.getByRole('searchbox', { name: 'Search tips' }).fill('clamp');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page).toHaveURL(/q=clamp/);
    await expect(page.getByText(/1 tip found for “clamp” in CSS/)).toBeVisible();

    await page.getByRole('link', { name: 'Clear filters' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.getByLabel('Sort').selectOption('old');
    await expect(page).toHaveURL(/sort=old/);
    await expect(page.locator('.tip-card').first()).toContainText("Don't use Comic Sans.");

    await page.goto('/?q=zzzz-no-such-tip');
    await expect(page.getByText('No tips match yet.')).toBeVisible();
  });

  test('permalink page shows the tip and related tips @mobile', async ({ page }) => {
    await page.goto('/?topic=a11y');
    await page.getByRole('link', { name: 'Permalink to the tip from Priya' }).click();
    await expect(page).toHaveURL(/\/tips\/[0-9a-f-]{36}$/);
    await expect(page).toHaveTitle('Tip from Priya · DevTips');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'A Accessibility tip from Priya',
    );
    await expect(page.getByRole('heading', { name: 'More Accessibility tips' })).toBeVisible();
    await page.getByRole('link', { name: 'All tips' }).click();
    await expect(page.getByRole('heading', { name: 'Latest tips' })).toBeVisible();
  });

  test('show more loads the next page', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.tip-card')).toHaveCount(12);
    await page.getByRole('link', { name: 'Show more tips' }).click();
    await expect(page).toHaveURL(/limit=24/);
    await expect.poll(() => page.locator('.tip-card').count()).toBeGreaterThan(12);
  });
});

test.describe('feedback', () => {
  test('send feedback and see the thank-you @mobile', async ({ page }) => {
    await page.goto('/feedback');
    await page.getByRole('radio', { name: 'Idea' }).check();
    await page.getByLabel('Your feedback').fill('Could you add an RSS feed of new tips?');
    await page.getByLabel('Email (optional)').fill('reader@example.com');
    await page.getByRole('button', { name: 'Send feedback' }).click();
    await expect(page).toHaveURL(/\/feedback\?sent=1$/);
    const thanks = page.getByRole('status').filter({ hasText: 'Thanks, your feedback was sent.' });
    await expect(thanks).toBeFocused();
  });

  test('invalid feedback shows errors and keeps input', async ({ page }) => {
    await page.goto('/feedback');
    await page.getByLabel('Your feedback').fill('meh');
    await page.getByLabel('Email (optional)').fill('not-an-email');
    await page.getByRole('button', { name: 'Send feedback' }).click();
    const summary = page.getByRole('alert');
    await expect(summary).toBeFocused();
    await expect(summary).toContainText('Choose what kind of feedback this is');
    await expect(summary).toContainText('Feedback must be at least 10 characters');
    await expect(summary).toContainText('Enter an email like name@example.com');
    await expect(page.getByLabel('Email (optional)')).toHaveValue('not-an-email');
  });
});

test.describe('site', () => {
  test('404 page for unknown routes and missing tips', async ({ page }) => {
    const res = await page.goto('/test');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
    await page.getByRole('link', { name: 'Back to the tips' }).click();
    await expect(page.getByRole('heading', { name: 'Latest tips' })).toBeVisible();
    const missing = await page.goto('/tips/00000000-0000-4000-8000-000000000000');
    expect(missing?.status()).toBe(404);
    expect((await page.goto('/tips/not-a-uuid'))?.status()).toBe(404);
  });

  test('theme switch persists across reloads', async ({ page }) => {
    await page.goto('/');
    const saved = () => page.waitForResponse((r) => r.url().includes('/theme') && r.ok());
    await Promise.all([saved(), page.getByRole('radio', { name: 'Dark' }).check()]);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
    await Promise.all([saved(), page.getByRole('radio', { name: 'System' }).check()]);
    await page.reload();
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', /./);
  });

  test('header navigation moves focus to the new page heading', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Feedback' })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  });

  test('works without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/');
    const body = `No-JS flow: forms are real forms (${Date.now()})`;
    await page.getByLabel('Your tip').fill(body);
    await page.getByLabel('Topic', { exact: true }).selectOption('ux');
    await page.getByLabel('Your name').fill('No Script');
    await page.getByRole('button', { name: 'Add tip' }).click();
    await expect(page.locator('.tip-card--new')).toContainText(body);
    await context.close();
  });
});

test.describe('JSON API', () => {
  test('tips: list, filter, create, fetch, validate', async ({ request }) => {
    const health = await request.get('/api/health');
    expect(await health.json()).toEqual({ ok: true, database: 'demo' });

    const list = await (await request.get('/api/tips?topic=ui&limit=5')).json();
    expect(list.tips.length).toBeGreaterThan(0);
    expect(list.tips.every((t: { topic: string }) => t.topic === 'ui')).toBe(true);

    const tip = uniqueTip('API');
    const created = await request.post('/api/tips', {
      data: { username: 'API Client', topic: 'UX', tip },
    });
    expect(created.status()).toBe(201);
    const { body } = await created.json();
    expect(body).toMatchObject({ username: 'API Client', topic: 'ux', tip });
    const fetched = await (await request.get(`/api/tips/${body.id}`)).json();
    expect(fetched.tip).toBe(tip);

    const bad = await request.post('/api/tips', {
      data: { username: 'Leo', topic: 'UX', tip: 'x' },
    });
    expect(bad.status()).toBe(422);
    const badJson = await bad.json();
    expect(badJson.errors.username).toBe('Invalid username! Min. 4 characters');
    const diags = await (await request.get('/api/diagnostics')).json();
    expect(diags.some((d: { error_id: string }) => d.error_id === badJson.error_id)).toBe(true);

    expect((await request.get('/api/tips/nope')).status()).toBe(404);
    const malformed = await request.post('/api/tips', {
      data: '{oops',
      headers: { 'Content-Type': 'application/json' },
    });
    expect(malformed.status()).toBe(400);
  });

  test('feedback and diagnostics keep the original contracts', async ({ request }) => {
    const fb = await request.post('/api/feedback', {
      data: {
        email: 'JohnAppleseed@2u.com',
        feedbackType: 'Complaint',
        feedback: 'This site is cool',
      },
    });
    expect(fb.status()).toBe(201);
    expect((await fb.json()).status).toBe('success');
    const summary = await (await request.get('/api/feedback')).json();
    expect(summary.total).toBeGreaterThan(0);
    expect(JSON.stringify(summary)).not.toContain('@');

    const valid = await request.post('/api/diagnostics', { data: { isValid: true, errors: {} } });
    expect((await valid.json()).message).toMatch(/not logging/);
    const logged = await request.post('/api/diagnostics', {
      data: { isValid: false, errors: { username: 'Invalid username!', tip: '' } },
    });
    expect(logged.status()).toBe(201);
    expect((await logged.json()).status).toBe('logged');
    const empty = await request.post('/api/diagnostics', { data: { isValid: false, errors: {} } });
    expect(empty.status()).toBe(400);
  });
});

import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const base = process.env.AUDIT_BASE_URL ?? 'http://127.0.0.1:3137';
if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw new Error('Run against a local fixture server only');
const output = new URL('../artifacts/security-2026-12-01/', import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', headless: true });
const results = [];
try {
  for (const width of [375, 768, 1280]) {
    for (const colorScheme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce' });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      for (const route of ['/', '/preview-workflow']) {
        const response = await page.goto(base + route);
        assert.equal(response.status(), 200);
        await expect(page.locator('main')).toBeVisible();
        if (route === '/') {
          await expect(page.getByRole('textbox', { name: 'Search articles...' })).toBeVisible();
        } else {
          await expect(page.locator('.katex').first()).toBeVisible();
          await expect(page.locator('.prose svg[id^="mermaid"]')).toBeVisible({ timeout: 20000 });
          await expect(page.locator('.animate-cursor-blink')).toHaveCount(0, { timeout: 15000 });
          await page.waitForFunction(() => {
            let element = document.querySelector('.prose');
            if (!element) return false;
            while (element) {
              if (Number(getComputedStyle(element).opacity) < 0.99) return false;
              element = element.parentElement;
            }
            return true;
          });
        }
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
        assert.equal(overflow, false, `Horizontal overflow at ${route} ${width} ${colorScheme}`);
        const filename = `${route === '/' ? 'home' : 'article'}-${width}-${colorScheme}.png`;
        await page.screenshot({ path: new URL(filename, output).pathname, fullPage: true, animations: 'disabled' });
        results.push({ route, width, colorScheme, screenshot: filename, overflow, errors: [...errors] });
        if (route === '/') {
          await page.getByRole('textbox', { name: 'Search articles...' }).fill('workflow');
          await expect(page.locator('li > a[href="/preview-workflow"]')).toBeVisible();
          const searchFile = `search-${width}-${colorScheme}.png`;
          await page.screenshot({ path: new URL(searchFile, output).pathname, fullPage: true, animations: 'disabled' });
          results.push({ route: '/?search-dropdown', width, colorScheme, screenshot: searchFile });
        }
      }
      assert.deepEqual(errors, []);
      await context.close();
    }
  }
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto(base);
  const input = page.getByRole('textbox', { name: 'Search articles...' });
  await input.fill('workflow');
  const option = page.locator('li > a[href="/preview-workflow"]');
  await expect(option).toBeVisible();
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(page).toHaveURL(base + '/preview-workflow');
  await page.goto(base);
  await input.fill('zzzznothing');
  await expect(page.getByText('No results found', { exact: true })).toBeVisible();
  await input.fill('x');
  await expect(page.getByText('No results found', { exact: true })).toHaveCount(0);
  await page.route('**/api/search?*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: { code: 'SEARCH_UNAVAILABLE' } }) });
  });
  await input.fill('failure');
  await expect(page.getByText('Searching...', { exact: true })).toBeVisible();
  await expect(page.getByText('Search is temporarily unavailable.', { exact: true })).toBeVisible();
  await page.screenshot({ path: new URL('search-error.png', output).pathname });
  await input.fill('');
  await expect(page.getByText('Search is temporarily unavailable.', { exact: true })).toHaveCount(0);
  await page.unroute('**/api/search?*');
  results.push({ search: 'results, keyboard selection, short-query reset, empty, loading, failure, recovery passed' });
  const api = context.request;
  assert.equal((await api.get(base + '/api/notion-image?pageId=x')).status(), 403);
  assert.equal((await api.post(base + '/api/revalidate')).status(), 401);
  for (const path of ['/preview-private', '/preview-draft', '/preview-private/opengraph-image']) {
    assert.equal((await api.get(base + path)).status(), 404);
  }
  const search = await api.get(base + '/api/search?q=Visibilitysentinel');
  assert.equal(search.status(), 200);
  assert.deepEqual(await search.json(), []);
  const home = await api.get(base);
  assert.equal(home.headers()['x-content-type-options'], 'nosniff');
  assert.equal(home.headers()['x-frame-options'], 'SAMEORIGIN');
  const og = await api.get(base + '/preview-workflow/opengraph-image');
  assert.equal(og.status(), 200);
  assert.ok(og.headers()['content-type'].startsWith('image/png'));
  results.push({ api: 'unsigned image 403, unauthenticated revalidation 401, private/draft 404, search isolation, security headers, OG PNG passed' });
  await context.close();
  await writeFile(new URL('browser-results.json', output), JSON.stringify({ status: 'passed', browser: browser.version(), results }, null, 2));
  console.log(JSON.stringify({ status: 'passed', captures: results.filter((r) => r.screenshot).length }));
} finally {
  await browser.close();
}

import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';

const base = process.env.AUDIT_BASE_URL;
assert.ok(base && ['localhost', '127.0.0.1'].includes(new URL(base).hostname), 'Use an owned local production preview');
const out = 'artifacts/seo-fix-2026-12-02';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium' });
const errors = [];
const checks = [];
try {
  const raw = await browser.newContext({ javaScriptEnabled: false });
  const page = await raw.newPage();
  // Low-count and empty tags must not fall back from static to dynamic at runtime.
  for (const route of ['/tag/Components', '/tag/Archive', '/tag/missing', '/category/development', '/author/Alice']) {
    const response = await page.goto(base + route);
    assert.equal(response.status(), 200, route);
    assert.ok(!(await page.content()).includes('DYNAMIC_SERVER_USAGE'), route);
    checks.push({ route, check: 'cold archive navigation renders successfully' });
  }
  for (const route of ['/category/development?page=2', '/tag/Archive?page=2', '/series/Archive?page=2', '/author/Alice?page=2']) {
    const response = await page.goto(base + route);
    assert.equal(response.status(), 200, route);
    const ascending = route.startsWith('/series/');
    const expected = ascending ? 1 : 11;
    const excluded = ascending ? 11 : 1;
    await expect(page.locator(`a[href="/preview-archive-${expected}"]`).first()).toBeVisible();
    assert.equal(await page.locator(`section a[href="/preview-archive-${excluded}"]`).count(), 0, 'first-page card leaked into second-page SSR');
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://notion-as-blog.vercel.app' + route);
    checks.push({ route, check: 'second page present without JavaScript and self canonical' });
  }
  for (const route of ['/category/development?page=0', '/category/development?page=999', '/tag/Archive?page=1.5', '/series/Archive?page=2&page=3']) {
    const response = await page.goto(base + route);
    assert.equal(response.status(), 404, route);
  }
  await page.goto(base + '/category/design');
  assert.match(await page.locator('meta[name="robots"]').getAttribute('content'), /noindex/);
  const sitemap = await (await raw.request.get(base + '/sitemap.xml')).text();
  assert.ok(!sitemap.includes('/category/design'));
  await page.goto(base + '/category/development?tag=Archive&page=2');
  assert.match(await page.locator('meta[name="robots"]').getAttribute('content'), /noindex/);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://notion-as-blog.vercel.app/category/development?tag=Archive&page=2');
  await page.goto(base + '/about');
  assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), 'https://notion-as-blog.vercel.app/about');
  const schemas = async () => Promise.all((await page.locator('script[type="application/ld+json"]').allTextContents()).map(JSON.parse));
  assert.ok((await schemas()).some(item => item['@type'] === 'AboutPage'));
  await page.goto(base + '/preview-public-page');
  assert.ok((await schemas()).some(item => item['@type'] === 'WebPage'));
  assert.ok(!(await schemas()).some(item => item['@type'] === 'BlogPosting'));
  assert.equal(await page.locator('meta[property="og:type"]').getAttribute('content'), 'website');
  await page.goto(base + '/preview-archive-11');
  await expect(page.locator('.prose a[href="/preview-public-page"]')).toBeVisible();
  assert.equal(await page.locator('.prose a[href="/preview-link-page"]').count(), 0);
  const article = (await schemas()).find(item => item['@type'] === 'BlogPosting');
  assert.deepEqual(article.author.map(author => author.name), ['Alice', 'Bob']);
  assert.match(article.image, /^https:\/\//);
  await expect(page.locator('.prose').getByText('Draft --> Review --> Public', { exact: false })).toBeVisible();
  checks.push({ check: 'Page/Article schemas, authors, About OG, empty category, filtered noindex, Mermaid SSR fallback' });
  await raw.close();

  const context = await browser.newContext();
  const live = await context.newPage();
  live.on('pageerror', error => errors.push(error.message));
  await live.goto(base + '/category/development');
  await live.getByRole('link', { name: 'Page 2', exact: true }).click();
  await expect(live).toHaveURL(base + '/category/development?page=2');
  await expect(live.locator('a[href="/preview-archive-11"]').first()).toBeVisible();
  await live.reload();
  await expect(live.locator('a[href="/preview-archive-11"]').first()).toBeVisible();
  checks.push({ check: 'native pagination click and reload retain second page' });
  const captures = [];
  for (const theme of ['light', 'dark']) {
    await context.addInitScript(value => localStorage.setItem('theme', value), theme);
    for (const width of [375, 768, 1280]) {
      await live.setViewportSize({ width, height: 900 });
      for (const [label, route] of [['archive', '/category/development?page=2'], ['article', '/preview-korean'], ['about', '/about'], ['author', '/author/Alice?page=2']]) {
        await live.goto(base + route);
        if (label === 'article' || label === 'about') {
          await expect(live.locator('.prose svg').first()).toBeVisible();
          await live.waitForFunction(() => [...document.querySelectorAll('article div')].every(el => Number(getComputedStyle(el).opacity) > 0.99));
          await expect(live.locator('h1 .animate-cursor-blink')).toHaveCount(0);
        }
        await live.evaluate(() => document.fonts.ready);
        assert.ok(await live.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${label}/${width} overflow`);
        const file = `${label}-${theme}-${width}.png`;
        await live.screenshot({ path: `${out}/${file}`, fullPage: true });
        captures.push(file);
      }
    }
  }
  assert.deepEqual(errors, []);
  await writeFile(`${out}/results.json`, JSON.stringify({ status: 'passed', base, checks, captures, errors }, null, 2));
  console.log(JSON.stringify({ status: 'passed', checks, captures }));
} finally {
  await browser.close();
}

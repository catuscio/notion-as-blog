import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const base = process.env.AUDIT_BASE_URL;
if (!base || !['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw new Error('Set AUDIT_BASE_URL to the owned local preview');
const output = new URL('../artifacts/behavior-2026-12-01/', import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', headless: true });
const results = [];
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const home = async () => {
    await page.goto(base);
    await page.waitForFunction(() => document.querySelector('[aria-label="Toggle theme"]')?.hasAttribute('aria-pressed'));
  };
  await home();
  const region = page.getByRole('region', { name: 'Featured posts' });
  const active = region.locator('a[aria-hidden="false"]');
  const next = page.getByRole('button', { name: 'Next slide', exact: true });
  const prev = page.getByRole('button', { name: 'Previous slide', exact: true });
  await region.hover();
  const first = await active.getAttribute('href');
  for (const [button, direction] of [[next, 'right'], [prev, 'left'], [next, 'right'], [prev, 'left']]) {
    const old = await active.getAttribute('href');
    await button.click();
    await expect(active).not.toHaveAttribute('href', old);
    await expect(button).toBeDisabled();
    const motion = await region.evaluate(element => [...element.querySelectorAll('a[aria-hidden]')].map(slide => ({
      active: slide.getAttribute('aria-hidden') === 'false',
      frames: slide.getAnimations().flatMap(a => a.effect.getKeyframes().map(f => f.transform?.replace('translate(', 'translateX('))),
      name: getComputedStyle(slide).animationName,
    })));
    const incoming = motion.find(s => s.active);
    const outgoing = motion.find(s => !s.active && s.name !== 'none');
    assert.equal(incoming.name, `slide-in-${direction}`);
    assert.equal(outgoing.name, `slide-out-${direction}`);
    assert.equal(incoming.frames[0], direction === 'right' ? 'translateX(-100%)' : 'translateX(100%)');
    assert.equal(outgoing.frames.at(-1), direction === 'right' ? 'translateX(100%)' : 'translateX(-100%)');
    await expect(button).toBeEnabled();
    await expect(region.locator('[aria-current="true"]')).toHaveCount(1);
    results.push({ arrow: direction, motion });
  }
  assert.equal(await active.getAttribute('href'), first);
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(next).toBeEnabled();
  await expect(next).toBeFocused();
  await page.keyboard.press('Space');
  await expect(next).toBeEnabled();
  await expect(next).toBeFocused();
  await expect(active).toHaveAttribute('href', first);
  await region.focus();
  await page.keyboard.press('ArrowRight');
  await expect(active).not.toHaveAttribute('href', first);
  await expect(next).toBeEnabled();
  await page.keyboard.press('ArrowLeft');
  await expect(active).toHaveAttribute('href', first);
  await expect(prev).toBeEnabled();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await next.click();
  await expect(active).not.toHaveAttribute('href', first);
  await expect(next).toBeEnabled();
  assert.equal(await active.evaluate(e => getComputedStyle(e).animationName), 'none');
  await prev.click();
  await expect(active).toHaveAttribute('href', first);
  results.push({ keyboardAndReducedMotion: 'passed' });
  // A cancelled gesture must release autoplay, even though touchend never fires.
  await home();
  await page.mouse.move(0, 0);
  await region.evaluate(element => element.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [new Touch({ identifier: 1, target: element, clientX: 100, clientY: 100 })] })));
  await region.dispatchEvent('touchcancel');
  const beforeCancel = await active.getAttribute('href');
  await expect(active).not.toHaveAttribute('href', beforeCancel, { timeout: 7000 });
  results.push({ touchCancelResumesAutoplay: 'passed' });

  for (const route of ['/', '/category/product', '/tag/Guides', '/series/Start%20Here', '/search?q=Visibilitysentinel', '/feed.xml', '/sitemap.xml']) {
    const response = await context.request.get(base + route);
    assert.equal(response.status(), 200, route);
    const body = await response.text();
    assert.ok(!body.includes('/preview-link-only') && !body.includes('/preview-link-page'), `Unlisted URL leaked: ${route}`);
  }
  assert.deepEqual(await (await context.request.get(base + '/api/search?q=Visibilitysentinel')).json(), []);
  for (const slug of ['preview-link-only', 'preview-link-page']) {
    assert.equal((await page.goto(base + '/' + slug)).status(), 200);
    await expect(page.locator('h1')).toContainText('Visibilitysentinel');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    assert.ok(!(await page.locator('script[type="application/ld+json"]').allTextContents()).some(s => /BlogPosting|"Article"/.test(s)));
  }
  for (const slug of ['preview-private', 'preview-draft']) assert.equal((await context.request.get(base + '/' + slug)).status(), 404);
  results.push({ visibility: 'PublicOnDetail Post/Page 200 + noindex; private/draft 404; listing, search, feeds, sitemap and Article JSON-LD exclusions passed' });
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', '/preview-korean']) {
      await page.goto(base + route);
      if (route === '/') await page.getByRole('textbox', { name: 'Search articles...' }).waitFor({ state: 'visible' });
      await page.waitForFunction(() => document.querySelector('[aria-label="Toggle theme"]')?.hasAttribute('aria-pressed'));
      await page.evaluate(() => document.fonts.ready);
      if (route !== '/') {
        await expect(page.locator('.prose svg[id^="mermaid"]')).toBeVisible({ timeout: 20000 });
        await expect(page.locator('.animate-cursor-blink')).toHaveCount(0, { timeout: 15000 });
        await page.waitForFunction(() => {
          let e = document.querySelector('.prose');
          if (!e) return false;
          while (e) { if (Number(getComputedStyle(e).opacity) < .99) return false; e = e.parentElement; }
          return true;
        });
      }
      assert.equal(await page.evaluate(() => getComputedStyle(document.body).wordBreak), 'break-all');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      const filename = `${route === '/' ? 'home' : 'korean'}-${width}.png`;
      await page.screenshot({ path: new URL(filename, output).pathname, fullPage: true, animations: 'disabled' });
      results.push({ width, route, screenshot: filename, characterWrap: 'break-all', overflow: false });
    }
  }
  assert.deepEqual(errors, []);
  await context.close();
  await writeFile(new URL('results.json', output), JSON.stringify({ status: 'passed', base, results }, null, 2));
  console.log('Behavior checks passed; evidence: ' + output.pathname);
} finally { await browser.close(); }

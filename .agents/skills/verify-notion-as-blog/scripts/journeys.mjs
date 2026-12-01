#!/usr/bin/env node
export async function runJourney(page, feature, base, capture) {
  const actions = [];
  const title = 'Build a Notion-powered blog with a clear publishing workflow';
  const check = (value, message) => { if (!value) throw new Error(message); };
  const record = async (label, action) => { actions.push({ label, action }); await capture(label); };
  const search = () => page.getByRole('textbox', { name: 'Search articles...' });
  async function home() {
    await page.goto(base);
    await search().waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready);
  }
  async function settledArticle() {
    await page.locator('.prose .katex').first().waitFor({ state: 'visible' });
    await page.locator('.prose svg[id^="mermaid"]').waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForFunction(() => {
      if (document.querySelector('.animate-cursor-blink')) return false;
      let element = document.querySelector('.prose');
      if (!element) return false;
      while (element) {
        if (Number(getComputedStyle(element).opacity) < 0.99) return false;
        element = element.parentElement;
      }
      return true;
    });
  }
  check(['search', 'reading', 'browse', 'appearance', 'visibility'].includes(feature), 'Unknown mapped feature');
  await home();
  await record('01-home', 'Open home and wait for the real search input');
  if (feature === 'search') {
    await search().click();
    await search().fill('workflow');
    await page.locator('li > a[href="/preview-workflow"]').waitFor({ state: 'visible' });
    await record('02-search-result', 'Click Search articles and type workflow; dropdown contains the seeded article');
    await search().press('ArrowDown');
    await search().press('Enter');
    await page.waitForURL(base + '/preview-workflow');
    await settledArticle();
    check(await page.getByRole('heading', { name: title, exact: true }).count() === 1, 'Result article heading missing');
    await record('03-result-open', 'ArrowDown and Enter open the selected article');
    await home();
    await page.keyboard.press('ControlOrMeta+k');
    check(await search().evaluate((element) => element === document.activeElement), 'Keyboard shortcut did not focus search');
    await search().fill('zzzz-no-such-article');
    await page.waitForResponse((response) => response.url().includes('/api/search?q=zzzz-no-such-article') && response.status() === 200);
    await page.getByText('No results found', { exact: true }).waitFor({ state: 'visible' });
    await record('04-no-results', 'Keyboard shortcut opens search; absent query finishes with no results');
    await search().fill('');
    check(await page.getByText('No results found', { exact: true }).count() === 0, 'Clear left stale dropdown');
    await search().fill('workflow');
    await page.locator('li > a[href="/preview-workflow"]').waitFor({ state: 'visible' });
    await search().press('Enter');
    await page.waitForURL(base + '/search?q=workflow');
    await page.locator('a[href="/preview-workflow"]:has(article)').waitFor({ state: 'visible' });
    await record('05-full-search', 'Clear, type workflow and press Enter without selection; full search page contains the result');
    await page.goto(base + '/search?q=workflow');
    await page.locator('a[href="/preview-workflow"]:has(article)').waitFor({ state: 'visible' });
    await record('06-direct-search', 'Open the shareable search URL directly; the same result is present');
  } else if (feature === 'reading') {
    await page.locator('a[href="/preview-workflow"]:has(article)').click();
    await page.waitForURL(base + '/preview-workflow');
    await settledArticle();
    await record('02-article', 'Click the article from Recent Posts; complete title, Korean body, math and diagram render');
    await page.reload();
    await settledArticle();
    await record('03-direct-article', 'Reload the shareable article URL; content still renders');
    await page.getByRole('link', { name: 'About', exact: true }).first().click();
    await page.waitForURL(base + '/about');
    await page.getByRole('heading', { name: 'About', exact: true }).waitFor({ state: 'visible' });
    await record('04-about', 'Open About through header navigation');
  } else if (feature === 'browse') {
    await page.getByRole('link', { name: 'Product', exact: true }).first().click();
    await page.waitForURL(base + '/category/product');
    await page.locator('a[href="/preview-workflow"]:has(article)').waitFor({ state: 'visible' });
    check(await page.locator('a[href="/preview-korean"]:has(article)').count() === 0, 'Category contains an unrelated post');
    await record('02-category', 'Choose Product in header; only Product posts appear');
    await home();
    await page.locator('aside a[href="/tag/Guides"]').click();
    await page.waitForURL(base + '/tag/Guides');
    await page.locator('a[href="/preview-workflow"]:has(article)').waitFor({ state: 'visible' });
    await record('03-tag', 'Choose Guides in the tag sidebar; matching articles appear');
    await page.goto(base + '/tag/Guides');
    await page.locator('a[href="/preview-workflow"]:has(article)').waitFor({ state: 'visible' });
    await record('04-direct-tag', 'Open the shareable tag URL directly');
  } else if (feature === 'appearance') {
    const toggle = page.getByRole('button', { name: 'Toggle theme' });
    await page.waitForFunction(() => document.querySelector('[aria-label="Toggle theme"]')?.hasAttribute('aria-pressed'));
    const before = await toggle.getAttribute('aria-pressed');
    await toggle.click();
    await page.waitForFunction((previous) => document.querySelector('[aria-label="Toggle theme"]')?.getAttribute('aria-pressed') !== previous, before);
    const after = await toggle.getAttribute('aria-pressed');
    check(await page.evaluate(() => document.documentElement.classList.contains('dark')) === (after === 'true'), 'Theme button and visible theme disagree');
    await record('02-toggle', 'Click Toggle theme; button and page theme change together');
    await page.reload();
    await search().waitFor({ state: 'visible' });
    await page.waitForFunction((expected) => document.querySelector('[aria-label="Toggle theme"]')?.getAttribute('aria-pressed') === expected, after);
    await record('03-theme-persisted', 'Reload; chosen theme persists in the isolated browser context');
    for (const width of [375, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      check(!await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `Overflow at ${width}`);
      await record(`04-width-${width}`, `Resize to ${width}px and verify no horizontal document overflow`);
    }
  } else if (feature === 'visibility') {
    check(await page.getByText('Visibilitysentinel', { exact: false }).count() === 0, 'Link-only content leaked onto home');
    await search().fill('Visibilitysentinel');
    await page.waitForResponse((response) => response.url().includes('/api/search?q=Visibilitysentinel') && response.status() === 200);
    await page.getByText('No results found', { exact: true }).waitFor({ state: 'visible' });
    await record('02-hidden-from-search', 'Search for link-only sentinel; it is not discoverable');
    await page.goto(base + '/preview-link-only');
    await settledArticle();
    await page.getByRole('heading', { name: 'Visibilitysentinel: link-only preview', exact: true }).waitFor({ state: 'visible' });
    await record('03-direct-link-only', 'Follow a direct link to PublicOnDetail content; article is readable');
    for (const slug of ['preview-private', 'preview-draft']) {
      const response = await page.goto(base + '/' + slug);
      check(response.status() === 404, `${slug} was not denied with 404`);
      check(await page.locator('.prose').count() === 0, 'Protected article body leaked');
      await record(`04-${slug}`, `Direct navigation to ${slug} returns 404 without article body`);
    }
  }
  return { feature, actions, fixture: 'BLOG_UI_PREVIEW=1 / NOTION_API_KEY=preview' };
}

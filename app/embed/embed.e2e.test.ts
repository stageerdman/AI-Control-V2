/* The built prototype (media/prototype/, from `npm run embed:build`) in a real Chromium: opened straight
   from disk with every network request refused, its main screens clicked through, a chat message
   answered, and both embeds on the example host page with the host's styles kept apart.
   Skips when the built file or Playwright's Chromium is missing. */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { type Browser, chromium, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const dir = join(import.meta.dirname, '..', '..', 'media', 'prototype');
const proto = join(dir, 'ai-studio-prototype.html');
const host = join(dir, 'example-host.html');
const canRun = existsSync(proto) && existsSync(host) && existsSync(chromium.executablePath());

describe.skipIf(!canRun)('embeddable prototype (built file)', () => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await chromium.launch();
  });
  afterAll(async () => {
    await browser?.close();
  });

  /** A page that refuses all network and keeps every error and refused request. */
  async function offline() {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors: string[] = [];
    const network: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/*', (route) => {
      const url = route.request().url();
      if (/^(file|data|about|blob):/.test(url)) return route.continue();
      network.push(url);
      return route.abort();
    });
    return { page, errors, network };
  }

  const nav = (page: Page, name: string) =>
    page.getByRole('navigation', { name: 'Studio sections' }).getByRole('link', { name }).click();

  it('opens from disk and the main screens are clickable, all offline', async () => {
    const { page, errors, network } = await offline();
    await page.goto(pathToFileURL(proto).href);
    await expect.poll(() => page.getByText('Every production, at a glance').isVisible()).toBe(true);

    await page.getByRole('button', { name: /Lemonade Stand/ }).first().click();
    const office = page.getByRole('region', { name: 'Project office' });
    await expect.poll(() => office.isVisible()).toBe(true);
    await expect.poll(() => page.getByPlaceholder(/Message Pixel/).isVisible()).toBe(true);

    for (const [item, hash] of [
      ['Whiteboard', '#office/lemonade/board'],
      ['Reports', '#office/lemonade/reports'],
      ['Features', '#office/lemonade/features'],
    ] as const) {
      await office.getByRole('button', { name: new RegExp(`^${item}`) }).first().click();
      await expect.poll(() => page.evaluate(() => location.hash)).toBe(hash);
      /* back to the bare office before the next hot-spot */
      await page.evaluate(() => {
        location.hash = '#office/lemonade';
      });
      await expect.poll(() => page.evaluate(() => location.hash)).toBe('#office/lemonade');
    }

    await page.getByRole('button', { name: 'Leave office' }).click();
    await expect.poll(() => page.getByRole('navigation', { name: 'Studio sections' }).isVisible()).toBe(true);
    for (const [name, hash] of [
      ['Cast', '#cast'],
      ['Access', '#access'],
      ['Blueprint', '#blueprint'],
      ['Projects', '#projects'],
    ]) {
      await nav(page, name);
      await expect.poll(() => page.evaluate(() => location.hash)).toBe(hash);
      await expect.poll(() => page.getByRole('region', { name, exact: true }).isVisible()).toBe(true);
    }

    expect(network).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  }, 60_000);

  it('answers a chat message from the recording', async () => {
    const { page, errors } = await offline();
    await page.goto(`${pathToFileURL(proto).href}#office/lemonade`);
    const box = page.getByPlaceholder(/Message Pixel/);
    await expect.poll(() => box.isVisible()).toBe(true);
    await box.fill('Hello team');
    await box.press('Enter');
    await expect.poll(() => page.getByText('Hello team', { exact: true }).isVisible()).toBe(true);
    /* the director's reply arrives as a new bubble after the visitor's message */
    const reply = page.locator('text=Hello team >> xpath=following::*[contains(normalize-space(.), "Pixel")]');
    await expect.poll(() => reply.count(), { timeout: 20_000 }).toBeGreaterThan(0);
    expect(errors).toEqual([]);
    await page.close();
  }, 60_000);

  it('runs inside a host page as an iframe and as the snippet, styles kept apart', async () => {
    const { page, errors, network } = await offline();
    await page.goto(pathToFileURL(host).href);
    const title = page.locator('#host-title');
    const before = await title.evaluate((e) => getComputedStyle(e).color);

    for (const frame of [page.frameLocator('#by-src'), page.frameLocator('[data-ai-studio-prototype] iframe')]) {
      await expect.poll(() => frame.getByText('Every production, at a glance').isVisible(), { timeout: 15_000 }).toBe(true);
      /* the host's serif body font does not reach the app */
      const font = await frame.locator('body').evaluate((e) => getComputedStyle(e).fontFamily);
      expect(font).not.toMatch(/Georgia/);
      await frame.getByRole('navigation', { name: 'Studio sections' }).getByRole('link', { name: 'Cast' }).click();
      await expect
        .poll(() => frame.locator('section.scene[aria-label="Cast"]').count(), { timeout: 15_000 })
        .toBe(1);
    }

    /* and the app's styles do not reach the host */
    expect(await title.evaluate((e) => getComputedStyle(e).color)).toBe(before);
    expect(await page.locator('body').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Georgia/);
    /* the snippet scales the desktop layout to the column */
    const box = await page.locator('[data-ai-studio-prototype]').boundingBox();
    const frameBox = await page.locator('[data-ai-studio-prototype] iframe').boundingBox();
    expect(box && frameBox && Math.abs(frameBox.width - box.width) < 2).toBe(true);
    expect(box && frameBox && Math.abs(frameBox.height - box.height) < 2).toBe(true);

    expect(network).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  }, 60_000);
});

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { at, collectErrors, contrastOf, hasClass, probeFocusAndScroll } from './helpers.js';

const TOUR = 'Take the tour — on this page';
const framePopover = (page) => page.frameLocator('.stage-frame').locator('.driver-popover');

test.describe('the intro', () => {
    test('the headline meets AA contrast from the first frame', async ({ page }) => {
        await page.goto('/', { waitUntil: 'commit' });
        const ratio = await contrastOf(page, page.locator('h1'));
        expect(await hasClass(page, 'intro')).toBe(true);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
    });

    test('the frame steals nothing through the whole intro', async ({ page }) => {
        await probeFocusAndScroll(page, 6000);
        await page.goto('/');
        await expect(framePopover(page)).toBeVisible({ timeout: 4000 });
        await at(page, 6200);
        expect(await page.evaluate(() => window.__leaks)).toEqual([]);
    });

    test('yields at once to a click: the tour starts in full light', async ({ page }) => {
        await page.goto('/');
        await at(page, 1000);
        expect(await hasClass(page, 'intro')).toBe(true);
        await page.getByRole('button', { name: TOUR }).click();
        await expect(page.locator('html')).not.toHaveClass(/\bintro\b/, { timeout: 300 });
        await expect(page.locator('.lamp')).toBeHidden();
        await expect(page.locator('.driver-popover')).toBeVisible();
    });

    test('yields at once to the keyboard', async ({ page }) => {
        await page.goto('/');
        await at(page, 800);
        await page.keyboard.press('Tab');
        await expect(page.locator('html')).not.toHaveClass(/\bintro\b/, { timeout: 300 });
    });

    test('plays once per session', async ({ page }) => {
        await page.goto('/');
        expect(await hasClass(page, 'intro')).toBe(true);
        await page.reload();
        expect(await hasClass(page, 'intro')).toBe(false);
        expect(await hasClass(page, 'motion-ready')).toBe(true);
    });

    for (const path of ['/#pricing', '/?start=tour-this-site']) {
        test(`a deep link skips it: ${path}`, async ({ page }) => {
            await page.goto(path);
            expect(await hasClass(page, 'intro')).toBe(false);
            await expect(page.locator('.lamp')).toBeHidden();
        });
    }

    test('a reload after a ?start= arrival stays lit: no veil, no intro', async ({ page }) => {
        await page.goto('/?start=tour-this-site');
        await expect(page).not.toHaveURL(/start=/); // the engine strips it, so the reload is of the bare page
        await page.reload();
        expect(await hasClass(page, 'intro')).toBe(false);
        await expect(page.locator('.lamp')).toBeHidden();
    });

    test('if lamp.js never loads, there is no intro — just the lit page', async ({ page }) => {
        await page.route('**/js/lamp.js*', (route) => route.abort());
        await page.goto('/');
        expect(await hasClass(page, 'intro')).toBe(false);
        await expect(framePopover(page)).toBeVisible({ timeout: 4000 });
    });

    test('if hero.js never runs, the veil lifts by itself', async ({ page }) => {
        await page.route('**/js/hero.js*', (route) => route.abort());
        await page.goto('/');
        expect(await hasClass(page, 'intro')).toBe(true);
        await expect(page.locator('.lamp')).toBeHidden({ timeout: 8000 });
    });

    test('a late hero.js never re-darkens a page the failsafe already lit', async ({ page }) => {
        await page.route('**/js/hero.js*', async (route) => {
            await new Promise((resolve) => setTimeout(resolve, 7000));
            await route.continue();
        });
        await page.goto('/', { waitUntil: 'commit' });
        await expect(page.locator('.lamp')).toBeHidden({ timeout: 8000 }); // the failsafe lifted it
        await at(page, 9000);                                                // hero.js has run by now
        await expect(page.locator('.lamp')).toBeHidden();
        expect(await hasClass(page, 'intro')).toBe(false);
    });

    test('ending the intro early cancels the theme beat even when the frame loads late', async ({ page }) => {
        await page.route('**/hero-demo.html*', async (route) => {
            await new Promise((resolve) => setTimeout(resolve, 4000));
            await route.continue();
        });
        await page.goto('/', { waitUntil: 'domcontentloaded' });
        await at(page, 3000);                    // the 1.9 s beat has fired; the frame hasn't loaded
        await page.keyboard.press('Shift');      // any input ends the intro
        await at(page, 5500);                    // the frame has loaded; the rest cycle's first tick is later
        const dark = await page.frameLocator('.stage-frame').locator('html').evaluate((el) => el.classList.contains('dark'));
        expect(dark).toBe(false);                // still indigo (saas) — the cancelled beat did not apply green
    });
});

test.describe('the intro, filmed at 2×', () => {
    test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });

    test('plays its beats in order, then rests lit (check 6: frames for a human look)', async ({ page }, testInfo) => {
        mkdirSync('check-output', { recursive: true });
        const shoot = (name) => page.screenshot({ path: `check-output/${testInfo.project.name}-intro-${name}.png` });
        const errors = collectErrors(page);
        // On a loaded machine a 2× frame takes 1–2 s to capture mid-intro, longer than the caption's
        // 0.9 s beat, so the caption is timed as it happens, not looked for when the test gets there.
        await page.addInitScript(() => {
            window.__captionAt = 0;
            new MutationObserver(() => {
                if (!window.__captionAt && document.querySelector('.lamp-caption.is-on')) window.__captionAt = performance.now();
            }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
        });

        await page.goto('/');
        await at(page, 200);
        expect(await hasClass(page, 'intro')).toBe(true);
        await shoot('t0200');

        await at(page, 1600);
        await shoot('t1600');
        await expect(framePopover(page)).toBeVisible({ timeout: 1500 });

        await at(page, 3000);
        // Not before the 3.0 s beat; the wait allows for hero.js starting up to ~1.2 s after navigation.
        await expect.poll(() => page.evaluate(() => window.__captionAt), { timeout: 2500 }).toBeGreaterThanOrEqual(3000);
        await shoot('t3000');
        await expect(page.frameLocator('.stage-frame').locator('html')).toHaveClass(/\bdark\b/); // indigo → green at 1.9 s

        await at(page, 4600);
        await shoot('t4600');
        await expect(page.locator('html')).not.toHaveClass(/\bintro\b/, { timeout: 3000 });
        await expect(page.locator('.lamp')).toBeHidden();
        expect(errors).toEqual([]);
    });
});

test.describe('the intro, reduced motion', () => {
    // Through contextOptions: @playwright/test 1.61 has no top-level reducedMotion option and ignores it.
    test.use({ contextOptions: { reducedMotion: 'reduce' } });

    test('never plays: lit from the start, the guide step static', async ({ page }) => {
        await page.goto('/');
        expect(await hasClass(page, 'intro')).toBe(false);
        expect(await hasClass(page, 'motion-ready')).toBe(false);
        await expect(page.locator('.lamp')).toBeHidden();
        await expect(framePopover(page)).toBeVisible({ timeout: 4000 });
    });
});

test.describe('the intro on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('simplifies — no dot beat — and never scrolls sideways', async ({ page }) => {
        await page.addInitScript(() => {
            window.__captionShown = false;
            new MutationObserver(() => {
                if (document.querySelector('.lamp-caption.is-on')) window.__captionShown = true;
            }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
        });
        await page.goto('/');
        expect(await hasClass(page, 'intro')).toBe(true);
        await expect(page.locator('html')).not.toHaveClass(/\bintro\b/, { timeout: 7000 });
        expect(await page.evaluate(() => window.__captionShown)).toBe(false);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
});

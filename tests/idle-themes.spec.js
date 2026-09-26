import { test, expect } from '@playwright/test';
import { changes, rootVar, sampleRootVar, skipIntro } from './helpers.js';

const SITE = '240, 164, 65';
const TOUR = 'Take the tour — on this page';

test.describe('the theme demo, idle', () => {
    test.beforeEach(async ({ page }) => {
        await skipIntro(page);
        await page.goto('/');
    });

    test('changes clothes on its own while in view', async ({ page }) => {
        await page.locator('.demo-shell').scrollIntoViewIfNeeded();
        await expect.poll(() => rootVar(page, '--primary-500'), { timeout: 5000 }).not.toBe(SITE);
        await expect(page.locator('.theme-btn[aria-pressed="true"]')).toHaveCount(1);
    });

    test('a theme click stops the cycling for good', async ({ page }) => {
        await page.locator('.demo-shell').scrollIntoViewIfNeeded();
        await page.getByRole('button', { name: 'Logistics' }).click();
        // Read all through the wait: a cycle that moved on and came back round to
        // Logistics would pass a single look at the end.
        expect(changes(await sampleRootVar(page, '--primary-500', 8000))).toEqual(['239, 68, 68']);
    });

    test('focusing a theme button stops the idle show', async ({ page }) => {
        await page.locator('.demo-shell').scrollIntoViewIfNeeded();
        await expect.poll(() => rootVar(page, '--primary-500'), { timeout: 5000 }).not.toBe(SITE); // the show is on
        await page.getByRole('button', { name: 'Logistics' }).focus();
        const shown = await rootVar(page, '--primary-500');
        // Under a keyboard user's focus nothing flips: not the theme, so not aria-pressed.
        expect(changes(await sampleRootVar(page, '--primary-500', 8000))).toEqual([shown]);
    });

    test('waits while a guide is playing', async ({ page }) => {
        await page.getByRole('button', { name: TOUR }).click();
        await page.locator('.driver-popover-next-btn').click(); // step 2 spotlights the demo app
        await expect(page.locator('[data-splain="demo-app"]')).toHaveClass(/driver-active-element/);
        await page.waitForTimeout(8000);
        expect(await rootVar(page, '--primary-500')).toBe(SITE);
    });

    test('leaving the demo puts the page back in its own clothes', async ({ page }) => {
        await page.locator('.demo-shell').scrollIntoViewIfNeeded();
        await expect.poll(() => rootVar(page, '--primary-500'), { timeout: 5000 }).not.toBe(SITE);
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await expect.poll(() => rootVar(page, '--primary-500'), { timeout: 3000 }).toBe(SITE);
    });
});

test.describe('the theme demo, reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } }); // Ruling 11: a top-level reducedMotion is ignored by Playwright 1.61.1

    test('never changes on its own', async ({ page }) => {
        await page.goto('/');
        await page.locator('.demo-shell').scrollIntoViewIfNeeded();
        await page.waitForTimeout(5000);
        expect(await rootVar(page, '--primary-500')).toBe(SITE);
    });
});

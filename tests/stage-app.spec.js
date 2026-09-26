import { test, expect } from '@playwright/test';
import { collectErrors } from './helpers.js';

test.describe('the stage app', () => {
    test.use({ viewport: { width: 1040, height: 440 } });

    let errors;

    test.beforeEach(async ({ page }) => {
        errors = collectErrors(page);
        await page.goto('/hero-demo.html');
        await page.waitForFunction(() => window.heroDemo);
    });

    test('boots quietly: no launcher dot of its own, no guide until asked, no errors', async ({ page }) => {
        await expect(page.locator('[data-splain-dot]')).toBeHidden();
        await expect(page.locator('.driver-popover')).toHaveCount(0);
        expect(errors).toEqual([]);
    });

    test('play() starts the real guide on New order', async ({ page }) => {
        await page.evaluate(() => window.heroDemo.play());
        await expect(page.locator('.driver-popover-title')).toHaveText('Start a new order');
        await expect(page.locator('[data-splain="new-order"]')).toHaveClass(/driver-active-element/);
    });

    test('play() is idempotent: one start however often it is asked', async ({ page }) => {
        const starts = await page.evaluate(() => {
            let count = 0;
            const start = window.Splain.start;
            window.Splain.start = (guide) => { count += 1; return start(guide); };
            window.heroDemo.play();
            window.heroDemo.play();
            return count;
        });
        expect(starts).toBe(1);
    });

    test('setTheme() re-dresses the app and the live popover', async ({ page }) => {
        await page.evaluate(() => window.heroDemo.play());
        await expect(page.locator('.driver-popover')).toBeVisible();
        await page.evaluate(() => window.heroDemo.setTheme('fintech'));
        await expect(page.locator('html')).toHaveClass(/\bdark\b/);
        await expect(page.locator('[data-demo-brand]')).toHaveText('Ledgerline.');
        expect(await page.locator('.driver-popover').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(15, 23, 42)');
        expect(await page.locator('[data-splain="new-order"]').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(4, 120, 87)');
    });

    test('nothing inside takes focus or scrolls', async ({ page }) => {
        await page.evaluate(() => window.heroDemo.play());
        await expect(page.locator('.driver-popover')).toBeVisible();
        expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test('the popover fits inside the 1040×440 stage', async ({ page }) => {
        await page.evaluate(() => window.heroDemo.play());
        const popover = page.locator('.driver-popover');
        await expect(popover).toBeVisible();
        const box = await popover.boundingBox();
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(1040);
        expect(box.y + box.height).toBeLessThanOrEqual(440);
    });
});

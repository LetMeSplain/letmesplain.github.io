import { test, expect } from '@playwright/test';
import { at, changes, probeFocusAndScroll, sampleRootVar, skipIntro } from './helpers.js';

const TOUR = 'Take the tour — on this page';
const SAAS = '99, 102, 241';
const stageFrame = (page) => page.frameLocator('.stage-frame');
const framePrimary = (page) => page.frame({ url: /hero-demo\.html/ })
    .evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary-500').trim());

/** The pulse clears itself after 1 s, so it is recorded as it happens: a retrying
    not.toHaveClass would simply wait it out. Read window.__pulsed. */
async function recordPulse(page) {
    await page.addInitScript(() => {
        window.__pulsed = false;
        new MutationObserver(() => {
            if (document.querySelector('[data-splain-dot].dot-pulse')) window.__pulsed = true;
        }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
    });
}

test.describe('the stage hero', () => {
    test.beforeEach(async ({ page }) => {
        await skipIntro(page);
    });

    test('the frame plays the real guide, locked: inert, hidden from assistive tech, unfocusable', async ({ page }) => {
        await page.goto('/');
        const iframe = page.locator('.stage-frame');
        await expect(iframe).toHaveAttribute('inert', '');
        await expect(iframe).toHaveAttribute('aria-hidden', 'true');
        await expect(iframe).toHaveAttribute('tabindex', '-1');
        await expect(stageFrame(page).locator('.driver-popover-title')).toHaveText('Start a new order', { timeout: 4000 });
    });

    test('the frame steals nothing: focus stays on the page, the page never scrolls', async ({ page }) => {
        await probeFocusAndScroll(page, 3500);
        await page.goto('/');
        await expect(stageFrame(page).locator('.driver-popover')).toBeVisible({ timeout: 4000 });
        await at(page, 3700);
        expect(await page.evaluate(() => window.__leaks)).toEqual([]);
    });

    test('the stage scales to its column, at the frame aspect ratio', async ({ page }) => {
        await page.goto('/');
        const stage = await page.locator('.stage').boundingBox();
        const frame = await page.locator('.stage-frame').boundingBox();
        expect(Math.abs(frame.width - stage.width)).toBeLessThanOrEqual(3);
        expect(Math.abs(stage.height - stage.width * 440 / 1040)).toBeLessThanOrEqual(2);
    });

    test('rest state: the host re-dresses every few seconds while the stage is in view', async ({ page }) => {
        await page.goto('/');
        await expect(stageFrame(page).locator('.driver-popover')).toBeVisible({ timeout: 4000 });
        const first = await framePrimary(page);
        await expect.poll(() => framePrimary(page), { timeout: 6000 }).not.toBe(first);
    });

    test('the dot pulses once as the hero leaves the viewport', async ({ page }) => {
        await page.goto('/');
        await page.locator('#receipts').scrollIntoViewIfNeeded();
        await expect(page.locator('[data-splain-dot]')).toHaveClass(/\bdot-pulse\b/, { timeout: 3000 });
    });

    test('the dot does not pulse while a guide is running', async ({ page }) => {
        await recordPulse(page);
        await page.goto('/');
        await page.getByRole('button', { name: TOUR }).click();
        await page.locator('.driver-popover-next-btn').click(); // step 2 scrolls the hero out of view
        await expect(page.locator('[data-splain="demo-app"]')).toHaveClass(/driver-active-element/);
        await page.waitForTimeout(1500);
        expect(await page.evaluate(() => window.__pulsed)).toBe(false);
    });

    test('the site tour opens on the hero copy', async ({ page }) => {
        await page.goto('/');
        await page.getByRole('button', { name: TOUR }).click();
        await expect(page.locator('.hero-copy')).toHaveClass(/driver-active-element/);
    });

    test('the free/Pro note sits directly below the hero', async ({ page }) => {
        await page.goto('/');
        expect(await page.evaluate(() => document.getElementById('hero').nextElementSibling?.classList.contains('tiers-note'))).toBe(true);
    });

    test.describe('on a phone', () => {
        test.use({ viewport: { width: 390, height: 844 } });

        test('the stage fits the screen and nothing scrolls sideways', async ({ page }) => {
            await page.goto('/');
            const frame = await page.locator('.stage-frame').boundingBox();
            expect(frame.width).toBeLessThanOrEqual(390 - 2 * 24 + 1);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        });
    });
});

test.describe('the stage hero, reduced motion', () => {
    // Through contextOptions: @playwright/test 1.61 has no top-level reducedMotion option and ignores it.
    test.use({ contextOptions: { reducedMotion: 'reduce' } });

    test('the guide step shows, static; the host never re-dresses; the dot never pulses', async ({ page }) => {
        await recordPulse(page);
        await page.goto('/');
        await expect(stageFrame(page).locator('.driver-popover')).toBeVisible({ timeout: 4000 });

        // In view, where a cycle would run: the host keeps its clothes for 5 s, read throughout.
        await expect(page.locator('.stage')).toBeInViewport({ ratio: 0.25 });
        expect(changes(await sampleRootVar(page.frame({ url: /hero-demo\.html/ }), '--primary-500', 5000))).toEqual([SAAS]);

        // Then the hero leaves the viewport, where the pulse would fire.
        await page.locator('#receipts').scrollIntoViewIfNeeded();
        await expect(page.locator('#hero')).not.toBeInViewport();
        await page.waitForTimeout(1500);
        expect(await page.evaluate(() => window.__pulsed)).toBe(false);
    });
});

import { test, expect } from '@playwright/test';
import { skipIntro } from './helpers.js';

const TORCH = 'rgb(240, 164, 65)';
const MUTED = 'rgb(154, 147, 139)';
const INK = 'rgb(236, 231, 221)';
const color = (locator) => locator.evaluate((el) => getComputedStyle(el).color);

test.describe('section entrances', () => {
    test.beforeEach(async ({ page }) => {
        await skipIntro(page);
    });

    test('a section waits unlit, then its label lights as it enters view', async ({ page }) => {
        await page.goto('/');
        const section = page.locator('#pricing');
        expect(await color(section.locator('.eyebrow'))).toBe(MUTED);
        expect(await color(section.locator('h2'))).toBe('rgba(236, 231, 221, 0.7)');
        await section.scrollIntoViewIfNeeded();
        await expect(section).toHaveClass(/\blit\b/, { timeout: 2000 });
        await expect.poll(() => color(section.locator('.eyebrow')), { timeout: 2000 }).toBe(TORCH);
        await expect.poll(() => color(section.locator('h2')), { timeout: 2000 }).toBe(INK);
        await expect.poll(() => section.locator('.sweep').evaluate((el) => getComputedStyle(el).opacity), { timeout: 2000 }).toBe('1');
    });

    test('body text is never dimmed, lit or not', async ({ page }) => {
        await page.goto('/');
        expect(await color(page.locator('#pricing .tier li').first())).toBe(INK);
    });

    test.describe('on a short screen', () => {
        test.use({ viewport: { width: 1280, height: 500 } });

        test('a section taller than the screen still lights', async ({ page }) => {
            await page.goto('/');
            await page.locator('#studio').scrollIntoViewIfNeeded();
            await expect(page.locator('#studio')).toHaveClass(/\blit\b/, { timeout: 2000 });
        });
    });

    test('the label glow stays visible over a section that has its own background', async ({ page }) => {
        await page.goto('/');
        await page.addStyleTag({ content: '#pricing { background: rgb(36, 31, 42); }' });
        const section = page.locator('#pricing');
        await section.scrollIntoViewIfNeeded();
        await expect(section).toHaveClass(/\blit\b/, { timeout: 2000 });

        // scrollIntoViewIfNeeded can leave the eyebrow under the sticky site header (.site-head,
        // z-index 30) — nothing to do with the sweep's own stacking. Nudge clear of it before
        // sampling, or the sample point reads the header's blur instead of the section.
        await page.evaluate(() => {
            const headBottom = document.querySelector('.site-head').getBoundingClientRect().bottom;
            const eyebrowTop = document.querySelector('#pricing .eyebrow').getBoundingClientRect().top;
            if (eyebrowTop < headBottom + 20) window.scrollBy(0, eyebrowTop - (headBottom + 20));
        });
        await page.waitForTimeout(1100); // the 0.9 s sweep settles

        const box = await section.locator('.sweep').boundingBox();
        const png = await page.screenshot({ clip: { x: box.x + box.width / 2, y: box.y + box.height * 0.2, width: 1, height: 1 } });
        const red = await page.evaluate(async (b64) => {
            const img = new Image();
            img.src = `data:image/png;base64,${b64}`;
            await img.decode();
            const canvas = document.createElement('canvas');
            canvas.width = 1;
            canvas.height = 1;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            return ctx.getImageData(0, 0, 1, 1).data[0];
        }, png.toString('base64'));

        expect(red).toBeGreaterThan(36 + 8); // the warm glow tints the section background
    });
});

test.describe('section entrances, reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });

    test('everything is lit from the start and nothing sweeps', async ({ page }) => {
        await page.goto('/');
        await expect(page.locator('.sweep')).toHaveCount(0);
        for (const label of await page.locator('main section .eyebrow').all()) expect(await color(label)).toBe(TORCH);
    });
});

test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('every section is lit and its text visible (check 5)', async ({ page }) => {
        await page.goto('/');
        await expect(page.locator('h1')).toBeVisible();
        await expect(page.locator('.lamp')).toBeHidden();
        await expect(page.locator('.tiers-note p')).toBeVisible();
        for (const section of await page.locator('main section').all()) {
            await expect(section.locator('h2').first()).toBeVisible();
            expect(await color(section.locator('.eyebrow'))).toBe(TORCH);
            expect(await color(section.locator('h2').first())).toBe(INK);
        }
    });
});

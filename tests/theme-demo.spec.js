import { test, expect } from '@playwright/test';
import { rootVar, skipIntro } from './helpers.js';

const TOUR = 'Take the tour — on this page';

test.describe('the wears-your-clothes demo', () => {
    test.beforeEach(async ({ page }) => {
        await skipIntro(page);
        await page.goto('/');
    });

    test('a theme button re-dresses the page and the demo app', async ({ page }) => {
        await page.getByRole('button', { name: 'Logistics' }).click();
        expect(await rootVar(page, '--primary-500')).toBe('239, 68, 68');
        await expect(page.locator('[data-demo-brand]')).toHaveText('Cargoline.');
        await expect(page.getByRole('button', { name: 'Logistics' })).toHaveAttribute('aria-pressed', 'true');
        expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(false);
    });

    test('the demo guide wears the chosen host, live', async ({ page }) => {
        await page.getByRole('button', { name: 'Fintech dark' }).click();
        await page.getByRole('button', { name: 'Play the walkthrough' }).click();
        const popover = page.locator('.driver-popover');
        await expect(popover).toBeVisible();
        const background = () => popover.evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(await background()).toBe('rgb(15, 23, 42)');
        await page.getByRole('button', { name: 'Indigo SaaS' }).click();
        await expect.poll(background).toBe('rgb(255, 255, 255)');
    });

    test('the site tour wears the field manual', async ({ page }) => {
        await page.getByRole('button', { name: 'Logistics' }).click();
        await page.getByRole('button', { name: TOUR }).click();
        expect(await rootVar(page, '--primary-500')).toBe('240, 164, 65');
    });
});

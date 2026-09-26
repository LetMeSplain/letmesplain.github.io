import { test, expect } from '@playwright/test';
import { builtFiles, collectErrors } from './helpers.js';

// Check 1: no console errors on any page. The home page runs its ~5 s intro (from
// Task 8 on), so it is watched for longer.
const PAGES = ['/', '/about.html', '/manifesto.html', '/docs/', '/docs/ci.html', '/404.html', '/hero-demo.html'];

for (const path of PAGES) {
    test(`${path} loads without console errors`, async ({ page }) => {
        const errors = collectErrors(page);
        await page.goto(path);
        await page.waitForTimeout(path === '/' ? 6000 : 500);
        expect(errors).toEqual([]);
    });
}

// A guard for every later task: a new local script, stylesheet or the stage frame
// that isn't in build.mjs ASSETS would ship un-busted and be served stale.
test('every local script, stylesheet and frame a page loads is cache-busted', async ({ browserName }) => {
    test.skip(browserName !== 'chromium', 'a filesystem check — once is enough');
    const unbusted = [];
    for (const [file, html] of builtFiles('dist')) {
        const refs = html.matchAll(/(?:src|href)="((?:\.\.\/|\/)?(?:(?:js|css|vendor)\/[^"?]+|hero-demo\.html))"/g);
        for (const [, ref] of refs) unbusted.push(`${file}: ${ref}`);
    }
    expect(unbusted).toEqual([]);
});

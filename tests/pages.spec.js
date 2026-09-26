import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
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

// The build rewrites the site's scripts on the way to dist/, so a hash taken of anything
// but the shipped script would name content no browser ever receives.
test('every site script is cache-busted by the hash of the script as it ships', async ({ browserName }) => {
    test.skip(browserName !== 'chromium', 'a filesystem check — once is enough');
    const checked = new Set();
    const stale = [];
    for (const [file, html] of builtFiles('dist')) {
        for (const [, ref, hash] of html.matchAll(/(?:src|href)="(?:\.\.\/|\/)?(js\/[^"?]+)\?v=([0-9a-f]+)"/g)) {
            checked.add(ref);
            const shipped = createHash('sha1').update(readFileSync(`dist/${ref}`)).digest('hex').slice(0, hash.length);
            if (shipped !== hash) stale.push(`${file}: ${ref}?v=${hash}, but the file ships as ${shipped}`);
        }
    }
    expect([...checked]).toEqual(expect.arrayContaining(['js/lamp.js', 'js/hero.js', 'js/reveal.js', 'js/site.js', 'js/themes.js']));
    expect(stale).toEqual([]);
});

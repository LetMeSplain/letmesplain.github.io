import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

// Spec §7: all new JavaScript ≤ 6 KB gzipped, no libraries. (js/themes.js is code
// moved out of site.js, not new behaviour, so it isn't counted.)
test('the new motion JavaScript stays within 6 KB gzipped', async ({ browserName }) => {
    test.skip(browserName !== 'chromium', 'a filesystem check — once is enough');
    const files = ['src/js/lamp.js', 'src/js/hero.js', 'src/js/reveal.js'];
    const total = files.reduce((sum, file) => sum + gzipSync(readFileSync(file)).length, 0);
    expect(total).toBeLessThanOrEqual(6 * 1024);
});

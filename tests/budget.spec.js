import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

// Spec §7: all new JavaScript ≤ 6 KB gzipped, no libraries — counted as it ships, from
// dist/ after a build. site.js counts whole: only its idle show is new, so this
// overcounts and a pass is a guarantee. js/themes.js is code moved out of site.js, not
// new behaviour, so it isn't counted.
const inlineScripts = (html) => [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(([, body]) => body).join('\n');

test('the new JavaScript ships within 6 KB gzipped', async ({ browserName }) => {
    test.skip(browserName !== 'chromium', 'a filesystem check — once is enough');
    const home = readFileSync('dist/index.html', 'utf8');
    const shipped = {
        'js/lamp.js': readFileSync('dist/js/lamp.js', 'utf8'),
        'js/hero.js': readFileSync('dist/js/hero.js', 'utf8'),
        'js/reveal.js': readFileSync('dist/js/reveal.js', 'utf8'),
        'js/site.js (whole)': readFileSync('dist/js/site.js', 'utf8'),
        'index.html head gate': inlineScripts(home.slice(0, home.indexOf('</head>'))),
        'hero-demo.html inline scripts': inlineScripts(readFileSync('dist/hero-demo.html', 'utf8')),
    };
    const gzipped = Object.fromEntries(Object.entries(shipped).map(([name, source]) => [name, gzipSync(source).length]));
    const total = Object.values(gzipped).reduce((sum, bytes) => sum + bytes, 0);

    // Every part was found — an extraction that came back empty would count as nothing.
    expect(Object.entries(shipped).filter(([, source]) => source.trim() === '').map(([name]) => name)).toEqual([]);
    expect(total, `gzipped bytes: ${JSON.stringify({ ...gzipped, total })}`).toBeLessThanOrEqual(6 * 1024);
});

import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { builtFiles, plainText } from './helpers.js';

// Checks 7 and 8: a regression guard until the semantic drift check (#283) makes the
// stronger claim true (spec §6, §10). Plain file sweeps — run once, in chromium.
const FORBIDDEN = [
    'silently rot',
    'silently go out of date',
    'impossible to silently',
    'license is still being finalized',
    'pending license finalization',
];

const sweep = (files) => {
    const hits = [];
    for (const [file, source] of files) {
        const text = plainText(source);
        for (const phrase of FORBIDDEN) if (text.includes(phrase)) hits.push(`${file}: "${phrase}"`);
    }
    return hits;
};

test.describe('claims', () => {
    test.skip(({ browserName }) => browserName !== 'chromium', 'filesystem sweeps — once is enough');

    test('the docs synced from the package claim only the anchor gate', () => {
        expect(sweep(builtFiles('content/docs', ['.md']))).toEqual([]);
    });

    test('the built site never makes the unbuilt claim', () => {
        const files = builtFiles('dist', ['.html', '.js']).filter(([file]) => !file.startsWith('vendor/'));
        expect(sweep(files)).toEqual([]);
    });

    test('the claims flagged in plan review are fixed (F1–F4)', () => {
        const home = plainText(readFileSync('dist/index.html', 'utf8'));
        const tour = plainText(readFileSync('dist/js/site.js', 'utf8'));
        expect(home).not.toContain('watch it catch the rot');                 // F1
        expect(home).toContain('watch it catch a broken guide');
        expect(home).not.toContain('every feature on this page shipped');    // F2
        expect(tour).not.toContain('three browser engines');                  // F3
        expect(tour).toContain('two browser engines (chromium and webkit)');
        expect(home).toContain('is built and demo-able');                     // F4
        expect(home).toContain("proprietary package that isn't available yet");
    });
});

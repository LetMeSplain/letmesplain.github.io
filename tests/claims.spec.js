import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { builtFiles, plainText } from './helpers.js';

// Checks 7 and 8: a regression guard until the semantic drift check (#283) makes the
// stronger claim true (spec §6, §10). Plain file sweeps — run once, in chromium.
// Exact phrases, plus patterns for each claim's family, whatever the wording around it.
// Both are matched against the text as a reader meets it (plainText: lower-cased,
// curly quotes straightened, whitespace collapsed).
const FORBIDDEN = [
    'silently rot',
    'silently go out of date',
    'impossible to silently',
    'license is still being finalized',
    'pending license finalization',
    /can['’]t rot/i,
    /cannot rot/i,
    /can['’]t drift/i,
    /letting guidance rot/i,
    /licen[cs]e.{0,20}finali[sz]/i,
    /(?:and|,) real users\b/i, // the makers' own "real users" claim; plain "real users" is fine in the synced docs
];

const says = (text, claim) => (typeof claim === 'string' ? text.includes(claim) : claim.test(text));

const sweep = (files) => {
    const hits = [];
    for (const [file, source] of files) {
        const text = plainText(source);
        for (const claim of FORBIDDEN) if (says(text, claim)) hits.push(`${file}: ${typeof claim === 'string' ? `"${claim}"` : claim}`);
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
        // The rendered docs pages and the scripts are in the sweep, not just the hand-written pages.
        expect(files.map(([file]) => file)).toEqual(expect.arrayContaining(
            ['index.html', 'manifesto.html', 'docs/index.html', 'docs/installation.html', 'docs/changelog.html', 'js/site.js'],
        ));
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

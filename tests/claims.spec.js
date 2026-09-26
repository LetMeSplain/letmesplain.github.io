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
});

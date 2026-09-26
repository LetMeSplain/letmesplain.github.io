import { test, expect } from '@playwright/test';
import { minifyInlineScripts } from '../minify.mjs';

// The build strips comments and whitespace from the site's inline scripts: every block
// the browser runs as JavaScript, and nothing else.
test.describe('inline scripts, as the build ships them', () => {
    test('lose their comments and whitespace, and still run', async ({ page }) => {
        const built = minifyInlineScripts(`<script>
            // a note for whoever reads the source
            window.__ran = [1, 2].map((n) => n * 2).join(' ');
        </script>`);
        expect(built).not.toContain('a note for whoever reads the source');
        expect(built).not.toContain('\n');
        await page.setContent(built);
        expect(await page.evaluate(() => window.__ran)).toBe('2 4');
    });

    test('a "</script" inside a string cannot end the block early', async ({ page }) => {
        // In an inline block the source can only say <\/script>; the build must not undo that.
        await page.setContent(minifyInlineScripts(`<script>
            window.__text = '<\\/script><b id="leak">leaked</b>';
        </script><p id="after">after</p>`));
        expect(await page.evaluate(() => window.__text)).toBe('</script><b id="leak">leaked</b>');
        await expect(page.locator('#leak')).toHaveCount(0);
        await expect(page.locator('#after')).toHaveText('after');
    });

    test('every JavaScript type is stripped; data blocks and external scripts are left as written', ({ browserName }) => {
        test.skip(browserName !== 'chromium', 'string checks — once is enough');
        for (const attributes of ['', ' type="text/javascript"', " type='module'", ' type=application/javascript']) {
            expect(minifyInlineScripts(`<script${attributes}>\n  // gone\n  run();\n</script>`)).toBe(`<script${attributes}>run();</script>`);
        }
        const untouched = [
            '<script type="application/ld+json">\n  { "@type": "WebSite", "name": "Splain" }\n</script>',
            '<script type="application/json" data-type="text/javascript">\n  { "a": 1 }\n</script>',
            '<script src="js/site.js"></script>',
        ].join('\n');
        expect(minifyInlineScripts(untouched)).toBe(untouched);
    });
});

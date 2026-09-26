import { test, expect } from '@playwright/test';

// Unit-level checks of the lamp in a real browser: a fixture page, the real
// stylesheet, the real script as it ships (built into dist/). No server needed.
const FIXTURE = `<!doctype html>
<html class="intro"><head></head>
<body style="margin:0; height:700px; overflow:hidden">
  <div class="lamp" aria-hidden="true"><div class="lamp-veil"></div></div>
  <h1 id="headline" style="position:absolute; left:100px; top:100px; width:200px; height:50px; margin:0">Headline</h1>
  <div id="app" style="position:absolute; left:600px; top:400px; width:100px; height:100px"></div>
</body></html>`;

const layerStyle = (page, property) =>
    page.evaluate((prop) => getComputedStyle(document.querySelector('.lamp')).getPropertyValue(prop).trim(), property);

test.describe('the lamp', () => {
    test.use({ viewport: { width: 1000, height: 700 } });

    test.beforeEach(async ({ page }) => {
        await page.setContent(FIXTURE);
        await page.addStyleTag({ path: 'src/css/site.css' });
        await page.addScriptTag({ path: 'dist/js/lamp.js' });
    });

    test('the veil is down before any script, with the failsafe armed', async ({ page }) => {
        await expect(page.locator('.lamp')).toBeVisible();
        expect(await page.evaluate(() => getComputedStyle(document.querySelector('.lamp')).animationName)).toBe('lamp-failsafe');
        expect(await page.evaluate(() => getComputedStyle(document.querySelector('.lamp')).animationDelay)).toBe('6s');
    });

    test('mount() takes over: failsafe disarmed, pool gathered on the start element, beam and dust added', async ({ page }) => {
        await page.evaluate(() => {
            window.__lamp = window.Lamp.mount(document.querySelector('.lamp'), { start: document.getElementById('headline') });
        });
        expect(await page.evaluate(() => getComputedStyle(document.querySelector('.lamp')).animationName)).toBe('none');
        expect(await layerStyle(page, '--lx')).toBe('200.0px');
        expect(await layerStyle(page, '--ly')).toBe('125.0px');
        expect(await layerStyle(page, '--rx')).toBe('6.0px');
        await expect(page.locator('.lamp-beam polygon')).toHaveCount(1);
        await expect(page.locator('.lamp-dust i')).toHaveCount(26);
    });

    test('to() holds the padded box inside the clear zone, and the beam lands on it', async ({ page }) => {
        await page.evaluate(async () => {
            window.__lamp = window.Lamp.mount(document.querySelector('.lamp'));
            await window.__lamp.to(document.getElementById('app'), { padX: 10, padY: 10, ms: 0 });
        });
        expect(await layerStyle(page, '--lx')).toBe('650.0px');
        expect(await layerStyle(page, '--ly')).toBe('450.0px');
        expect(await layerStyle(page, '--rx')).toBe('107.1px'); // (50 + 10) / 0.56
        expect(await page.locator('.lamp-beam polygon').getAttribute('points')).toBe('488,-170 512,-170 697.1,450.0 602.9,450.0');
    });

    test('to() tweens over its duration and resolves when done', async ({ page }) => {
        const elapsed = await page.evaluate(async () => {
            window.__lamp = window.Lamp.mount(document.querySelector('.lamp'), { start: document.getElementById('headline') });
            const t0 = performance.now();
            await window.__lamp.to(document.getElementById('app'), { ms: 300 });
            return performance.now() - t0;
        });
        expect(elapsed).toBeGreaterThanOrEqual(280);
        expect(elapsed).toBeLessThan(1000);
    });

    test('a newer tween supersedes the old one, and the old promise still resolves', async ({ page }) => {
        const result = await page.evaluate(async () => {
            const lamp = window.Lamp.mount(document.querySelector('.lamp'));
            const t0 = performance.now();
            const first = lamp.to(document.getElementById('app'), { ms: 2000 });
            await lamp.to(document.getElementById('headline'), { ms: 0 });
            await first;
            return { waited: performance.now() - t0, lx: getComputedStyle(document.querySelector('.lamp')).getPropertyValue('--lx').trim() };
        });
        expect(result.waited).toBeLessThan(500);
        expect(result.lx).toBe('200.0px');
    });

    test('requestAnimationFrame runs only mid-tween', async ({ page }) => {
        const framesWhileIdle = await page.evaluate(async () => {
            const lamp = window.Lamp.mount(document.querySelector('.lamp'));
            await lamp.to(document.getElementById('app'), { ms: 100 });
            let frames = 0;
            const raf = window.requestAnimationFrame;
            window.requestAnimationFrame = (callback) => { frames += 1; return raf(callback); };
            await new Promise((resolve) => setTimeout(resolve, 300));
            window.requestAnimationFrame = raf;
            return frames;
        });
        expect(framesWhileIdle).toBe(0);
    });

    test('full() lights the whole layer and fades the beam; rest() puts the lamp away', async ({ page }) => {
        await page.evaluate(async () => {
            window.__lamp = window.Lamp.mount(document.querySelector('.lamp'));
            await window.__lamp.full(0);
        });
        expect(await layerStyle(page, '--rx')).toBe('1500.0px');
        expect(await page.locator('.lamp-beam polygon').evaluate((el) => el.style.opacity)).toBe('0');
        await page.evaluate(() => window.__lamp.rest());
        await expect(page.locator('.lamp')).toBeHidden();
    });
});

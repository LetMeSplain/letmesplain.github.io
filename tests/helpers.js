// Shared helpers for `npm run check` (spec §8).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Console errors and uncaught exceptions, collected for the page's lifetime (check 1). */
export function collectErrors(page) {
    const errors = [];
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(`console: ${message.text()}`);
    });
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    return errors;
}

/** Every file under `dir` ending in one of `extensions`, as [path relative to dir, contents]. */
export function builtFiles(dir = 'dist', extensions = ['.html']) {
    const found = [];
    const walk = (current) => {
        for (const name of readdirSync(current)) {
            const path = join(current, name);
            if (statSync(path).isDirectory()) walk(path);
            else if (extensions.some((extension) => name.endsWith(extension))) {
                found.push([path.slice(dir.length + 1), readFileSync(path, 'utf8')]);
            }
        }
    };
    walk(dir);
    return found;
}

/** Text as a reader meets it: tags dropped (script copy kept), quotes normalised,
    whitespace collapsed (claims wrap across source lines), lower-cased. */
export function plainText(source) {
    return source
        .replace(/<[^>]+>/g, ' ')
        .replace(/&rsquo;|&#39;|&#x27;|’/g, "'")
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .toLowerCase();
}

/** Resolve once the page has been alive for `ms` (performance.now() counts from navigation). */
export async function at(page, ms) {
    await page.waitForFunction((t) => performance.now() >= t, ms);
}

/** Mark the intro as seen for this session before any page script runs. */
export async function skipIntro(page) {
    await page.addInitScript(() => {
        try {
            sessionStorage.setItem('lms:intro-seen', '1');
        } catch { /* storage-less: the head gate skips the intro anyway */ }
    });
}

/** A custom property's computed value on :root, trimmed. */
export async function rootVar(page, name) {
    return page.evaluate((property) => getComputedStyle(document.documentElement).getPropertyValue(property).trim(), name);
}

/** A custom property on :root, read every `every` ms for `ms` inside the page or frame
    itself (no round trips between readings). Every reading, in order — so a value that
    changes and changes back is still caught. */
export async function sampleRootVar(target, name, ms, every = 250) {
    return target.evaluate(([property, duration, interval]) => new Promise((resolve) => {
        const readings = [];
        const read = () => readings.push(getComputedStyle(document.documentElement).getPropertyValue(property).trim());
        const started = performance.now();
        read();
        const timer = setInterval(() => {
            read();
            if (performance.now() - started >= duration) {
                clearInterval(timer);
                resolve(readings);
            }
        }, interval);
    }), [name, ms, every]);
}

/** Consecutive repeats collapsed: the sequence of values a sampled property went through. */
export const changes = (readings) => readings.filter((value, i) => i === 0 || value !== readings[i - 1]);

/** Whether <html> carries `name` right now — no auto-retry, so "absent" means absent. */
export async function hasClass(page, name) {
    return page.evaluate((className) => document.documentElement.classList.contains(className), name);
}

/** In the top document only: record any moment focus leaves <body> or the page scrolls. */
export async function probeFocusAndScroll(page, ms) {
    await page.addInitScript((duration) => {
        if (window.top !== window) return;
        window.__leaks = [];
        const started = performance.now();
        const timer = setInterval(() => {
            const now = Math.round(performance.now() - started);
            const active = document.activeElement;
            if (active && active !== document.body && active !== document.documentElement) {
                window.__leaks.push(`focus:${active.tagName}@${now}ms`);
            }
            if (window.scrollY !== 0) window.__leaks.push(`scrollY=${window.scrollY}@${now}ms`);
            if (now > duration) clearInterval(timer);
        }, 50);
    }, ms);
}

/**
 * WCAG contrast of an element as rendered: its brightest 1% of pixels (the text)
 * against the median pixel (the background — text covers far less than half a
 * headline's box). Decoded in a scratch page, so nothing is installed for PNGs.
 */
export async function contrastOf(page, locator) {
    const png = (await locator.screenshot()).toString('base64');
    const scratch = await page.context().newPage();
    try {
        return await scratch.evaluate(async (b64) => {
            const image = new Image();
            image.src = `data:image/png;base64,${b64}`;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            const context = canvas.getContext('2d');
            context.drawImage(image, 0, 0);
            const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
            const linear = (c) => {
                const s = c / 255;
                return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            };
            const luminance = [];
            for (let i = 0; i < data.length; i += 4) {
                luminance.push(0.2126 * linear(data[i]) + 0.7152 * linear(data[i + 1]) + 0.0722 * linear(data[i + 2]));
            }
            luminance.sort((a, b) => a - b);
            const background = luminance[Math.floor(luminance.length / 2)];
            const text = luminance[luminance.length - 1 - Math.floor(luminance.length / 100)];
            return (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05);
        }, png);
    } finally {
        await scratch.close();
    }
}

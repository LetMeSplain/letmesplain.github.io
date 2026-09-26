/* Host dressing, shared by the page's "wears your clothes" demo (js/site.js) and the
   hero's stage app (hero-demo.html). A theme is what a Filament host's :root looks
   like — RGB-triplet CSS variables plus a `dark` class on <html> — which is exactly
   what Splain's skin absorbs. apply() dresses a document; the engine does the rest. */

(() => {
    'use strict';

    const THEMES = {
        site: {
            brand: null, dark: true,
            vars: {
                '--primary-400': '244, 183, 100', '--primary-500': '240, 164, 65', '--primary-600': '199, 127, 31',
                '--gray-100': '236, 231, 221', '--gray-300': '154, 147, 139', '--gray-400': '154, 147, 139',
                '--gray-900': '36, 34, 41', '--gray-950': '27, 25, 30',
                '--demo-accent-ink': '244, 183, 100',
            },
        },
        saas: {
            brand: 'Northwind', dark: false,
            vars: {
                '--primary-400': '129, 140, 248', '--primary-500': '99, 102, 241', '--primary-600': '67, 56, 202',
                '--gray-100': '244, 244, 245', '--gray-300': '212, 212, 216', '--gray-400': '161, 161, 170',
                '--gray-900': '24, 24, 27', '--gray-950': '9, 9, 11',
                '--demo-bg': '250, 250, 250', '--demo-panel': '255, 255, 255', '--demo-ink': '24, 24, 27', '--demo-accent-ink': '67, 56, 202', '--demo-btn-ink': '255, 255, 255',
            },
        },
        logistics: {
            brand: 'Cargoline', dark: false,
            vars: {
                '--primary-400': '248, 113, 113', '--primary-500': '239, 68, 68', '--primary-600': '185, 28, 28',
                '--gray-100': '245, 245, 244', '--gray-300': '214, 211, 209', '--gray-400': '168, 162, 158',
                '--gray-900': '28, 25, 23', '--gray-950': '12, 10, 9',
                '--demo-bg': '250, 250, 249', '--demo-panel': '255, 255, 255', '--demo-ink': '28, 25, 23', '--demo-accent-ink': '185, 28, 28', '--demo-btn-ink': '255, 255, 255',
            },
        },
        fintech: {
            brand: 'Ledgerline', dark: true,
            vars: {
                '--primary-400': '52, 211, 153', '--primary-500': '16, 185, 129', '--primary-600': '4, 120, 87',
                '--gray-100': '226, 232, 240', '--gray-300': '148, 163, 184', '--gray-400': '148, 163, 184',
                '--gray-900': '15, 23, 42', '--gray-950': '2, 6, 23',
                '--demo-bg': '2, 6, 23', '--demo-panel': '15, 23, 42', '--demo-ink': '226, 232, 240', '--demo-accent-ink': '52, 211, 153', '--demo-btn-ink': '255, 255, 255',
            },
        },
    };

    const ALL_VARS = [...new Set(Object.values(THEMES).flatMap((theme) => Object.keys(theme.vars)))];

    function apply(name, doc = document) {
        const theme = THEMES[name] ?? THEMES.site;
        const root = doc.documentElement;

        for (const key of ALL_VARS) {
            theme.vars[key] ? root.style.setProperty(key, theme.vars[key]) : root.style.removeProperty(key);
        }

        root.classList.toggle('dark', theme.dark);

        // A host's name travels with its clothes; the site's own theme leaves the name be.
        if (theme.brand) {
            doc.querySelectorAll('[data-demo-brand]').forEach((brand) => {
                const dot = doc.createElement('span');
                dot.className = 'dot-i';
                dot.textContent = '.';
                brand.replaceChildren(theme.brand, dot);
            });
        }

        return theme;
    }

    // The adapter seam a Filament host uses for host-native buttons — here the strings
    // read the SAME absorption vars, so a guide's Next button changes clothes too.
    const UI = {
        nextButtonStyle: 'background: rgb(var(--primary-500)); color: rgb(var(--demo-btn-ink, 27, 25, 30)); border: 0; border-radius: 0.45rem; padding: 0.45rem 0.9rem; font-weight: 650; text-shadow: none;',
        prevButtonStyle: 'background: transparent; color: rgb(var(--gray-300)); border: 1px solid rgba(var(--gray-300), 0.35); border-radius: 0.45rem; padding: 0.45rem 0.9rem; text-shadow: none;',
    };

    window.SiteThemes = { THEMES, apply, UI };
})();

/* LetMeSplain site behavior. Everything guided on this page is the REAL Splain
   free-tier bundle (vendor/splain.js + vendor/standalone.js) playing real guide
   payloads — the site demonstrates the product by being it.

   The theme demo works the way the product works: Splain's skin absorbs the
   host's design tokens (Filament-style RGB-triplet CSS variables + a `dark`
   class on <html>). The buttons below just re-dress the page; the engine does
   the absorbing. */

(() => {
    'use strict';

    // ── Themes: the host dressing lives in js/themes.js, shared with the hero's
    // stage app. Here it dresses the page and marks which theme button is on.
    const { apply, UI } = window.SiteThemes;

    function applyTheme(name) {
        apply(name);

        document.querySelectorAll('.theme-btn').forEach((button) => {
            button.setAttribute('aria-pressed', String(button.dataset.theme === name));
        });
    }

    // The site's own identity is a theme like any other — the field manual.
    applyTheme('site');

    // ── Idle cycling (spec §4.3): until someone clicks a theme or focus arrives in the
    // theme row, the demo changes clothes on its own while it's in view — never during a
    // guide, never under reduced motion. Leaving the section puts the page back in its
    // own clothes.
    const IDLE_THEMES = ['saas', 'logistics', 'fintech'];
    const demoShell = document.querySelector('.demo-shell');
    const guideRunning = () => document.body.classList.contains('driver-active');
    let idleTimer = null;
    let idleIndex = -1;
    let touched = false;

    function stopIdle() {
        touched = true;
        clearInterval(idleTimer);
        idleTimer = null;
    }

    if (demoShell && document.documentElement.classList.contains('motion-ready') && 'IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            if (touched) return;
            if (entry.isIntersecting && idleTimer === null) {
                idleTimer = setInterval(() => {
                    if (document.hidden || guideRunning()) return;
                    idleIndex = (idleIndex + 1) % IDLE_THEMES.length;
                    applyTheme(IDLE_THEMES[idleIndex]);
                }, 3500);
            } else if (!entry.isIntersecting && idleTimer !== null) {
                clearInterval(idleTimer);
                idleTimer = null;
                if (!guideRunning()) applyTheme('site');
            }
        }, { threshold: 0.3 }).observe(demoShell);
    }

    document.querySelectorAll('.theme-btn').forEach((button) => {
        button.addEventListener('click', () => {
            stopIdle();
            applyTheme(button.dataset.theme);
        });
    });

    // Focus stops it too: nothing may flip aria-pressed under a keyboard or
    // screen-reader user who has just arrived at the buttons.
    document.querySelector('.theme-row')?.addEventListener('focusin', stopIdle);

    // ── The guides: real payloads for the real engine ─────────────────────

    const siteTour = {
        slug: 'tour-this-site', title: 'Tour this site', genre: 'walkthrough', version: 1,
        steps: [
            { key: 'hello', kind: 'instruction', playback: 'direct', title: 'This is Splain',
              instruction: 'This spotlight, this popover, this dot — the real playback engine, running on its own website. Every section eyebrow below is a live data-splain anchor, the product’s actual naming grammar.',
              selector: '[data-splain="hero"]', next: 'clothes' },
            { key: 'clothes', kind: 'instruction', playback: 'direct', title: 'It wears your clothes',
              instruction: 'After the tour: flip a theme and press “Play the walkthrough.” The popover you’re reading right now will re-dress itself from that app’s design tokens — the same absorption it does inside a Filament panel.',
              selector: '[data-splain="demo-app"]', popover_side: 'top', next: 'receipts' },
            { key: 'receipts', kind: 'instruction', playback: 'direct', title: 'Receipts, not promises',
              instruction: 'Every card here describes built, tested behavior — checked on every push across three PHP versions, three Filament majors, and two browser engines (Chromium and WebKit).',
              selector: '[data-splain="receipts"]', next: 'honest' },
            { key: 'honest', kind: 'instruction', playback: 'direct', title: 'The honest part',
              instruction: 'Splain states its own limits as a feature. If a claim on this site ever outruns the code, that’s a bug — report it like one.',
              selector: '[data-splain="honest-scope"]', next: 'start' },
            { key: 'start', kind: 'instruction', playback: 'direct', title: 'Where you’d start',
              instruction: 'The whole install is a composer require and three artisan commands — then splain:doctor tells you honestly whether everything is wired.',
              selector: '[data-splain="quickstart"]' },
        ],
    };

    const demoGuide = {
        slug: 'wear-your-clothes', title: 'The wears-your-clothes demo', genre: 'walkthrough', version: 1,
        steps: [
            { key: 'find', kind: 'instruction', playback: 'direct', title: 'Find the record',
              instruction: 'A guide meets users where they already are. Notice the popover: it’s wearing this app’s tokens — flip the theme mid-guide and watch it change clothes.',
              selector: '[data-splain="demo-search"]', next: 'scan' },
            { key: 'scan', kind: 'instruction', playback: 'direct', title: 'Read the table',
              instruction: 'Anchors are exact selectors on real elements — this table is data-splain="demo-table". When code removes an anchor a guide needs, the CI gate fails the build instead of letting the guide rot.',
              selector: '[data-splain="demo-table"]', next: 'act' },
            { key: 'act', kind: 'instruction', playback: 'direct', title: 'Take the action',
              instruction: 'In a real host, Splain waits for the user to actually do this — the guide advances on the click, and a cancelled dialog doesn’t fool it.',
              selector: '[data-splain="demo-new"]' },
        ],
    };

    SplainStandalone.mount({
        progress: { enabled: false },
        ui: UI,
        guides: [siteTour, demoGuide],
    });

    // ── Wiring ─────────────────────────────────────────────────────────────
    const startButton = document.querySelector('[data-tour-start]');
    startButton?.addEventListener('click', () => {
        applyTheme('site');           // the site tour wears the field manual
        window.Splain.start(siteTour);
    });

    const demoButton = document.querySelector('[data-demo-start]');
    demoButton?.addEventListener('click', () => {
        stopIdle();
        const active = document.querySelector('.theme-btn[aria-pressed="true"]');
        applyTheme(active?.dataset.theme ?? 'saas');   // demo wears the chosen host
        document.querySelector('[data-splain="demo-app"]')?.scrollIntoView({ block: 'center' });
        window.Splain.start(demoGuide);
    });
})();

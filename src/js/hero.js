/* The hero (spec §4.1, §4.4). Scales the stage frame; plays the once-per-session
   lamplit intro when the head gate set html.intro; then holds the rest state — the
   frame's guide step up, its host theme stepping once through the others (~4 s apart,
   while in view) and back, then resting. Also
   pulses the corner dot once when the hero first leaves the viewport. The visitor
   sets the pace: any input, scroll or resize ends the intro at once. */
(() => {
    'use strict';

    const html = document.documentElement;
    const hero = document.getElementById('hero');
    const stage = hero?.querySelector('[data-stage]');
    const frame = stage?.querySelector('iframe');

    if (!hero || !stage || !frame) {
        html.classList.remove('intro');
        return;
    }

    const motion = html.classList.contains('motion-ready');
    const CYCLE = ['saas', 'logistics', 'fintech']; // the stage's host themes, in turn
    const FRAME_WIDTH = 1040;
    let themeIndex = 0;

    // ── The stage: a fixed 1040×440 app, scaled to its column like a picture ──
    const fit = () => stage.style.setProperty('--k', String(stage.clientWidth / FRAME_WIDTH));
    fit();
    new ResizeObserver(fit).observe(stage);

    // The frame's API (hero-demo.html), once its engine has booted.
    const frameApi = () => frame.contentWindow?.heroDemo;
    const demoReady = new Promise((resolve) => {
        if (frameApi()) {
            resolve(frameApi());
            return;
        }
        frame.addEventListener('load', () => frameApi() && resolve(frameApi()));
    });

    const guideRunning = () => document.body.classList.contains('driver-active');

    // ── Rest state: the guide step stays up; while seen, the host re-dresses
    // through its themes once, back to the one it started in, then rests ──
    let resting = false;

    function restState() {
        if (resting) return;
        resting = true;
        demoReady.then((api) => api.play());
        if (!motion) return;
        let inView = false;
        let steps = 0;
        new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }, { threshold: 0.25 }).observe(stage);
        const cycle = setInterval(() => {
            if (!inView || document.hidden || guideRunning()) return;
            themeIndex = (themeIndex + 1) % CYCLE.length;
            demoReady.then((api) => api.setTheme(CYCLE[themeIndex]));
            if (++steps === CYCLE.length) clearInterval(cycle);
        }, 4000);
    }

    // ── The dot pulses once when the hero first leaves the viewport ──────
    function pulseDot() {
        const dot = document.querySelector('[data-splain-dot]');
        if (!dot) return;
        dot.classList.remove('dot-pulse');
        void dot.offsetWidth; // restart the pulse if one is mid-flight
        dot.classList.add('dot-pulse');
        setTimeout(() => dot.classList.remove('dot-pulse'), 1000);
    }

    if (motion) {
        let seen = false;
        const watch = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                seen = true;
            } else if (seen && !guideRunning()) {
                pulseDot();
                watch.disconnect();
            }
        });
        watch.observe(hero);
    }

    // ── The intro ────────────────────────────────────────────────────────
    const layer = document.querySelector('.lamp');

    // Past ~5.5 s the CSS failsafe has lifted (or is lifting) the veil — starting the
    // intro now would re-darken a page the visitor is already reading.
    if (!html.classList.contains('intro') || window.scrollY >= 40 || !window.Lamp || !layer || performance.now() > 5500) {
        html.classList.remove('intro');
        restState();
        return;
    }

    try {
        sessionStorage.setItem('lms:intro-seen', '1');
    } catch { /* the head gate only sets html.intro when storage works */ }

    const copy = hero.querySelector('.hero-copy');
    const caption = document.querySelector('.lamp-caption');
    const dot = document.querySelector('[data-splain-dot]');
    const lamp = window.Lamp.mount(layer, { start: hero.querySelector('h1') });
    const timers = [];
    const quit = new AbortController();
    let finished = false;

    function finish() {
        if (finished) return;
        finished = true;
        timers.forEach(clearTimeout);
        quit.abort();
        lamp.rest();
        caption?.classList.remove('is-on');
        html.classList.remove('intro');
        restState();
    }

    // A beat that throws ends the intro lit — never a page left in the dark.
    const at = (ms, beat) => timers.push(setTimeout(() => {
        try {
            beat();
        } catch (error) {
            finish();
            throw error;
        }
    }, ms));

    for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
        addEventListener(type, finish, { capture: true, passive: true, signal: quit.signal });
    }
    addEventListener('scroll', finish, { passive: true, signal: quit.signal });
    addEventListener('resize', finish, { signal: quit.signal });

    // Narrow or short screens get the simple version: headline → app → lit.
    const stageShown = stage.getBoundingClientRect().top < innerHeight - 80;
    const dotBeat = stageShown && innerWidth >= 720 && dot !== null && caption !== null;

    at(0, () => lamp.to(copy, { padX: 40, padY: 36, ms: 700 }));

    if (stageShown) {
        at(700, () => lamp.to(stage, { padX: 24, padY: 20, ms: 800 }));
        at(1200, () => demoReady.then((api) => api.play()));
        at(1900, () => demoReady.then((api) => {
            if (finished) return; // the visitor ended the intro before the frame was ready
            themeIndex = CYCLE.indexOf('fintech'); // indigo → green: the popover changes clothes
            api.setTheme('fintech');
        }));
    }

    if (dotBeat) {
        at(2800, () => lamp.to(dot, { padX: 90, padY: 60, ms: 600 }));
        at(3000, () => {
            pulseDot();
            caption.classList.add('is-on');
        });
        at(3900, () => caption.classList.remove('is-on'));
    }

    const litAt = stageShown ? 3600 : 1200;
    at(litAt, () => lamp.full(800));
    at(litAt + 1400, finish); // lit by +0.8 s; the dust lingers a moment, then rest
})();

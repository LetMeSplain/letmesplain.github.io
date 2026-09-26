/* The hero (spec §4.1, §4.4). Scales the stage frame and holds the rest state — the
   frame's guide step up, its host theme changing every ~4 s while in view — and
   pulses the corner dot once when the hero first leaves the viewport. */
(() => {
    'use strict';

    const html = document.documentElement;
    const hero = document.getElementById('hero');
    const stage = hero?.querySelector('[data-stage]');
    const frame = stage?.querySelector('iframe');

    if (!hero || !stage || !frame) return;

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

    // ── Rest state: the guide step stays up; the host re-dresses while seen ──
    let resting = false;

    function restState() {
        if (resting) return;
        resting = true;
        demoReady.then((api) => api.play());
        if (!motion) return;
        let inView = false;
        new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }, { threshold: 0.25 }).observe(stage);
        setInterval(() => {
            if (!inView || document.hidden || guideRunning()) return;
            themeIndex = (themeIndex + 1) % CYCLE.length;
            demoReady.then((api) => api.setTheme(CYCLE[themeIndex]));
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
            } else if (seen) {
                pulseDot();
                watch.disconnect();
            }
        });
        watch.observe(hero);
    }

    restState();
})();

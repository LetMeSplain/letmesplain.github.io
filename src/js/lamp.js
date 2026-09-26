/* The lamp (spec §5.2): a pool of warm light over a dark veil, a beam falling from
   above, and a little dust in the light. The layer and its veil are static markup in
   index.html (shown only under html.intro), so the veil is down at first paint;
   mount() adds the beam and the dust and takes over the pool. The veil and the dust
   read the pool from four custom properties on the layer — --lx/--ly (centre) and
   --rx/--ry (radii), in px, viewport coordinates. requestAnimationFrame runs only
   mid-tween. */

(() => {
    'use strict';

    const CLEAR = 0.56; // the veil is fully clear out to 56% of its ellipse
    const SOURCE_RISE = 170; // the beam's source hangs this far above the layer's top
    const MOTES = 26;
    const SVG = 'http://www.w3.org/2000/svg';
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    function mount(layer, { start } = {}) {
        const width = () => layer.clientWidth;
        const height = () => layer.clientHeight;

        const svg = document.createElementNS(SVG, 'svg');
        svg.setAttribute('class', 'lamp-beam');
        svg.setAttribute('viewBox', `0 0 ${width()} ${height()}`);
        svg.innerHTML = '<defs>'
            + '<linearGradient id="lamp-grad" x1="0" y1="0" x2="0" y2="1">'
            + '<stop offset="0" stop-color="#f4b764" stop-opacity="0"/>'
            + '<stop offset=".45" stop-color="#f4b764" stop-opacity=".06"/>'
            + '<stop offset="1" stop-color="#f4b764" stop-opacity=".15"/>'
            + '</linearGradient>'
            + '<filter id="lamp-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="12"/></filter>'
            + '</defs>'
            + '<polygon fill="url(#lamp-grad)" filter="url(#lamp-blur)" points="0,0 0,0 0,0"/>';
        const beam = svg.querySelector('polygon');

        const dust = document.createElement('div');
        dust.className = 'lamp-dust';
        for (let n = 0; n < MOTES; n++) {
            const mote = document.createElement('i');
            mote.style.left = `${(Math.random() * 100).toFixed(2)}%`;
            mote.style.top = `${(Math.random() * 100).toFixed(2)}%`;
            mote.style.setProperty('--dx', `${(Math.random() * 50 - 25).toFixed(1)}px`);
            mote.style.setProperty('--dy', `${(Math.random() * -52 + 8).toFixed(1)}px`);
            mote.style.setProperty('--t', `${(4 + Math.random() * 5).toFixed(2)}s`);
            mote.style.setProperty('--dl', `${(-Math.random() * 6).toFixed(2)}s`);
            mote.style.opacity = (0.3 + Math.random() * 0.55).toFixed(2);
            dust.append(mote);
        }

        layer.append(svg, dust);
        layer.classList.add('is-live'); // disarms the CSS failsafe: the script is in charge now

        const pool = { lx: width() / 2, ly: height() / 3, rx: 6, ry: 6 };
        if (start) {
            const box = start.getBoundingClientRect();
            pool.lx = box.left + box.width / 2;
            pool.ly = box.top + box.height / 2;
        }

        const paint = () => {
            layer.style.setProperty('--lx', `${pool.lx.toFixed(1)}px`);
            layer.style.setProperty('--ly', `${pool.ly.toFixed(1)}px`);
            layer.style.setProperty('--rx', `${pool.rx.toFixed(1)}px`);
            layer.style.setProperty('--ry', `${pool.ry.toFixed(1)}px`);
            const sx = width() / 2;
            const spread = pool.rx * 0.44;
            beam.setAttribute('points', `${sx - 12},${-SOURCE_RISE} ${sx + 12},${-SOURCE_RISE} `
                + `${(pool.lx + spread).toFixed(1)},${pool.ly.toFixed(1)} ${(pool.lx - spread).toFixed(1)},${pool.ly.toFixed(1)}`);
            beam.style.opacity = pool.rx > width() ? '0' : '1';
        };

        let frame = 0;
        let settle = null; // resolves the tween in flight

        const tween = (target, ms) => {
            cancelAnimationFrame(frame);
            settle?.();
            return new Promise((resolve) => {
                settle = resolve;
                const from = { ...pool };
                const t0 = performance.now();
                const step = (now) => {
                    const t = ms > 0 ? Math.min(1, (now - t0) / ms) : 1;
                    const e = ease(t);
                    for (const key of Object.keys(target)) pool[key] = from[key] + (target[key] - from[key]) * e;
                    paint();
                    if (t < 1) {
                        frame = requestAnimationFrame(step);
                    } else {
                        settle = null;
                        resolve();
                    }
                };
                if (ms > 0) frame = requestAnimationFrame(step);
                else step(t0);
            });
        };

        // A pool that holds an element's box (plus padding) wholly inside the clear zone.
        const aim = (element, padX, padY) => {
            const box = element.getBoundingClientRect();
            return {
                lx: box.left + box.width / 2,
                ly: box.top + box.height / 2,
                rx: (box.width / 2 + padX) / CLEAR,
                ry: (box.height / 2 + padY) / CLEAR,
            };
        };

        paint();

        return {
            to: (element, { padX = 24, padY = 20, ms = 700 } = {}) => tween(aim(element, padX, padY), ms),
            full: (ms = 800) => tween({ lx: width() / 2, ly: height() / 2, rx: width() * 1.5, ry: height() * 1.8 }, ms),
            rest: () => {
                cancelAnimationFrame(frame);
                settle?.();
                settle = null;
                layer.hidden = true;
            },
        };
    }

    window.Lamp = { mount };
})();

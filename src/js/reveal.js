/* Section entrances (spec §4.2): the first time a section's top passes ~70% of the
   viewport, a warm glow sweeps in behind its data-splain label and the heading warms
   to full ink — once per page view. Lit is the default style: only html.motion-ready
   (the head gate) enables the "before" state, so no-JS and reduced-motion visitors
   simply get the lit page. Body text is never dimmed. */
(() => {
    'use strict';

    if (!document.documentElement.classList.contains('motion-ready')) return;

    const sections = [...document.querySelectorAll('main section')].filter((section) => section.querySelector('.eyebrow'));

    if (!('IntersectionObserver' in window)) {
        sections.forEach((section) => section.classList.add('lit'));
        return;
    }

    for (const section of sections) {
        const sweep = document.createElement('span');
        sweep.className = 'sweep';
        sweep.setAttribute('aria-hidden', 'true');
        section.querySelector('.eyebrow').append(sweep);
    }

    // The root's bottom edge sits at 70% of the viewport, so a section lights when its
    // top crosses that line — even a section taller than the screen.
    const watch = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('lit');
            watch.unobserve(entry.target);
        }
    }, { rootMargin: '0px 0px -30% 0px' });

    sections.forEach((section) => watch.observe(section));
})();

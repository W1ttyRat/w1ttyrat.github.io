// Motion for the home page and the desktop-hub page: GSAP reveals, parallax, cursor spotlight, counters, marquee.
(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Cursor spotlight on cards (pure CSS variables, no GSAP needed).
    document.querySelectorAll('[data-spot]').forEach(el => {
        el.addEventListener('pointermove', e => {
            const r = el.getBoundingClientRect();
            el.style.setProperty('--mx', `${e.clientX - r.left}px`);
            el.style.setProperty('--my', `${e.clientY - r.top}px`);
        });
    });

    // Interactive HUD mock tabs (desktop-hub page).
    const tabs = document.querySelectorAll('.mock-side [role="tab"]');
    tabs.forEach(tab => tab.addEventListener('click', () => {
        tabs.forEach(t => t.setAttribute('aria-selected', t === tab));
        document.querySelectorAll('.mock-main [role="tabpanel"]').forEach(p =>
            p.classList.toggle('on', p.id === tab.getAttribute('aria-controls')));
        document.dispatchEvent(new CustomEvent('mock-tab', { detail: tab.getAttribute('aria-controls') }));
    }));

    if (reduce || !window.gsap) {
        document.querySelectorAll('[data-count]').forEach(el => el.textContent = el.dataset.count + (el.dataset.suffix || ''));
        return;
    }
    gsap.registerPlugin(ScrollTrigger);

    // Headline: split into words and slide each one up.
    document.querySelectorAll('[data-split]').forEach(h => {
        const words = h.textContent.trim().split(/\s+/);
        h.innerHTML = words.map(w => `<span class="w"><span>${w}</span></span>`).join(' ');
        gsap.from(h.querySelectorAll('.w span'), { yPercent: 110, rotate: 4, duration: 0.9, ease: 'power4.out', stagger: 0.07, delay: 0.15 });
    });

    // Scroll reveals: items that enter together are staggered.
    ScrollTrigger.batch('[data-reveal]', {
        start: 'top 88%',
        once: true,
        onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.09, overwrite: true }),
    });

    // Counters.
    document.querySelectorAll('[data-count]').forEach(el => {
        const end = +el.dataset.count, o = { v: 0 };
        ScrollTrigger.create({
            trigger: el, start: 'top 95%', once: true,
            onEnter: () => gsap.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v) + (el.dataset.suffix || ''); } }),
        });
    });

    // Marquee.
    const track = document.querySelector('.marquee .track');
    if (track) {
        const loop = gsap.to(track, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
        ScrollTrigger.create({ trigger: track, onUpdate: s => gsap.to(loop, { timeScale: 1 + Math.abs(s.getVelocity()) / 400, duration: 0.3, overwrite: true }) });
    }

    // Parallax on the featured media and the ambient glow.
    gsap.utils.toArray('.feat-media > *').forEach(m =>
        gsap.fromTo(m, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: m.parentElement, scrub: true } }));
    gsap.utils.toArray('.glow i').forEach((g, i) =>
        gsap.to(g, { y: (i + 1) * -140, ease: 'none', scrollTrigger: { scrub: 1, start: 0, end: 'max' } }));

    // Magnetic buttons.
    document.querySelectorAll('.magnetic').forEach(b => {
        const x = gsap.quickTo(b, 'x', { duration: 0.4, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: 0.4, ease: 'power3' });
        b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.25); y((e.clientY - r.top - r.height / 2) * 0.35); });
        b.addEventListener('pointerleave', () => { x(0); y(0); });
    });
})();

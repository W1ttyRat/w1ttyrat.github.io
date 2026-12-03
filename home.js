// Home page motion: loud hero (needle field that follows the cursor, flipping letters that scatter on scroll),
// Tallinn readout, ruler rail with the current section, shutter reveals on featured media, word-by-word
// section titles, a cycling contact line and a gentle 3D card tilt. Runs before site.js.
(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(pointer: fine)').matches;
    const h1 = document.querySelector('.hero h1');
    if (reduce || !window.gsap) return;
    gsap.registerPlugin(ScrollTrigger);
    const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

    // Hero: needle field that follows the cursor, 3D letter flip-in, colour wave on keywords,
    // scribble under "games.", letters that flip on hover and scatter as the hero scrolls away.
    const loudHero = () => {
        const hero = document.querySelector('.hero');
        hero.classList.add('loud');

        // needle field: a grid of short lines that all point at the cursor (or a wandering point when idle)
        const cv = el('<canvas class="field" aria-hidden="true"></canvas>');
        hero.prepend(cv);
        const g = cv.getContext('2d'), gap = 30, m = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, ripples = [];
        let W = 0, H = 0, dpr = 1, on = true, lastMove = -1e4;
        const size = () => { dpr = Math.min(devicePixelRatio, 2); W = cv.offsetWidth; H = cv.offsetHeight; cv.width = W * dpr; cv.height = H * dpr; };
        size(); addEventListener('resize', size);
        const local = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
        addEventListener('pointermove', e => { Object.assign(aim, local(e)); lastMove = performance.now(); });
        hero.addEventListener('pointerdown', e => ripples.push({ ...local(e), r: 0 }));
        new IntersectionObserver(([e]) => on = e.isIntersecting).observe(cv);
        const draw = t => {
            requestAnimationFrame(draw);
            if (!on) return;
            if (t - lastMove > 2500) { aim.x = W * (0.5 + 0.32 * Math.sin(t / 2300)); aim.y = H * (0.45 + 0.3 * Math.sin(t / 1700)); }
            m.x += (aim.x - m.x) * 0.08; m.y += (aim.y - m.y) * 0.08;
            ripples.forEach(r => r.r += 9);
            while (ripples.length && ripples[0].r > Math.max(W, H)) ripples.shift();
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            g.clearRect(0, 0, W, H);
            g.lineCap = 'round';
            for (let y = gap / 2; y < H; y += gap) for (let x = gap / 2; x < W; x += gap) {
                const dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
                let f = Math.max(0, 1 - d / 380);
                ripples.forEach(r => { const k = Math.hypot(r.x - x, r.y - y) - r.r; f = Math.min(1.6, f + Math.exp(-k * k / 900)); });
                const len = 3 + f * 13, cx = Math.cos(a) * len / 2, cy = Math.sin(a) * len / 2;
                // colour drifts from blue to teal to gold as needles get closer
                g.strokeStyle = f > 0.66 ? `rgba(255,207,63,${0.35 + f * 0.4})` : f > 0.3 ? `rgba(79,209,197,${0.2 + f * 0.6})` : `rgba(124,156,255,${0.1 + f * 0.6})`;
                g.lineWidth = 1 + f * 1.2;
                g.beginPath(); g.moveTo(x - cx, y - cy); g.lineTo(x + cx, y + cy); g.stroke();
            }
        };
        requestAnimationFrame(draw);

        // headline: chars inside unbreakable words, keywords get a travelling colour wave
        const text = h1.textContent.trim();
        h1.setAttribute('aria-label', text);
        let i = 0;
        h1.innerHTML = text.split(/\s+/).map(w => `<span class="wd${['I', 'build', 'and'].includes(w) ? '' : ' key'}" aria-hidden="true">${[...w].map(c => `<span class="ch" style="--i:${i++}">${c}</span>`).join('')}</span>`).join(' ');
        const chs = [...h1.querySelectorAll('.ch')];
        const last = h1.lastElementChild;
        last.append(el('<svg class="scrib" viewBox="0 0 200 24" preserveAspectRatio="none"><path pathLength="1" d="M3 15 C 40 5, 70 21, 108 11 S 168 4, 197 14 M20 20 C 70 14, 120 22, 180 17"/></svg>'));

        gsap.timeline({ delay: 0.1 })
            .from(chs, { yPercent: 110, rotationX: -95, opacity: 0, transformOrigin: '50% 100% -30px', duration: 1.1, ease: 'expo.out', stagger: 0.028 })
            .to(last.querySelector('.scrib path'), { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' }, '-=0.4')
            .add(() => {
                // letters scatter upward as the hero scrolls out, and come back on the way down
                gsap.to(chs, {
                    yPercent: () => -gsap.utils.random(60, 260), xPercent: () => gsap.utils.random(-60, 60), rotation: () => gsap.utils.random(-70, 70), opacity: 0,
                    ease: 'none', stagger: { each: 0.012, from: 'random' },
                    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 15%', scrub: 0.8 },
                });
                // a letter does a full flip when the cursor touches it
                chs.forEach(c => c.addEventListener('pointerenter', () => {
                    if (!gsap.isTweening(c)) gsap.fromTo(c, { rotationX: 0 }, { rotationX: 360, duration: 0.7, ease: 'power3.out' });
                }));
            });

        // lede words sharpen in one by one
        const lede = hero.querySelector('.lede');
        lede.innerHTML = lede.textContent.trim().split(/\s+/).map(w => `<span class="lw">${w}</span>`).join(' ');
        gsap.from(lede.querySelectorAll('.lw'), { opacity: 0, y: 10, filter: 'blur(8px)', duration: 0.7, ease: 'power3.out', stagger: 0.018, delay: 0.9 });
        // yPercent, not y: the magnetic hover in site.js owns x/y on these buttons
        gsap.fromTo('.hero .hero-actions .btn', { yPercent: 60, opacity: 0, scale: 0.9 }, { yPercent: 0, opacity: 1, scale: 1, duration: 0.8, ease: 'back.out(2.2)', stagger: 0.08, delay: 1.4 });

        // the rest of the hero drifts at different speeds as it scrolls away
        gsap.to('.hero .lede', { yPercent: -45, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.hero .stats', { yPercent: -90, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.hero .scrib', { opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: '30% top', scrub: true } });
        gsap.to(cv, { opacity: 0, scale: 1.15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    };

    const page = () => {
        loudHero();

        // live readout under the status pill
        const ro = el('<span class="readout mono" aria-hidden="true"></span>');
        document.querySelector('.hero .pill').after(ro);
        const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Tallinn', hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const tick = () => ro.textContent = `59.437 N  24.754 E  ${fmt.format(new Date())} Tallinn`;
        tick(); setInterval(tick, 1000);

        // ruler rail with the current section name
        const rail = el('<div class="rail" aria-hidden="true"><div class="ticks"></div><span class="needle"></span><b><span>Intro</span></b><i>000</i></div>');
        document.body.append(rail);
        const ticks = rail.querySelector('.ticks'), label = rail.querySelector('b span'), pct = rail.querySelector('i');
        const setLabel = t => {
            if (label.textContent === t) return;
            gsap.timeline().to(label, { yPercent: -110, duration: 0.18, ease: 'power2.in' })
                .add(() => { label.textContent = t; }).fromTo(label, { yPercent: 110 }, { yPercent: 0, duration: 0.3, ease: 'power3.out' });
        };
        ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => { ticks.style.transform = `translateY(${-s.progress * 60}%)`; pct.textContent = String(Math.round(s.progress * 100)).padStart(3, '0'); } });
        [['#top', 'Intro'], ['#work', 'Work'], ['#projects', 'Projects'], ['#stack', 'Stack'], ['#contact', 'Contact']].forEach(([sel, name], i, arr) =>
            ScrollTrigger.create({ trigger: sel, start: 'top 50%', end: 'bottom 50%', onToggle: s => s.isActive && setLabel(name), onLeaveBack: () => i && setLabel(arr[i - 1][1]) }));

        // featured media opens like a shutter as it scrolls in
        gsap.utils.toArray('.feat-media').forEach(m => gsap.fromTo(m, { clipPath: 'inset(14% 12% 14% 12% round 28px)' },
            { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: m, start: 'top 98%', end: 'top 40%', scrub: 0.6 } }));

        // section titles rise word by word
        document.querySelectorAll('.sec-head h2').forEach(h => {
            h.innerHTML = h.textContent.trim().split(/\s+/).map(w => `<span class="w"><span>${w}</span></span>`).join(' ');
            gsap.from(h.querySelectorAll('.w span'), { yPercent: 110, duration: 0.8, ease: 'power4.out', stagger: 0.06, scrollTrigger: { trigger: h, start: 'top 88%' } });
        });

        // contact line cycles what we could build
        const g = document.querySelector('.contact .grad');
        const words = ['something', 'a game', 'a desktop app', 'a tool', 'something'];
        let k = 0;
        g.classList.add('slot');
        setInterval(() => {
            k = (k + 1) % (words.length - 1);
            gsap.timeline().to(g, { yPercent: -60, opacity: 0, duration: 0.25, ease: 'power2.in' })
                .add(() => { g.textContent = words[k]; }).fromTo(g, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'back.out(2)' });
        }, 2600);

        // gentle 3D tilt on cards
        if (fine) document.querySelectorAll('.bento .card, .feat').forEach(c => {
            gsap.set(c, { transformPerspective: 1000 });
            const rx = gsap.quickTo(c, 'rotationX', { duration: 0.5, ease: 'power3' }), ry = gsap.quickTo(c, 'rotationY', { duration: 0.5, ease: 'power3' });
            const max = c.classList.contains('feat') ? 2 : 5;
            c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * max * 2); rx(-((e.clientY - r.top) / r.height - 0.5) * max * 2); });
            c.addEventListener('pointerleave', () => { rx(0); ry(0); });
        });
    };

    page();
})();

// Small looping animated scenes, one per project card. Each scene builds its own DOM (or canvas)
// and advances one "step" at a time while it is on screen; hovering the card speeds it up.
(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rnd = (a, b) => a + Math.random() * (b - a) | 0;
    const pick = a => a[Math.random() * a.length | 0];
    const pop = (el, s = 1.25) => el.animate([{ transform: 'scale(1)' }, { transform: `scale(${s})` }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
    const S = {};

    // Driftlands: pixel island. A player walks to trees and chops them, a drill mines ore, stumps grow back.
    S.driftlands = {
        every: 130, still: 0,
        init(el) {
            const c = document.createElement('canvas');
            c.width = 48; c.height = 64;
            el.innerHTML = '<b class="hud">wood <i>0</i> ore <i>0</i></b>';
            el.prepend(c);
            return {
                g: c.getContext('2d'), hud: el.querySelectorAll('.hud i'), f: 0, wood: 0, ore: 0, chop: 0, tgt: null, pops: [],
                p: { x: 20, y: 44 },
                trees: [[1, 1], [4, 0], [0, 4], [4, 4], [2, 6]].map(([x, y]) => ({ x, y, t: 0 })),
                rock: { x: 2, y: 2 },
            };
        },
        step(s) {
            const { g, p, trees, rock } = s, px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
            s.f++;
            // logic: regrow, pick target, walk, chop
            trees.forEach(t => t.t > 0 && t.t--);
            if (!s.tgt || s.tgt.t > 0) s.tgt = trees.filter(t => !t.t).sort((a, b) => Math.hypot(a.x * 8 - p.x, a.y * 8 + 8 - p.y) - Math.hypot(b.x * 8 - p.x, b.y * 8 + 8 - p.y))[0];
            const t = s.tgt;
            if (t) {
                const tx = t.x * 8 + 2, ty = t.y * 8 + 9, dx = Math.sign(tx - p.x), dy = Math.sign(ty - p.y);
                if (dx || dy) { p.x += dx; p.y += dy; s.chop = 0; }
                else if (++s.chop > 6) { t.t = 70; s.wood++; s.chop = 0; s.pops.push({ x: t.x * 8 + 3, y: t.y * 8 + 2, c: '#c58b4a', l: 8 }); }
            }
            if (s.f % 14 === 0) { s.ore++; s.pops.push({ x: rock.x * 8 + 3, y: rock.y * 8, c: '#9fb8d8', l: 8 }); }
            // draw
            for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) px(x * 8, y * 8, 8, 8, (x + y) % 2 ? '#2f7a3d' : '#2b7038');
            [[3, 5], [21, 13], [37, 29], [11, 37], [29, 45], [5, 21]].forEach(([x, y]) => px(x, y, 1, 2, '#3f9a4c'));
            for (let x = 0; x < 48; x++) px(x, 59 + ((x + (s.f >> 1)) % 7 === 0 ? 0 : 1), 1, 6, (x + s.f) % 9 === 0 ? '#7fc4ef' : '#2a6fb0');
            px(0, 57, 48, 2, '#e3cf8f');
            // rock with drill
            px(rock.x * 8, rock.y * 8 + 2, 8, 6, '#7d8794'); px(rock.x * 8 + 1, rock.y * 8 + 1, 6, 2, '#98a3b0');
            px(rock.x * 8 + 2, rock.y * 8 - 2, 4, 3, '#f5c542'); px(rock.x * 8 + 3 + (s.f % 2), rock.y * 8 + 1, 1, 2, '#3b3b3b');
            trees.forEach(tr => {
                const x = tr.x * 8, y = tr.y * 8, sh = tr === t && s.chop ? (s.chop % 2 ? 1 : -1) : 0;
                if (!tr.t) { px(x + 3, y + 5, 2, 3, '#6b4423'); px(x + 1 + sh, y, 6, 5, '#1f5c2a'); px(x + 2 + sh, y + 1, 3, 2, '#3fa34d'); }
                else if (tr.t < 18) { px(x + 3, y + 6, 2, 2, '#6b4423'); px(x + 2, y + 4, 4, 2, '#3fa34d'); }
                else px(x + 3, y + 6, 2, 2, '#8a5a30');
            });
            // player: hair, face, shirt, legs, axe when chopping
            px(p.x, p.y - 7, 3, 1, '#3b2a1a'); px(p.x, p.y - 6, 3, 2, '#f1c27d'); px(p.x, p.y - 4, 3, 3, '#ff8a5b');
            px(p.x + (s.f % 2), p.y - 1, 1, 1, '#2a2a3a'); px(p.x + 2 - (s.f % 2), p.y - 1, 1, 1, '#2a2a3a');
            if (s.chop) px(p.x + 3, p.y - (s.chop % 2 ? 7 : 5), 1, 3, '#d9d9d9');
            s.pops = s.pops.filter(o => (px(o.x, o.y - (8 - o.l), 2, 2, o.c), --o.l > 0));
            s.hud[0].textContent = s.wood; s.hud[1].textContent = s.ore;
        },
    };

    // Gladiator: two players take turns on a board, each move travels over the "socket" wire.
    S.gladiator = {
        every: 1000, still: 1,
        init(el) {
            el.innerHTML = '<div class="gb"></div><div class="wire"><span>P1</span><i></i><span>P2</span></div><b class="turn">turn 1</b>';
            const gb = el.querySelector('.gb');
            for (let i = 0; i < 28; i++) gb.append(document.createElement('span'));
            const toks = [0, 1].map(k => { const t = document.createElement('em'); t.className = 'tok t' + k; t.innerHTML = '<u></u>'; gb.append(t); return t; });
            const s = { gb, toks, pos: [[0, 3], [6, 0]], pkt: el.querySelector('.wire i'), turn: el.querySelector('.turn') };
            toks.forEach((t, k) => this.place(s, k));
            return s;
        },
        place(s, k) { const [x, y] = s.pos[k]; s.toks[k].style.transform = `translate(${x * 100}%, ${y * 100}%)`; },
        step(s, n) {
            const k = n % 2, [x, y] = s.pos[k], o = s.pos[1 - k];
            const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b])
                .filter(([a, b]) => a >= 0 && a < 7 && b >= 0 && b < 4 && !(a === o[0] && b === o[1]));
            // drift toward the other player so they meet and "fight"
            opts.sort((a, b) => Math.hypot(a[0] - o[0], a[1] - o[1]) - Math.hypot(b[0] - o[0], b[1] - o[1]) + (Math.random() - 0.5) * 3);
            s.pos[k] = opts[0];
            this.place(s, k);
            s.toks[k].firstChild.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-55%)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.4,1)' });
            const cell = s.gb.children[s.pos[k][1] * 7 + s.pos[k][0]];
            cell.animate([{ background: 'var(--accent)' }, { background: '' }], { duration: 700 });
            s.pkt.animate([{ left: k ? '78%' : '22%', opacity: 0 }, { opacity: 1, offset: 0.15 }, { left: k ? '22%' : '78%', opacity: 1 }], { duration: 520, easing: 'ease-in-out', fill: 'forwards' });
            s.turn.textContent = `turn ${n + 2} / P${2 - k}`;
            if (Math.abs(s.pos[0][0] - s.pos[1][0]) + Math.abs(s.pos[0][1] - s.pos[1][1]) === 1)
                s.toks[1 - k].animate([{ translate: '0 0' }, { translate: '8% 0' }, { translate: '-8% 0' }, { translate: '0 0' }], { duration: 260, delay: 300 });
        },
    };

    // Inspection booking: a cursor books free slots in a month view.
    S.inspection = {
        every: 1100, still: 6,
        init(el) {
            el.innerHTML = '<div class="cal"><b>December</b><div class="days"></div></div><svg class="cur" viewBox="0 0 12 16"><path d="M1 1v13l3.5-3.2L7 15l2-1-2.4-4.2H11z"/></svg><span class="bk">0 booked</span>';
            const days = el.querySelector('.days');
            for (let i = 1; i <= 28; i++) days.insertAdjacentHTML('beforeend', `<i${i % 7 === 6 || i % 7 === 0 ? ' class="we"' : ''}>${i}</i>`);
            return { el, cells: [...days.children], cur: el.querySelector('.cur'), bk: el.querySelector('.bk'), count: 0 };
        },
        step(s) {
            const free = s.cells.filter(c => !c.classList.contains('on') && !c.classList.contains('we'));
            if (s.count >= 9 || !free.length) { s.cells.forEach(c => c.classList.remove('on')); s.count = 0; s.bk.textContent = '0 booked'; return; }
            const c = pick(free), a = s.el.getBoundingClientRect(), b = c.getBoundingClientRect();
            s.cur.style.transform = `translate(${b.left - a.left + b.width * 0.55}px, ${b.top - a.top + b.height * 0.45}px)`;
            setTimeout(() => {
                c.classList.add('on'); s.count++;
                s.bk.textContent = `${s.count} booked`;
                s.cur.animate([{ scale: 1 }, { scale: 0.8 }, { scale: 1 }], { duration: 200 });
            }, reduce ? 0 : 520);
        },
    };

    // Arena RPG: a server-side fight replayed round by round.
    S.arena = {
        every: 950, still: 4,
        init(el) {
            el.innerHTML = '<div class="fx"><div><b>You</b><span class="hp"><i></i></span></div><div><b>Brute</b><span class="hp"><i></i></span></div></div><ol class="log"></ol>';
            return { names: ['You', 'Brute'], hp: [100, 100], r: 0, over: false, bars: el.querySelectorAll('.hp i'), who: el.querySelectorAll('.fx b'), log: el.querySelector('.log') };
        },
        line(s, html, cls = '') { const li = document.createElement('li'); li.className = cls; li.innerHTML = html; s.log.append(li); while (s.log.children.length > 4) s.log.firstChild.remove(); },
        step(s) {
            if (s.over) { s.hp = [100, 100]; s.r = 0; s.over = false; s.log.innerHTML = ''; s.bars.forEach(b => b.style.transform = ''); this.line(s, '<em>new fight</em>'); return; }
            const a = s.r % 2, d = 1 - a, crit = Math.random() < 0.22, dmg = rnd(9, 20) * (crit ? 2 : 1);
            s.r++;
            s.hp[d] = Math.max(0, s.hp[d] - dmg);
            s.bars[d].style.transform = `scaleX(${s.hp[d] / 100})`;
            s.who[d].animate([{ translate: '0' }, { translate: '3px' }, { translate: '-3px' }, { translate: '0' }], { duration: 220 });
            this.line(s, `R${Math.ceil(s.r / 2)} ${s.names[a]} hits <u>-${dmg}</u>${crit ? ' <em>crit</em>' : ''}`);
            if (!s.hp[d]) { s.over = true; this.line(s, `${s.names[d]} is down`, 'win'); }
        },
    };

    // Webstore: products fly into the cart, then checkout goes through.
    S.webstore = {
        every: 900, still: 0,
        init(el) {
            el.innerHTML = '<div class="items"><i class="a"></i><i class="b"></i><i class="c"></i></div><div class="cart"><svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h11L21 8H7"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/></svg><b>0</b></div><span class="sum">0.00</span><span class="pay">Checkout</span>';
            return { el, items: el.querySelectorAll('.items i'), cart: el.querySelector('.cart'), badge: el.querySelector('.cart b'), sum: el.querySelector('.sum'), pay: el.querySelector('.pay'), total: 0 };
        },
        step(s, n) {
            const ph = n % 6, prices = [12.9, 24, 8.5];
            if (ph < 3) {
                const it = s.items[ph], a = it.getBoundingClientRect(), b = s.cart.getBoundingClientRect(), r = s.el.getBoundingClientRect();
                const fly = it.cloneNode();
                fly.className += ' fly';
                Object.assign(fly.style, { left: a.left - r.left + 'px', top: a.top - r.top + 'px', width: a.width + 'px', height: a.height + 'px' });
                s.el.append(fly);
                const dx = b.left - a.left + b.width / 2 - a.width / 2, dy = b.top - a.top;
                fly.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${dx * 0.5}px, ${dy - 40}px) scale(.8) rotate(-12deg)` }, { transform: `translate(${dx}px, ${dy}px) scale(.3)`, opacity: 0.2 }], { duration: 620, easing: 'cubic-bezier(.5,0,.6,1)' }).onfinish = () => {
                    fly.remove(); s.total += prices[ph];
                    s.badge.textContent = ph + 1; s.sum.textContent = s.total.toFixed(2); pop(s.cart);
                };
            } else if (ph === 3) { s.pay.textContent = 'Paying'; s.pay.className = 'pay busy'; }
            else if (ph === 4) { s.pay.textContent = 'Paid'; s.pay.className = 'pay ok'; pop(s.pay, 1.12); }
            else { s.total = 0; s.badge.textContent = 0; s.sum.textContent = '0.00'; s.pay.textContent = 'Checkout'; s.pay.className = 'pay'; }
        },
    };

    // Licence plate reader: a car approaches, the box locks on, characters decode, plate is checked against a list.
    S.plate = {
        every: 800, still: 4,
        init(el) {
            el.innerHTML = '<span class="cam">CAM 02 <i></i> REC</span><div class="car"><i class="ws"></i><i class="hl"></i><i class="hl r"></i><span class="pl">--- ---</span></div><b class="tag"></b>';
            return { car: el.querySelector('.car'), pl: el.querySelector('.pl'), tag: el.querySelector('.tag'), txt: '', timer: 0 };
        },
        step(s, n) {
            const ph = n % 6, L = 'ABCDEFGHJKLMNPRSTUVXYZ', D = '0123456789';
            if (ph === 0) {
                s.txt = Array.from({ length: 3 }, () => pick(D)).join('') + ' ' + Array.from({ length: 3 }, () => pick(L)).join('');
                s.car.className = 'car in'; s.pl.textContent = '--- ---'; s.tag.className = 'tag';
            } else if (ph === 1) s.car.classList.add('lock');
            else if (ph === 2) {
                let k = 0;
                clearInterval(s.timer);
                s.timer = setInterval(() => {
                    k++;
                    s.pl.textContent = [...s.txt].map((ch, i) => ch === ' ' ? ' ' : i < k / 2 ? ch : pick(i < 3 ? D : L)).join('');
                    if (k > 14) clearInterval(s.timer);
                }, reduce ? 0 : 45);
            } else if (ph === 3) {
                const ok = Math.random() < 0.5;
                s.tag.textContent = ok ? 'on list' : 'unknown'; s.tag.className = 'tag show ' + (ok ? 'ok' : 'no');
            } else if (ph === 5) { s.car.className = 'car out'; s.tag.className = 'tag'; }
        },
    };

    // Attendance: a week of classes fills in column by column.
    S.attendance = {
        every: 600, still: 6,
        init(el) {
            el.innerHTML = '<div class="att"></div><span class="pct">present <b>0%</b></span>';
            const g = el.querySelector('.att');
            for (let i = 0; i < 40; i++) g.append(document.createElement('i'));
            return { cells: [...g.children], pct: el.querySelector('.pct b'), col: 0, yes: 0, all: 0 };
        },
        step(s) {
            if (s.col === 8) { s.cells.forEach(c => c.className = ''); s.col = s.yes = s.all = 0; s.pct.textContent = '0%'; return; }
            for (let r = 0; r < 5; r++) {
                const ok = Math.random() < 0.86, c = s.cells[r * 8 + s.col];
                c.className = ok ? 'y' : 'n'; c.style.transitionDelay = r * 50 + 'ms';
                s.yes += ok; s.all++;
            }
            s.col++;
            s.pct.textContent = Math.round(s.yes / s.all * 100) + '%';
        },
    };

    // Library: pages of books come and go as the REST call pages through them.
    S.library = {
        every: 1700, still: 1,
        init(el) {
            el.innerHTML = '<code class="req"></code><div class="shelf"></div><div class="shelf"></div><span class="pg"><i></i><i></i><i></i><i></i></span>';
            const s = { shelves: el.querySelectorAll('.shelf'), req: el.querySelector('.req'), dots: el.querySelectorAll('.pg i') };
            this.fill(s, 0);
            return s;
        },
        fill(s, page) {
            s.req.textContent = `GET /books?page=${page + 1}`;
            s.dots.forEach((d, i) => d.classList.toggle('on', i === page));
            s.shelves.forEach((sh, k) => {
                sh.innerHTML = '';
                for (let i = 0; i < 7; i++) {
                    const b = document.createElement('i');
                    b.style.cssText = `height:${rnd(55, 96)}%;width:${rnd(9, 15)}px;--m:${rnd(25, 85)}%`;
                    if (Math.random() < 0.18) b.style.rotate = '-8deg';
                    sh.append(b);
                    if (!reduce) b.animate([{ transform: 'translateY(-130%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: (k * 7 + i) * 35, easing: 'cubic-bezier(.3,1.4,.6,1)', fill: 'backwards' });
                }
            });
        },
        step(s, n) {
            const books = [...s.shelves].flatMap(sh => [...sh.children]);
            books.forEach((b, i) => b.animate([{ transform: 'none' }, { transform: 'translateX(-160%)', opacity: 0 }], { duration: 300, delay: i * 18, fill: 'forwards', easing: 'ease-in' }));
            setTimeout(() => this.fill(s, (n + 1) % 4), reduce ? 0 : 520);
        },
    };

    // Watch Next: posters filter by genre, watched ones drop out and new ones come in.
    S.watch = {
        every: 1300, still: 2,
        G: ['sci-fi', 'drama', 'horror', 'comedy'],
        init(el) {
            el.innerHTML = '<div class="chips"></div><div class="posters"></div>';
            const chips = el.querySelector('.chips'), ps = el.querySelector('.posters');
            ['all', ...this.G].forEach(g => chips.insertAdjacentHTML('beforeend', `<i>${g}</i>`));
            for (let i = 0; i < 6; i++) ps.append(this.poster());
            return { chips: [...chips.children], ps };
        },
        poster() { const p = document.createElement('i'); p.dataset.g = pick(this.G); return p; },
        step(s, n) {
            const f = n % 5, g = f ? this.G[f - 1] : null;
            s.chips.forEach((c, i) => c.classList.toggle('on', i === f));
            const ps = [...s.ps.children];
            ps.forEach(p => p.classList.toggle('off', !!g && p.dataset.g !== g));
            if (f === 0 && n) {
                const w = pick(ps);
                w.classList.add('seen');
                setTimeout(() => { const np = this.poster(); w.replaceWith(np); np.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.3,1.5,.6,1)' }); }, reduce ? 0 : 700);
            }
        },
    };

    const live = [];
    document.querySelectorAll('[data-scene]').forEach(el => {
        const sc = S[el.dataset.scene];
        if (!sc) return;
        const st = sc.init(el), o = { sc, st, n: 0, acc: 0, vis: false, fast: false };
        if (reduce) { for (let i = 0; i < Math.max(sc.still, 1); i++) sc.step(st, o.n++); return; }
        new IntersectionObserver(([e]) => o.vis = e.isIntersecting).observe(el);
        const card = el.closest('.card');
        card.addEventListener('pointerenter', () => o.fast = true);
        card.addEventListener('pointerleave', () => o.fast = false);
        live.push(o);
    });
    let last = performance.now();
    const loop = t => {
        const dt = Math.min(t - last, 100);
        last = t;
        live.forEach(o => {
            if (!o.vis) return;
            o.acc += dt * (o.fast ? 1.7 : 1);
            if (o.acc >= o.sc.every) { o.acc = 0; o.sc.step(o.st, o.n++); }
        });
        requestAnimationFrame(loop);
    };
    if (live.length) requestAnimationFrame(loop);
})();

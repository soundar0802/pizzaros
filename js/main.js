/* starts once the header and footer are in the page */
window.includesReady.then(function () {
    'use strict';

    var root = document.documentElement;
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
    var lerp = function (a, b, t) { return a + (b - a) * t; };
    var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W = window.innerWidth;
    var H = window.innerHeight;

    root.style.setProperty('--vh', H / 100 + 'px');

    /* ---------- Built markup ---------- */

    $$('.stars').forEach(function (el) {
        var count = Number(el.dataset.stars) || 5;
        var star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.700 7.300.800-5.500 4.900 1.600 7.200L12 17.700l-6.500 3.700 1.600-7.200L1.600 9.300l7.300-.800z"/></svg>';
        el.innerHTML = new Array(count + 1).join(star);
        el.setAttribute('role', 'img');
        el.setAttribute('aria-label', count + ' out of 5 stars');
    });

    $$('.lid-out').forEach(function (el) {
        el.innerHTML = '<img src="images/pizzarros-logo.webp" width="520" height="515" alt="" loading="lazy">';
    });

    var slices = $$('.slice');
    slices.forEach(function (el) {
        el.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 1000 1000" aria-hidden="true"><path d="M500 478 L270 79.600 A460 460 0 0 1 730 79.600 Z"/><circle cx="500" cy="195" r="124"/></svg>');
    });

    /* ---------- Mobile menu ---------- */

    var header = $('.site-header') || document.createElement('header');
    var menuBtn = $('.menu-btn') || document.createElement('button');
    var lenis = null;

    function setMenu(open) {
        header.classList.toggle('menu-open', open);
        menuBtn.setAttribute('aria-expanded', open);
        menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        if (lenis) { lenis[open ? 'stop' : 'start'](); }
    }
    menuBtn.addEventListener('click', function () { setMenu(!header.classList.contains('menu-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setMenu(false); } });

    if (!window.gsap || !window.ScrollTrigger) { root.classList.remove('loading'); return; }

    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    root.classList.add('js');
    root.classList.toggle('calm', calm);

    /* ---------- Smooth scroll ---------- */

    if (window.Lenis && !calm) {
        lenis = new Lenis({ lerp: 0.11, syncTouch: true });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
        gsap.ticker.lagSmoothing(0);
    }

    $$('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
            var target = $(a.getAttribute('href'));
            if (!target) { return; }
            e.preventDefault();
            setMenu(false);
            if (lenis) { lenis.scrollTo(target, { duration: 1.6 }); } else { target.scrollIntoView(); }
        });
    });

    /* ---------- Header: stays at the top of the page, each item's colour follows what is behind it ---------- */

    var items = $$('.nav-phone, .site-nav .order, .menu-btn');

    var toTop = $('.to-top');
    var crust = $$('.crust path', toTop);

    function updateToTop(y) {
        var show = y > H * 0.9;
        toTop.classList.toggle('is-on', show);
        if (!show) { return; }
        var done = y / (root.scrollHeight - window.innerHeight);
        crust.forEach(function (p, i) { p.classList.toggle('is-on', done >= (i + 1) / 6 - 0.01); });
        var r = toTop.getBoundingClientRect();
        toTop.classList.toggle('on-dark', isDark(r.left + r.width / 2, r.top + r.height / 2));
    }

    function updateHeader(y) {
        if (header.classList.contains('menu-open')) { return; }
        if (y > 160) { return; }
        items.forEach(function (el) {
            var r = el.getBoundingClientRect();
            if (r.width) { el.classList.toggle('on-dark', isDark(r.left + r.width / 2, r.top + r.height / 2)); }
        });
    }

    /* looks at what is really behind a point, so menu text always contrasts */
    function isDark(x, y) {
        var stack = document.elementsFromPoint(x, y);
        for (var i = 0; i < stack.length; i++) {
            var el = stack[i];
            if (header.contains(el) || toTop.contains(el) || el.tagName === 'IMG') { continue; }
            var style = getComputedStyle(el);
            var c = (el instanceof SVGElement ? style.fill : style.backgroundColor).match(/[0-9.]+/g);
            if (!c || c.length < 3 || (c.length > 3 && Number(c[3]) < 0.5)) { continue; }
            return c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114 < 110;
        }
        return false;
    }

    /* ---------- 1. Hero ---------- */

    var hero = $('.hero');
    var disc = $('.hero-disc');
    var h1 = $('.hero h1');
    var lines = $$('.line', h1).map(function (el) {
        var text = el.textContent.trim();
        el.textContent = '';
        var chars = text.split('').map(function (c) {
            var s = document.createElement('span');
            var i = document.createElement('i');
            s.className = 'ch';
            i.textContent = c;
            s.appendChild(i);
            el.appendChild(s);
            return s;
        });
        return { el: el, text: text, chars: chars };
    });
    var pen = document.createElement('canvas').getContext('2d');
    var mark = { x: 0, y: 0, s: 100 };

    /* sets a line of text around a circle, sized to fill the angle it is given */
    function arc(line, r, maxAngle) {
        pen.font = '100px "Bobo"';
        var total = pen.measureText(line.text).width;
        var angle = maxAngle;
        var size = 0;
        for (var k = 0; k < 4; k++) {
            size = 100 * angle * r / total;
            angle = Math.min(maxAngle, 2 * Math.asin(clamp((W / 2 - 20) / (r + size * 0.55), 0, 1)));
        }
        size = 100 * angle * r / total;
        line.el.style.fontSize = size.toFixed(2) + 'px';
        line.chars.forEach(function (el, i) {
            var mid = (pen.measureText(line.text.slice(0, i)).width + pen.measureText(line.text.slice(0, i + 1)).width) / 2;
            el.style.transform = 'rotate(' + ((mid / total - 0.5) * angle * 180 / Math.PI).toFixed(3) + 'deg) translateY(' + (-r).toFixed(2) + 'px)';
        });
        return size;
    }

    function layoutHero() {
        var hh = hero.offsetHeight;
        var wide = window.matchMedia('(min-width: 992px)').matches; /* same rule as the CSS, scrollbar included */
        var R = wide ? Math.min(W * 0.47, hh * 0.8) : (W > 575 ? Math.min(W * 0.62, hh * 0.5) : W * 0.95);
        var top = wide ? 136 : 100;
        var cx = W / 2;
        var cy = top + R;
        disc.style.cssText = 'width:' + 2 * R + 'px;height:' + 2 * R + 'px;left:' + (cx - R) + 'px;top:' + top + 'px';
        h1.style.left = cx + 'px';
        h1.style.top = cy + 'px';
        var r1 = R * (wide ? 0.765 : 0.81);
        var s1 = arc(lines[0], r1, wide ? 1.7 : (W > 575 ? 1.5 : 1.9));
        var r2 = r1 - s1 * (wide ? 0.96 : 1.02);
        var s2 = arc(lines[1], r2, wide ? 1.55 : (W > 575 ? 1.4 : 1.75));
        var inner = cy - r2 + s2 * 0.12;
        var now = $('.hero-now');
        var copy = $('.hero-copy');
        if (wide) {
            var room = hh - inner - 26;
            mark.s = room / 3.36;
            mark.x = cx - mark.s * 0.08;
            mark.y = inner + mark.s * 1.36;
            copy.style.cssText = 'left:' + (cx + mark.s * 1.6) + 'px;width:' + Math.min(300, R * 0.9 - mark.s * 1.6) + 'px;bottom:' + (hh < 780 ? 22 : 56) + 'px';
            now.style.cssText = 'right:' + (W - cx + mark.s * 1.2) + 'px;width:210px;bottom:60px';
        } else {
            copy.style.cssText = 'bottom:92px';
            var copyTop = hh - 92 - copy.offsetHeight;
            now.style.cssText = 'bottom:' + (hh - copyTop + 18) + 'px';
            var space = copyTop - 18 - now.offsetHeight - inner - 24;
            mark.s = Math.min(space / 3.3, W * 0.3);
            mark.x = cx - mark.s * 0.1;
            mark.y = inner + 6 + (space - mark.s * 3.3) / 2 + mark.s * 1.36;
        }
    }

    var three = null;
    var pizzas = [['pepperoni', 'Pepperoni Overload'], ['hotveg', 'Hot Vegetarian'], ['tuna', 'Tuna Delight']];
    var heroState = { mix: 0, spread: 0, scroll: 0 };

    function buildHero() {
        var canvas = $('canvas', hero);
        var T = window.THREE;
        var renderer;
        try {
            renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
        } catch (e) { return null; }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, W < 768 ? 1.75 : 2));

        var scene = new T.Scene();
        var camera = new T.PerspectiveCamera(24, 1, 10, 9000);
        scene.add(new T.AmbientLight(0xffffff, 2.1));
        var key = new T.DirectionalLight(0xfff3dc, 2.2);
        key.position.set(-0.6, 1, 1.6);
        scene.add(key);

        var group = new T.Group();
        scene.add(group);

        var yellow = new T.MeshStandardMaterial({ color: 0xffb90a, roughness: 0.5 });
        var black = new T.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.65 });
        var dough = new T.MeshStandardMaterial({ color: 0xd99a4e, roughness: 0.9 });

        /* box outline and base line, taken from the logo */
        function roundedPath(pts, rad, closed) {
            var path = new T.CurvePath();
            var n = pts.length;
            var v = pts.map(function (p) { return new T.Vector3(p[0], p[1], 0); });
            var from = closed ? null : v[0];
            var first = null;
            for (var i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) {
                var a = v[(i + n - 1) % n];
                var b = v[i];
                var c = v[(i + 1) % n];
                var p1 = b.clone().add(a.clone().sub(b).setLength(rad));
                var p2 = b.clone().add(c.clone().sub(b).setLength(rad));
                if (from) { path.add(new T.LineCurve3(from, p1)); } else { first = p1; }
                path.add(new T.QuadraticBezierCurve3(p1, b, p2));
                from = p2;
            }
            path.add(new T.LineCurve3(from, closed ? first : v[n - 1]));
            return path;
        }
        function tube(pts, rad, closed, thick) {
            return new T.Mesh(new T.TubeGeometry(roundedPath(pts, rad, closed), 160, thick, 10, closed), yellow);
        }

        var frame = [[-0.55, 1.31], [-0.12, 1.08], [-0.12, -1.55], [-0.55, -1.78]];
        var shape = new T.Shape(frame.map(function (p) { return new T.Vector2(p[0], p[1]); }));
        var box = new T.Group();
        var body = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: false }), black);
        body.position.z = -0.34;
        var rim = tube(frame, 0.09, true, 0.028);
        var rimBack = rim.clone();
        rimBack.position.z = -0.34;
        box.add(body, rim, rimBack);
        var foot = tube([[-0.75, -0.86], [-0.75, -1.97], [0.66, -1.97]], 0.08, false, 0.045);
        group.add(box, foot);

        /* pizza slices: real pizza on one face, logo slice on the other */
        var tex = {};
        var loader = new T.TextureLoader();
        pizzas.forEach(function (p) {
            var t = loader.load(window.PIZZA_TEXTURES[p[0]]);
            t.colorSpace = T.SRGBColorSpace;
            t.anisotropy = 8;
            tex[p[0]] = t;
        });

        var HALF = Math.PI / 6;
        var PIE = 1.26;
        function top(mid) {
            var nr = 30;
            var na = 30;
            var pos = [];
            var uv = [];
            var idx = [];
            for (var i = 0; i <= nr; i++) {
                for (var j = 0; j <= na; j++) {
                    var r = i / nr;
                    var a = lerp(-HALF, HALF, j / na);
                    var c = clamp((r - 0.82) / 0.18, 0, 1);
                    var z = 0.07 + 0.1 * Math.sin(c * Math.PI * 0.86) * (1 + 0.12 * Math.sin(a * 23 + mid * 7));
                    pos.push(r * Math.cos(a), r * Math.sin(a), z);
                    uv.push(0.5 + 0.493 * r * Math.cos(a + mid), 0.5 + 0.493 * r * Math.sin(a + mid));
                    if (i && j) {
                        var q = i * (na + 1) + j;
                        idx.push(q, q - 1, q - na - 2, q, q - na - 2, q - na - 1);
                    }
                }
            }
            var g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
            g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
            g.setIndex(idx);
            g.computeVertexNormals();
            return g;
        }
        function wedge(depth, inset) {
            var s = new T.Shape();
            s.moveTo(inset, 0);
            s.absarc(0, 0, 1 - inset * 0.4, -HALF, HALF, false);
            s.closePath();
            return new T.ExtrudeGeometry(s, { depth: depth, bevelEnabled: false, curveSegments: 30 });
        }

        var parts = [Math.PI / 3, 0, -Math.PI / 3].map(function (mid) {
            var holder = new T.Group();
            holder.rotation.z = mid;
            var flip = new T.Group();
            flip.scale.setScalar(PIE);
            var mat = new T.MeshStandardMaterial({ map: tex.pepperoni, bumpMap: tex.pepperoni, bumpScale: 2, roughness: 0.75, side: T.DoubleSide });
            var face = new T.Mesh(top(mid), mat);
            var base = new T.Mesh(wedge(0.075, 0.01), dough);
            var plate = new T.Mesh(wedge(0.05, 0), yellow);
            plate.position.z = -0.05;
            var dot = new T.Mesh(new T.CylinderGeometry(0.108, 0.108, 0.03, 40), black);
            dot.rotation.x = Math.PI / 2;
            dot.position.set(0.6, 0, -0.05);
            flip.add(face, base, plate, dot);
            flip.rotation.x = Math.PI;
            holder.add(flip);
            group.add(holder);
            return { holder: holder, flip: flip, mat: mat, dot: dot, mid: mid };
        });

        var view = { x: 0, y: 0, tx: 0, ty: 0 };
        window.addEventListener('pointermove', function (e) {
            if (e.pointerType === 'touch') { return; }
            view.tx = e.clientX / W - 0.5;
            view.ty = e.clientY / H - 0.5;
        }, { passive: true });

        var size = { w: 0, h: 0 };
        var pose = { x: 0, y: 0, s: 1, intro: 0, box: 0 };

        return {
            parts: parts, pose: pose, tex: tex,
            resize: function () {
                var w = hero.offsetWidth;
                var h = hero.offsetHeight;
                if (w === size.w && h === size.h) { return; }
                size.w = w;
                size.h = h;
                renderer.setSize(w, h, false);
                camera.aspect = w / h;
                camera.position.z = h / 2 / Math.tan(camera.fov * Math.PI / 360);
                camera.updateProjectionMatrix();
            },
            render: function (time) {
                view.x += (view.tx - view.x) * 0.06;
                view.y += (view.ty - view.y) * 0.06;
                var p = heroState.scroll;
                var x = lerp(size.w / 2, mark.x, pose.intro);
                var y = lerp(size.h / 2, mark.y, pose.intro);
                var s = mark.s * lerp(1.12, 1, pose.intro);
                group.position.set(x - size.w / 2, size.h / 2 - y, 0);
                group.scale.setScalar(s);
                group.rotation.y = view.x * 0.7 + Math.sin(time * 0.7) * 0.09 * pose.intro - p * 0.55;
                group.rotation.x = view.y * 0.45 + Math.cos(time * 0.6) * 0.05 * pose.intro;
                box.scale.set(1, Math.max(0.001, pose.box), 1);
                foot.scale.setScalar(Math.max(0.001, pose.box));
                parts.forEach(function (q) {
                    var out = 0.055 + p * 0.5;
                    q.holder.position.set(Math.cos(q.mid) * out, Math.sin(q.mid) * out, p * 0.5);
                });
                renderer.render(scene, camera);
            }
        };
    }

    var current = 0;
    var nowName = $('.hero-now p');
    var nowBtns = $$('.hero-now button');
    var flipCall = null;

    function showPizza(i) {
        if (!three || i === current) { return; }
        current = i;
        nowBtns.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i); });
        gsap.to(nowName, { opacity: 0, y: -10, duration: 0.25, onComplete: function () {
            nowName.textContent = pizzas[i][1];
            gsap.fromTo(nowName, { y: 14, opacity: 0 }, { opacity: 1, y: 0, duration: 0.4 });
        } });
        three.parts.forEach(function (p, k) {
            var turn = { a: 0 };
            var swapped = false;
            gsap.to(turn, {
                a: Math.PI * 2, duration: calm ? 0.01 : 1.5, delay: k * 0.13, ease: 'power2.inOut',
                onUpdate: function () {
                    p.flip.rotation.x = turn.a;
                    if (!swapped && turn.a >= Math.PI) {
                        swapped = true;
                        p.mat.map = p.mat.bumpMap = three.tex[pizzas[i][0]];
                        p.mat.needsUpdate = true;
                    }
                },
                onComplete: function () { p.flip.rotation.x = 0; }
            });
        });
    }
    function cyclePizza() {
        if (flipCall) { flipCall.kill(); }
        if (calm) { return; }
        flipCall = gsap.delayedCall(4.5, function () {
            if (window.scrollY < H * 0.5) { showPizza((current + 1) % pizzas.length); }
            cyclePizza();
        });
    }
    nowBtns.forEach(function (b, i) {
        b.addEventListener('click', function () { showPizza(i); cyclePizza(); });
    });

    /* ---------- The travelling spot ---------- */

    var spot = $('.spot');
    var path = [];
    var spotLive = false;
    var spotNow = { x: 0, y: 0, d: 40, o: 0, ring: 1, squash: 0 };

    function drawSpot() {
        var k = spotNow.d / 100;
        spot.style.opacity = spotNow.o;
        spot.style.setProperty('--ring', spotNow.ring * 9 + 'px');
        spot.style.transform = 'translate3d(' + spotNow.x.toFixed(2) + 'px,' + spotNow.y.toFixed(2) + 'px,0) scale(' + (k * (1 + spotNow.squash * 0.22)).toFixed(4) + ',' + (k * (1 - spotNow.squash * 0.26)).toFixed(4) + ')';
    }

    var dishes = $$('.dish');

    /* offset* ignores CSS transforms, so measuring is safe mid-animation */
    function docBox(el) {
        var x = 0;
        var y = 0;
        var n = el;
        while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
        return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
    }

    function buildPath() {
        var small = W < 768;
        var ball = small ? 14 : 20;
        var add = function (s, x, y, d, hop, o, extra) {
            path.push(Object.assign({ s: s, x: x, y: y, d: d, hop: hop, o: o }, extra));
        };
        path = [];
        var heroH = hero.offsetHeight;
        add(0, W / 2, heroH - (small ? 40 : 36), small ? 26 : 34, 0, 1, { rest: true });

        /* from dish to dish across the table */
        var plates = dishes.map(docBox);
        var tb = docBox($('.table'));
        var s1 = tb.y - H * 0.8;
        var s2 = Math.max(s1 + 160, tb.y + tb.h - H * 1.04); /* all served by the time the whole table is in view */
        plates.forEach(function (b, i) {
            add(lerp(s1, s2, i / (plates.length - 1)), b.x + b.w / 2, b.y - ball / 2, ball, i ? (small ? 34 : 70) : 220, 1, { dish: i });
        });

        /* into the black, out onto the hub */
        var st = docBox($('.stack'));
        var hub = docBox($('.hub'));
        add(Math.max(s2 + 60, st.y - H * 0.86), W / 2, st.y, ball * 1.4, 120, 1);
        add(st.y - H * 0.8, W / 2, st.y + 60, ball * 1.4, 0, 0);
        var stEnd = st.y + st.h;
        add(stEnd - H * 0.7, W / 2, stEnd - 110, ball, 0, 0);
        add(stEnd - H * 0.62, W / 2, stEnd - 90, ball * 1.3, 0, 1);
        var hubY = hub.y + hub.h / 2;
        add(hubY - H * 0.62, W / 2, hubY, ball * 2, 200, 1);
        add(hubY - H * 0.6, W / 2, hubY, ball * 2, 0, 0);

        /* hub to the badge on the tub */
        var ge = docBox($('.gelato'));
        var t = parseFloat(getComputedStyle($('.gelato')).getPropertyValue('--t'));
        var badgeY = ge.y + ge.h + 14 - t * 0.525;
        add(hubY + hub.h * 0.5 - H * 0.3, W / 2, hubY + hub.h * 0.3, ball, 0, 0);
        add(hubY + hub.h * 0.5 - H * 0.24, W / 2, hubY + hub.h * 0.62, ball, 0, 1);
        var side = small ? W - 26 : W * 0.93;
        var gh = docBox($('.gelato-copy h2'));
        var gp = docBox($('.gelato-copy p'));
        add(gh.y - H * 0.42, side, gh.y - 10, ball * 1.3, 90, 1);
        add(gp.y + gp.h - H * 0.55, side, gp.y + gp.h + 30, ball * 1.3, 0, 1);
        add(badgeY - H * 0.6, W / 2, badgeY, t * 0.2, 0, 1);
        add(badgeY - H * 0.52, W / 2, badgeY, t * 0.3, 0, 0);

        /* badge down the steps into the word SPOT */
        var steps = $$('.steps li').map(docBox);
        var hours = $('.hours');
        var rv = docBox(hours && !hours.hidden ? hours : reviews);
        rv.y += rv.h - 90;
        rv.h = 0;
        var rx = W / 2;
        add(rv.y + rv.h - H * 0.74, rx, rv.y + rv.h + 10, 4, 0, 0);
        add(rv.y + rv.h - H * 0.68, rx, rv.y + rv.h + 40, ball, 0, 1);
        steps.forEach(function (b, i) {
            var d = small ? 34 : 54;
            add(b.y - H * 0.55, b.x + b.w - d * 1.15, b.y - d / 2 - 5, d, i ? 90 : 30, 1);
        });
        var o = docBox($('.hit .o'));
        /* match the drawn letter exactly: its ink box gives the centre and the size */
        var fs = parseFloat(getComputedStyle($('.hit')).fontSize);
        pen.font = fs + 'px "Bobo"';
        var ink = pen.measureText('o');
        var ox = o.x + (ink.actualBoundingBoxRight - ink.actualBoundingBoxLeft) / 2;
        var oy = o.y + ink.fontBoundingBoxAscent - (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2;
        var tall = ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent;
        add(oy - H * 0.62, ox, oy, tall / 1.468, 200, 1, { ring: 2.6, end: true });

        for (var i = 1; i < path.length; i++) { path[i].s = Math.max(path[i].s, path[i - 1].s + 1); }

        var ring = $('.hit-ring');
        var hit = docBox($('.hit'));
        ring.style.left = ox - hit.x + 'px';
        ring.style.top = oy - hit.y + 'px';
    }

    var lastDish = -1;
    var landed = false;

    function updateSpot(y, time) {
        if (!path.length) { return; }
        var i = 0;
        while (i < path.length - 1 && path[i + 1].s <= y) { i++; }
        var a = path[i];
        var b = path[i + 1] || a;
        var t = b === a ? 0 : clamp((y - a.s) / (b.s - a.s), 0, 1);

        /* a dish lands on the table when the spot reaches it */
        var w = a.dish !== undefined ? a.dish : (path[1].s > y ? -1 : dishes.length - 1);
        if (w !== lastDish) {
            dishes.forEach(function (el, k) { el.classList.toggle('is-on', k <= w); });
            lastDish = w;
        }

        var hop = b.hop;
        spotNow.x = lerp(a.x, b.x, t);
        spotNow.y = lerp(a.y, b.y, t) - hop * 4 * t * (1 - t) - y;
        spotNow.d = lerp(a.d, b.d, t);
        spotNow.o = lerp(a.o, b.o, t);
        spotNow.ring = lerp(a.ring || 1, b.ring || 1, t);
        var edge = Math.min(t, 1 - t);
        spotNow.squash = b.hop && b !== a ? clamp(1 - edge * 9, 0, 1) * 0.8 : 0;
        /* on landing the spot becomes the letter itself */
        if (a.end) { spotNow.squash = 0; spotNow.o = 0; }
        if (a.rest && !calm) {
            var idle = Math.abs(Math.sin(time * 2.8));
            var keep = clamp(1 - t * 5, 0, 1);
            spotNow.y -= idle * 24 * keep;
            spotNow.squash = clamp(1 - idle * 4, 0, 1) * keep;
        }
        var isEnd = !!a.end;
        if (isEnd !== landed) {
            landed = isEnd;
            $('.hit').classList.toggle('is-spot', isEnd);
            if (isEnd && !calm) { hitSpot(); }
        }
        drawSpot();
    }

    function hitSpot() {
        gsap.fromTo('.hit-ring', { scale: 0.5, opacity: 1 }, { scale: 7, opacity: 0, duration: 1.1, ease: 'power2.out' });
        gsap.fromTo('.hit .hw', { y: 0, rotation: 0 }, {
            keyframes: [
                { y: function (i) { return -(16 + i * 7); }, rotation: function (i) { return i % 2 ? 2.5 : -2.5; }, duration: 0.16, ease: 'power2.out' },
                { y: 0, rotation: 0, duration: 0.8, ease: 'bounce.out' }
            ],
            stagger: { each: 0.03, from: 'end' }
        });
    }

    /* ---------- 4. Specials ---------- */

    var pie = $('.pie');
    var pieState = { fan: calm ? 1 : 0, rot: 0 };
    var figures = slices.map(function (s) { return $('figure', s); });
    var pull = slices.map(function (s, i) { return { v: i ? 0 : 1 }; });
    var special = 0;

    function drawPie() {
        slices.forEach(function (s, i) {
            var a = i * 60 * pieState.fan + pieState.rot;
            var out = pull[i].v * pieState.fan;
            s.style.zIndex = pull[i].v > 0.5 ? 3 : 1;
            s.style.transform = 'rotate(' + a + 'deg) translateY(' + (-out * 2.6) + '%)';
            figures[i].style.transform = 'rotate(' + (-a) + 'deg) scale(' + clamp(pieState.fan * 2 - 0.9 - i * 0.02, 0, 1) * (1 + out * 0.2) + ')';
        });
    }
    function setSpecial(i) {
        i = (i + 6) % 6;
        if (i === special) { return; }
        var turn = ((-i * 60 - pieState.rot) % 360 + 540) % 360 - 180;
        special = i;
        $$('.hub h3 span').forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
        gsap.to(pieState, { rot: '+=' + turn, duration: calm ? 0.01 : 1, ease: 'back.out(1.3)', overwrite: false, onUpdate: drawPie });
        pull.forEach(function (p, k) { gsap.to(p, { v: k === i ? 1 : 0, duration: 0.6, ease: 'back.out(2)' }); });
    }
    var turning = false;
    function turnPie(i) {
        if (turning) { return; }
        turning = true;
        gsap.delayedCall(calm ? 0.05 : 1, function () { turning = false; });
        setSpecial(i);
    }
    $$('[data-turn]').forEach(function (b) {
        b.addEventListener('click', function () { turnPie(special + Number(b.dataset.turn)); });
    });
    slices.forEach(function (s, i) {
        $('svg', s).addEventListener('click', function () { if (!dragged) { turnPie(i); } });
    });
    var dragX = null;
    var dragged = false;
    pie.addEventListener('pointerdown', function (e) { dragX = e.clientX; dragged = false; });
    window.addEventListener('pointerup', function (e) {
        if (dragX !== null && Math.abs(e.clientX - dragX) > 40) {
            dragged = true;
            turnPie(special + (e.clientX < dragX ? 1 : -1));
        }
        dragX = null;
    });
    window.addEventListener('pointercancel', function () { dragX = null; });
    drawPie();

    /* ---------- 5. Gelato ---------- */

    var gelato = $('.gelato');
    var flavs = $$('.flav');
    var scoops = $$('.scoops button');
    var flavNames = $$('.gelato-name span');
    var flavour = -1;
    var share = flavs.map(function () { return 1; });
    var gelatoIn = false;
    var gelatoCall = null;

    /* one flavour floods the screen, the others wait as strips at the sides */
    function drawGelato() {
        var gw = gelato.offsetWidth;
        var sum = share.reduce(function (a, b) { return a + b; }, 0);
        var acc = 0;
        flavs.forEach(function (el, k) {
            var from = acc / sum * gw;
            acc += share[k];
            el.style.clipPath = 'inset(-2px ' + (gw - acc / sum * gw - 0.5).toFixed(2) + 'px -2px ' + from.toFixed(2) + 'px)';
        });
    }
    function setFlavour(i, instant) {
        if (i === flavour) { return; }
        flavour = i;
        scoops.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i); });
        flavNames.forEach(function (n, k) { n.classList.toggle('is-on', k === i); });
        if (instant) { share = flavs.map(function (f, k) { return k === i ? 18 : 1; }); return; }
        var to = { duration: calm ? 0.01 : 1, ease: 'expo.out', overwrite: true, onUpdate: drawGelato };
        flavs.forEach(function (f, k) { to[k] = k === i ? 18 : 1; });
        gsap.to(share, to);
    }
    function cycleGelato(wait) {
        if (gelatoCall) { gelatoCall.kill(); }
        if (calm) { return; }
        gelatoCall = gsap.delayedCall(wait, function () {
            if (gelatoIn) { setFlavour((flavour + 1) % flavs.length); }
            cycleGelato(2.8);
        });
    }
    setFlavour(3, true); /* strawberry */
    var mouseAt = null;
    gelato.addEventListener('pointerleave', function () { mouseAt = null; });
    scoops.forEach(function (b, i) { b.addEventListener('click', function () { setFlavour(i); cycleGelato(7); }); });
    flavs.forEach(function (f, i) {
        f.addEventListener('click', function () { setFlavour(i); cycleGelato(7); });
        /* only a mouse that really moves counts, not the page scrolling under it */
        f.addEventListener('pointermove', function (e) {
            var moved = mouseAt && (mouseAt.x !== e.clientX || mouseAt.y !== e.clientY);
            mouseAt = { x: e.clientX, y: e.clientY };
            if (moved && e.pointerType === 'mouse' && gelatoIn) { setFlavour(i); cycleGelato(5); }
        });
    });

    /* ---------- 6. Food in the box ---------- */

    var boxes = $$('.box');
    var tabs = $$('.feast-tabs button');
    var boxNow = 0;
    var boxBusy = null;

    /* one dish per box: a pizza lies flat on the floor, anything else stands on it */
    function sizeFood() {
        var bw = boxes[0].offsetWidth;
        /* the front wall hides this much of the floor, so food is centred in what can be seen */
        var middle = -Math.round(boxes[0].offsetHeight / Math.tan(38 * Math.PI / 180) / 3);
        $$('.box-food').forEach(function (food) {
            var img = $('img', food);
            var w = Math.round(bw * Math.min(0.86, Number(img.dataset.w) * (W < 576 ? 1.3 : 1)));
            var flat = food.classList.contains('is-flat');
            var deep = flat ? w : w * 0.5;
            var near = middle + (flat ? 0 : deep / 2);
            var at = middle + 4;
            img.style.width = w + 'px';
            img.style.height = flat ? w + 'px' : 'auto';
            food.style.setProperty('--near', near + 'px');
            /* contact shadow, painted on the floor under the dish */
            $('.box-floor i', food.parentNode).style.background = [[0.6, 0.42], [0.53, 0.6]].map(function (s) {
                return 'radial-gradient(' + Math.round(w * s[0]) + 'px ' + Math.round(deep * s[0]) + 'px at 50% calc(50% + ' + at + 'px), rgba(45, 22, 0, ' + s[1] + ') 60%, rgba(45, 22, 0, 0.14) 88%, rgba(45, 22, 0, 0) 100%)';
            }).join();
        });
    }
    function openBox(b) {
        return gsap.timeline()
            .to(b, { '--lid': '58deg', duration: 1.1, ease: 'back.out(1.2)' })
            .to(b, { '--food': 1, duration: 0.7, ease: 'back.out(1.7)' }, 0.3);
    }
    function setBox(i, way) {
        if (i === boxNow) { return; }
        var dir = way || (i > boxNow ? 1 : -1);
        var from = boxes[boxNow];
        var to = boxes[i];
        boxNow = i;
        tabs.forEach(function (t, k) { t.setAttribute('aria-pressed', k === i); });
        if (boxBusy) { boxBusy.progress(1); }
        if (calm) {
            gsap.set(from, { autoAlpha: 0 });
            gsap.set(to, { autoAlpha: 1, x: 0, '--lid': '58deg', '--food': 1 });
            return;
        }
        var away = W * 0.5 + from.offsetWidth * 0.8;
        boxBusy = gsap.timeline()
            .to(from, { '--food': 0, duration: 0.25, ease: 'power2.in' })
            .to(from, { '--lid': '-90deg', duration: 0.45, ease: 'power2.in' }, 0.08)
            .to(from, { x: -dir * away, duration: 0.5, ease: 'power2.in' })
            .set(from, { autoAlpha: 0 })
            .set(to, { autoAlpha: 1, x: dir * away, '--lid': '-90deg', '--food': 0 }, '-=0.2')
            .to(to, { x: 0, duration: 0.6, ease: 'power3.out' }, '<')
            .add(openBox(to), '-=0.15');
    }
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { setBox(i); cycleBoxes(BOX_MOVE + REST); }); });

    /* autoplay: waits while off screen or while the mouse is resting on a box */
    var boxesIn = false;
    var boxHeld = false;
    var boxCall = null;
    var REST = 3; /* autoplay: seconds each dish or review stays once it is fully showing */
    var BOX_MOVE = 1.7; /* seconds one box takes to leave and the next to open */
    var PRINT_MOVE = 3; /* seconds one receipt takes to leave and the next to print */
    function cycleBoxes(wait) {
        if (boxCall) { boxCall.kill(); }
        if (calm) { return; }
        boxCall = gsap.delayedCall(wait, function () {
            if (boxesIn && !boxHeld) { setBox((boxNow + 1) % boxes.length, 1); }
            cycleBoxes(BOX_MOVE + REST);
        });
    }
    $('.boxes').addEventListener('pointerenter', function (e) { boxHeld = e.pointerType === 'mouse'; });
    $('.boxes').addEventListener('pointerleave', function () { boxHeld = false; });
    gsap.set(boxes, { rotationX: -38 });
    gsap.set(boxes.slice(1), { autoAlpha: 0 });

    /* ---------- 7. Reviews: the till prints them ---------- */

    var reviews = $('.reviews');
    var feed = $('.feed');
    var receipts = $$('.receipt');
    var keyRow = $('.till-keys');
    var tillCount = $('.till-count');
    var keys = receipts.map(function (r) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = $('h3', r).textContent;
        keyRow.appendChild(b);
        return b;
    });
    var rolls = [];
    var printed = 0;
    var printing = null;
    var tillIn = false;
    var tillHeld = false;
    var tillCall = null;
    var started = calm;

    /* any number of reviews: the pressed key is kept in the middle of the row */
    function markKey() {
        keys.forEach(function (k, n) { k.setAttribute('aria-pressed', n === printed); });
        tillCount.textContent = 'Review ' + (printed + 1) + ' of ' + receipts.length;
        var k = keys[printed];
        keyRow.scrollTo({ left: k.offsetLeft - (keyRow.clientWidth - k.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
    }

    /* each receipt also exists as a chain of hinged strips, so the real text can curl in 3D */
    function buildRoll(receipt) {
        var slip = $('.slip', receipt);
        var count = Math.round(slip.offsetHeight / 27);
        var step = slip.offsetHeight / count;
        var roll = document.createElement('div');
        roll.className = 'roll';
        roll.setAttribute('aria-hidden', 'true');
        var leaves = [];
        var parent = roll;
        for (var k = 0; k < count; k++) {
            var leaf = document.createElement('div');
            leaf.className = 'leaf';
            leaf.style.height = step + 'px';
            leaf.innerHTML = '<div class="face"></div><div class="back"></div>';
            var copy = slip.cloneNode(true);
            copy.style.marginTop = -k * step + 'px';
            leaf.firstChild.appendChild(copy);
            parent.appendChild(leaf);
            leaves.push(leaf);
            parent = leaf;
        }
        receipt.appendChild(roll);
        return { leaves: leaves, u: 1 };
    }
    /* u: 0 = rolled up, 1 = hanging flat */
    function drawRoll(roll) {
        var n = roll.leaves.length;
        var turn = 0;
        roll.leaves.forEach(function (leaf, k) {
            var open = clamp((roll.u * (n + 5) - k) / 5, 0, 1);
            var angle = (1 - open) * (k ? 24 + k * 0.55 : 8);
            turn += angle;
            leaf.style.transform = 'rotateX(' + angle.toFixed(2) + 'deg)';
            leaf.style.setProperty('--dim', (0.3 * Math.abs(Math.sin(turn * Math.PI / 180))).toFixed(3));
        });
    }
    function layoutReceipts() {
        if (printing) { printing.progress(1); }
        feed.style.height = Math.max.apply(null, receipts.map(function (r) { return r.offsetHeight; })) + 'px';
        rolls = []; /* built when first needed, so a long list of reviews stays light */
        $$('.roll', feed).forEach(function (r) { r.remove(); });
        receipts.forEach(function (r, i) {
            r.classList.toggle('is-read', i === printed && started);
            gsap.set(r, { y: 0, rotation: 0, autoAlpha: i === printed && started ? 1 : 0 });
        });
    }
    function getRoll(i) { return rolls[i] || (rolls[i] = buildRoll(receipts[i])); }
    function rollOut(i) {
        var r = receipts[i];
        var roll = getRoll(i);
        var draw = function () { drawRoll(roll); };
        return gsap.timeline()
            .call(function () {
                roll.u = 0;
                draw();
                r.classList.remove('is-read');
                r.classList.add('is-rolling');
                reviews.classList.add('is-printing');
            })
            .set(r, { y: 0, rotation: 0, rotationX: 0, autoAlpha: 1, zIndex: 1 })
            .fromTo(roll, { u: 0 }, { u: 1, duration: 2, ease: 'power1.inOut', onUpdate: draw, immediateRender: false })
            .call(function () {
                r.classList.remove('is-rolling');
                r.classList.add('is-read');
                reviews.classList.remove('is-printing');
            })
            .fromTo(r, { rotationX: 7 }, { rotationX: 0, duration: 1.1, ease: 'elastic.out(1, 0.45)', immediateRender: false });
    }
    /* the old receipt rolls itself up, then the roll drops off the till */
    function rollAway(i) {
        var r = receipts[i];
        var roll = getRoll(i);
        return gsap.timeline()
            .call(function () { r.classList.add('is-rolling'); r.classList.remove('is-read'); })
            .set(r, { zIndex: 2, rotationX: 0 })
            .fromTo(roll, { u: 1 }, { u: 0.12, duration: 0.8, ease: 'power2.in', onUpdate: function () { drawRoll(roll); }, immediateRender: false })
            .to(r, { y: feed.offsetHeight + 260, rotation: 16, duration: 0.75, ease: 'power2.in' })
            .set(r, { autoAlpha: 0 })
            .call(function () { r.classList.remove('is-rolling'); });
    }
    function printReview(i) {
        if (i === printed) { return; }
        if (printing) { printing.progress(1); }
        var old = printed;
        printed = i;
        started = true;
        markKey();
        if (calm) { layoutReceipts(); return; }
        printing = gsap.timeline().add(rollAway(old), 0).add(rollOut(i), 1);
    }
    function cycleTill(wait) {
        if (tillCall) { tillCall.kill(); }
        if (calm) { return; }
        tillCall = gsap.delayedCall(wait, function () {
            if (tillIn && !tillHeld) { printReview((printed + 1) % receipts.length); }
            cycleTill(PRINT_MOVE + REST);
        });
    }
    keys.forEach(function (k, i) { k.addEventListener('click', function () { printReview(i); cycleTill(PRINT_MOVE + REST); }); });
    $$('.till-step').forEach(function (b) {
        b.addEventListener('click', function () {
            printReview((printed + Number(b.dataset.step) + receipts.length) % receipts.length);
            cycleTill(PRINT_MOVE + REST);
        });
    });
    $('.till').classList.toggle('is-single', receipts.length < 2);
    markKey();
    feed.addEventListener('pointerover', function (e) { tillHeld = e.pointerType === 'mouse' && !!e.target.closest('.receipt'); });
    feed.addEventListener('pointerleave', function () { tillHeld = false; });

    /* ---------- Layout ---------- */

    function layout() {
        W = root.clientWidth;
        layoutHero();
        if (three) { three.resize(); }
        sizeFood();
        layoutReceipts();
        drawGelato();
        buildPath();
    }

    /* ---------- Scroll scenes ---------- */

    function scenes() {
        ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom top', onUpdate: function (s) { heroState.scroll = s.progress; } });
        ScrollTrigger.create({
            trigger: gelato, start: 'top 45%', end: 'bottom 20%',
            onToggle: function (s) {
                gelatoIn = s.isActive;
                if (s.isActive) { cycleGelato(4); }
            }
        });
        ScrollTrigger.create({
            trigger: '.boxes', start: 'top 55%', end: 'bottom 25%',
            onToggle: function (s) { boxesIn = s.isActive; if (s.isActive) { cycleBoxes(0.5 + REST); } }
        });
        ScrollTrigger.create({
            trigger: '.till', start: 'top 55%', endTrigger: reviews, end: 'bottom 25%',
            onToggle: function (s) { tillIn = s.isActive; if (s.isActive) { cycleTill(2 + REST); } }
        });
        if (calm) {
            dishes.forEach(function (w) { w.classList.add('is-on'); });
            return;
        }

        gsap.from('.about h2', {
            scale: 0.72, y: 90, transformOrigin: '50% 100%', ease: 'none',
            scrollTrigger: { trigger: '.about', start: 'top 85%', end: 'top 20%', scrub: true }
        });

        /* the burger starts closed and opens around the words */
        var gap = function () { return parseFloat(getComputedStyle($('.stack')).getPropertyValue('--g')); };
        var open = gsap.timeline({ scrollTrigger: { trigger: '.stack-body', start: 'top 62%', end: 'center 52%', scrub: 0.4, invalidateOnRefresh: true } });
        [1.5, 0.5, -0.5, -1.5].forEach(function (k, i) {
            open.fromTo('.stack-body .l' + (i + 1), { y: function () { return gap() * k; } }, { y: 0, ease: 'none', duration: 1 }, 0);
        });
        [1, 0, -1].forEach(function (k, i) {
            open.fromTo('.stack-row.r' + (i + 1), { y: function () { return gap() * k; }, scale: 0.3 }, { y: 0, scale: 1, ease: 'none', duration: 1 }, 0);
            open.fromTo('.stack-row.r' + (i + 1), { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.1 }, 0.12);
        });

        gsap.from('.specials h2', {
            xPercent: -40, ease: 'none',
            scrollTrigger: { trigger: '.specials', start: 'top bottom', end: 'top 25%', scrub: true }
        });
        gsap.to(pieState, {
            fan: 1, ease: 'power1.inOut', onUpdate: drawPie, overwrite: false,
            scrollTrigger: { trigger: pie, start: 'top 80%', end: 'top 14%', scrub: 0.5 }
        });
        gsap.from('.hub', {
            scale: 0, ease: 'back.out(1.6)', duration: 0.7,
            scrollTrigger: { trigger: '.hub', start: 'center 62%', toggleActions: 'play none none reverse' }
        });

        /* strips drop from above and rise from below to build one tub */
        gsap.from(flavs, {
            yPercent: function (i) { return i % 2 ? 100 : -100; }, ease: 'power2.out',
            scrollTrigger: { trigger: gelato, start: 'top 80%', end: 'top 12%', scrub: 0.4 }
        });

        gsap.set(boxes[0], { '--lid': '-90deg', '--food': 0 });
        ScrollTrigger.create({ trigger: '.boxes', start: 'top 48%', once: true, onEnter: function () { boxBusy = openBox(boxes[0]); } });

        ScrollTrigger.create({
            trigger: '.till', start: 'top 62%', once: true,
            onEnter: function () {
                if (started) { return; }
                started = true;
                printing = rollOut(printed);
            }
        });

        $$('.steps li').forEach(function (li) {
            gsap.from(li, {
                y: 80, opacity: 0, duration: 0.7, ease: 'power3.out',
                scrollTrigger: { trigger: li, start: 'top 92%', toggleActions: 'play none none reverse' }
            });
        });
    }

    /* ---------- Intro: the logo turns into the real thing ---------- */

    function intro() {
        var chars = [];
        lines.forEach(function (l) { l.chars.forEach(function (c) { chars.push(c.firstChild); }); });
        var ui = ['.hero-copy', '.hero-now', '.site-header'];

        function finish() { spotLive = !calm; cyclePizza(); }

        if (calm || window.scrollY > 40 || !three) {
            if (three) {
                three.pose.intro = three.pose.box = 1;
                three.parts.forEach(function (p) { p.flip.rotation.x = 0; });
            }
            gsap.set(hero, { visibility: 'visible' });
            finish();
            return;
        }

        var cover = Math.hypot(W, H) * 1.3 / disc.offsetWidth;
        var pieces = three.parts;
        gsap.set(chars, { xPercent: -50, x: 0 });
        gsap.set(ui, { autoAlpha: 0 });
        gsap.set(chars, { scale: 0, transformOrigin: '50% 100%' });
        gsap.set(disc, { scale: cover });
        pieces.forEach(function (p) { p.holder.scale.setScalar(0.001); });

        var mid = {};
        var tl = gsap.timeline({ delay: 0.15, onComplete: finish });
        pieces.forEach(function (p, i) {
            tl.to(p.holder.scale, { x: 1, y: 1, z: 1, duration: 0.55, ease: 'back.out(1.7)' }, 0.25 + i * 0.12);
        });
        tl.to(three.pose, { box: 1, duration: 0.6, ease: 'back.out(1.3)' }, 0.1);
        tl.to(three.pose, { intro: 1, duration: 1.1, ease: 'power3.inOut' }, 1.25);
        tl.to(disc, { scale: 1, duration: 1.1, ease: 'power3.inOut' }, 1.25);
        pieces.forEach(function (p, i) {
            tl.to(p.flip.rotation, { x: 0, duration: 1, ease: 'back.out(1.4)' }, 1.75 + i * 0.14);
        });
        tl.to(chars, { scale: 1, duration: 0.6, ease: 'back.out(2)', stagger: 0.02 }, 1.9);
        tl.to(ui, { autoAlpha: 1, duration: 0.6, clearProps: 'visibility,opacity' }, 2.6);

        /* the middle spot falls out of the slice */
        tl.call(function () {
            mid.x = mark.x + mark.s * 0.81;
            spotNow.x = mid.x;
            spotNow.y = mark.y;
            spotNow.d = mark.s * 0.272;
            spotNow.o = 1;
            drawSpot();
            pieces[1].dot.visible = false;
            gsap.to(spotNow, { x: W / 2, d: path[0].d, duration: 1.25, ease: 'power1.out' });
            gsap.to(spotNow, { y: path[0].y, duration: 1.25, ease: 'bounce.out', onUpdate: drawSpot });
        }, null, 2.0);
        tl.to({}, { duration: 0.01 }, 3.35);
    }

    /* ---------- Start ---------- */

    gsap.set(hero, { visibility: 'hidden' });

    var fonts = document.fonts ? Promise.all([document.fonts.load('100px "Bobo"'), document.fonts.load('400 19px "Outfit"')]) : Promise.resolve();
    var timeout = new Promise(function (r) { setTimeout(r, 2500); });

    Promise.race([fonts, timeout]).catch(function () {}).then(function () {
        if (window.THREE && window.PIZZA_TEXTURES) { three = buildHero(); }
        layout();
        scenes();
        ScrollTrigger.refresh();
        buildPath();
        gsap.set(hero, { visibility: 'visible' });
        root.classList.remove('loading');
        intro();

        gsap.ticker.add(function (time) {
            var y = window.scrollY;
            updateHeader(y);
            updateToTop(y);
            if (three && y < hero.offsetHeight) { three.render(time); }
            if (spotLive) { updateSpot(y, time); }
        });

        var pending;
        window.addEventListener('resize', function () {
            var w = root.clientWidth;
            if (w === W && Math.abs(window.innerHeight - H) < 140) { return; }
            clearTimeout(pending);
            pending = setTimeout(function () {
                H = window.innerHeight;
                root.style.setProperty('--vh', H / 100 + 'px');
                setMenu(false);
                layout();
                ScrollTrigger.refresh();
                buildPath();
            }, 120);
        });
        window.addEventListener('load', function () { ScrollTrigger.refresh(); buildPath(); });
        window.addEventListener('hours', function () { ScrollTrigger.refresh(); buildPath(); }); /* js/hours.js has shown its section */
    });
});

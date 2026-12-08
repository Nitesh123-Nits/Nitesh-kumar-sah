/* Motion layer for nitesh.dev
 * Progressive enhancement: the page is complete without this file.
 * Libraries (vendored in assets/vendor): GSAP 3 + ScrollTrigger + SplitText, Lenis.
 * Everything that moves is skipped for prefers-reduced-motion; pointer-only effects are skipped on touch.
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = mqReduce.matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasGsap = typeof window.gsap !== 'undefined';

  /* ---------- 1. Works even without motion: copy email + toast ---------- */
  var toast = document.getElementById('toast');
  var toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 1800);
  }
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var text = b.getAttribute('data-copy');
      var done = function () {
        b.classList.add('copied');
        showToast('Email copied to clipboard');
        setTimeout(function () { b.classList.remove('copied'); }, 1600);
      };
      var legacy = function () {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
        document.body.appendChild(ta); ta.select();
        var ok = false; try { ok = document.execCommand('copy'); } catch (err) {}
        document.body.removeChild(ta);
        ok ? done() : showToast(text);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, legacy);
      else legacy();
    });
  });

  /* ---------- 1b. Icons: slow, clearly visible 360° spin on click/tap, back to rest ----------
   * Runs even with reduced motion on: it only happens when the visitor taps, and is short. */
  document.addEventListener('click', function (e) {
    var host = e.target.closest('.chip, .ico, .skill h3');
    if (!host) return;
    var icon = host.matches('.ico') ? host : host.querySelector('.ico, .g');
    if (!icon || icon.__spinning || !icon.animate) return;
    icon.__spinning = true;
    var a = icon.animate([
      { transform: 'rotate(0deg) scale(1)' },
      { transform: 'rotate(180deg) scale(1.22)', offset: .5 },
      { transform: 'rotate(360deg) scale(1)' }
    ], { duration: 1200, easing: 'cubic-bezier(.45,.05,.35,1)' });
    a.onfinish = a.oncancel = function () { icon.__spinning = false; };
  });

  /* ---------- 2. Theme switch with a circular reveal (View Transitions API) ---------- */
  var themeBtn = document.getElementById('theme');
  if (themeBtn && document.startViewTransition && !reduce) {
    // capture phase: run before the original click handler and swap it into a transition
    themeBtn.addEventListener('click', function (e) {
      e.stopImmediatePropagation();
      var r = themeBtn.getBoundingClientRect();
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      var vt = document.startViewTransition(function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        try { localStorage.setItem('theme', next); } catch (err) {}
      });
      vt.ready.then(function () {
        root.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 620, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }
        );
      });
    }, true);
  }

  /* ---------- 3. Sliding pill behind nav links ---------- */
  var nav = document.querySelector('.links');
  var pill = document.querySelector('.nav-pill');
  function movePill(a) {
    if (!pill || !a || window.innerWidth <= 600) { if (pill) pill.style.opacity = 0; return; }
    var nr = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
    pill.style.opacity = 1;
    pill.style.width = r.width + 'px';
    pill.style.height = r.height + 'px';
    pill.style.top = (r.top - nr.top) + 'px';
    pill.style.transform = 'translateX(' + (r.left - nr.left) + 'px)';
  }
  if (nav && pill) {
    root.classList.add('has-pill');
    var current = function () { return nav.querySelector('a.l.on'); };
    nav.querySelectorAll('a.l').forEach(function (a) {
      a.addEventListener('pointerenter', function () { movePill(a); });
    });
    nav.addEventListener('pointerleave', function () { var c = current(); c ? movePill(c) : (pill.style.opacity = 0); });
    new MutationObserver(function () { var c = current(); if (c && !nav.matches(':hover')) movePill(c); else if (!c) pill.style.opacity = 0; })
      .observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', function () { var c = current(); c && movePill(c); });
  }

  if (reduce || !hasGsap) return;          // nothing below runs without motion + GSAP

  var gsap = window.gsap;
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(window.SplitText);
  root.classList.add('motion');            // CSS hands reveals over to GSAP

  /* ---------- 4. Smooth scrolling (desktop only) ---------- */
  var lenis = null;
  if (finePointer && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.1, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    root.classList.add('lenis-on');
    if (window.ScrollTrigger) lenis.on('scroll', window.ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        var target = id === '#top' ? 0 : document.querySelector(id);
        if (target === null) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: id === '#top' ? 0 : -76, duration: 1.2 });
        history.replaceState(null, '', id);
      });
    });
    var toTop = document.getElementById('toTop');
    if (toTop) toTop.addEventListener('click', function (e) { e.stopImmediatePropagation(); lenis.scrollTo(0, { duration: 1.4 }); }, true);
  }

  /* ---------- 5. Hero entrance: name by characters, code by lines ---------- */
  var h1 = document.querySelector('#hero h1');
  if (h1 && window.SplitText) {
    h1.classList.add('split-on');
    // split the gradient span separately so its background-clip keeps working per line
    var grad = h1.querySelector('.grad-text');
    // the gradient runs as one strip across the name's line fragments (box-decoration-break: slice)
    var frags = grad ? Array.prototype.slice.call(grad.getClientRects()) : [];
    var stripW = frags.reduce(function (t, f) { return t + f.width; }, 0);
    var heroSplit = new window.SplitText(h1, { type: 'words,chars', wordsClass: 'w', charsClass: 'ch', mask: 'words' });
    if (grad) {
      // each character carries a slice of the one name-wide gradient, so it still reads as a single sweep
      grad.querySelectorAll('.ch').forEach(function (c) {
        var cr = c.getBoundingClientRect(), cy = cr.top + cr.height / 2, before = 0, frag = frags[0];
        for (var k = 0; k < frags.length; k++) {
          if (cy >= frags[k].top && cy <= frags[k].bottom) { frag = frags[k]; break; }
          before += frags[k].width;
        }
        c.classList.add('grad-ch');
        c.style.backgroundSize = stripW + 'px 100%';
        c.style.backgroundPosition = -(before + cr.left - frag.left) + 'px 0';
      });
    }
    gsap.from(heroSplit.chars, { yPercent: 110, opacity: 0, duration: .9, ease: 'expo.out', stagger: .022, delay: .15,
      onComplete: function () { heroSplit.revert(); h1.classList.remove('split-on'); } });
  }
  var codeLines = document.querySelectorAll('.codecard pre .ln');
  if (codeLines.length) {
    gsap.from(codeLines, { opacity: 0, x: -10, duration: .5, ease: 'power2.out', stagger: .07, delay: .55 });
  }

  /* ---------- 6. Scroll reveals ---------- */
  if (window.ScrollTrigger) {
    var ST = window.ScrollTrigger;

    // section headings: words rise out of a mask
    document.querySelectorAll('main section:not(#hero) h2, #projects .subhead').forEach(function (h) {
      if (!window.SplitText) return;
      var s = new window.SplitText(h, { type: 'words', wordsClass: 'w', mask: 'words' });
      gsap.from(s.words, { yPercent: 115, duration: .9, ease: 'expo.out', stagger: .06,
        scrollTrigger: { trigger: h, start: 'top 88%', once: true },
        onComplete: function () { s.revert(); } });
    });

    // eyebrows: rule grows, text fades
    document.querySelectorAll('main section:not(#hero) .eyebrow').forEach(function (e) {
      gsap.from(e, { opacity: 0, x: -14, duration: .6, ease: 'power2.out', scrollTrigger: { trigger: e, start: 'top 90%', once: true } });
    });

    // cards, jobs, skills, stats: soft staggered rise in batches
    var items = gsap.utils.toArray('.reveal:not(h2):not(.subhead):not(.eyebrow)');
    gsap.set(items, { opacity: 0, y: 34, scale: .985 });
    ST.batch(items, {
      start: 'top 90%', once: true,
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, y: 0, scale: 1, duration: .9, ease: 'expo.out', stagger: .09, overwrite: true,
          onComplete: function () { gsap.set(this.targets(), { clearProps: 'transform,opacity' }); } });
      }
    });

    // timeline rail draws as you scroll, each dot lights when reached
    var tl = document.querySelector('.timeline');
    if (tl) {
      var rail = document.createElement('span');
      rail.className = 'rail';
      tl.appendChild(rail);
      gsap.fromTo(rail, { scaleY: 0 }, { scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: tl, start: 'top 70%', end: 'bottom 60%', scrub: .6 } });
      tl.querySelectorAll('.job').forEach(function (j) {
        ST.create({ trigger: j, start: 'top 65%', onEnter: function () { j.classList.add('lit'); }, onLeaveBack: function () { j.classList.remove('lit'); } });
      });
    }

    // skill chips pop in one after another
    document.querySelectorAll('.skill').forEach(function (s) {
      gsap.from(s.querySelectorAll('.chip'), { opacity: 0, y: 10, scale: .92, duration: .5, ease: 'back.out(2)', stagger: .035,
        scrollTrigger: { trigger: s, start: 'top 85%', once: true } });
    });

    // ambient aurora drifts with scroll depth
    gsap.to('.aurora .b1', { yPercent: 40, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 1 } });
    gsap.to('.aurora .b2', { yPercent: -30, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 1 } });

    // marquee speeds up briefly with scroll velocity
    var track = document.querySelector('.track');
    if (track && track.getAnimations) {
      var anim = track.getAnimations()[0];
      if (anim) {
        var rateTo = gsap.quickTo({ r: 1 }, 'r', { duration: .6, ease: 'power3.out', onUpdate: function () { anim.playbackRate = this.targets()[0].r; } });
        ST.create({ start: 0, end: 'max', onUpdate: function (self) { rateTo(1 + Math.min(4, Math.abs(self.getVelocity()) / 600)); } });
        setInterval(function () { rateTo(1); }, 250);
      }
    }

    window.addEventListener('load', function () { ST.refresh(); });
  }

  if (!finePointer) return;               // pointer-only effects below

  /* ---------- 7. Cursor: soft follower ring that grows over interactive elements ---------- */
  var ring = document.querySelector('.cursor-ring');
  if (ring) {
    root.classList.add('has-cursor');
    var rx = gsap.quickTo(ring, 'x', { duration: .45, ease: 'power3.out' });
    var ry = gsap.quickTo(ring, 'y', { duration: .45, ease: 'power3.out' });
    window.addEventListener('pointermove', function (e) {
      rx(e.clientX); ry(e.clientY);
      root.classList.add('cursor-live');
    }, { passive: true });
    document.addEventListener('pointerleave', function () { root.classList.remove('cursor-live'); });
    var hoverSel = 'a, button, .chip, .card, .job, .skill, [data-copy]';
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest(hoverSel);
      ring.classList.toggle('hover', !!t);
      ring.classList.toggle('big', !!(t && t.matches('.card, .job, .skill')));
    });
    document.addEventListener('pointerdown', function () { ring.classList.add('down'); });
    document.addEventListener('pointerup', function () { ring.classList.remove('down'); });
  }

  /* ---------- 8. Magnetic buttons ---------- */
  document.querySelectorAll('.btn, .toggle, .totop, .brand, .copy').forEach(function (el) {
    var mx = gsap.quickTo(el, 'x', { duration: .5, ease: 'elastic.out(1, .45)' });
    var my = gsap.quickTo(el, 'y', { duration: .5, ease: 'elastic.out(1, .45)' });
    var strength = el.classList.contains('btn') ? .28 : .35;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      mx((e.clientX - (r.left + r.width / 2)) * strength);
      my((e.clientY - (r.top + r.height / 2)) * strength);
    });
    el.addEventListener('pointerleave', function () { mx(0); my(0); });
  });

  /* ---------- 9. Gentle 3D tilt + glare on cards and the code card ---------- */
  document.querySelectorAll('.card, .codecard').forEach(function (el) {
    var max = el.classList.contains('codecard') ? 7 : (el.classList.contains('flag') ? 2.5 : 5);
    var rX = gsap.quickTo(el, 'rotationX', { duration: .6, ease: 'power3.out' });
    var rY = gsap.quickTo(el, 'rotationY', { duration: .6, ease: 'power3.out' });
    el.addEventListener('pointerenter', function () {
      if (el.classList.contains('codecard')) gsap.to(el, { rotation: 0, duration: .5, ease: 'power3.out' });
    });
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      rY(px * max * 2); rX(-py * max * 2);
    });
    el.addEventListener('pointerleave', function () {
      rX(0); rY(0);
      if (el.classList.contains('codecard')) gsap.to(el, { rotation: 1.2, duration: .8, ease: 'power3.out' });
    });
  });

  /* ---------- 10. Aurora follows the pointer a little ---------- */
  var au = document.querySelector('.aurora');
  if (au) {
    var ax = gsap.quickTo(au, 'x', { duration: 2.2, ease: 'power2.out' });
    var ay = gsap.quickTo(au, 'y', { duration: 2.2, ease: 'power2.out' });
    window.addEventListener('pointermove', function (e) {
      ax((e.clientX / innerWidth - .5) * 40);
      ay((e.clientY / innerHeight - .5) * 40);
    }, { passive: true });
  }
})();

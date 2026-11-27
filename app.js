(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const MOTION = document.documentElement.classList.contains('motion') && window.gsap && window.ScrollTrigger;
  const mq = (q) => window.matchMedia(q).matches;
  const setIcon = (btn, name, label, text) => {
    btn.querySelector('use').setAttribute('href', '#i-' + name);
    if (label) btn.setAttribute('aria-label', label);
    const t = btn.querySelector('span');
    if (text && t) t.textContent = text;
  };

  let lenis = null;
  if (MOTION) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    if (window.SplitText) gsap.registerPlugin(SplitText);
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      // in-page anchors glide with Lenis
      $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        const el = id.length > 1 && document.querySelector(id);
        if (!el) return;
        e.preventDefault();
        lenis.scrollTo(el, { offset: id === '#top' ? 0 : -20, duration: 1.4 });
        if (id !== '#top') el.setAttribute('tabindex', '-1'), el.focus({ preventScroll: true });
      }));
    }
  }
  const scrollToY = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.1 }) : window.scrollTo({ top: y, behavior: 'smooth' }));

  /* ---------- Pixel dissolves between sections ---------- */
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const canvases = $$('canvas.pixels').map((c) => ({ c, color: c.dataset.color, p: MOTION ? 0 : 1 }));
  const drawPixels = (o) => {
    const { c } = o; const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = c.clientWidth, h = c.clientHeight; if (!w) return;
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = o.color;
    const size = w < 600 ? 12 : 16, cols = Math.ceil(w / size), rows = Math.ceil(h / size);
    for (let r = 0; r < rows; r++) {
      const v = (rows - 1 - r) / rows; // 0 at bottom, ~1 at top
      for (let k = 0; k < cols; k++) {
        if (v * 0.8 + hash(k, r) * 0.32 < o.p * 0.92) ctx.fillRect(k * size, r * size, size + 0.5, size + 0.5);
      }
    }
  };
  canvases.forEach((o) => {
    drawPixels(o);
    if (MOTION) ScrollTrigger.create({ trigger: o.c.parentElement, start: 'top bottom', end: 'top 30%', scrub: true, onUpdate: (st) => { o.p = st.progress; drawPixels(o); } });
  });
  window.addEventListener('resize', () => canvases.forEach(drawPixels));

  /* ---------- Hero: intro + receipt loop ---------- */
  if (MOTION) {
    const h1 = $('#h-hero');
    if (window.SplitText) {
      const split = SplitText.create(h1, { type: 'lines', linesClass: 'line', mask: 'lines', aria: 'auto' });
      gsap.from(split.lines, { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.09, delay: 0.1 });
    }
    gsap.from('.hero-in', { y: 24, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, delay: 0.35 });
    gsap.from('.hero-stage', { y: 40, scale: 0.97, opacity: 0, duration: 1.4, ease: 'expo.out', delay: 0.25 });
    gsap.to('.hero-stage', { yPercent: -8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  const stage = $('#stage');
  const stageBtn = $('#stage-toggle');
  const total = $('#total');
  const TIMES = [2200, 1300, 1500, 1500, 1600, 4200];
  let step = 0, timer = null, stagePaused = !MOTION, stageVisible = false;
  const setStep = (n) => { step = n; stage.dataset.step = String(n); total.textContent = n === 5 ? '£1,206.80' : '£1,182.30'; };
  const tick = () => {
    clearTimeout(timer);
    if (stagePaused || !stageVisible) return;
    timer = setTimeout(() => {
      if (step < 5) { setStep(step + 1); tick(); }
      else {
        stage.classList.add('is-resetting');
        timer = setTimeout(() => { setStep(0); requestAnimationFrame(() => stage.classList.remove('is-resetting')); tick(); }, 650);
      }
    }, TIMES[step]);
  };
  const setStagePaused = (p) => { stagePaused = p; setIcon(stageBtn, p ? 'play' : 'pause', p ? 'Play animation' : 'Pause animation'); if (p) clearTimeout(timer); else tick(); };
  if (!MOTION) { setStep(5); setIcon(stageBtn, 'play', 'Play animation'); }
  stageBtn.addEventListener('click', () => { if (stagePaused && step === 5) setStep(0); setStagePaused(!stagePaused); });
  new IntersectionObserver(([e]) => { stageVisible = e.isIntersecting; tick(); }, { threshold: 0.25 }).observe(stage);

  /* ---------- Problem: a year of paper, then order ---------- */
  const count = $('#count');
  if (MOTION) {
    const slips = $$('.slip');
    const pile = $('.pile');
    const prep = () => {
      const pr = pile.getBoundingClientRect();
      return slips.map((s, i) => {
        const r = s.getBoundingClientRect();
        const cx = pr.width / 2 - (r.left - pr.left) - r.width / 2;
        const cy = pr.height / 2 - (r.top - pr.top) - r.height / 2;
        return { x: cx + (hash(i, 3) - 0.5) * pr.width * 0.42, y: cy + (hash(i, 7) - 0.5) * pr.height * 0.32, r: (hash(i, 11) - 0.5) * 50 };
      });
    };
    let pos = prep();
    const n = { v: 0 };
    const render = () => { count.textContent = Math.round(n.v).toString(); };
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '.problem', start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 2.4), pin: '.problem-pin', scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true, onRefreshInit: () => { gsap.set(slips, { clearProps: 'transform' }); pos = prep(); } },
    });
    gsap.set('.lbl-a', { opacity: 1 }); gsap.set('.lbl-b', { opacity: 0 });
    gsap.set('.fixes li', { opacity: 0, y: 16 });
    gsap.set(slips, { '--ok': 0 });
    tl.fromTo(slips, { x: (i) => pos[i].x, y: (i) => pos[i].y - window.innerHeight, rotation: (i) => pos[i].r * 2, opacity: 0 },
      { x: (i) => pos[i].x, y: (i) => pos[i].y, rotation: (i) => pos[i].r, opacity: 1, stagger: 0.12, duration: 0.5, ease: 'power2.out' }, 0)
      .to(n, { v: 214, duration: 1.4, onUpdate: render }, 0)
      .to({}, { duration: 0.3 })
      .to('.lbl-a', { opacity: 0, y: -8, duration: 0.2 }, 'order')
      .fromTo('.lbl-b', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.2 }, 'order+=0.1')
      .to(n, { v: 0, duration: 0.9, onUpdate: render, ease: 'power1.inOut' }, 'order')
      .to(slips, { x: 0, y: 0, rotation: 0, duration: 0.8, stagger: 0.05, ease: 'power3.inOut' }, 'order')
      .to(slips, { '--ok': 1, duration: 0.2, stagger: 0.06, ease: 'back.out(2)' }, 'order+=0.7')
      .to('.fixes li', { opacity: 1, y: 0, duration: 0.3, stagger: 0.1 }, 'order+=0.6')
      .to({}, { duration: 0.4 });
    gsap.from('#h-problem', { y: 30, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.problem', start: 'top 70%' } });
  }

  /* ---------- How it works: scroll-driven steps ---------- */
  const how = $('#how-tabs');
  const tabs = $$('[role=tab]', how);
  const panels = $$('[role=tabpanel]', how);
  const wrap = $('.steps-wrap'), rail = $('.rail'), dots = $$('.rail i'), fill = $('.rail-fill');
  let railF = 0;
  const drawRail = () => {
    const wr = wrap.getBoundingClientRect();
    const pos = tabs.map((t) => { const n = t.querySelector('.step-n').getBoundingClientRect(); return n.top + n.height / 2 - wr.top; });
    const i = Math.min(tabs.length - 1, Math.floor(railF));
    const tgt = i >= tabs.length - 1 ? pos[i] : pos[i] + (pos[i + 1] - pos[i]) * Math.min(1, railF - i);
    rail.style.setProperty('--t0', pos[0] + 'px');
    rail.style.setProperty('--th', (pos[pos.length - 1] - pos[0]) + 'px');
    rail.style.setProperty('--fh', Math.max(0, tgt - pos[0]) + 'px');
    dots.forEach((d, k) => { d.style.top = (pos[k] - 5) + 'px'; d.classList.toggle('on', k <= i); d.classList.toggle('cur', k === i); });
  };
  let railRaf = 0, railUntil = 0;
  const railLoop = () => { drawRail(); if (performance.now() < railUntil) railRaf = requestAnimationFrame(railLoop); else railRaf = 0; };
  const kickRail = () => { railUntil = performance.now() + 950; if (!railRaf) railRaf = requestAnimationFrame(railLoop); };
  window.addEventListener('resize', drawRail);
  let current = -1, howST = null;
  const select = (i) => {
    if (i === current) return;
    current = i;
    tabs.forEach((t, k) => { const on = k === i; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; t.closest('.step').classList.toggle('is-active', on); });
    kickRail();
    panels.forEach((p, k) => {
      if (k === i) { p.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('is-active'))); }
      else { p.classList.remove('is-active'); p.hidden = true; }
    });
  };
  const goStep = (i) => {
    if (howST) { const d = howST.end - howST.start; scrollToY(howST.start + d * ((i + 0.35) / tabs.length)); }
    else { railF = i; select(i); }
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => goStep(i));
    t.addEventListener('keydown', (e) => {
      const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      let to = null;
      if (e.key in keys) to = Math.max(0, Math.min(tabs.length - 1, current + keys[e.key]));
      if (e.key === 'Home') to = 0; if (e.key === 'End') to = tabs.length - 1;
      if (to !== null) { e.preventDefault(); goStep(to); tabs[to].focus({ preventScroll: true }); }
    });
  });
  select(0); drawRail();
  if (MOTION) {
    howST = ScrollTrigger.create({
      trigger: '.how-sec', start: 'top top', end: () => '+=' + Math.round(window.innerHeight * tabs.length * 0.75),
      pin: '.how-pin', anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: (st) => {
        const f = st.progress * tabs.length, i = Math.min(tabs.length - 1, Math.floor(f));
        railF = f;
        select(i); drawRail();
      },
    });
    gsap.from('#h-how', { y: 30, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.how-sec', start: 'top 70%' } });
  }

  /* ---------- George ---------- */
  if (MOTION) {
    const g = gsap.timeline({ scrollTrigger: { trigger: '.george', start: 'top 70%', once: true }, defaults: { ease: 'expo.out' } });
    g.fromTo('.george-photo', { clipPath: 'inset(22% 8% 0% 8% round 28px)', y: 40 }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', y: 0, duration: 1.6 }, 0)
      .fromTo('.george-photo img', { scale: 1.32 }, { scale: 1.12, duration: 1.9 }, 0)
      .from('.george-photo figcaption', { y: 24, opacity: 0, duration: 1 }, 0.7);
    if (window.SplitText) {
      const s = SplitText.create('#h-george', { type: 'lines', linesClass: 'line', mask: 'lines', aria: 'auto' });
      g.from(s.lines, { yPercent: 110, duration: 1.1, stagger: 0.08 }, 0.15);
    }
    g.from('.george-copy .lede', { y: 24, opacity: 0, duration: 1 }, 0.35)
      .from('.rules li', { y: 24, opacity: 0, duration: 1, stagger: 0.09 }, 0.5)
      .from('.facts span', { y: 16, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.85);
    $$('.facts b[data-count]').forEach((b, k) => {
      const to = +b.dataset.count, dec = +(b.dataset.dec || 0), suf = b.dataset.suffix || '', o = { v: 0 };
      g.to(o, { v: to, duration: 1.4, ease: 'power3.out', onUpdate: () => { b.textContent = o.v.toFixed(dec) + suf; } }, 0.9 + k * 0.08);
    });
    gsap.to('.george-photo img', { yPercent: -3, ease: 'none', scrollTrigger: { trigger: '.george-sec', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  /* ---------- Reviews: typed quotes ---------- */
  const REVIEWS = [
    ['Aaron Howard', 'Fantastic service from start to finish. Professional, knowledgeable and always quick to respond to any questions. They make everything straightforward and take the stress out of accounts.'],
    ['Peter Hale', "I couldn't be happier with the service I've received from George. From the very beginning, everything has been handled professionally, efficiently, and with great attention to detail."],
    ['Madison Fitzgerald', 'Amazing service. Really helpful and talked me through everything, very knowledgeable. Fast and hassle free tax return made my life so much easier.'],
    ['Max Hoskin', "Super professional and knowledgeable with great, responsive communication. Impressive new boutique accounting firm I'd recommend to others."],
    ['Liam Roche', 'Amazing service quick and reliable extremely helpful in explaining things in the simplest way and giving me full confidence in my accounts side of business.'],
    ['Seeralan Muthu', 'I received services from UniFinancial Solutions on VAT filings and company tax return. In my dealings with George, I found him to be very professional and competent in his work.'],
  ];
  const typed = $('.rv-typed'), live = $('#rv-live'), nameEl = $('#rv-name'), countEl = $('#rv-count'), pauseBtn = $('#rv-pause');
  let ri = 0, typeTimer = null, nextTimer = null, rvPaused = !MOTION, rvVisible = false;
  const pad = (x) => String(x).padStart(2, '0');
  const show = (i, announce) => {
    ri = (i + REVIEWS.length) % REVIEWS.length;
    clearTimeout(typeTimer); clearTimeout(nextTimer);
    const [name, text] = REVIEWS[ri];
    const q = '“' + text + '”';
    nameEl.textContent = name; countEl.textContent = pad(ri + 1) + ' / ' + pad(REVIEWS.length);
    live.setAttribute('aria-live', announce ? 'polite' : 'off');
    live.textContent = q + ' ' + name;
    if (!MOTION) { typed.textContent = q; return; }
    let c = 0;
    const step = () => {
      c += 2; typed.textContent = q.slice(0, c);
      if (c < q.length) typeTimer = setTimeout(step, 22);
      else if (!rvPaused && rvVisible) nextTimer = setTimeout(() => show(ri + 1), 4200);
    };
    step();
  };
  const quoteBox = $('.rv-quote');
  const reserve = () => {
    const m = document.createElement('p'); m.className = 'rv-typed'; m.setAttribute('aria-hidden', 'true');
    m.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;width:' + quoteBox.clientWidth + 'px';
    quoteBox.style.position = 'relative'; quoteBox.appendChild(m);
    let max = 0; REVIEWS.forEach(([, t]) => { m.textContent = '“' + t + '”'; max = Math.max(max, m.offsetHeight); });
    m.remove(); quoteBox.style.minHeight = max + 'px';
  };
  reserve(); window.addEventListener('resize', reserve); document.fonts && document.fonts.ready.then(reserve);
  $('#rv-prev').addEventListener('click', () => show(ri - 1, true));
  $('#rv-next').addEventListener('click', () => show(ri + 1, true));
  const setRvPaused = (p) => { rvPaused = p; setIcon(pauseBtn, p ? 'play' : 'pause', p ? 'Play reviews' : 'Pause reviews'); if (p) clearTimeout(nextTimer); else show(ri + 1); };
  pauseBtn.addEventListener('click', () => setRvPaused(!rvPaused));
  if (!MOTION) setIcon(pauseBtn, 'play', 'Play reviews');
  typed.textContent = '“' + REVIEWS[0][1] + '”'; nameEl.textContent = REVIEWS[0][0]; live.setAttribute('aria-live', 'off'); live.textContent = '“' + REVIEWS[0][1] + '” ' + REVIEWS[0][0];
  let rvStarted = false;
  new IntersectionObserver(([e]) => {
    rvVisible = e.isIntersecting;
    if (rvVisible && !rvStarted && MOTION) { rvStarted = true; show(0); }
    else if (!rvVisible) clearTimeout(nextTimer);
    else if (rvVisible && !rvPaused && typed.textContent.length >= ('“' + REVIEWS[ri][1] + '”').length) nextTimer = setTimeout(() => show(ri + 1), 3000);
  }, { threshold: 0.4 }).observe($('#rv'));

  /* ---------- Tunnel: rings into the close ---------- */
  const svg = $('.rings');
  const PHRASE = 'Send it on WhatsApp · We’ll take care of the rest · ';
  const NS = 'http://www.w3.org/2000/svg';
  const ringGroups = [];
  for (let i = 0; i < 9; i++) {
    const r = 150 + i * 92, fs = 15 + i * 4.2;
    const g = document.createElementNS(NS, 'g');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('id', 'ring' + i); path.setAttribute('fill', 'none');
    path.setAttribute('d', `M ${-r},0 a ${r},${r} 0 1,1 ${2 * r},0 a ${r},${r} 0 1,1 ${-2 * r},0`);
    const text = document.createElementNS(NS, 'text');
    text.setAttribute('font-size', fs.toFixed(1)); text.setAttribute('opacity', (0.9 - i * 0.07).toFixed(2));
    const tp = document.createElementNS(NS, 'textPath'); tp.setAttribute('href', '#ring' + i);
    const circ = 2 * Math.PI * r;
    const reps = Math.max(1, Math.round(circ / (fs * 0.74 * PHRASE.length)));
    tp.textContent = PHRASE.repeat(reps).toUpperCase();
    tp.setAttribute('textLength', (circ - fs * 0.4).toFixed(1)); tp.setAttribute('lengthAdjust', 'spacing');
    text.appendChild(tp); g.appendChild(path); g.appendChild(text); svg.appendChild(g);
    g.setAttribute('transform', `rotate(${(i * 37) % 360})`);
    ringGroups.push(g);
  }
  if (MOTION) {
    const diag = () => Math.hypot(window.innerWidth, window.innerHeight) / ($('.hole').offsetWidth || 300) * 1.08;
    gsap.set('.hole', { scale: 0.12 }); gsap.set('.tunnel-copy', { opacity: 0, scale: 0.9 });
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.tunnel', start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 1.5), pin: '.tunnel-pin', scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true } });
    tl.to(svg, { scale: 2.6, duration: 1 }, 0)
      .to(ringGroups, { rotation: (i) => (i % 2 ? -1 : 1) * (40 + i * 6), svgOrigin: '0 0', duration: 1 }, 0)
      .to('.hole', { scale: 1, duration: 0.45, ease: 'power2.out' }, 0.05)
      .to('.tunnel-copy', { opacity: 1, scale: 1, duration: 0.2 }, 0.32)
      .to('.hole', { scale: diag, duration: 0.4, ease: 'power2.in' }, 0.6)
      .to(svg, { opacity: 0, duration: 0.25 }, 0.75);
  }

  /* ---------- Generic reveals ---------- */
  if (MOTION) {
    gsap.utils.toArray('.join-copy > *, .card-form, .faq-head, .faq details, .rv-head, .rv').forEach((el) => {
      gsap.from(el, { y: 28, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
    window.addEventListener('load', () => ScrollTrigger.refresh());
    document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  /* ---------- Forms (Netlify) ---------- */
  const heroForm = $('#quick-wrap');
  const encode = (form) => new URLSearchParams(new FormData(form)).toString();
  const send = (form) => {
    if (window.UNIFI_REVIEW) {
      const fail = (document.querySelector('[name=rb-mode]:checked') || {}).value === 'fail';
      return new Promise((res, rej) => setTimeout(() => (fail ? rej(new Error('sim')) : res()), 900));
    }
    return fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: encode(form) })
      .then((r) => { if (!r.ok) throw new Error(r.status); });
  };
  const rb = document.getElementById('rb-close');
  if (rb) rb.addEventListener('click', () => document.getElementById('review-bar').remove());
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const busy = (btn, on) => {
    btn.disabled = on; btn.setAttribute('aria-busy', on);
    btn.querySelector('.btn-label').textContent = on ? 'Joining…' : 'Join the waitlist';
    btn.querySelector('use').setAttribute('href', on ? '#i-loader-circle' : '#i-arrow-right');
    btn.querySelector('.icon').classList.toggle('spin', on);
  };

  const quick = $('[data-form=quick]');
  const qEmail = $('#q-email'), qNote = $('#q-note'), qNoteText = qNote.textContent;
  quick.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = qEmail.value.trim();
    if (!EMAIL.test(v)) { qEmail.setAttribute('aria-invalid', 'true'); qNote.textContent = 'Enter an email address like name@business.co.uk'; qNote.classList.add('is-error'); qEmail.focus(); return; }
    qEmail.removeAttribute('aria-invalid');
    const btn = quick.querySelector('button'); busy(btn, true);
    try {
      await send(quick);
      const type = $('#q-type').value;
      heroForm.innerHTML = `<div class="quick-done" role="status" tabindex="-1"><span class="tick"><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg></span><div><strong>You're on the list.</strong><p>We'll be in touch about your place. Want to be first in line? <a href="#join">Add your name and mobile</a>.</p></div></div>`;
      heroForm.firstElementChild.focus();
      const a = heroForm.querySelector('a[href="#join"]');
      a.addEventListener('click', (ev) => { if (lenis) { ev.preventDefault(); lenis.scrollTo('#join', { offset: -20, duration: 1.4 }); } });
      $('#f-email').value = v;
      const radio = $$('[name=business_type]', $('[data-form=full]')).find((r) => r.value === type);
      if (radio) radio.checked = true;
    } catch {
      busy(btn, false);
      qNote.innerHTML = 'We couldn\'t save that just now. Try again, or email <a href="mailto:George@unifiadvisory.co.uk">George@unifiadvisory.co.uk</a>.';
      qNote.classList.add('is-error');
    }
  });
  qEmail.addEventListener('input', () => { if (qNote.classList.contains('is-error')) { qNote.textContent = qNoteText; qNote.classList.remove('is-error'); qEmail.removeAttribute('aria-invalid'); } });

  const full = $('[data-form=full]');
  const alertBox = $('#f-alert');
  const fields = {
    name: { el: $('#f-name'), err: $('#e-name'), ok: (el) => el.value.trim().length > 0 },
    email: { el: $('#f-email'), err: $('#e-email'), ok: (el) => EMAIL.test(el.value.trim()) },
    phone: { el: $('#f-phone'), err: $('#e-phone'), ok: (el) => { const d = el.value.replace(/[\s()-]/g, ''); return d === '' || /^(\+44|0044|0)7\d{9}$/.test(d); } },
    consent: { el: $('#f-consent'), err: $('#e-consent'), ok: (el) => el.checked },
  };
  const typeErr = $('#e-type'), types = $('#types');
  const typeOk = () => !!full.querySelector('[name=business_type]:checked');
  const showErr = (f, bad) => { f.el.setAttribute('aria-invalid', bad ? 'true' : 'false'); f.err.classList.toggle('show', bad); };
  Object.values(fields).forEach((f) => {
    const ev = f.el.type === 'checkbox' ? 'change' : 'blur';
    f.el.addEventListener(ev, () => { if (f.el.value || f.el.type === 'checkbox' || f.err.classList.contains('show')) showErr(f, !f.ok(f.el)); });
    f.el.addEventListener('input', () => { if (f.err.classList.contains('show') && f.ok(f.el)) showErr(f, false); });
  });
  types.addEventListener('change', () => { typeErr.classList.remove('show'); types.classList.remove('invalid'); });

  full.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.classList.remove('show');
    let first = null;
    Object.values(fields).forEach((f) => { const bad = !f.ok(f.el); showErr(f, bad); if (bad && !first) first = f.el; });
    if (!typeOk()) { typeErr.classList.add('show'); types.classList.add('invalid'); if (!first) first = full.querySelector('[name=business_type]'); }
    if (first) { first.focus(); return; }
    const btn = full.querySelector('button[type=submit]'); busy(btn, true);
    try {
      await send(full);
      const name = fields.name.el.value.trim().replace(/[<>&"]/g, '');
      const type = full.querySelector('[name=business_type]:checked').value;
      const firstIn = type === 'Limited company';
      const who = type === 'Landlord' ? 'landlords' : type === 'Sole trader' ? 'sole traders' : 'more businesses';
      $('#join-card').innerHTML = `<div class="done" role="status" tabindex="-1">
        <span class="tick-lg"><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg></span>
        <h3>You're on the list, ${name}.</h3>
        <p>${firstIn ? "Limited companies are invited first, so you're near the front. George will be in touch when your place opens." : "We'll let you know when the service opens to " + who + ". George may get in touch sooner if it's a good fit."}</p>
        <div class="bubble-wrap" aria-hidden="true"><div class="msg in">Hi ${name}, it's George at UniFi Advisory. Thanks for joining the waitlist. I'll message you here when your place opens.<div class="meta">Sample</div></div></div>
        <p style="font-size:.88rem;color:var(--ink-3)">Questions in the meantime? Email <a href="mailto:George@unifiadvisory.co.uk">George@unifiadvisory.co.uk</a>.</p>
      </div>`;
      const done = $('#join-card .done'); done.focus({ preventScroll: true });
      if (MOTION) { gsap.from(done.children, { y: 16, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07 }); ScrollTrigger.refresh(); }
    } catch {
      busy(btn, false);
      alertBox.classList.add('show');
    }
  });
})();

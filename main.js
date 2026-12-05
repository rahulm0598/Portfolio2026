/* ================================================================
   RAHUL PORTFOLIO
   Key animations:
   1. Hero photo + headline entrance
   2. Hero HORIZONTAL SLIDE on vertical scroll (Serge Studios exact)
   3. Lenis smooth scrollTo for nav links ("that fast thing")
   4. ScrollTrigger reveals throughout
   ================================================================ */


/* ── Custom Cursor — transform-only, runs on the GSAP ticker ── */
const cursorEl = document.getElementById('cursor');
const followerEl = document.getElementById('cursorFollower');
let mouseX = 0, mouseY = 0, follX = 0, follY = 0;
document.addEventListener('mousemove', e => {
  mouseX = e.clientX; mouseY = e.clientY;
}, { passive: true });
gsap.ticker.add(() => {
  follX += (mouseX - follX) * .12; follY += (mouseY - follY) * .12;
  cursorEl.style.transform = `translate3d(${mouseX}px,${mouseY}px,0) translate(-50%,-50%)`;
  followerEl.style.transform = `translate3d(${follX}px,${follY}px,0) translate(-50%,-50%)`;
});
document.querySelectorAll('a,button,summary,input,textarea,.skill-pill,.work-end-link').forEach(el => {
  el.addEventListener('mouseenter', () => { cursorEl.classList.add('hover'); followerEl.classList.add('hover'); });
  el.addEventListener('mouseleave', () => { cursorEl.classList.remove('hover'); followerEl.classList.remove('hover'); });
});

/* ── Lenis smooth scroll ────────────────────────────────────── */
const lenis = new Lenis({
  /* 1.4 felt like lag rather than smoothness. 1.0 still glides but the
     page starts moving the moment the wheel does. */
  duration: 1.0,
  easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  wheelMultiplier: 1,
  touchMultiplier: 1.6,
});
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(time => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

/* ── GSAP setup ─────────────────────────────────────────────── */
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Split-text helpers (vanilla SplitText) ─────────────────── */
/* Wraps every char in .char spans — preserves <br> and child elements */
function wrapChars(node) {
  [...node.childNodes].forEach(child => {
    if (child.nodeType === 3) {
      const frag = document.createDocumentFragment();
      [...child.textContent].forEach(ch => {
        const s = document.createElement('span');
        s.className = 'char';
        s.textContent = ch === ' ' ? ' ' : ch;
        frag.appendChild(s);
      });
      node.replaceChild(frag, child);
    } else if (child.nodeType === 1 && child.tagName !== 'BR') {
      wrapChars(child);
    }
  });
}

/* Wraps every word in .w spans — preserves <em> etc. */
function wrapWords(node) {
  [...node.childNodes].forEach(child => {
    if (child.nodeType === 3) {
      const frag = document.createDocumentFragment();
      child.textContent.split(/(\s+)/).forEach(part => {
        if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
        const s = document.createElement('span');
        s.className = 'w';
        s.textContent = part;
        frag.appendChild(s);
      });
      node.replaceChild(frag, child);
    } else if (child.nodeType === 1) {
      wrapWords(child);
    }
  });
}

/* ── Navbar: white-glass on hero → dark after hero ──────────── */
ScrollTrigger.create({
  trigger: '#heroOuter',
  start: 'bottom+=0 64px',
  onEnter: () => document.getElementById('navbar').classList.add('dark'),
  onLeaveBack: () => document.getElementById('navbar').classList.remove('dark'),
});


/* ================================================================
   NAV LINK SMOOTH SCROLL
   — "that fast thing": Lenis scrollTo with snappy ease-out quart
   ================================================================ */
/* Hamburger toggle */
const hamburger = document.getElementById('hamburger');
const mobMenu   = document.getElementById('mobMenu');
if (hamburger) {
  const setMenu = open => {
    hamburger.classList.toggle('open', open);
    mobMenu.classList.toggle('open', open);
    // Freeze the page underneath: without this the overlay scrolls the
    // content behind it and closing drops you somewhere unexpected.
    document.documentElement.classList.toggle('menu-open', open);
    if (open) lenis.stop(); else lenis.start();
  };
  hamburger.addEventListener('click', () => {
    setMenu(!mobMenu.classList.contains('open'));
  });
  mobMenu.querySelectorAll('.mob-menu-link').forEach(link => {
    link.addEventListener('click', () => {
      setMenu(false);
    });
  });
}

/* Logo + Home → scroll to very top */
['navLogo', 'navHome', 'mobHome'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', e => {
    e.preventDefault();
    lenis.scrollTo(0, { duration: 1.5, easing: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 });
  });
});

document.querySelectorAll('a[data-scroll], a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const href = a.getAttribute('href');
    if (!href || !href.startsWith('#')) return;
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    lenis.scrollTo(target, {
      offset: -64,
      duration: 2.5,
      easing: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
    });
  });
});

/* ================================================================
   HERO ENTRANCE — photo, brandmark, text, card, arrow
   ================================================================ */
const isMob = window.innerWidth <= 768;

gsap.set('#heroPhoto', { opacity: isMob ? 1 : 0 });
gsap.set('#heroBrandmark', { opacity: 0, y: -20 });
gsap.set('.hl', { y: '110%' });
gsap.set('.hl-g', { y: '110%' });
gsap.set('#hlMain', { opacity: 1 });
gsap.set('.hero-stats', { opacity: 0 });
gsap.set('#heroArrow', { opacity: 0 });
gsap.set('.hero-tech-chip', { opacity: 0, scale: 0.8, y: 10 });

/* Load: photo + "I'm Rahul." enters, stays — paused, fired by preloader */
const heroTl = gsap.timeline({ paused: true, defaults: { ease: 'power4.out' } });
heroTl
  .to('#heroPhoto', { opacity: 1, duration: isMob ? 0 : 1.6 }, 0)
  .to('#heroBrandmark', { opacity: 1, y: 0, duration: 0.8 }, 0.25)
  .to('.hl-g', { y: '0%', duration: 0.9 }, 0.45)
  .to('#heroArrow', { opacity: 1, duration: 0.6 }, 1.5)
  .to('.hero-tech-chip', { opacity: 1, scale: 1, y: 0, stagger: 0.12, duration: 0.7, ease: 'back.out(1.5)' }, 1.5);

/* ================================================================
   PRELOADER — counter ticks to 100, name exits, curtain lifts
   ================================================================ */
const preEl = document.getElementById('preloader');
const preCountEl = document.getElementById('preCounter');
const preNameEl = document.getElementById('preName');

if (reduceMotion) {
  preEl.style.display = 'none';
  heroTl.progress(1);
} else {
  wrapChars(preNameEl);
  gsap.set('#preName .char', { yPercent: 120 });
  lenis.stop();

  const cnt = { v: 0 };
  gsap.timeline({
    onComplete: () => { preEl.style.display = 'none'; lenis.start(); }
  })
    .to('#preName .char', { yPercent: 0, stagger: 0.04, duration: 0.7, ease: 'power4.out' }, 0)
    .to(cnt, {
      v: 100, duration: 1.5, ease: 'power2.inOut',
      onUpdate: () => { preCountEl.textContent = Math.round(cnt.v); }
    }, 0)
    .to('#preName .char', { yPercent: -120, stagger: 0.03, duration: 0.5, ease: 'power3.in' }, 1.3)
    .to('.pre-counter', { opacity: 0, duration: 0.3 }, 1.5)
    .to(preEl, { yPercent: -100, duration: 0.9, ease: 'power4.inOut' }, 1.7)
    .add(() => heroTl.play(), 2.0);
}

/* Stats appear with "Software engineering..." on scroll step 2 */
gsap.fromTo('.hero-stats',
  { opacity: 0, y: 16 },
  { opacity: 1, y: 0, ease: 'power3.out',
    scrollTrigger: { trigger: '#heroOuter', start: 'top+=30% top', end: 'top+=42% top', scrub: 0.4 }
  }
);

/* Scroll step 1: "I'm Rahul." exits — fromTo so it reverses cleanly on scroll up */
/* Step 1 — "I'm Rahul." exits: 5% → 22% */
gsap.fromTo('.hl-g',
  { y: '0%' },
  { y: '-110%', ease: 'power3.in',
    scrollTrigger: { trigger: '#heroOuter', start: 'top+=5% top', end: 'top+=22% top', scrub: 0.4 }
  }
);

/* Step 2 — "Software engineering..." enters: 25% → 42% */
gsap.fromTo('.hl',
  { y: '110%' },
  { y: '0%', stagger: 0.08, ease: 'power3.out',
    scrollTrigger: { trigger: '#heroOuter', start: 'top+=25% top', end: 'top+=42% top', scrub: 0.4 }
  }
);

/* Step 3 — slide 2 exits left: 72% → 84%, rests empty 84→100% before About */
gsap.fromTo('.s2-headline',
  { x: '0%' },
  { x: '-120%', ease: 'power3.in',
    scrollTrigger: { trigger: '#heroOuter', start: 'top+=72% top', end: 'top+=84% top', scrub: 0.4 }
  }
);

/* Perpetual bubble float — paused when hero scrolls out of view */
const chipTweens = [
  gsap.to('#chipAngular', { y: -14, x: 6, duration: 2.8, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 2.5 }),
  gsap.to('#chipAngular', { rotation: 2, duration: 3.4, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 2.5 }),
  gsap.to('#chipPython', { y: 12, x: -8, duration: 3.2, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 2.8 }),
  gsap.to('#chipPython', { rotation: -2, duration: 3.8, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 2.8 }),
  gsap.to('#chipNode', { y: -10, x: 5, duration: 3.0, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 3.0 }),
  gsap.to('#chipNode', { rotation: 1.5, duration: 2.6, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 3.0 }),
];
ScrollTrigger.create({
  trigger: '#heroOuter',
  start: 'top bottom',
  end: 'bottom top',
  onToggle: self => chipTweens.forEach(t => self.isActive ? t.play() : t.pause()),
});

/* ================================================================
   HERO HORIZONTAL SLIDE  (the Serge Studios signature scroll effect)

   Architecture:
   - #heroOuter is 200vh tall
   - .hero is position:sticky top:0 (stays at top for 200vh of scroll)
   - #heroSlides is 200vw wide flex row (slide1 | slide2)
   - GSAP scrubs #heroSlides x from 0 to -100vw
     as user scrolls through the SECOND 100vh of #heroOuter

   Result: the content horizontally slides from slide1 → slide2
   while the photo stays centered (it's outside the slides container)
   ================================================================ */
/* ================================================================
   RESPONSIVE ANIMATIONS — gsap.matchMedia
   ================================================================ */
// Hero slides transition works for all screens
gsap.to('#heroSlides', {
  x: '-100vw',
  ease: 'none',
  scrollTrigger: {
    trigger: '#heroOuter',
    start: 'top+=50% top',
    end:   'top+=65% top',
    scrub: 0.4,
  }
});

/* ================================================================
   HERO PHOTO PAN — horizontal only

   The <img> is sized by its own aspect at height:100%, so it is always
   wider than the viewport. heroX() returns the translateX that puts the
   subject where we want him, then clamps it so neither edge can ever
   come inside the viewport. Pure translate: one composited transform,
   and zero vertical movement.
   ================================================================ */
const HERO_PHOTO = {
  desktop: { ratio: 5331 / 1500, subject: 0.576, drift: 0.12 },
  mobile:  { ratio: 1983 / 1568, subject: 0.437, drift: 0.15 },
};

function heroX(cfg, driftFraction) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.max(cfg.ratio * vh, vw);        // rendered element width
  const want = vw / 2 - cfg.subject * w + driftFraction * vw;
  // x must stay within [vw - w, 0] or an edge shows
  return Math.min(0, Math.max(vw - w, want));
}

// Photo pan logic
const mm = gsap.matchMedia();

mm.add("(min-width: 769px)", () => {
  const cfg = HERO_PHOTO.desktop;
  const pan = gsap.fromTo('#heroPhoto',
    { x: () => heroX(cfg, 0) },
    {
      x: () => heroX(cfg, cfg.drift),
      ease: 'none',
      scrollTrigger: {
        trigger: '#heroOuter',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.8,
        invalidateOnRefresh: true,
      }
    }
  );
  return () => { pan.scrollTrigger && pan.scrollTrigger.kill(); pan.kill(); };
});

mm.add("(max-width: 768px)", () => {
  const cfg = HERO_PHOTO.mobile;
  const pan = gsap.fromTo('#heroPhoto',
    { x: () => heroX(cfg, 0) },
    {
      x: () => heroX(cfg, cfg.drift),
      ease: 'none',
      scrollTrigger: {
        trigger: '#heroOuter',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.6,
        invalidateOnRefresh: true,
      }
    }
  );
  return () => { pan.scrollTrigger && pan.scrollTrigger.kill(); pan.kill(); };
});

// Horizontal work track — desktop only
mm.add("(min-width: 769px)", () => {
  const track = document.querySelector('.horizontal-track');
  const hSection = document.querySelector('.horizontal-section');
  if (track && hSection) {
    gsap.to(track, {
      x: () => -(track.scrollWidth - window.innerWidth) + 80,
      ease: 'none',
      scrollTrigger: {
        trigger: hSection,
        start: 'top top',
        end: () => '+=' + (track.scrollWidth - window.innerWidth + 80),
        scrub: 0.6, pin: true, anticipatePin: 1, invalidateOnRefresh: true,
      }
    });
  }
});

/* ================================================================
   SCROLL-VELOCITY SKEW — removed.
   skewY on .testimonials-grid / .skills-grid forced a layout + repaint
   of those whole subtrees on every scroll frame. It was the second
   biggest cost after the hero image, and purely decorative.
   ================================================================ */

/* ================================================================
   OFFSCREEN ANIMATION PAUSE — infinite CSS animations (shimmer,
   marquee, card demos) stop painting when section not visible
   ================================================================ */
const animIO = new IntersectionObserver(entries => {
  entries.forEach(en => en.target.classList.toggle('anim-off', !en.isIntersecting));
}, { rootMargin: '120px' });
document.querySelectorAll('.hero, .wc-media, .hero-arrow')
  .forEach(el => animIO.observe(el));

// Refresh triggers after logic is set
ScrollTrigger.refresh();

/* ================================================================
   SCROLL REVEAL — all sections
   ================================================================ */

/* Helper: char-stagger mask reveal for big headlines */
function revealTitle(el, trigger, delay = 0) {
  const t = typeof el === 'string' ? document.querySelector(el) : el;
  if (!t) return;
  wrapChars(t);
  gsap.from(t.querySelectorAll('.char'), {
    yPercent: 120, stagger: 0.028, duration: 0.9, delay,
    ease: 'power4.out',
    scrollTrigger: { trigger, start: 'top 85%', toggleActions: 'play none none none' }
  });
}

/* Helper: fade-up for body copy / labels */
function fadeUp(el, trigger, delay = 0, stagger = 0) {
  gsap.from(el, {
    y: 30, opacity: 0, duration: 0.8, delay, stagger,
    ease: 'power3.out',
    scrollTrigger: { trigger, start: 'top 88%', toggleActions: 'play none none none' }
  });
}

/* ── ABOUT ── */
gsap.from('.about-section .section-label', {
  x: -24, opacity: 0, duration: 0.7, ease: 'power3.out',
  scrollTrigger: { trigger: '.about-section', start: 'top 85%', toggleActions: 'play none none none' }
});
/* Word-by-word brighten as you scroll through the paragraph */
const aboutTextEl = document.getElementById('aboutText');
wrapWords(aboutTextEl);
gsap.fromTo('#aboutText .w',
  { opacity: 0.12 },
  { opacity: 1, stagger: 0.05, ease: 'none',
    scrollTrigger: { trigger: '.about-section', start: 'top 75%', end: 'center 45%', scrub: 0.5 }
  }
);
fadeUp('.about-row', '.about-section', 0.25);

/* ── SKILLS ── */
gsap.from('.skills-section .section-label', {
  x: -24, opacity: 0, duration: 0.7, ease: 'power3.out',
  scrollTrigger: { trigger: '.skills-section', start: 'top 85%', toggleActions: 'play none none none' }
});
revealTitle('.skills-section .section-title', '.skills-section .section-head', 0.1);
fadeUp('.skills-section .section-lede', '.skills-section .section-head', 0.2);

/* Category cards rise in sequence, pills follow inside each card */
gsap.from('.skill-group', {
  opacity: 0, y: 34, stagger: 0.09, duration: 0.85, ease: 'power3.out',
  scrollTrigger: { trigger: '.skills-grid', start: 'top 82%', toggleActions: 'play none none none' }
});
gsap.from('.skill-pill', {
  opacity: 0, y: 12, scale: 0.94, duration: 0.5, ease: 'power2.out',
  stagger: { each: 0.018, from: 'start' },
  scrollTrigger: { trigger: '.skills-grid', start: 'top 80%', toggleActions: 'play none none none' }
});

/* ── WORK ── */
gsap.from('.work-header .section-label', {
  x: -24, opacity: 0, duration: 0.7, ease: 'power3.out',
  scrollTrigger: { trigger: '.work-header', start: 'top 88%', toggleActions: 'play none none none' }
});
revealTitle('.work-header .section-title', '.work-header', 0.1);

/* Mobile-only: work cards stagger in vertically */
if (window.innerWidth <= 768) {
  gsap.from('.work-card', {
    opacity: 0, y: 40, stagger: 0.12, duration: 0.85, ease: 'power3.out',
    scrollTrigger: { trigger: '.horizontal-track', start: 'top 82%', toggleActions: 'play none none none' }
  });
}

/* ── TESTIMONIALS ── */
gsap.from('.testimonials-section .section-label', {
  x: -24, opacity: 0, duration: 0.7, ease: 'power3.out',
  scrollTrigger: { trigger: '.testimonials-section', start: 'top 85%', toggleActions: 'play none none none' }
});
gsap.set('.t-card', { y: 36 });
gsap.to('.t-card', {
  opacity: 1, y: 0, stagger: 0.1, duration: 0.85, ease: 'power3.out',
  scrollTrigger: { trigger: '.testimonials-grid', start: 'top 78%', toggleActions: 'play none none reverse' }
});

/* ── FAQ ── */
gsap.from('.faq-section .section-label', {
  x: -24, opacity: 0, duration: 0.7, ease: 'power3.out',
  scrollTrigger: { trigger: '.faq-section', start: 'top 88%', toggleActions: 'play none none none' }
});
revealTitle('.faq-section .section-title', '.faq-section', 0.1);
gsap.from('.faq-item', {
  opacity: 0, y: 18, stagger: 0.06, duration: 0.7, ease: 'power2.out',
  scrollTrigger: { trigger: '.faq-list', start: 'top 80%', toggleActions: 'play none none reverse' }
});

/* ── MAGNETIC BUTTONS
   ================================================================ */
document.querySelectorAll('.magnetic').forEach(btn => {
  const s = 0.38;
  btn.addEventListener('mousemove', e => {
    const r = btn.getBoundingClientRect();
    gsap.to(btn, { x: (e.clientX - r.left - r.width / 2) * s, y: (e.clientY - r.top - r.height / 2) * s, duration: .4, ease: 'power2.out' });
  });
  btn.addEventListener('mouseleave', () => {
    gsap.to(btn, { x: 0, y: 0, duration: .7, ease: 'elastic.out(1,.35)' });
  });
});

/* ================================================================
   CARD 04 — live counter animation
   ================================================================ */
const chartValEl = document.getElementById('chartVal');
if (chartValEl) {
  let chartVisible = false;
  new IntersectionObserver(([en]) => { chartVisible = en.isIntersecting; })
    .observe(chartValEl);
  setInterval(() => {
    if (!chartVisible) return;
    const base = 2400;
    const val = base + Math.floor(Math.random() * 200 - 100);
    chartValEl.textContent = val.toLocaleString();
  }, 1200);
}

/* ================================================================
   CONTACT — reveals
   ================================================================ */
gsap.from('.contact-section .section-label', {
  x: -24, opacity: 0, duration: 0.7, ease: 'power3.out',
  scrollTrigger: { trigger: '.contact-section', start: 'top 85%', toggleActions: 'play none none none' }
});
revealTitle('.contact-title', '.contact-section', 0.08);
fadeUp('.contact-lede', '.contact-section', 0.3);
gsap.from('.cc-item', {
  x: -18, opacity: 0, stagger: 0.08, duration: 0.7, ease: 'power3.out',
  scrollTrigger: { trigger: '.contact-channels', start: 'top 88%', toggleActions: 'play none none none' }
});
gsap.from('.contact-form-wrap', {
  y: 36, opacity: 0, duration: 0.9, ease: 'power3.out',
  scrollTrigger: { trigger: '.contact-form-wrap', start: 'top 86%', toggleActions: 'play none none none' }
});

/* ================================================================
   FOOTER
   ================================================================ */
gsap.from('.footer-grid > *', {
  y: 24, opacity: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out',
  scrollTrigger: { trigger: '.footer-grid', start: 'top 92%', toggleActions: 'play none none none' }
});

/* ================================================================
   CONTACT FORM
   Posts to the Vercel serverless function at /api/contact.
   If the site is ever served from a different origin than the API
   (GitHub Pages, for example), set window.CONTACT_ENDPOINT to the
   absolute URL before this script loads.
   ================================================================ */
(() => {
  const form = document.getElementById('contactForm');
  if (!form) return;

  const ENDPOINT = window.CONTACT_ENDPOINT || '/api/contact';
  const MAX_MESSAGE = 4000;

  const submitBtn = document.getElementById('cfSubmit');
  const statusEl = document.getElementById('cfStatus');
  const countEl = document.getElementById('cfCount');
  const messageEl = document.getElementById('cfMessage');
  const openedAt = Date.now();

  const fields = {
    name: document.getElementById('cfName'),
    email: document.getElementById('cfEmail'),
    subject: document.getElementById('cfSubject'),
    message: messageEl,
  };

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

  /* ── Error helpers ────────────────────────────────────────── */
  const wrapperOf = input => input.closest('.cf-field');

  function setError(key, msg) {
    const input = fields[key];
    if (!input) return;
    const wrap = wrapperOf(input);
    const err = document.getElementById(input.getAttribute('aria-describedby').split(' ')[0]);
    if (msg) {
      wrap.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
      if (err) err.textContent = msg;
    } else {
      wrap.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
      if (err) err.textContent = '';
    }
  }

  function clearErrors() {
    Object.keys(fields).forEach(k => setError(k, ''));
  }

  function setStatus(msg, kind) {
    statusEl.textContent = msg;
    statusEl.classList.toggle('is-shown', Boolean(msg));
    statusEl.classList.toggle('is-ok', kind === 'ok');
    statusEl.classList.toggle('is-err', kind === 'err');
  }

  /* ── Client-side validation — mirrors lib/mailer.js ───────── */
  function validate() {
    const errors = {};
    const name = fields.name.value.trim();
    const email = fields.email.value.trim();
    const message = fields.message.value.trim();

    if (!name) errors.name = 'Please tell me your name.';
    else if (name.length > 80) errors.name = 'Name must be under 80 characters.';

    if (!email) errors.email = 'An email is needed so I can reply.';
    else if (!EMAIL_RE.test(email)) errors.email = 'That email address does not look right.';

    if (!message) errors.message = 'Add a message so I know what this is about.';
    else if (message.length < 10) errors.message = 'A little more detail, please — at least 10 characters.';
    else if (message.length > MAX_MESSAGE) errors.message = `Message must be under ${MAX_MESSAGE} characters.`;

    return errors;
  }

  /* ── Live character count ─────────────────────────────────── */
  function updateCount() {
    const n = messageEl.value.length;
    countEl.textContent = `${n} / ${MAX_MESSAGE}`;
    countEl.classList.toggle('is-near', n > MAX_MESSAGE * 0.9);
  }
  messageEl.addEventListener('input', updateCount);
  updateCount();

  /* Clear a field's error as soon as the visitor starts fixing it */
  Object.entries(fields).forEach(([key, input]) => {
    input.addEventListener('input', () => {
      if (wrapperOf(input).classList.contains('is-invalid')) setError(key, '');
    });
  });

  /* ── Submit ───────────────────────────────────────────────── */
  let sending = false;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;

    clearErrors();
    setStatus('', null);

    const errors = validate();
    if (Object.keys(errors).length) {
      Object.entries(errors).forEach(([k, m]) => setError(k, m));
      const first = fields[Object.keys(errors)[0]];
      first.focus();
      setStatus('Please fix the highlighted fields.', 'err');
      return;
    }

    sending = true;
    submitBtn.disabled = true;
    submitBtn.classList.add('is-sending');
    submitBtn.querySelector('.cf-submit-label').textContent = 'Sending';
    setStatus('', null);

    const payload = {
      name: fields.name.value.trim(),
      email: fields.email.value.trim(),
      subject: fields.subject.value.trim(),
      message: fields.message.value.trim(),
      company: document.getElementById('cfCompany').value,
      elapsed: Date.now() - openedAt,
    };

    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      let data = {};
      try { data = await res.json(); } catch { /* empty or non-JSON body */ }

      if (res.ok && data.ok) {
        form.reset();
        updateCount();
        setStatus('Message sent. I\u2019ll get back to you within a day.', 'ok');
      } else if (res.status === 422 && data.errors) {
        Object.entries(data.errors).forEach(([k, m]) => setError(k, m));
        setStatus('Please fix the highlighted fields.', 'err');
      } else if (res.status === 429) {
        setStatus(data.error || 'Too many messages just now. Try again in a few minutes.', 'err');
      } else {
        setStatus(data.error || 'Something went wrong. Email me directly at rahulmurali9080@gmail.com.', 'err');
      }
    } catch {
      setStatus('Could not reach the server. Email me directly at rahulmurali9080@gmail.com.', 'err');
    } finally {
      sending = false;
      submitBtn.disabled = false;
      submitBtn.classList.remove('is-sending');
      submitBtn.querySelector('.cf-submit-label').textContent = 'Send message →';
    }
  });
})();

/* ================================================================
   RAG CARD — SCRIPTED DEMO
   ----------------------------------------------------------------
   Keyword-matched, pre-written answers. No model, no network call,
   nothing a visitor can run up a bill on. The retrieval diagram is
   used as the "thinking" state so the architecture gets shown on
   every reply.
   ================================================================ */
(() => {
  const chat  = document.getElementById('ragChat');
  const log   = document.getElementById('ragLog');
  const form  = document.getElementById('ragForm');
  const field = document.getElementById('ragQ');
  const chips = document.getElementById('ragChips');
  const flow  = document.getElementById('ragFlow');
  if (!chat || !log || !form || !field || !chips || !flow) return;

  // First match wins, so order matters: narrower patterns first.
  const SCRIPT = [
    { re: /\b(stack|tech|built|build|tools?|language)\b/,
      a: 'Python for the pipeline, Pinecone for vectors, GPT-4 for generation.' },
    { re: /\b(pinecone|vector|embedding|index)\b/,
      a: 'Documents are chunked, embedded, and stored in Pinecone. A query is embedded the same way, then matched by cosine similarity.' },
    { re: /\b(chunk|split|token)\b/,
      a: 'Documents are split into overlapping chunks before embedding, so an answer never gets cut in half at a boundary.' },
    { re: /\b(model|gpt|llm|openai)\b/,
      a: 'GPT-4 does the generation. It only sees the retrieved passages, never the whole corpus.' },
    { re: /\b(hallucinat|accurate|accuracy|wrong|trust|source)\b/,
      a: 'That is the point of retrieval: the model answers from passages it was handed, so claims trace back to a document instead of to its training data.' },
    { re: /\b(how|what|explain|work|rag)\b/,
      a: 'Retrieve first, generate second. The question is embedded, the closest passages come back from the vector store, and only those go to the model.' },
    { re: /\b(slow|fast|speed|latency|performance)\b/,
      a: 'Retrieval is the cheap part — milliseconds. Generation dominates the latency.' },
    { re: /\b(demo|live|try|url|link|github|code|repo)\b/,
      a: 'No public demo for this one — it runs against private documents. The other projects on this page are live.' },
    { re: /\b(hire|hiring|available|job|work with|contact|email)\b/,
      a: 'Rahul is open to full-time roles. The contact form is at the bottom of this page.' },
  ];
  const FALLBACK = 'This is a scripted demo, so I only know this project. Try asking about the stack, the vector store, chunking, or accuracy.';
  const STARTERS = ['How does RAG work?', 'What stack?', 'Why not hallucinate?'];

  let busy = false;

  const scroll = () => { log.scrollTop = log.scrollHeight; };

  const say = (who, text) => {
    const el = document.createElement('div');
    el.className = 'rc-msg rc-msg-' + who;
    el.textContent = text;
    log.appendChild(el);
    scroll();
  };

  const answerFor = q => {
    const t = q.toLowerCase();
    const hit = SCRIPT.find(r => r.re.test(t));
    return hit ? hit.a : FALLBACK;
  };

  const ask = q => {
    if (busy) return;
    const text = q.trim();
    if (!text) return;
    busy = true;
    chips.hidden = true;
    say('you', text);
    field.value = '';

    // Play the retrieval diagram, then answer.
    flow.classList.remove('is-running');
    void flow.offsetWidth;               // restart the packet animation
    flow.classList.add('is-running');
    setTimeout(() => {
      flow.classList.remove('is-running');
      say('bot', answerFor(text));
      busy = false;
    }, 1700);
  };

  form.addEventListener('submit', e => {
    e.preventDefault();
    ask(field.value);
  });

  STARTERS.forEach(s => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rc-chip';
    b.textContent = s;
    b.addEventListener('click', () => ask(s));
    chips.appendChild(b);
  });

  say('bot', 'Ask me about this project — the pipeline, the vector store, how it avoids making things up.');
})();

// UCT Cricket Club — shared interactions
'use strict';

// Lets CSS hide reveal-on-scroll content only when JS is running
document.documentElement.classList.add('js');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

// ------------------------------------------------------------
// Nav: shadow + shrink, hide on scroll down, reading progress
// ------------------------------------------------------------
const nav = document.getElementById('nav');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

const progress = document.createElement('div');
progress.className = 'scroll-progress';
if (nav) nav.appendChild(progress);

let lastY = window.scrollY;
let ticking = false;
function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const p = max > 0 ? Math.min(y / max, 1) : 0;

  if (nav) {
    nav.classList.toggle('scrolled', y > 10);
    const menuOpen = navLinks && navLinks.classList.contains('open');
    // Hide when scrolling down past the hero, show as soon as the user scrolls up
    if (!menuOpen && y > 320 && y > lastY + 4) nav.classList.add('nav-hidden');
    else if (y < lastY - 4 || y <= 320) nav.classList.remove('nav-hidden');
  }
  progress.style.setProperty('--progress', p.toFixed(4));
  updateToTop(y, p);
  updateTimeline();
  lastY = y;
  ticking = false;
}
window.addEventListener('scroll', () => {
  if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
}, { passive: true });

// ------------------------------------------------------------
// Mobile menu (full-screen, links cascade in)
// ------------------------------------------------------------
function setMenu(open) {
  if (!navToggle || !navLinks) return;
  navToggle.classList.toggle('open', open);
  navLinks.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) nav.classList.remove('nav-hidden');
}
if (navToggle && navLinks) {
  navToggle.setAttribute('aria-expanded', 'false');
  navToggle.setAttribute('aria-controls', 'navLinks');
  navLinks.querySelectorAll('li').forEach((li, i) => li.style.setProperty('--i', i));
  navToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
  navLinks.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('open')) { setMenu(false); navToggle.focus(); }
  });
  // Closing the menu if the window grows back to desktop width
  window.matchMedia('(min-width: 981px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });
}

// Mark the current page in the nav (in case a page forgot class="active")
if (navLinks) {
  navLinks.querySelectorAll('a').forEach((a) => {
    const href = (a.getAttribute('href') || '').toLowerCase();
    if (href === page) { a.classList.add('active'); a.setAttribute('aria-current', 'page'); }
  });
}

// ------------------------------------------------------------
// Mobile bottom tab bar — the most-used destinations, one tap away
// ------------------------------------------------------------
const icons = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  fixtures: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  players: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20.5c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.6c2.4.2 4 1.8 4.5 4.4"/>',
  live: '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
};
const tabs = [
  { key: 'home', label: 'Home', href: 'index.html', match: ['index.html', ''] },
  { key: 'fixtures', label: 'Fixtures', href: 'index.html#fixtures', match: [] },
  { key: 'players', label: 'Players', href: 'players.html', match: ['players.html'] },
  { key: 'live', label: 'Match Hub', href: 'live.html', match: ['live.html'] },
];
if (nav && navLinks) {
  const bar = document.createElement('nav');
  bar.className = 'tabbar';
  bar.setAttribute('aria-label', 'Quick navigation');
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[k]}</svg>`;
  bar.innerHTML = tabs.map((t) =>
    `<a href="${t.href}"${t.match.includes(page) ? ' class="active" aria-current="page"' : ''}>${svg(t.key)}<span>${t.label}</span></a>`
  ).join('') + `<button type="button" aria-label="Open full menu">${svg('menu')}<span>More</span></button>`;
  bar.querySelector('button').addEventListener('click', () => setMenu(true));
  document.body.appendChild(bar);
  document.body.classList.add('has-tabbar');
}

// ------------------------------------------------------------
// Back-to-top button with a progress ring
// ------------------------------------------------------------
const toTop = document.createElement('button');
toTop.type = 'button';
toTop.className = 'to-top';
toTop.setAttribute('aria-label', 'Back to top');
const R = 23, C = 2 * Math.PI * R;
toTop.innerHTML = `<svg viewBox="0 0 52 52" aria-hidden="true"><circle class="track" cx="26" cy="26" r="${R}"/><circle class="ring" cx="26" cy="26" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg><span class="chev" aria-hidden="true">↑</span>`;
toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
document.body.appendChild(toTop);
const ring = toTop.querySelector('.ring');
function updateToTop(y, p) {
  toTop.classList.toggle('show', y > 600);
  ring.style.strokeDashoffset = String(C * (1 - p));
}

// ------------------------------------------------------------
// Breadcrumb on sub-page headers
// ------------------------------------------------------------
const pageHeroInner = document.querySelector('.page-hero .container');
if (pageHeroInner && page !== 'index.html') {
  const title = (pageHeroInner.querySelector('h1') || {}).textContent || '';
  const crumb = document.createElement('nav');
  crumb.className = 'breadcrumb';
  crumb.setAttribute('aria-label', 'Breadcrumb');
  const home = document.createElement('a');
  home.href = 'index.html';
  home.textContent = 'Home';
  const sep = document.createElement('span');
  sep.setAttribute('aria-hidden', 'true');
  sep.textContent = '/';
  const here = document.createElement('span');
  here.setAttribute('aria-current', 'page');
  here.textContent = title.trim();
  crumb.append(home, sep, here);
  pageHeroInner.prepend(crumb);
}


// ------------------------------------------------------------
// Announcement bar with a rotating ticker (injected on every page)
// ------------------------------------------------------------
const announcements = [
  ['Venue hire', 'Book the UCT Oval, nets or clubhouse for your next event', 'venue.html#book'],
  ['Alumni', 'Former UCT cricketer? Add your profile to the alumni register', 'alumni-register.html'],
  ['Match days', 'Live scores and streams on the UCT Match Hub', 'live.html'],
  ['Join us', 'Students, external players and applicants — register your interest', 'players.html#join'],
];
if (nav) {
  const util = document.createElement('div');
  util.className = 'utility';
  const ticker = document.createElement('div');
  ticker.className = 'ticker';
  ticker.setAttribute('aria-live', 'off');
  announcements.forEach(([label, text, href], i) => {
    const a = document.createElement('a');
    a.href = href;
    if (i === 0) a.className = 'on';
    const b = document.createElement('b');
    b.textContent = label;
    const t = document.createElement('span');
    t.textContent = text;
    a.append(b, t);
    if (i !== 0) a.tabIndex = -1;
    ticker.appendChild(a);
  });
  const links = document.createElement('div');
  links.className = 'utility-links';
  links.innerHTML = '<a href="index.html#fixtures">Fixtures</a><a href="venue.html#book">Venue hire</a><a href="players.html#join">Join the club</a><a href="https://instagram.com/uctcricket_club" target="_blank" rel="noopener">Instagram</a>';
  const inner = document.createElement('div');
  inner.className = 'container utility-inner';
  inner.append(ticker, links);
  util.appendChild(inner);
  nav.before(util);

  const items = [...ticker.children];
  let cur = 0, paused = false;
  ticker.addEventListener('mouseenter', () => { paused = true; });
  ticker.addEventListener('mouseleave', () => { paused = false; });
  ticker.addEventListener('focusin', () => { paused = true; });
  ticker.addEventListener('focusout', () => { paused = false; });
  if (!reduceMotion) setInterval(() => {
    if (paused || document.hidden) return;
    const prev = items[cur];
    cur = (cur + 1) % items.length;
    const next = items[cur];
    prev.className = 'off';
    prev.tabIndex = -1;
    next.className = '';
    void next.offsetWidth; // reset to the "below" position before sliding in
    next.className = 'on';
    next.tabIndex = 0;
    setTimeout(() => { if (prev !== items[cur]) prev.className = ''; }, 700);
  }, 4500);
}

// ------------------------------------------------------------
// Diagonal stripe accents in the hero bands
// ------------------------------------------------------------
document.querySelectorAll('.hero, .page-hero, .matchhub-cta, .register-banner, .cta-band').forEach((h) => {
  const st = document.createElement('div');
  st.className = 'stripes';
  st.setAttribute('aria-hidden', 'true');
  st.innerHTML = '<i></i><i></i><i></i>';
  h.prepend(st);
});

// ------------------------------------------------------------
// Headlines rise word by word: the home headline on load, page titles
// on load, and section headings as they scroll into view.
// ------------------------------------------------------------
function splitWords(el) {
  let w = 0;
  const wrap = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const outer = document.createElement('span');
          outer.className = 'w';
          const inner = document.createElement('span');
          inner.style.setProperty('--w', w++);
          inner.textContent = part;
          outer.appendChild(inner);
          frag.appendChild(outer);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.id) {
        wrap(n); // elements with an id are filled in by other scripts: leave them
      }
    });
  };
  el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  wrap(el);
}
const heroH1 = document.querySelector('.hero h1');
if (heroH1 && !reduceMotion) {
  splitWords(heroH1);
  heroH1.classList.add('split');
}
if (!reduceMotion) {
  const headIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      headIO.unobserve(e.target);
    });
  }, { threshold: 0.3 });
  document.querySelectorAll('.page-hero h1, .section-head h2, .cta-band h2, .promo-band h2, .matchhub-cta h2, .register-banner h2')
    .forEach((h) => {
      if (h.closest('.modal')) return;
      splitWords(h);
      h.classList.add('split-in');
      headIO.observe(h);
    });

  // Large outlined page name drifting behind each page title
  document.querySelectorAll('.page-hero').forEach((hero) => {
    const h1 = hero.querySelector('h1');
    if (!h1) return;
    const g = document.createElement('span');
    g.className = 'ghost';
    g.setAttribute('aria-hidden', 'true');
    g.textContent = h1.getAttribute('aria-label') || h1.textContent;
    hero.prepend(g);
  });

  // --sy = scroll position, for gentle parallax in CSS
  let syTick = false;
  const setSy = () => { document.documentElement.style.setProperty('--sy', Math.min(window.scrollY, 1200).toFixed(0)); syTick = false; };
  window.addEventListener('scroll', () => { if (!syTick) { syTick = true; requestAnimationFrame(setSy); } }, { passive: true });
}

// ------------------------------------------------------------
// Match centre: Men's / Women's tabs with a sliding highlight
// ------------------------------------------------------------
document.querySelectorAll('[data-tabs]').forEach((box) => {
  const tabsEl = box.querySelector('[role="tablist"]');
  const tabEls = [...box.querySelectorAll('[role="tab"]')];
  const ink = box.querySelector('.mc-tab-ink');
  const moveInk = (t) => {
    if (!ink) return;
    ink.style.width = t.offsetWidth + 'px';
    ink.style.transform = `translateX(${t.offsetLeft}px)`;
  };
  const select = (t, focus) => {
    tabEls.forEach((x) => {
      const on = x === t;
      x.classList.toggle('active', on);
      x.setAttribute('aria-selected', String(on));
      x.tabIndex = on ? 0 : -1;
      const p = document.getElementById(x.getAttribute('aria-controls'));
      p.hidden = !on;
      p.classList.toggle('active', on);
    });
    moveInk(t);
    if (focus) t.focus();
  };
  tabEls.forEach((t) => t.addEventListener('click', () => select(t)));
  tabsEl.addEventListener('keydown', (e) => {
    const i = tabEls.indexOf(document.activeElement);
    if (i < 0) return;
    if (e.key === 'ArrowRight') select(tabEls[(i + 1) % tabEls.length], true);
    if (e.key === 'ArrowLeft') select(tabEls[(i - 1 + tabEls.length) % tabEls.length], true);
  });
  const first = tabEls.find((t) => t.classList.contains('active')) || tabEls[0];
  select(first);
  window.addEventListener('resize', () => moveInk(box.querySelector('[role="tab"].active')));
  document.fonts && document.fonts.ready.then(() => moveInk(box.querySelector('[role="tab"].active')));
});

// ------------------------------------------------------------
// Countdowns — any [data-countdown="2027-01-16T10:00:00+02:00"]
// Shows "--" until a date is filled in.
// ------------------------------------------------------------
const countdowns = [...document.querySelectorAll('[data-countdown]')];
function renderCountdowns() {
  countdowns.forEach((el) => {
    const when = Date.parse(el.dataset.countdown || '');
    const note = el.querySelector('.mc-note');
    let parts = { d: '--', h: '--', m: '--', s: '--' };
    if (!isNaN(when)) {
      const diff = Math.max(0, when - Date.now());
      const sec = Math.floor(diff / 1000);
      parts = {
        d: String(Math.floor(sec / 86400)),
        h: String(Math.floor(sec / 3600) % 24).padStart(2, '0'),
        m: String(Math.floor(sec / 60) % 60).padStart(2, '0'),
        s: String(sec % 60).padStart(2, '0'),
      };
      if (note) note.textContent = diff > 0 ? 'Until the first ball.' : 'Match day — follow it live on the Match Hub.';
    }
    el.querySelectorAll('[data-unit]').forEach((b) => {
      const v = parts[b.dataset.unit];
      if (b.textContent !== v) {
        b.textContent = v;
        if (!reduceMotion && v !== '--') { b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick'); }
      }
    });
  });
}
if (countdowns.length) { renderCountdowns(); setInterval(renderCountdowns, 1000); }

// ------------------------------------------------------------
// Horizontal rails: arrow buttons, drag to scroll, button states
// ------------------------------------------------------------
document.querySelectorAll('.rail').forEach((rail) => {
  const id = '#' + rail.id;
  const prev = document.querySelector(`[data-rail-prev="${id}"]`);
  const next = document.querySelector(`[data-rail-next="${id}"]`);
  const step = () => {
    const card = [...rail.children].find((c) => c.offsetParent);
    return card ? card.offsetWidth + 18 : rail.clientWidth * 0.8;
  };
  const sync = () => {
    const max = rail.scrollWidth - rail.clientWidth - 2;
    if (prev) prev.disabled = rail.scrollLeft <= 2;
    if (next) next.disabled = rail.scrollLeft >= max;
  };
  const by = (dir) => rail.scrollBy({ left: dir * step(), behavior: reduceMotion ? 'auto' : 'smooth' });
  prev?.addEventListener('click', () => by(-1));
  next?.addEventListener('click', () => by(1));
  rail.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  rail.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); by(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); by(-1); }
  });
  // Mouse drag (touch already scrolls natively)
  let down = false, x0 = 0, s0 = 0, moved = false;
  rail.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    down = true; moved = false; x0 = e.clientX; s0 = rail.scrollLeft;
  });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 4) { moved = true; rail.classList.add('dragging'); }
    rail.scrollLeft = s0 - dx;
  });
  window.addEventListener('pointerup', () => {
    if (!down) return;
    down = false;
    rail.classList.remove('dragging');
    if (moved) by(0); // let snapping settle
  });
  sync();
});

// ------------------------------------------------------------
// Footer social icons
// ------------------------------------------------------------
const footBrand = document.querySelector('.footer-grid > div:first-child');
if (footBrand) {
  const so = document.createElement('div');
  so.className = 'socials';
  const ig = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.6"/></svg>';
  const mail = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>';
  so.innerHTML =
    `<a href="https://instagram.com/uctcricket_club" target="_blank" rel="noopener" aria-label="Men's Instagram">${ig}</a>` +
    `<a href="https://instagram.com/uctcricket_ladies" target="_blank" rel="noopener" aria-label="Women's Instagram">${ig}</a>` +
    `<a href="mailto:cricket@uct.ac.za" aria-label="Email the club">${mail}</a>`;
  footBrand.appendChild(so);
}


// ------------------------------------------------------------
// In-page section menu: built from <section data-subnav="Label" id>,
// sticks under the header and highlights the section you're in.
// ------------------------------------------------------------
const subSecs = [...document.querySelectorAll('section[data-subnav][id]')];
const pageHeroEl = document.querySelector('.page-hero');
if (subSecs.length > 1 && pageHeroEl) {
  const sub = document.createElement('nav');
  sub.className = 'subnav';
  sub.setAttribute('aria-label', 'On this page');
  const inner = document.createElement('div');
  inner.className = 'container subnav-inner';
  const links = subSecs.map((sec) => {
    const a = document.createElement('a');
    a.href = '#' + sec.id;
    a.textContent = sec.dataset.subnav;
    inner.appendChild(a);
    return a;
  });
  sub.appendChild(inner);
  pageHeroEl.after(sub);

  const setOn = (id) => links.forEach((a) => {
    const on = a.getAttribute('href') === '#' + id;
    a.classList.toggle('on', on);
    if (on) {
      a.setAttribute('aria-current', 'true');
      // keep the active pill visible on narrow screens
      const l = a.offsetLeft - inner.offsetLeft, r = l + a.offsetWidth;
      if (l < inner.scrollLeft || r > inner.scrollLeft + inner.clientWidth) inner.scrollTo({ left: l - 16, behavior: reduceMotion ? 'auto' : 'smooth' });
    } else a.removeAttribute('aria-current');
  });
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) setOn(e.target.id); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  subSecs.forEach((s) => spy.observe(s));
}

// ------------------------------------------------------------
// Lightbox for any [data-lightbox] group of .photo-tile buttons
// ------------------------------------------------------------
const lbGroups = [...document.querySelectorAll('[data-lightbox]')];
if (lbGroups.length) {
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Photo viewer');
  lb.innerHTML = '<img alt=""><button class="lb-close" aria-label="Close">✕</button><button class="lb-prev" aria-label="Previous photo">←</button><button class="lb-next" aria-label="Next photo">→</button><div class="lb-count" aria-live="polite"></div>';
  document.body.appendChild(lb);
  const big = lb.querySelector('img');
  const count = lb.querySelector('.lb-count');
  let list = [], idx = 0, opener = null;
  const show = (i) => {
    idx = (i + list.length) % list.length;
    const src = list[idx];
    big.style.opacity = '0';
    const img = new Image();
    img.onload = () => { big.src = src.src; big.alt = src.alt; big.style.opacity = '1'; };
    img.src = src.src;
    count.textContent = `${idx + 1} / ${list.length}`;
  };
  const open = (group, i, btn) => {
    list = [...group.querySelectorAll('.photo-tile img')];
    opener = btn;
    show(i);
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    lb.querySelector('.lb-close').focus();
  };
  const close = () => {
    lb.classList.remove('open');
    document.body.style.overflow = '';
    if (opener) opener.focus();
  };
  lbGroups.forEach((g) => g.querySelectorAll('.photo-tile').forEach((btn, i) => {
    btn.addEventListener('click', () => {
      if (g.classList.contains('dragging')) return;
      open(g, i, btn);
    });
  }));
  lb.querySelector('.lb-close').addEventListener('click', close);
  lb.querySelector('.lb-prev').addEventListener('click', () => show(idx - 1));
  lb.querySelector('.lb-next').addEventListener('click', () => show(idx + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', (e) => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  let sx = null;
  lb.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  lb.addEventListener('pointerup', (e) => {
    if (sx !== null && Math.abs(e.clientX - sx) > 50) show(idx + (e.clientX < sx ? 1 : -1));
    sx = null;
  });
}

// ------------------------------------------------------------
// Form progress bar — fills as required fields are completed
// ------------------------------------------------------------
['alumniForm', 'bookingForm'].forEach((id) => {
  const form = document.getElementById(id);
  if (!form) return;
  const bar = document.createElement('div');
  bar.className = 'form-progress';
  bar.innerHTML = '<span>Progress</span><div class="bar"><span></span></div><b>0%</b>';
  form.prepend(bar);
  const fill = bar.querySelector('.bar span');
  const pct = bar.querySelector('b');
  const update = () => {
    const req = [...form.querySelectorAll('[required]')].filter((el) => !el.closest('.conditional:not(.show)'));
    const names = new Set();
    let total = 0, done = 0;
    req.forEach((el) => {
      if (el.type === 'radio') {
        if (names.has(el.name)) return;
        names.add(el.name);
        total++;
        if (form.querySelector(`input[name="${el.name}"]:checked`)) done++;
      } else {
        total++;
        if (el.value.trim() && el.checkValidity()) done++;
      }
    });
    const p = total ? done / total : 0;
    fill.parentElement.style.setProperty('--p', p.toFixed(3));
    pct.textContent = Math.round(p * 100) + '%';
  };
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  setTimeout(update, 300); // after any selects are filled in by other scripts
});

// ------------------------------------------------------------
// Reveal on scroll — tags common blocks automatically and staggers
// siblings so grids "deal in" one card after another.
// ------------------------------------------------------------
const REVEAL = [
  '.section-head', '.fixture', '.result-card', '.info-card', '.person-card',
  '.partner-card', '.timeline-item', '.stat', '.fact', '.carousel',
  '.booking-form', '.register-banner', '.matchhub-cta', '.honours-table',
  '.logo-tile', '.img-placeholder', '.venue-map', '.live-banner', '.partner-cta',
  '.cta-band .container', '.notice', '.rail', '.photo-card',
  '.promo-band .container', '.venue-photo', '.gallery-grid', '.sponsor-slots',
].join(',');
const revealEls = [...document.querySelectorAll(REVEAL)].filter((el) => !el.closest('.modal, .page-hero, .hero'));
revealEls.forEach((el) => el.classList.add('fade-up'));
document.querySelectorAll('.fade-up').forEach((el) => {
  const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('fade-up'));
  const i = sibs.indexOf(el);
  el.style.setProperty('--d', `${Math.min(i, 8) * 80}ms`);
});

function finishReveal(el) {
  el.classList.add('seen');
  // Hand control back to the element's own transitions (hover lifts etc.)
  const done = () => { el.classList.remove('fade-up', 'visible'); el.style.removeProperty('--d'); };
  if (reduceMotion) return done();
  el.addEventListener('transitionend', function te(e) {
    if (e.target !== el || e.propertyName !== 'opacity') return;
    el.removeEventListener('transitionend', te);
    done();
  });
  setTimeout(done, 2000); // safety net
}

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('visible');
    finishReveal(entry.target);
    observer.unobserve(entry.target);
    if (entry.target.classList.contains('stat')) countUp(entry.target);
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.fade-up').forEach((el) => observer.observe(el));

// ------------------------------------------------------------
// Stats: numbers count up when they come into view ("40+" → 0…40+)
// ------------------------------------------------------------
function countUp(stat) {
  const el = stat.querySelector('.stat-value');
  if (!el || reduceMotion) return;
  const m = el.textContent.trim().match(/^(\d+)(.*)$/);
  if (!m) return;
  const target = parseInt(m[1], 10), suffix = m[2];
  const t0 = performance.now(), dur = 1400 + Math.min(target, 200) * 3;
  const tick = (t) => {
    const k = Math.min((t - t0) / dur, 1);
    const eased = 1 - Math.pow(1 - k, 4);
    el.textContent = Math.round(target * eased) + suffix;
    if (k < 1) requestAnimationFrame(tick);
  };
  el.textContent = '0' + suffix;
  requestAnimationFrame(tick);
}

// ------------------------------------------------------------
// Timeline line fills as you scroll through it (history page)
// ------------------------------------------------------------
const timeline = document.querySelector('.timeline');
function updateTimeline() {
  if (!timeline) return;
  const r = timeline.getBoundingClientRect();
  const mid = window.innerHeight * 0.6;
  const fill = Math.max(0, Math.min(1, (mid - r.top) / r.height));
  timeline.style.setProperty('--fill', fill.toFixed(3));
}

// ------------------------------------------------------------
// Filter chips — any [data-filter-for="#grid"] group filters the
// [data-team] children of that grid (players + home fixtures)
// ------------------------------------------------------------
document.querySelectorAll('[data-filter-for]').forEach((group) => {
  const grid = document.querySelector(group.dataset.filterFor);
  if (!grid) return;
  const empty = document.createElement('p');
  empty.className = 'filter-empty';
  empty.textContent = 'Nothing listed here yet.';
  empty.hidden = true;
  grid.after(empty);
  group.addEventListener('click', (e) => {
    const btn = e.target.closest('.pill-tab');
    if (!btn) return;
    group.querySelectorAll('.pill-tab').forEach((t) => {
      t.classList.toggle('active', t === btn);
      t.setAttribute('aria-pressed', String(t === btn));
    });
    const f = btn.dataset.filter;
    let shown = 0;
    grid.querySelectorAll('[data-team]').forEach((card) => {
      const show = f === 'all' || card.dataset.team.split(' ').includes(f);
      card.classList.toggle('is-hidden', !show);
      if (show) {
        shown++;
        card.classList.remove('fade-up', 'visible');
        if (!reduceMotion) card.animate(
          [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
          { duration: 450, delay: Math.min(shown, 8) * 45, easing: 'cubic-bezier(0.22,1,0.36,1)', fill: 'backwards' }
        );
      }
    });
    empty.hidden = shown > 0;
    if (grid.classList.contains('rail')) grid.scrollTo({ left: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    grid.dispatchEvent(new Event('scroll'));
  });
  group.querySelectorAll('.pill-tab').forEach((t) => t.setAttribute('aria-pressed', String(t.classList.contains('active'))));
});

onScroll();

// Venue page — booking form (builds a pre-filled email; no backend required)
const bookingForm = document.getElementById('bookingForm');
if (bookingForm) {
  const status = document.getElementById('bookingStatus');
  const CLUB_EMAIL = 'cricket@uct.ac.za';

  bookingForm.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!bookingForm.checkValidity()) {
      bookingForm.reportValidity();
      status.textContent = 'Please complete the required fields marked with *.';
      status.className = 'form-status err';
      return;
    }

    const val = (id) => (document.getElementById(id).value || '').trim();
    const line = (label, v) => (v ? `${label}: ${v}\n` : '');

    const facility = val('bf-facility');
    const date = val('bf-date');

    const body =
      'New venue hire enquiry via the UCT Cricket website:\n\n' +
      line('Name', val('bf-name')) +
      line('Organisation', val('bf-org')) +
      line('Email', val('bf-email')) +
      line('Phone', val('bf-phone')) +
      line('Facility', facility) +
      line('Booking type', val('bf-type')) +
      line('Preferred date', date) +
      line('Start time', val('bf-start')) +
      line('End time', val('bf-end')) +
      line('Expected attendance', val('bf-people')) +
      line('Additional requirements', val('bf-notes'));

    const subject = `Venue Hire Enquiry — ${facility}${date ? ' — ' + date : ''}`;
    const mailto = `mailto:${CLUB_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    window.location.href = mailto;
    status.textContent = 'Opening your email app with the enquiry pre-filled — just press send. If nothing happens, email ' + CLUB_EMAIL + ' directly.';
    status.className = 'form-status ok';
  });
}

// ------------------------------------------------------------
// Photo carousels — any [data-carousel]
// Swipe, arrows, dots, keyboard, autoplay with progress bar; pauses
// on hover, when off-screen or when the tab is hidden.
// ------------------------------------------------------------
document.querySelectorAll('[data-carousel]').forEach((root) => {
  const track = root.querySelector('.carousel-track');
  const slides = [...root.querySelectorAll('.carousel-slide')];
  const dotsWrap = root.querySelector('.carousel-dots');
  const viewport = root.querySelector('.carousel-viewport');
  if (!track || slides.length === 0) return;

  root.setAttribute('role', 'region');
  root.setAttribute('aria-roledescription', 'carousel');
  root.setAttribute('aria-label', 'Photo gallery');
  root.tabIndex = 0;

  const bar = document.createElement('div');
  bar.className = 'carousel-progress';
  bar.innerHTML = '<span></span>';
  const counter = document.createElement('div');
  counter.className = 'carousel-counter';
  counter.setAttribute('aria-live', 'polite');
  viewport.append(bar, counter);
  const barFill = bar.firstElementChild;

  let index = 0;
  const dots = slides.map((_, i) => {
    const b = document.createElement('button');
    b.className = 'carousel-dot' + (i === 0 ? ' active' : '');
    b.setAttribute('aria-label', 'Go to photo ' + (i + 1));
    b.addEventListener('click', () => go(i));
    dotsWrap.appendChild(b);
    return b;
  });

  const delay = reduceMotion ? 0 : (parseInt(root.dataset.autoplay, 10) || 0);
  root.style.setProperty('--delay', delay + 'ms');

  function restartBar() {
    barFill.classList.remove('run');
    void barFill.offsetWidth; // restart the CSS animation
    if (delay) barFill.classList.add('run');
  }

  function go(n) {
    index = (n + slides.length) % slides.length;
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === index));
    slides.forEach((s, i) => {
      s.classList.toggle('is-active', i === index);
      s.setAttribute('aria-hidden', String(i !== index));
    });
    counter.textContent = `${index + 1} / ${slides.length}`;
    restartBar();
  }

  root.querySelector('.carousel-btn.prev')?.addEventListener('click', () => go(index - 1));
  root.querySelector('.carousel-btn.next')?.addEventListener('click', () => go(index + 1));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
  });

  // Autoplay — advances when the progress bar finishes
  let hovering = false, onScreen = false;
  barFill.addEventListener('animationend', () => go(index + 1));
  const sync = () => root.classList.toggle('paused', hovering || !onScreen || document.hidden);
  root.addEventListener('mouseenter', () => { hovering = true; sync(); });
  root.addEventListener('mouseleave', () => { hovering = false; sync(); });
  root.addEventListener('focusin', () => { hovering = true; sync(); });
  root.addEventListener('focusout', () => { hovering = false; sync(); });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }, { threshold: 0.3 }).observe(root);

  // Swipe (pointer)
  let startX = null;
  root.addEventListener('pointerdown', (e) => { startX = e.clientX; });
  root.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
    startX = null;
  });

  go(0);
});

// Join-the-club membership modal
const joinModal = document.getElementById('joinModal');
if (joinModal) {
  const form = document.getElementById('joinForm');
  const typesWrap = document.getElementById('joinTypes');
  const condId = document.getElementById('cond-studentid');
  const condApply = document.getElementById('cond-apply');
  const idInput = document.getElementById('jf-studentid');
  const status = document.getElementById('joinStatus');
  let type = 'UCT Student';

  const open = () => {
    joinModal.classList.add('open');
    joinModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };
  const close = () => {
    joinModal.classList.remove('open');
    joinModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  document.querySelectorAll('[data-open-join]').forEach((b) =>
    b.addEventListener('click', (e) => { e.preventDefault(); open(); })
  );
  document.getElementById('joinClose').addEventListener('click', close);
  joinModal.addEventListener('click', (e) => { if (e.target === joinModal) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && joinModal.classList.contains('open')) close(); });
  if (location.hash === '#join') open();

  const appliedStatus = () => {
    const r = form.querySelector('input[name="applyStatus"]:checked');
    return r ? r.value : '';
  };

  function updateFields() {
    const isUCT = type === 'UCT Student';
    const isApply = type === 'Applying to UCT';
    condApply.classList.toggle('show', isApply);
    const hasApplied = appliedStatus() === 'I have applied to UCT';
    const needId = isUCT || (isApply && hasApplied);
    condId.classList.toggle('show', needId);
    idInput.required = needId;
    form.querySelectorAll('input[name="applyStatus"]').forEach((r) => { r.required = isApply; });
  }

  typesWrap.addEventListener('click', (e) => {
    const b = e.target.closest('.join-type');
    if (!b) return;
    typesWrap.querySelectorAll('.join-type').forEach((t) => t.classList.remove('active'));
    b.classList.add('active');
    type = b.dataset.type;
    status.textContent = '';
    status.className = 'form-status';
    updateFields();
  });
  form.querySelectorAll('input[name="applyStatus"]').forEach((r) => r.addEventListener('change', updateFields));
  updateFields();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      status.textContent = 'Please complete the required fields marked with *.';
      status.className = 'form-status err';
      return;
    }
    const v = (id) => (document.getElementById(id).value || '').trim();
    const line = (l, x) => (x ? `${l}: ${x}\n` : '');
    let body = 'New membership enquiry via the UCT Cricket website:\n\n' +
      line('Player type', type) +
      line('Name', v('jf-name')) +
      line('Email', v('jf-email')) +
      line('Phone', v('jf-phone'));
    if (type === 'Applying to UCT') body += line('Application status', appliedStatus());
    if (condId.classList.contains('show')) body += line('UCT Student ID', v('jf-studentid'));

    const subject = `Membership Enquiry — ${type}`;
    window.location.href = `mailto:cricket@uct.ac.za?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Opening your email app with your details — just press send. Or email cricket@uct.ac.za directly.';
    status.className = 'form-status ok';
  });
}

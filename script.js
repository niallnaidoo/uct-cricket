// UCT Cricket Club — shared interactions

// Sticky nav shadow on scroll
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 10);
}, { passive: true });

// Mobile menu
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    navToggle.classList.toggle('open');
    navLinks.classList.toggle('open');
  });
  navLinks.querySelectorAll('a').forEach((a) =>
    a.addEventListener('click', () => {
      navToggle.classList.remove('open');
      navLinks.classList.remove('open');
    })
  );
}

// Fade-up reveal on scroll
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll('.fade-up').forEach((el) => observer.observe(el));

// Players page — team filter tabs
const teamTabs = document.getElementById('teamTabs');
const playerGrid = document.getElementById('playerGrid');
if (teamTabs && playerGrid) {
  teamTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.pill-tab');
    if (!btn) return;
    teamTabs.querySelectorAll('.pill-tab').forEach((t) => t.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    playerGrid.querySelectorAll('[data-team]').forEach((card) => {
      const show = filter === 'all' || card.dataset.team === filter;
      card.style.display = show ? '' : 'none';
      if (show) card.classList.add('visible');
    });
  });
}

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

// Photo carousels — generic, drives any [data-carousel]
document.querySelectorAll('[data-carousel]').forEach((root) => {
  const track = root.querySelector('.carousel-track');
  const slides = [...root.querySelectorAll('.carousel-slide')];
  const dotsWrap = root.querySelector('.carousel-dots');
  if (!track || slides.length === 0) return;

  let index = 0;
  const dots = slides.map((_, i) => {
    const b = document.createElement('button');
    b.className = 'carousel-dot' + (i === 0 ? ' active' : '');
    b.setAttribute('aria-label', 'Go to photo ' + (i + 1));
    b.addEventListener('click', () => go(i));
    dotsWrap.appendChild(b);
    return b;
  });

  function go(n) {
    index = (n + slides.length) % slides.length;
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === index));
  }

  const prev = root.querySelector('.carousel-btn.prev');
  const next = root.querySelector('.carousel-btn.next');
  if (prev) prev.addEventListener('click', () => go(index - 1));
  if (next) next.addEventListener('click', () => go(index + 1));

  // Autoplay (data-autoplay = ms), pause on hover
  const delay = parseInt(root.dataset.autoplay, 10) || 0;
  let timer = null;
  const play = () => { if (delay) timer = setInterval(() => go(index + 1), delay); };
  const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', play);

  // Swipe (pointer)
  let startX = null;
  root.addEventListener('pointerdown', (e) => { startX = e.clientX; stop(); });
  root.addEventListener('pointerup', (e) => {
    if (startX !== null) {
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
      startX = null;
      play();
    }
  });

  play();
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

// ============================================================
// UCT Cricket — Alumni directory
// Renders approved + consented alumni on alumni.html.
// Works against Supabase, or the ?demo=1 backend.
// ============================================================

import { DEMO, READY, link, ready, listPublic, photoUrl } from './data-layer.js';

const grid = document.getElementById('alumniGrid');
const state = document.getElementById('alumniState');
const countEl = document.getElementById('alumniCount');

// Keep demo mode alive across internal links
if (DEMO) {
  const banner = document.getElementById('demoBanner');
  if (banner) banner.hidden = false;
  document.querySelectorAll('a[href$=".html"]').forEach((a) => {
    const href = a.getAttribute('href');
    if (href && !href.includes('demo=1')) a.setAttribute('href', link(href));
  });
}

if (grid) run();

async function run() {
  if (!READY) {
    state.innerHTML =
      'The alumni register isn\'t connected yet — profiles will appear here once it is. ' +
      '<a href="alumni.html?demo=1" style="color:var(--sky-deep);font-weight:600;">Preview the flow in demo mode →</a>';
    return;
  }

  let data;
  try {
    await ready();
    data = await listPublic();
  } catch {
    state.textContent = 'Could not load alumni profiles right now. Please try again later.';
    return;
  }

  if (!data.length) {
    state.innerHTML =
      `No approved alumni profiles yet — <a href="${link('alumni-register.html')}" style="color:var(--sky-deep);font-weight:600;">add yours</a>.` +
      (DEMO ? ' <em>(Demo: submit one, then approve it in the admin.)</em>' : '');
    return;
  }

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  state.hidden = true;
  if (countEl) countEl.textContent = `${data.length} ${data.length === 1 ? 'profile' : 'profiles'}`;

  grid.innerHTML = data.map((a) => {
    const seasons = a.season_from
      ? `${a.season_from}${a.season_to && a.season_to !== a.season_from ? '–' + a.season_to : ''}`
      : 'Years TBC';
    const photo = photoUrl(a.profile_photo);
    const initials = `${(a.first_name || ' ')[0]}${(a.surname || ' ')[0]}`.toUpperCase();
    const role = (a.roles || []).join(' · ') || 'Alumnus';
    const now = [a.current_role, a.current_company].filter(Boolean).join(' · ');
    const badge = a.first_team ? '1st Team' : a.committee ? 'Committee' : null;

    return `
      <article class="person-card fade-up visible">
        <div class="person-photo">
          ${photo
            ? `<img src="${esc(photo)}" alt="${esc(a.first_name)} ${esc(a.surname)}" loading="lazy">`
            : `<span class="photo-placeholder">${esc(initials)}</span>`}
          ${badge ? `<span class="alumni-badge">${esc(badge)}</span>` : ''}
        </div>
        <div class="person-body">
          <div class="role">${esc(role)} &middot; ${esc(seasons)}</div>
          <h3>${esc(a.first_name)} ${esc(a.surname)}</h3>
          ${now ? `<p>${esc(now)}</p>` : ''}
          ${a.study ? `<p class="alumni-study">${esc(a.study)}${a.grad_year ? ` (${esc(a.grad_year)})` : ''}</p>` : ''}
          ${a.linkedin ? `<a class="alumni-link" href="${esc(a.linkedin)}" target="_blank" rel="noopener">LinkedIn ↗</a>` : ''}
        </div>
      </article>`;
  }).join('');
}

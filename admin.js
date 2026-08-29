// ============================================================
// UCT Cricket — Alumni admin (internal management system)
// Review → approve → the profile appears on the alumni page.
// Talks only to data-layer.js (Supabase, or ?demo=1 localStorage).
// ============================================================

import {
  DEMO, READY, link, ready, resetDemo,
  listAll, setStatus, removeProfile, photoUrl,
  signIn, signOut, onAuthChange,
} from './data-layer.js';

const loginView = document.getElementById('loginView');
const dashView = document.getElementById('dashView');
const adminActions = document.getElementById('adminActions');
const listEl = document.getElementById('adminList');
const listStatus = document.getElementById('listStatus');

if (DEMO) {
  document.getElementById('demoBanner').hidden = false;
  document.getElementById('demoHint').hidden = false;
  document.getElementById('resetDemoBtn').hidden = false;
}

if (!READY) {
  document.getElementById('configWarning').hidden = false;
} else {
  init();
}

async function init() {
  let rows = [];
  let filter = 'pending';
  let search = '';

  await ready();

  // ---------- Auth ----------
  const loginForm = document.getElementById('loginForm');
  const loginStatus = document.getElementById('loginStatus');
  const loginBtn = document.getElementById('loginBtn');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginBtn.disabled = true;
    loginBtn.textContent = 'Signing in…';
    loginStatus.textContent = '';
    try {
      await signIn(document.getElementById('lg-email').value.trim(), document.getElementById('lg-pass').value);
    } catch (err) {
      loginStatus.textContent = err.message;
      loginStatus.className = 'form-status err';
      loginBtn.disabled = false;
      loginBtn.textContent = 'Sign In';
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', () => signOut());
  document.getElementById('refreshBtn').addEventListener('click', load);
  document.getElementById('exportBtn').addEventListener('click', exportCsv);

  const resetBtn = document.getElementById('resetDemoBtn');
  resetBtn.addEventListener('click', () => {
    if (!confirm('Clear all demo data from this browser?')) return;
    resetDemo();
    location.reload();
  });

  await onAuthChange((session) => {
    const authed = !!session;
    loginView.hidden = authed;
    dashView.hidden = !authed;
    adminActions.hidden = !authed;
    if (authed) {
      document.getElementById('adminUser').textContent = session.user.email;
      load();
    }
  });

  // ---------- Filters ----------
  document.getElementById('statusTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.pill-tab');
    if (!btn) return;
    document.querySelectorAll('#statusTabs .pill-tab').forEach((t) => t.classList.remove('active'));
    btn.classList.add('active');
    filter = btn.dataset.status;
    render();
  });

  document.getElementById('searchInput').addEventListener('input', (e) => {
    search = e.target.value.toLowerCase().trim();
    render();
  });

  // ---------- Load ----------
  async function load() {
    listStatus.hidden = false;
    listStatus.textContent = 'Loading…';
    try {
      rows = await listAll();
    } catch (err) {
      listStatus.textContent = `Could not load submissions: ${err.message}`;
      return;
    }
    stats();
    render();
  }

  function stats() {
    document.getElementById('statTotal').textContent = rows.length;
    document.getElementById('statPending').textContent = rows.filter((r) => r.status === 'pending').length;
    document.getElementById('statApproved').textContent = rows.filter((r) => r.status === 'approved').length;
    document.getElementById('statNewsletter').textContent = rows.filter((r) => r.newsletter_consent).length;
  }

  // ---------- Render ----------
  function visible() {
    return rows
      .filter((r) => filter === 'all' || r.status === filter)
      .filter((r) => {
        if (!search) return true;
        const hay = [r.first_name, r.surname, r.email, r.student_number, r.study, r.current_role,
                     r.current_company, r.season_from, r.season_to, (r.roles || []).join(' '),
                     (r.teams || []).join(' ')].join(' ').toLowerCase();
        return hay.includes(search);
      });
  }

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function render() {
    const list = visible();
    listStatus.hidden = list.length > 0;
    if (!list.length) {
      listStatus.textContent = filter === 'pending'
        ? 'No submissions waiting for review.'
        : 'Nothing here yet.';
    }

    listEl.innerHTML = list.map((r) => {
      const seasons = r.season_from ? `${r.season_from}${r.season_to && r.season_to !== r.season_from ? '–' + r.season_to : ''}` : '—';
      const photo = photoUrl(r.profile_photo);
      const tags = [
        ...(r.roles || []),
        ...(r.first_team ? ['1st Team'] : []),
        ...(r.committee ? [r.committee_role ? `Committee · ${r.committee_role}` : 'Committee'] : []),
      ];
      const gallery = (r.season_photos || []).map((p) => {
        const u = photoUrl(p);
        return u ? `<img class="admin-thumb" src="${esc(u)}" data-full="${esc(u)}" alt="" loading="lazy">` : '';
      }).join('');

      return `
      <article class="admin-card" data-id="${esc(r.id)}">
        <div class="admin-card-photo">
          ${photo ? `<img src="${esc(photo)}" data-full="${esc(photo)}" class="admin-thumb" alt="" loading="lazy">`
                  : `<span class="admin-nophoto">No photo</span>`}
        </div>

        <div class="admin-card-body">
          <div class="admin-card-head">
            <div>
              <h3>${esc(r.first_name)} ${esc(r.surname)}</h3>
              <div class="admin-sub">${esc(seasons)} · ${esc((r.teams || []).join(', ') || 'Team not given')}</div>
            </div>
            <span class="status-badge ${esc(r.status)}">${esc(r.status)}</span>
          </div>

          <div class="admin-tags">${tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>

          <dl class="admin-dl">
            <div><dt>Email</dt><dd><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></dd></div>
            <div><dt>Student no.</dt><dd>${esc(r.student_number || '—')}</dd></div>
            <div><dt>Studied</dt><dd>${esc(r.study || '—')}${r.grad_year ? ` (${esc(r.grad_year)})` : ''}</dd></div>
            <div><dt>Now</dt><dd>${esc(r.current_role || '—')}${r.current_company ? ` · ${esc(r.current_company)}` : ''}</dd></div>
            <div><dt>Newsletter</dt><dd>${r.newsletter_consent ? '✅ Opted in' : '—'}</dd></div>
            <div><dt>Publish consent</dt><dd>${r.publish_consent ? '✅ Given' : '⚠️ Not given'}</dd></div>
            ${r.linkedin ? `<div><dt>LinkedIn</dt><dd><a href="${esc(r.linkedin)}" target="_blank" rel="noopener">Profile ↗</a></dd></div>` : ''}
            <div><dt>Submitted</dt><dd>${new Date(r.created_at).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
          </dl>

          ${r.memory ? `<blockquote class="admin-memory">“${esc(r.memory)}”</blockquote>` : ''}
          ${gallery ? `<div class="admin-gallery"><span class="admin-gallery-label">${(r.season_photos || []).length} season photo(s)</span><div class="admin-gallery-row">${gallery}</div></div>` : ''}

          ${!r.publish_consent
            ? `<p class="admin-warn">This alumnus didn't tick publish consent, so approving will <strong>not</strong> put them on the public page. They'll still be on the newsletter list.</p>`
            : ''}

          <div class="admin-card-actions">
            ${r.status !== 'approved' ? `<button class="btn btn-primary btn-sm" data-act="approved">Approve</button>` : ''}
            ${r.status !== 'rejected' ? `<button class="btn btn-outline btn-sm" data-act="rejected">Reject</button>` : ''}
            ${r.status !== 'pending' ? `<button class="btn btn-outline btn-sm" data-act="pending">Move to pending</button>` : ''}
            <button class="btn btn-outline btn-sm danger" data-act="delete">Delete</button>
          </div>
        </div>
      </article>`;
    }).join('');
  }

  // ---------- Actions ----------
  listEl.addEventListener('click', async (e) => {
    const thumb = e.target.closest('.admin-thumb');
    if (thumb) return openLightbox(thumb.dataset.full);

    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const id = btn.closest('.admin-card').dataset.id;
    const act = btn.dataset.act;

    btn.disabled = true;
    try {
      if (act === 'delete') {
        if (!confirm('Delete this submission permanently? This cannot be undone.')) { btn.disabled = false; return; }
        await removeProfile(id);
        rows = rows.filter((r) => r.id !== id);
      } else {
        await setStatus(id, act);
        const row = rows.find((r) => r.id === id);
        if (row) row.status = act;
      }
      stats();
      render();
    } catch (err) {
      alert(`Could not update: ${err.message}`);
      btn.disabled = false;
    }
  });

  // ---------- Lightbox ----------
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  function openLightbox(src) {
    if (!src) return;
    lightboxImg.src = src;
    lightbox.classList.add('open');
  }
  const closeLightbox = () => { lightbox.classList.remove('open'); lightboxImg.src = ''; };
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target.closest('[data-close-lightbox]')) closeLightbox();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });

  // ---------- CSV ----------
  function exportCsv() {
    const list = visible();
    if (!list.length) return alert('Nothing to export in this view.');

    const cols = ['first_name', 'surname', 'email', 'student_number', 'roles', 'teams', 'first_team',
      'committee', 'committee_role', 'season_from', 'season_to', 'study', 'grad_year', 'current_role',
      'current_company', 'linkedin', 'memory', 'newsletter_consent', 'publish_consent', 'status', 'created_at'];

    const cell = (v) => {
      const s = Array.isArray(v) ? v.join('; ') : v === null || v === undefined ? '' : String(v);
      return `"${s.replace(/"/g, '""')}"`;
    };
    const csv = [cols.join(','), ...list.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n');

    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `uct-cricket-alumni-${filter}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // Keep demo mode on internal links
  if (DEMO) {
    document.querySelectorAll('a[href$=".html"]').forEach((a) => {
      const href = a.getAttribute('href');
      if (href && !href.includes('demo=1')) a.setAttribute('href', link(href));
    });
  }
}

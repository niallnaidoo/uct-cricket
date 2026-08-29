// ============================================================
// UCT Cricket — Alumni register form
// Talks only to data-layer.js, so it works identically against
// Supabase or the ?demo=1 localStorage backend.
// ============================================================

import { DEMO, READY, link, uploadPhoto, submitProfile } from './data-layer.js';

const MAX_SEASON_PHOTOS = 10;
const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

const form = document.getElementById('alumniForm');
const statusEl = document.getElementById('af-status');
const submitBtn = document.getElementById('af-submit');
const progressWrap = document.getElementById('af-progress');
const progressBar = document.getElementById('af-bar');
const progressText = document.getElementById('af-progress-text');

// ---------- Mode banners ----------
if (DEMO) document.getElementById('demoBanner').hidden = false;

if (!READY) {
  document.getElementById('configWarning').hidden = false;
  form.hidden = true;
}

// ---------- Year dropdowns ----------
const thisYear = new Date().getFullYear();
function fillYears(select, { blankLabel, startAt = thisYear, backTo = 1950 }) {
  const opts = [`<option value="">${blankLabel}</option>`];
  for (let y = startAt; y >= backTo; y--) opts.push(`<option value="${y}">${y}</option>`);
  select.innerHTML = opts.join('');
}
fillYears(document.getElementById('af-from'), { blankLabel: 'Select year…' });
fillYears(document.getElementById('af-to'), { blankLabel: 'Select year…' });
fillYears(document.getElementById('af-grad'), { blankLabel: 'Not applicable', startAt: thisYear + 6 });

// ---------- Conditional: committee role ----------
const committeeWrap = document.getElementById('af-committee-role-wrap');
form.querySelectorAll('input[name="committee"]').forEach((r) =>
  r.addEventListener('change', () => {
    committeeWrap.classList.toggle('show', form.committee.value === 'yes');
  })
);

// ---------- Memory counter ----------
const memory = document.getElementById('af-memory');
const memoryCount = document.getElementById('af-memory-count');
memory.addEventListener('input', () => { memoryCount.textContent = memory.value.length; });

// ---------- File pickers + previews ----------
const picked = { profile: null, season: [] };

function renderThumbs(containerId, files, onRemove) {
  const wrap = document.getElementById(containerId);
  wrap.innerHTML = '';
  files.forEach((file, i) => {
    const url = URL.createObjectURL(file);
    const el = document.createElement('div');
    el.className = 'thumb';
    el.innerHTML = `
      <img src="${url}" alt="">
      <button type="button" class="thumb-x" aria-label="Remove photo">×</button>
      <span class="thumb-name"></span>`;
    el.querySelector('.thumb-name').textContent = file.name;
    el.querySelector('.thumb-x').addEventListener('click', () => {
      URL.revokeObjectURL(url);
      onRemove(i);
    });
    wrap.appendChild(el);
  });
}

function validateFiles(files) {
  for (const f of files) {
    if (!f.type.startsWith('image/')) throw new Error(`"${f.name}" isn't an image.`);
    if (f.size > MAX_SOURCE_BYTES) throw new Error(`"${f.name}" is over 25MB. Please pick a smaller photo.`);
  }
}

const profileInput = document.getElementById('af-profile');
profileInput.addEventListener('change', () => {
  try {
    const files = [...profileInput.files];
    validateFiles(files);
    picked.profile = files[0] || null;
    renderThumbs('af-profile-preview', picked.profile ? [picked.profile] : [], () => {
      picked.profile = null;
      profileInput.value = '';
      renderThumbs('af-profile-preview', [], () => {});
    });
    clearStatus();
  } catch (e) { showError(e.message); }
});

const seasonInput = document.getElementById('af-season');
seasonInput.addEventListener('change', () => {
  try {
    const files = [...seasonInput.files];
    validateFiles(files);
    if (picked.season.length + files.length > MAX_SEASON_PHOTOS) {
      showError(`You can upload up to ${MAX_SEASON_PHOTOS} season photos — we kept the first ${MAX_SEASON_PHOTOS}.`);
    } else {
      clearStatus();
    }
    picked.season = [...picked.season, ...files].slice(0, MAX_SEASON_PHOTOS);
    seasonInput.value = '';
    renderSeason();
  } catch (e) { showError(e.message); }
});

function renderSeason() {
  renderThumbs('af-season-preview', picked.season, (i) => {
    picked.season.splice(i, 1);
    renderSeason();
  });
}

// ---------- Drag & drop ----------
[['af-profile-zone', profileInput], ['af-season-zone', seasonInput]].forEach(([zoneId, input]) => {
  const zone = document.getElementById(zoneId);
  ['dragenter', 'dragover'].forEach((ev) =>
    zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('drag'); })
  );
  ['dragleave', 'drop'].forEach((ev) =>
    zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('drag'); })
  );
  zone.addEventListener('drop', (e) => {
    input.files = e.dataTransfer.files;
    input.dispatchEvent(new Event('change'));
  });
});

// ---------- Status helpers ----------
function showError(msg) { statusEl.textContent = msg; statusEl.className = 'form-status err'; }
function clearStatus() { statusEl.textContent = ''; statusEl.className = 'form-status'; }
function setProgress(pct, text) {
  progressWrap.hidden = false;
  progressBar.style.width = `${pct}%`;
  if (text) progressText.textContent = text;
}

// ---------- Submit ----------
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearStatus();

  if (!form.checkValidity()) {
    form.reportValidity();
    showError('Please complete the required fields marked with *.');
    return;
  }

  const from = parseInt(form.season_from.value, 10);
  const to = parseInt(form.season_to.value, 10);
  if (from && to && to < from) {
    showError('Your "to" season can\'t be earlier than your "from" season.');
    return;
  }

  const checked = (name) => [...form.querySelectorAll(`input[name="${name}"]:checked`)].map((c) => c.value);

  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting…';

  try {
    let profilePath = null;
    const seasonPaths = [];
    const total = (picked.profile ? 1 : 0) + picked.season.length;
    let done = 0;
    const tick = () => setProgress(total ? Math.round((++done / total) * 90) : 90, `Uploading photo ${done} of ${total}…`);

    if (total) setProgress(2, 'Preparing photos…');

    if (picked.profile) {
      profilePath = await uploadPhoto(picked.profile, 'profiles');
      tick();
    }
    for (const f of picked.season) {
      seasonPaths.push(await uploadPhoto(f, 'seasons'));
      tick();
    }

    setProgress(95, 'Saving your profile…');
    await submitProfile({
      first_name: form.first_name.value.trim(),
      surname: form.surname.value.trim(),
      email: form.email.value.trim(),
      student_number: form.student_number.value.trim() || null,
      roles: checked('roles'),
      teams: checked('teams'),
      first_team: form.first_team.value === 'yes',
      committee: form.committee.value === 'yes',
      committee_role: form.committee.value === 'yes' ? (form.committee_role.value.trim() || null) : null,
      season_from: from || null,
      season_to: to || null,
      study: form.study.value.trim() || null,
      grad_year: parseInt(form.grad_year.value, 10) || null,
      current_role: form.current_role.value.trim() || null,
      current_company: form.current_company.value.trim() || null,
      linkedin: form.linkedin.value.trim() || null,
      memory: form.memory.value.trim() || null,
      newsletter_consent: document.getElementById('af-newsletter').checked,
      publish_consent: document.getElementById('af-publish').checked,
      profile_photo: profilePath,
      season_photos: seasonPaths,
    });

    setProgress(100, 'Done!');
    form.hidden = true;
    progressWrap.hidden = true;
    document.getElementById('successPanel').hidden = false;
    document.getElementById('successAlumniLink').href = link('alumni.html');
    document.getElementById('successAlumniBtn').href = link('alumni.html');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    progressWrap.hidden = true;
    showError(err.message || 'Something went wrong. Please try again, or email cricket@uct.ac.za.');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit My Profile';
  }
});

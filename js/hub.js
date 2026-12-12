const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const safeLink = (value) => {
  try {
    const u = new URL(value);
    return ['http:', 'https:'].includes(u.protocol) ? escapeHTML(u.href) : '#';
  } catch {
    return '#';
  }
};
const dateLabel = (value) =>
  value
    ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
    : 'Not yet imported';
let catalog, selectedPlatform;
let pageNumber = 1;
let requestNumber = 0;
const state = {
  view: 'opportunities',
  profession: '',
  search: '',
  workType: '',
  platform: '',
  country: '', language: '', minPay: '', maxPay: '',
  sort: 'newest',
};
const platformPath = (id) => `platforms/${encodeURIComponent(id)}.html`;

function header() {
  Site.header();
}

function syncLabel(p) {
  if (p.sync_status === 'browser_snapshot')
    return `<span class="chip neutral">Browser snapshot</span>`;
  if (p.sync_status === 'connected') return `<span class="chip">Source connected</span>`;
  if (p.sync_status === 'error') return `<span class="chip warning">Update delayed</span>`;
  return `<span class="chip neutral">Source not connected</span>`;
}

function platformCard(p) {
  return `<article class="card"><div class="card-head"><div class="avatar" aria-hidden="true">${escapeHTML(p.name[0])}</div><div><h3><a href="${platformPath(p.id)}">${escapeHTML(p.name)}</a></h3>${syncLabel(p)}</div></div><p>${escapeHTML(p.description)}</p><div class="tags">${p.professions.map((v) => `<span>${escapeHTML(v)}</span>`).join('')}</div><div class="card-foot"><span>${p.opportunity_count} open ${p.opportunity_count === 1 ? 'opportunity' : 'opportunities'}</span><a href="${platformPath(p.id)}">View platform</a></div></article>`;
}

function jobCard(j) {
  const place = j.places?.join(', ');
  const display = place && !['Other region','Unspecified'].includes(place) &&
    /^(Not specified|Remote|Fully remote|Remote . country eligibility varies)$/i.test(j.location)
    ? {...j, location: place} : j;
  return Site.jobCard(
    display,
    catalog.platforms.find((p) => p.id === j.platform_id),
  );
}

function render() {
  const jobsView = true;
  if (jobsView && state.sort === 'most') {
    state.sort = 'newest';
    $('#sort').value = 'newest';
  }
  const mostOption = $('#sort option[value="most"]');
  if (mostOption) mostOption.hidden = !!jobsView;
  let items = jobsView ? catalog.opportunities : catalog.platforms;
  if (selectedPlatform) items = items.filter((j) => j.platform_id === selectedPlatform.id);
  const invalid = Number(state.minPay)<0 || Number(state.maxPay)<0 ||
    (state.maxPay !== '' && Number(state.minPay)>Number(state.maxPay));
  $('.market-filters [role=alert]').hidden = !invalid;
  items = invalid ? [] : items.filter(matchesMarket);
  const q = state.search.trim().toLocaleLowerCase();
  items = items.filter((item) => {
    const p = jobsView ? catalog.platforms.find((p) => p.id === item.platform_id) : item;
    const text = jobsView
      ? [item.title, item.description, item.location, item.profession, p.name]
      : [p.name, p.description, ...p.professions];
    return (
      (!q || text.join(' ').toLocaleLowerCase().includes(q)) &&
      (!state.profession ||
        (jobsView
          ? item.profession === state.profession
          : p.professions.includes(state.profession))) &&
      (!jobsView || !state.workType || item.work_type === state.workType) &&
      (!jobsView || !state.platform || item.platform_id === state.platform)
    );
  });
  Discovery.highlight();
  if (state.sort === 'pay')
    items = [...items].sort((a,b) => (b.hourly?.[1] ?? -1) - (a.hourly?.[1] ?? -1));
  if (state.sort === 'name')
    items = [...items].sort((a, b) => (a.name || a.title).localeCompare(b.name || b.title));
  if (state.sort === 'most' && !jobsView)
    items = [...items].sort(
      (a, b) => b.opportunity_count - a.opportunity_count || a.name.localeCompare(b.name),
    );
  const totalPages = Math.max(1, Math.ceil(items.length / 12));
  pageNumber = Math.min(pageNumber, totalPages);
  $('#result-count').textContent =
    `${items.length} ${jobsView ? (items.length === 1 ? 'opportunity' : 'opportunities') : items.length === 1 ? 'platform' : 'platforms'}${state.profession ? ' · ' + state.profession : ''}`;
  $('#results').classList.toggle('job-grid', !!selectedPlatform);
  $('#results').innerHTML = items.length
    ? items
        .slice((pageNumber - 1) * 12, pageNumber * 12)
        .map(jobsView ? jobCard : platformCard)
        .join('')
    : `<div class="empty"><div class="empty-symbol" aria-hidden="true">◇</div><h3>${q || state.profession || state.workType || state.platform || marketKeys.some(k => state[k]) ? 'No matches for these filters' : 'Your next opportunity will appear here'}</h3><p>${q || state.profession || state.workType || state.platform || marketKeys.some(k => state[k]) ? 'Try another profession, a broader search, or clear your filters.' : 'No open opportunities have been published yet. Listings will appear when the owner adds them or connects a data source. Connected sources are checked every hour.'}</p><button id="empty-reset">${q || state.profession || state.workType || state.platform || marketKeys.some(k => state[k]) ? 'Clear filters' : 'Browse all platforms'}</button></div>`;
  $('#empty-reset')?.addEventListener('click', () => {
    if (!q && !state.profession && !state.workType && !state.platform && !marketKeys.some(k => state[k]))
      window.location.href = '#directory';
    else clearFilters();
  });
  $('#pagination').hidden = totalPages <= 1;
  $('#page-label').textContent = `Page ${pageNumber} of ${totalPages}`;
  $('#previous').disabled = pageNumber === 1;
  $('#next').disabled = pageNumber === totalPages;
  $('#work-type-label').hidden = !jobsView;
  if ($('#platform-label')) $('#platform-label').hidden = !jobsView || !!selectedPlatform;
  document.querySelectorAll('[data-view]').forEach((b) => {
    b.classList.toggle('selected', b.dataset.view === state.view);
    b.setAttribute('aria-pressed', String(b.dataset.view === state.view));
  });
  document.querySelectorAll('[data-profession]').forEach((b) => {
    b.classList.toggle('selected', b.dataset.profession === state.profession);
    b.setAttribute('aria-pressed', String(b.dataset.profession === state.profession));
  });
  const params = new URLSearchParams();
  Object.entries(state).forEach(([k, v]) => {
    if (v && k !== 'view') params.set(k, v);
  });
  history.replaceState(null, '', location.pathname + '?' + params.toString() + location.hash);
}

function clearFilters() {
  for (const k of marketKeys) state[k] = $('#'+k).value = '';
  Object.assign(state, { profession: '', search: '', workType: '', platform: '' });
  $('#search').value = '';
  $('#profession').value = '';
  $('#work-type').value = '';
  if ($('#platform-filter')) $('#platform-filter').value = '';
  pageNumber = 1;
  render();
}

const marketKeys = ['country','language','minPay','maxPay'];
function marketFilters() {
  const rows = catalog.opportunities.filter(j => !selectedPlatform || j.platform_id === selectedPlatform.id);
  const choices = (field, all) => {
    const counts = new Map();
    for (const row of rows) for (const value of row[field] || [])
      counts.set(value, (counts.get(value) || 0) + 1);
    const priority = x => x === 'India' ? 0 : x === 'Worldwide' ? 1 : 2;
    return '<option value="">' + all + '</option>' + [...counts.keys()].sort((a,b) =>
      priority(a)-priority(b) || a.localeCompare(b)).map(x =>
      '<option value="'+escapeHTML(x)+'">'+escapeHTML(x)+' ('+counts.get(x)+')</option>').join('');
  };
  const panel = document.createElement('div');
  panel.className = 'market-filters';
  panel.innerHTML = '<label>Eligibility<select id="country">'+choices('places','All locations')+'</select></label>' +
    '<label>Language in title<select id="language">'+choices('languages','All languages')+'</select></label>' +
    '<label>From ($/hour)<input type="number" id="minPay" step="any" min="0" placeholder="0"></label>' +
    '<label>To ($/hour)<input type="number" id="maxPay" step="any" min="0" placeholder="No limit"></label>' +
    '<p>India and worldwide are separate. Pay filters use the highest listed USD hourly rate. Fixed fees and unknown rates are excluded when filtering.</p>' +
    '<p role="alert" hidden>Enter a nonnegative range with the maximum at least as high as the minimum.</p>';
  $('#directory .filters').after(panel);
  for (const key of marketKeys) {
    const input = $('#'+key);
    input.value = state[key];
    state[key] = input.value;
    input.addEventListener(input.tagName === 'SELECT' ? 'change' : 'input', () => {
      state[key] = input.value;
      pageNumber = 1;
      render();
    });
  }
}
function matchesMarket(item) {
  if (state.country && !item.places?.includes(state.country)) return false;
  if (state.language && !item.languages?.includes(state.language)) return false;
  if (!state.minPay && !state.maxPay) return true;
  const rate = item.hourly?.[1];
  return rate != null && rate >= Number(state.minPay) && (!state.maxPay || rate <= Number(state.maxPay));
}

function setupFilters() {
  marketFilters();
  const options = (items, title) =>
    `<option value="">${title}</option>` +
    items.map((v) => `<option>${escapeHTML(v)}</option>`).join('');
  $('#profession').innerHTML = options(catalog.professions, 'All professions');
  $('#work-type').innerHTML = options(catalog.work_types, 'All work types');
  if ($('#platform-filter'))
    $('#platform-filter').innerHTML =
      '<option value="">All platforms</option>' +
      catalog.platforms
        .map((p) => `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)}</option>`)
        .join('');
  if ($('#profession-pills')) {
    $('#profession-pills').innerHTML = ['All professions', ...catalog.professions]
      .map(
        (p, i) =>
          `<button data-profession="${i ? escapeHTML(p) : ''}" aria-pressed="false">${escapeHTML(p)}</button>`,
      )
      .join('');
    $('#profession-pills').addEventListener('click', (e) => {
      const b = e.target.closest('[data-profession]');
      if (b) {
        state.profession = b.dataset.profession;
        $('#profession').value = state.profession;
        pageNumber = 1;
        render();
        $('#directory').scrollIntoView();
      }
    });
  }
  for (const [id, key] of [
    ['search', 'search'],
    ['profession', 'profession'],
    ['work-type', 'workType'],
    ['platform-filter', 'platform'],
    ['sort', 'sort'],
  ]) {
    const input = $('#' + id);
    if (!input) continue;
    input.value = state[key];
    input.addEventListener(id === 'search' ? 'input' : 'change', () => {
      state[key] = input.value;
      pageNumber = 1;
      render();
    });
  }
  document.querySelectorAll('[data-view]').forEach((b) =>
    b.addEventListener('click', () => {
      state.view = b.dataset.view;
      pageNumber = 1;
      render();
    }),
  );
  const layout = $('#layout-choice');
  layout.value = localStorage.getItem('job-layout') || '2';
  const setLayout = () => {
    $('#results').dataset.columns = layout.value;
    localStorage.setItem('job-layout', layout.value);
  };
  layout.addEventListener('change', setLayout);
  setLayout();
  $('#clear-filters').addEventListener('click', clearFilters);
  $('#previous').addEventListener('click', () => {
    pageNumber--;
    render();
    $('#directory').scrollIntoView();
  });
  $('#next').addEventListener('click', () => {
    pageNumber++;
    render();
    $('#directory').scrollIntoView();
  });
}

function updateSummary() {
  if (selectedPlatform) {
    selectedPlatform = catalog.platforms.find((p) => p.id === selectedPlatform.id);
    const p = selectedPlatform;
    document.title = `${p.name} opportunities · FreelanceHub`;
    $('#platform-name').innerHTML =
      `<a href="${Site.platformURL(p)}" target="_blank" rel="noopener sponsored">${escapeHTML(p.name)}</a>`;
    $('#platform-logo').innerHTML =
      `<a href="${Site.platformURL(p)}" target="_blank" rel="noopener sponsored">${Site.logo(p)}</a>`;
    $('#platform-description').textContent = p.description;
    $('#platform-status').innerHTML = syncLabel(p);
    $('#platform-professions').innerHTML = p.professions
      .map((v) => `<span>${escapeHTML(v)}</span>`)
      .join('');
    $('#register').href = p.outbound_url || platformPath(p.id) + '#directory';
    $('#register').textContent = p.has_referral_link ? 'Register' : 'Choose an opportunity';
    $('#platform-referral-code').innerHTML = Site.code(!p.has_referral_link ? p.referral_code : '');
    const platformURL = new URL(platformPath(p.id), document.baseURI).href;
    $('#platform-share').innerHTML =
      `<button class="text-button" data-share="${escapeHTML(platformURL)}">Share platform</button><button class="text-button" data-copy="${escapeHTML(platformURL)}">Copy link</button>`;
    const guide = p.guide || {};
    $('#platform-about').innerHTML =
      `<p>${escapeHTML(p.about || guide.about || p.description)}</p><p>Explore the published opportunities above or visit the official platform to see its current services and eligibility requirements.</p>`;
    $('#platform-interview').innerHTML = p.interview_process
      ? `<p class="job-description">${escapeHTML(p.interview_process)}</p>`
      : guide.steps
        ? `<p>${escapeHTML(guide.interview_intro)}</p><div class="guide-steps">${guide.steps.map((s) => `<article class="guide-step"><h3>${escapeHTML(s.title)}</h3><p>${escapeHTML(s.text)}</p></article>`).join('')}</div><div class="notice">${escapeHTML(guide.interview_note)}</div><div class="sources-list">${guide.sources.map((s) => `<span class="source-reference">${escapeHTML(s.label)}<small>${escapeHTML(s.url)}</small></span>`).join('')}</div>`
        : `<p>Application and selection depend on the role or service. We have not yet verified a platform-specific interview sequence for ${escapeHTML(p.name)}.</p><div class="guide-steps"><article class="guide-step"><h3>Review requirements</h3><p>Check location eligibility, skills, fees and the expected work commitment on the official platform.</p></article><article class="guide-step"><h3>Prepare your profile</h3><p>Keep relevant experience and work samples ready. Follow the assessment and onboarding instructions you receive.</p></article></div><a class="text-button" href="guides.html">Read our application preparation guide</a>`;
    $('#registration-note').textContent = p.has_referral_link
      ? 'This referral link may earn us a commission when you register or meet the platform’s requirements.'
      : p.referral_code
        ? 'Copy the referral code above and enter it where the platform requests a code. This button opens its official website.'
        : p.has_job_referrals
          ? 'Use an individual opportunity’s Apply via referral button for its job-specific referral link. Choose an opportunity from this guide.'
          : 'No general referral is available. Navigation stays within this guide.';
    $('#last-import').textContent = dateLabel(p.last_success);
    $('#source-message').textContent =
      p.sync_status === 'browser_snapshot'
        ? 'Published as a static snapshot. Listings update when the owner republishes this site; confirm availability on the platform.'
        : p.sync_status === 'error'
          ? 'The latest import failed. Previously imported open listings remain available; check their details at the source.'
          : p.sync_status === 'connected'
            ? 'Static directory snapshot. Confirm current availability at the source.'
            : 'No automatic source is connected yet. Any listings shown were added by the owner.';
  }
  $('#next-check').textContent =
    selectedPlatform?.sync_status === 'browser_snapshot'
      ? 'Updates require republishing this static site'
      : catalog.next_check
        ? `Next source check: ${dateLabel(catalog.next_check)}`
        : 'Source checker is starting…';
}

async function load(initial = false) {
  const request = ++requestNumber;
  try {
    const response = await fetch('data/catalog.json?v=1adba0de7a4b');
    if (!response.ok) throw new Error('Unable to load the directory.');
    const data = await response.json();
    if (request !== requestNumber) return;
    catalog = data;
    if (initial) {
      const slug = location.pathname.match(/\/platforms\/([^/]+?)(?:\.html)?$/)?.[1];
      selectedPlatform = slug ? catalog.platforms.find((p) => p.id === slug) : null;
      if (slug && !selectedPlatform) throw new Error('Platform not found.');
      const params = new URLSearchParams(location.search);
      Object.keys(state).forEach((k) => {
        if (params.has(k)) state[k] = params.get(k);
      });
      if (!['platforms', 'opportunities'].includes(state.view)) state.view = 'platforms';
      setupFilters();
    }
    Discovery.filters(data, selectedPlatform);
    updateSummary();
    render();
    $('#load-error').hidden = true;
  } catch (error) {
    $('#load-error').hidden = false;
    $('#error-message').textContent = error.message + ' Please reload this page and retry.';
    if (initial) $('#results').innerHTML = '';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  header();
  $('#retry').addEventListener('click', () => load(!catalog));
  load(true);
  // Refresh open pages as well as the server-side hourly ingestion.

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && catalog) load();
  });
});

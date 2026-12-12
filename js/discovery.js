// Shared by the server and the static Pages build.
const Discovery = (() => {
  const e = Site.esc;
  const notice = 'Free to use. We may earn a referral reward when you apply or join through our links.';
  let jobs = new Map();
  const memory = {};
  function read(key) {
    try {
      const ids = JSON.parse(localStorage.getItem('fh.' + key) || '[]');
      return memory[key] ?? (Array.isArray(ids) ? ids.filter(x => typeof x === 'string') : []);
    } catch { return memory[key] || []; }
  }
  function write(key, ids) {
    try { localStorage.setItem('fh.' + key, JSON.stringify(ids)); }
    catch { memory[key] = ids; Site.toast('Storage unavailable. Changes last only on this page.'); }
    sync();
  }
  function sync() {
    const saved = new Set(read('saved'));
    document.querySelectorAll('[data-save]').forEach(b => {
      const active = saved.has(b.dataset.save);
      b.textContent = active ? '♥ Saved' : '♡ Save';
      b.setAttribute('aria-pressed', active);
    });
    document.querySelectorAll('[data-library]').forEach(b => {
      b.textContent = b.dataset.library === 'saved' ? 'Saved (' + saved.size + ')' : 'Recently viewed';
    });
  }
  function save(id) {
    const active = read('saved').includes(id);
    return '<button class="fh-action" data-save="' + e(id) + '" aria-pressed="' + active + '">' +
      (active ? '♥ Saved' : '♡ Save') + '</button>';
  }
  function viewed(id) {
    write('recent', [id, ...read('recent').filter(x => x !== id)].slice(0, 20));
  }
  function rate(j) {
    const m = String(j.compensation).trim().match(/^(?:up to\s+)?\$\s*(\d+(?:\.\d+)?)(?:\s*(?:[-–—]|to)\s*\$?\s*(\d+(?:\.\d+)?))?\s*(?:\/\s*|per\s+)(?:hr|hour)s?$/i);
    return m ? Number(m[2] || m[1]) : -1;
  }
  function tools(j, preview = true) {
    const age = Date.now() - Date.parse(j.created_at);
    const fresh = age >= 0 && age < 86400000;
    return '<div class="fh-tools">' + (fresh ? '<small>Added in the last 24h</small>' : '') +
      (preview ? '<button class="fh-action" data-preview="' + e(j.id) + '">Quick preview</button>' : '') + save(j.id) + '</div>';
  }
  const original = Site.jobCard;
  Site.jobCard = function(j, p, compact) {
    return original.call(this, j, p, compact).replace('</article>', () => tools(j) + '</article>');
  };
  const dialog = document.createElement('dialog');
  dialog.className = 'fh-dialog';
  dialog.setAttribute('aria-labelledby', 'fh-title');
  let libraryKey;
  function show(title, body, key) {
    libraryKey = key;
    dialog.innerHTML = '<form method="dialog"><button class="fh-action">Close ×</button></form><h2 id="fh-title">' +
      e(title) + '</h2>' + body;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function library(key) {
    const ids = read(key);
    show(key === 'saved' ? 'Saved opportunities' : 'Recently viewed',
      '<p>Stored in this browser only.</p>' + (ids.map(id => {
        const j = jobs.get(id);
        return '<div class="fh-row">' + (j ? '<a href="' + e(Site.path(j)) + '">' + e(j.title) + '</a>' :
          'No longer listed') + (key === 'saved' ? save(id) : '') + '</div>';
      }).join('') || '<p>No opportunities here yet.</p>') +
      (ids.length && key === 'recent' ? '<button class="fh-action" data-clear>Clear history</button>' : ''), key);
  }
  document.addEventListener('click', async event => {
    const b = event.target.closest('button');
    if (!b) return;
    const {save: id, preview, library: key} = b.dataset;
    if (id) {
      const ids = read('saved');
      write('saved', ids.includes(id) ? ids.filter(x => x !== id) : [id, ...ids]);
      if (dialog.open && libraryKey === 'saved') library('saved');
    } else if (key) {
      if (!jobs.size) {
        try {
          const res = await fetch(document.querySelector('[data-fh-catalog]').dataset.fhCatalog);
          index(await res.json());
        } catch { Site.toast('Could not load opportunities. Please retry.'); return; }
      }
      library(key);
    } else if (b.hasAttribute('data-clear')) {
      write('recent', []);
      library('recent');
    } else if (preview) {
      const j = jobs.get(preview);
      if (!j) return;
      viewed(j.id);
      const summary = String(j.description || '').replace(/<[^>]*>|https?:\/\/\S+|[*#]/g, ' ').replace(/\s+/g,' ').trim();
      show(j.title, '<p class="fh-meta">' + [j.compensation,j.location,j.work_type].filter(Site.known).map(e).join(' · ') +
        '</p><p>' + e(summary.slice(0,520)) + (summary.length > 520 ? '…' : '') +
        '</p><p class="fh-note">' + notice + '</p><div class="fh-tools"><a class="button primary" href="' +
        Site.outbound(j) + '" target="_blank" rel="noopener sponsored">Apply</a><a href="' +
        e(Site.path(j)) + '">Details</a>' + save(j.id) + '</div>');
    }
  });
  function index(data) {
    jobs = new Map(data.opportunities.map(j => [j.id, j]));
  }
  function filters(data, platform) {
    index(data);
    const home = document.querySelector('#home-profession');
    const select = home || document.querySelector('#profession');
    const scope = platform ? data.opportunities.filter(j => j.platform_id === platform.id) : data.opportunities;
    const counts = new Map([['', scope.length]]);
    for (const j of scope) if (j.profession) counts.set(j.profession, (counts.get(j.profession) || 0) + 1);
    let bar = document.querySelector('.fh-categories');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'fh-categories';
      (home ? document.querySelector('#home-job-grid') : document.querySelector('#directory .filters')).before(bar);
      bar.onclick = event => {
        const b = event.target.closest('button');
        if (!b) return;
        select.value = b.value;
        select.dispatchEvent(new Event('change'));
      };
    }
    bar.innerHTML = [...counts].map(([name,n]) => '<button class="fh-action" value="' + e(name) +
      '">' + e(name || 'All') + ' <span>' + n + '</span></button>').join('');
    highlight();
    if (home) {
      const stamp = new Date(data.exported_at || data.last_check);
      document.querySelector('.hero-proof').insertAdjacentHTML('beforeend','<span><strong>' + (counts.size-1) +
        '</strong> professions</span>' + (isNaN(stamp) ? '' : '<span>Directory ' + (data.exported_at ? 'published ' : 'checked ') +
        stamp.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) + '</span>'));
    }
  }
  function highlight() {
    const select = document.querySelector('#home-profession, #profession');
    document.querySelectorAll('.fh-categories button').forEach(b => b.setAttribute('aria-pressed', b.value === select.value));
  }
  function detail(j,data) {
    if (data) index(data);
    viewed(j.id);
    document.querySelector('main h1')?.insertAdjacentHTML('afterend', tools(j,false) + '<p class="fh-note">' + notice + '</p>');
    if (!data) return;
    const words = new Set(j.title.toLowerCase().split(/\W+/).filter(w => w.length > 2));
    const score = x => x.title.toLowerCase().split(/\W+/).filter(w => words.has(w)).length * 3 +
      Number(x.work_type === j.work_type) + Number(x.location === j.location);
    const matches = data.opportunities.filter(x => x.id !== j.id && x.profession === j.profession && x.referral_url && x.title !== j.title)
      .sort((a,b) => score(b)-score(a)).slice(0,4);
    if (matches.length) document.querySelector('main').insertAdjacentHTML('beforeend',
      '<section class="wrap fh-related"><h2>Similar opportunities</h2>' + matches.map(x =>
        '<a href="' + e(Site.path(x)) + '">' + e(x.title) + '</a>').join('') + '</section>');
  }
  document.body.append(dialog);
  const staticJob = document.querySelector('[data-fh-job]');
  if (staticJob) detail({id:staticJob.dataset.fhJob,created_at:staticJob.dataset.added});
  const anchor = document.querySelector('#hero-search, #directory .filters') || document.querySelector('main .breadcrumb, main h1');
  if (anchor) anchor.insertAdjacentHTML('afterend','<div class="fh-library"><button class="fh-action" data-library="saved">Saved</button><button class="fh-action" data-library="recent">Recently viewed</button></div>');
  if (document.querySelector('#directory .filters')) document.querySelector('#directory .filters').insertAdjacentHTML('beforebegin','<p class="fh-note">' + notice + '</p>');
  document.querySelector('#sort')?.add(new Option('Highest hourly pay (USD max)', 'pay'));
  window.addEventListener('pageshow',sync);
  window.addEventListener('storage',sync);
  sync();
  return {filters, highlight, detail, rate};
})();

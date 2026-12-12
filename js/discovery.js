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
      (preview ? '<button class="fh-action" data-preview="' + e(j.id) + '">Quick preview</button>' : '') + save(j.id) + (preview ? '' : track(j)) + '</div>';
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
        e(Site.path(j)) + '">Details</a>' + save(j.id) + track(j) + '</div>');
    }
  });
  function index(data) {
    jobs = new Map(data.opportunities.map(j => [j.id, j]));
    visit(data);
  }
  function filters(data, platform) {
    index(data);
    const panel=document.querySelector('.market-filters');
    if (panel && !document.querySelector('[data-hub="save"]')) panel.insertAdjacentHTML('afterend',
      '<div class="fh-library">'+button('save','Save this search')+button('alerts','My alerts')+button('skills','Match my skills')+'</div>');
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
  // A visit shares its baseline across page loads for 30 minutes.
  let since, platforms = new Map(), tab, limit=15;
  const stages=['Interested','Applied','Assessment pending','Interview','Selected','Rejected','Archived'];
  const tabs={news:'New',alerts:'Alerts',searches:'Searches',skills:'For you',weekly:'Weekly digest',tracker:'Applications'};
  const getList=k=>read(k).map(x=>{try{return JSON.parse(x);}catch{return null;}}).filter(x=>x && typeof x==='object');
  const put=(k,items)=>{ write(k,items.map(x=>JSON.stringify(x))); refresh(); };
  const searches=()=>getList('searches').filter(x=>x.filters && x.label);
  const tracked=()=>getList('applications').filter(x=>stages.includes(x.stage));
  const rows=()=>[...jobs.values()].filter(j=>j.referral_url && j.is_open!==false);
  const date=j=>Date.parse(j.created_at);
  const platform=j=>platforms.get(j.platform_id)||'';
  const button=(key,label)=>'<button type="button" class="fh-action" data-hub="'+e(key)+'">'+e(label)+'</button>';
  const link=j=>'<a href="'+e(Site.path(j))+'">'+e(j.title)+'</a>';
  const directory=document.querySelector('[data-fh-catalog]').dataset.fhCatalog.startsWith('/api/')?'/opportunities':'opportunities.html';
  function matches(j,f) {
    const text=[j.title,j.description,j.location,j.profession,platform(j)].join(' ').toLowerCase();
    const rate=j.hourly?.[1];
    return (!f.search||text.includes(f.search.trim().toLowerCase())) &&
      (!f.platform||f.platform===j.platform_id) && (!f.profession||f.profession===j.profession) &&
      (!f.workType||f.workType===j.work_type) && (!f.country||j.places?.includes(f.country)) &&
      (!f.language||j.languages?.includes(f.language)) &&
      (!f.minPay||rate>=Number(f.minPay)) && (!f.maxPay||rate<=Number(f.maxPay));
  }
  function recent(after) {return rows().filter(j=>date(j)>after && date(j)<=Date.now());}
  function unread() {
    const rules=searches().filter(s=>s.alert);
    return rules.length?recent(0).filter(j=>rules.some(s=>date(j)>s.after && matches(j,s.filters))):[];
  }
  function visit(data) {
    platforms=new Map(data.platforms.map(p=>[p.id,p.name]));
    if (since===undefined) {
      since=Number(read('visited')[0])||0;
      try {
        const prev=JSON.parse(sessionStorage.getItem('fh.visit'));
        if (prev && Date.now()-prev.last<1800000) since=prev.since;
        sessionStorage.setItem('fh.visit',JSON.stringify({since,last:Date.now()}));
      } catch {}
    }
    const latest=recent(0).reduce((v,j)=>Math.max(v,date(j)),0);
    if (latest>(Number(read('visited')[0])||0)) write('visited',[String(latest)]);
    refresh();
  }
  function refresh() {
    const b=document.querySelector('[data-hub="open"]');
    if (b) {
      const count=unread().length;
      b.textContent='My job hub'+(count?' · '+count+' alerts':'');
      const n=document.querySelector('.fh-library [data-hub="news"]');
      const added=since?recent(since).length:0;
      n.hidden=!added;n.textContent=added+' new since last visit';
    }
    const all=tracked();
    document.querySelectorAll('[data-track]').forEach(t=>{
      const entry=all.find(x=>x.id===t.dataset.track);
      t.textContent=entry?entry.stage+' · Edit':'Track application';
    });
  }
  function track(j) {
    const entry=tracked().find(x=>x.id===j.id);
    return '<button type="button" class="fh-action" data-track="'+e(j.id)+'">'+(entry?e(entry.stage)+' · Edit':'Track application')+'</button>';
  }
  function listing(items,empty,reasons=new Map()) {
    return items.length?'<p>'+items.length+' opportunities</p>'+items.slice(0,limit).map(j=>
      '<div class="personal-item">'+link(j)+'<small>'+e([platform(j),Site.known(j.compensation)?j.compensation:'',reasons.get(j.id)].filter(Boolean).join(' · '))+'</small>'+track(j)+'</div>').join('')+
      (items.length>limit?button('more','Show more'):''):'<p>'+e(empty)+'</p>';
  }
  function recommendations() {
    const terms=read('skills'), reasons=new Map(), ranks=new Map();
    const patterns=terms.map(term=>new RegExp('(?:^|[^a-z0-9])'+term.replace(/[.*+?^$()|[\]\\{}]/g,'\\$&')+'(?=$|[^a-z0-9])','i'));
    for (const j of rows()) {
      const primary=j.title+' '+(j.details?.['Required skills']||'');
      let rank=0;
      const hits=terms.filter((term,i)=>{
        if (patterns[i].test(primary)) rank+=3;
        else if (patterns[i].test(j.description)) rank++;
        else return false;
        return true;
      });
      if (rank) {ranks.set(j.id,rank);reasons.set(j.id,'Matches '+hits.join(', '));}
    }
    return '<form id="skills-form"><label>Skills, separated by commas<input maxlength="180" placeholder="Python, SQL, editing" value="'+e(terms.join(', '))+'"></label><button class="button primary">Update matches</button> '+button('clearSkills','Clear skills')+'</form><p>Matches in titles and required skills rank above mentions in descriptions.</p>'+
      (terms.length?listing(rows().filter(j=>ranks.has(j.id)).sort((a,b)=>ranks.get(b.id)-ranks.get(a.id)),'No matches yet. Try another skill.',reasons):'');
  }
  function tracker() {
    return tracked().map((t,i)=>{
      const j=jobs.get(t.id);
      return '<div class="personal-item">'+(j?link(j):e(t.title)+' · No longer listed')+
        '<small>Updated '+e(new Date(t.date).toLocaleDateString())+'</small><label>Application status<select data-stage="'+i+'">'+
        stages.map(s=>'<option '+(s===t.stage?'selected':'')+'>'+s+'</option>').join('')+'</select></label>'+button('remove:'+i,'Remove')+'</div>';
    }).join('')||'<p>Choose Track application on a listing to record progress. Tracking does not submit an application.</p>';
  }
  function savedSearches() {
    return '<a href="'+directory+'">Find and save a search</a>'+searches().map((s,i)=>
      '<div class="personal-item"><a href="'+directory+'?'+e(new URLSearchParams(s.filters).toString())+'">'+e(s.label)+'</a>'+
      '<small>'+rows().filter(j=>matches(j,s.filters)).length+' current matches</small>'+button('toggle:'+i,s.alert?'Pause alerts':'Enable alerts')+' · '+button('forget:'+i,'Delete search')+'</div>').join('');
  }
  function digest() {
    const week=recent(Date.now()-7*86400000),rules=searches().filter(s=>s.alert);
    if (!week.length) return '<p>No listings were added in the last seven days.</p><a href="'+directory+'">Browse the latest available jobs</a><h3>Get more from your job hub</h3><p>Save a search to see new matches here, or add skills to get recommendations.</p>'+button('skills','Match my skills');
    const picks=week.filter(j=>rules.some(s=>matches(j,s.filters)));
    return '<p>Added in the last seven days across '+new Set(week.map(j=>j.platform_id)).size+' platforms. '+(rules.length?picks.length+' match your active alerts and appear first.':'')+'</p>'+
      listing([...new Set([...picks,...week])],'No listings were added this week.',new Map(picks.map(j=>[j.id,'Saved search match'])));
  }
  function hub(key,message='') {
    if (tab!==key) limit=15;
    tab=key;
    let body='';
    if (key==='news') body=since?listing(recent(since),'No new listings since your last visit.'):'<p>Your first visit sets a baseline. Check the weekly digest for recent listings.</p>';
    if (key==='weekly') body=digest();
    if (key==='tracker') body=tracker();
    if (key==='skills') body=recommendations();
    if (key==='searches') body=savedSearches();
    if (key==='alerts') body='<p>New matches for saved searches appear here when you visit.</p>'+button('searches','Manage searches')+
      (unread().length?' · '+button('read','Mark all as read'):'')+listing(unread(),'No unread matches.')+'<div id="email-options"></div>';
    show('My job hub','<div class="personal-tabs">'+Object.entries(tabs).map(([k,name])=>button(k,name).replace('<button','<button aria-pressed="'+(k===key)+'"')).join('')+
      '</div><small>Preferences and tracking stay in this browser.</small><p role="status">'+e(message)+'</p>'+body,'hub');
    if (key==='alerts') emailOptions();
    refresh();
  }
  function storeSearch() {
    if (!document.querySelector('.market-filters [role=alert]').hidden) return Site.toast('Correct the pay range first.');
    const f={...state};
    delete f.view;
    if (selectedPlatform) f.platform=selectedPlatform.id;
    const filters=Object.fromEntries(Object.entries(f).filter(([,v])=>v));
    const all=searches();
    const label=[f.search,f.profession,platforms.get(f.platform),f.country,f.language,f.workType,
      f.minPay && 'from $'+f.minPay,f.maxPay && 'to $'+f.maxPay].filter(Boolean).join(' · ')||'All opportunities';
    if (all.some(s=>JSON.stringify(s.filters)===JSON.stringify(filters))) return hub('searches','Search already saved.');
    put('searches',[{filters,label,alert:true,after:Date.now()},...all]);
    hub('searches','Search saved. In-browser alerts are on.');
  }
  document.addEventListener('click',async ev=>{
    const b=ev.target.closest('[data-hub],[data-track]');
    if (!b) return;
    if (!jobs.size) {
      try {index(await (await fetch(document.querySelector('[data-fh-catalog]').dataset.fhCatalog)).json());}
      catch {Site.toast('Unable to load listings. Please retry.');return;}
    }
    if (b.dataset.track) {
      const j=jobs.get(b.dataset.track);
      if (!j) return Site.toast('This listing is no longer available.');
      const all=tracked();
      const entry=all.find(t=>t.id===j.id)||{id:j.id,title:j.title,date:Date.now(),stage:stages[0]};
      put('applications',[entry,...all.filter(t=>t.id!==j.id)]);
      return hub('tracker');
    }
    const [action,i]=b.dataset.hub.split(':');
    if (action==='save') return storeSearch();
    if (action==='open') return hub(unread().length?'alerts':tracked().length?'tracker':read('skills').length?'skills':searches().length?'searches':'weekly');
    if (Object.hasOwn(tabs,action)) return hub(action);
    if (action==='more') {const y=dialog.scrollTop;limit+=24;hub(tab);dialog.scrollTop=y;return;}
    if (action==='clearSkills') {write('skills',[]);return hub('skills');}
    if (action==='remove') {put('applications',tracked().filter((t,n)=>n!==Number(i)));return hub('tracker');}
    const all=searches();
    if (action==='toggle' && all[i]) {all[i].alert=!all[i].alert;all[i].after=Date.now();}
    if (action==='forget') all.splice(Number(i),1);
    if (action==='read') all.forEach(s=>s.after=Date.now());
    put('searches',all);
    hub(tab);
  });
  dialog.addEventListener('change',ev=>{
    if (!ev.target.matches('[data-stage]')) return;
    const all=tracked(),entry=all[ev.target.dataset.stage];
    if (!entry) return;
    entry.stage=ev.target.value;entry.date=Date.now();
    put('applications',all);
    dialog.querySelector('[role=status]').textContent='Status saved.';
  });
  dialog.addEventListener('submit',async ev=>{
    if (!ev.target.id) return;
    ev.preventDefault();
    if (ev.target.id==='skills-form') {
      write('skills',[...new Set(ev.target.querySelector('input').value.toLowerCase().split(',').map(x=>x.trim()).filter(Boolean))].slice(0,12));
      return hub('skills');
    }
    const form=ev.target,data=Object.fromEntries(new FormData(form));
    data.filters=searches()[Number(data.rule)]?.filters||{};
    const status=form.querySelector('[role=status]');
    form.querySelector('button').disabled=true;
    try {
      const res=await fetch('/api/alerts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
      status.textContent=res.ok?'Check your inbox to confirm your subscription.':'Could not request email. Check your address or try again later.';
    } catch {status.textContent='Could not connect. Please try again.';}
    form.querySelector('button').disabled=false;
  });
  async function emailOptions() {
    if (directory!=='/opportunities') return;
    const block=dialog.querySelector('#email-options');
    try {
      if (!(await (await fetch('/api/alerts')).json()).enabled) return;
      block.innerHTML='<h3>Email updates</h3><form id="mail-form"><label>Search<select name="rule"><option value="-1">All opportunities</option>'+
        searches().map((s,i)=>'<option value="'+i+'">'+e(s.label)+'</option>').join('')+'</select></label><label>Frequency<select name="frequency"><option value="daily">Daily matches</option><option value="weekly">Weekly digest</option></select></label><label>Email<input type="email" name="email" required maxlength="254"></label><p>We store your email and a copy of this search when you request updates. Manage email separately using the unsubscribe link in each message.</p><button class="button primary">Request confirmation email</button><p role="status"></p></form>';
    } catch {}
  }
  window.addEventListener('storage',refresh);
  window.addEventListener('pageshow',refresh);

  document.body.append(dialog);
  const staticJob = document.querySelector('[data-fh-job]');
  if (staticJob) detail({id:staticJob.dataset.fhJob,created_at:staticJob.dataset.added});
  const anchor = document.querySelector('#hero-search, #directory .filters') || document.querySelector('main .breadcrumb, main h1');
  if (anchor) anchor.insertAdjacentHTML('afterend','<div class="fh-library"><button class="fh-action" data-library="saved">Saved</button><button class="fh-action" data-library="recent">Recently viewed</button>'+button('open','My job hub')+button('news','New')+'</div>');
  refresh();
  if (document.querySelector('#directory .filters')) document.querySelector('#directory .filters').insertAdjacentHTML('beforebegin','<p class="fh-note">' + notice + '</p>');
  document.querySelector('#sort')?.add(new Option('Highest hourly pay (USD max)', 'pay'));
  window.addEventListener('pageshow',sync);
  window.addEventListener('storage',sync);
  sync();
  return {filters, highlight, detail, rate};
})();

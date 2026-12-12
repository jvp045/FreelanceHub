// Only generated markup is rendered; source links stay non-clickable.
function formatJobDescription(value, escape) {
  const text = String(value || '').replace(/\r\n?/g, '\n')
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/<\/(?:p|div|h[1-6])\s*>/gi, '\n\n')
    .replace(/<li\b[^>]*>/gi, '\n- ').replace(/<\/li\s*>/gi, '\n')
    .replace(/<\/?(?:strong|b)\s*>/gi, '**').replace(/<[^>]*>/g, '')
    .replace(/\n[ \t]*\n(?=[ \t]*(?:[-*•]\s|\d+[.)]\s))/g, '\n');
  const inline = value => escape(value.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)'))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  const heading = /^(?:scope of work|(?:key |core )?responsibilities|(?:basic |preferred |required |minimum )?qualifications|(?:eligibility |key )?requirements|application process|role overview|overview|what you[’']ll do|what we[’']re looking for|about (?:micro1|begun|mercor|turing|the role).*|benefits)$/i;
  const blocks = []; let list = [], listType = '', sectionList = false;
  const inferLists = !/^\s*(?:[-*•]\s|#{1,6}\s)/m.test(text);
  const flush = () => {
    if (list.length) {
      const root = [], stack = [{indent: -1, items: root}];
      for (const item of list) {
        while (stack.length > 1 && item.indent <= stack[stack.length - 1].indent) stack.pop();
        const parent = stack[stack.length - 1].items;
        const node = {text: item.text, children: []};
        parent.push(node);
        stack.push({indent: item.indent, items: node.children});
      }
      const render = (items, tag) => `<${tag}>${items.map(x => `<li>${inline(x.text)}${x.children.length ? render(x.children, 'ul') : ''}</li>`).join('')}</${tag}>`;
      blocks.push(render(root, listType));
    }
    list = []; listType = '';
  };
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    if (/^[-*_]{3,}$/.test(line)) { flush(); blocks.push('<hr>'); sectionList = false; continue; }
    const clean = line.replace(/^#{1,6}\s+/, '').replace(/\*\*/g, '').replace(/:$/, '');
    if (/^#{1,6}\s/.test(line) || heading.test(clean) || (line.length < 120 && /^\*\*[^*]+:?\*\*(?:\s*\([^)]*\))?:?$/.test(line))) {
      flush(); blocks.push(`<h3>${inline(clean.replace(/^\d+[.)]\s*/, ''))}</h3>`);
      sectionList = inferLists && /qualifications|requirements|responsibilities|scope of work/i.test(clean);
      continue;
    }
    const bullet = line.match(/^(?:[-*•]\s+|\d+[.)]\s+)(.+)$/);
    if (bullet || sectionList) {
      const type = bullet && /^\d/.test(line) ? 'ol' : 'ul';
      if (listType && listType !== type) flush();
      listType = type; list.push({text: bullet ? bullet[1] : line, indent: bullet ? raw.search(/\S/) : 0});
    } else { flush(); blocks.push(`<p>${inline(line)}</p>`); }
  }
  flush();
  return blocks.join('') || '<p>Full job details are not available in this listing.</p>';
}

function hasSummaryOnly(job) {
  return !String(job.description || '').trim() ||
    /directory.card summary|Full description not provided|Contribute your subject expertise|Availability, selection and final terms are confirmed by Handshake/.test(job.description) ||
    /summary/i.test(job.details?.['Listing coverage'] || '') ||
    (job.platform_id === 'turing' && !/\n/.test(job.description) && job.description.length < 250);
}

document.addEventListener('DOMContentLoaded', async () => {
  Site.header();
  const e = Site.esc,
    container = document.querySelector('#opportunity-detail');
  const ident = new URLSearchParams(location.search).get('id');
  try {
    const catalogResponse = await fetch('data/catalog.json?v=ff26de77b1ea');
    const snapshot = await catalogResponse.clone().json();
    const found = snapshot.opportunities.find((j) => j.id === ident);
    if (found?.seo_path) { location.replace(new URL(found.seo_path, document.baseURI).href); return; }
    const jobResponse = new Response(JSON.stringify(found || {}), { status: found ? 200 : 404 });
    if (jobResponse.status === 404) {
      container.innerHTML =
        '<div class="empty"><h1>Opportunity not found</h1><p>This link may be incorrect or the listing may have been removed.</p><a class="button primary" href="opportunities.html">Browse opportunities</a></div>';
      return;
    }
    if (!jobResponse.ok || !catalogResponse.ok) throw new Error('Unable to load this opportunity');
    const job = await jobResponse.json(),
      catalog = await catalogResponse.json(),
      p = catalog.platforms.find((p) => p.id === job.platform_id);
    document.title = job.title + ' · ' + p.name + ' · FreelanceHub';
    job.details = Object.fromEntries(Object.entries(job.details || {}).filter(([label]) => !['Listing coverage','Application link'].includes(label)));
    const code = job.referral_code || (!p.has_referral_link ? p.referral_code : '');
    container.innerHTML = `<article class="opportunity-main"><div class="feature-brand"><a href="${Site.platformURL(p)}" target="_blank" rel="noopener sponsored" aria-label="Open ${e(p.name)}">${Site.logo(p)}</a><a href="platforms/${e(p.id)}.html">${e(p.name)} · Platform guide</a></div><h1>${e(job.title)}</h1>${!job.is_open ? '<div class="notice error">This opportunity is closed or expired. You can still share this page for reference.</div>' : ''}<div class="tags">${[
      job.profession,
      job.work_type,
      job.location,
    ]
      .filter((v) => Site.known(v))
      .map((v) => `<span>${e(v)}</span>`)
      .join(
        '',
      )}</div><h2 style="margin-top:34px">About the opportunity</h2><div class="job-description">${formatJobDescription(job.description,e)}</div>${Site.descriptionActions(job)}<div class="notice">Check the original listing for the full requirements, current rate and eligible countries. Remote work does not automatically mean worldwide eligibility.</div>${
      Object.keys(job.details || {}).length
        ? `<h2>Role details</h2><dl class="role-details">${Object.entries(job.details)
            .map(
              ([label, value]) =>
                `<div><dt>${e(label)}</dt><dd>${Array.isArray(value) ? value.map((v) => e(v)).join(' · ') : e(value)}</dd></div>`,
            )
            .join('')}</dl>`
        : ''
    }<h2>Before you apply</h2><p class="muted">Review the workload and selection process. Apply on the platform using your own qualifications; this directory does not submit applications or collect your résumé.</p><div class="detail-tools"><a class="button quiet" href="platforms/${e(p.id)}.html#interview-process">Application & interview guide</a><a class="button quiet" href="platforms/${e(p.id)}.html">More from ${e(p.name)}</a></div>${Site.sharing(job)}<p class="hint" style="margin-top:20px">${job.source_checked_at ? 'Source checked ' + e(new Date(job.source_checked_at).toLocaleString()) : 'Owner-published listing'}${job.expires_at ? ' · Closes ' + e(new Date(job.expires_at).toLocaleString()) : ''}</p></article><aside class="panel opportunity-sidebar">${Site.known(job.compensation) ? `<span class="eyebrow">Listed compensation</span><h2>${e(job.compensation)}</h2>` : ''}<p class="hint">Confirm the final rate and payment conditions with the platform.</p>${job.is_open ? `<a class="button primary" href="${Site.outbound(job)}" target="_blank" rel="noopener sponsored">Apply</a>` : ''}${Site.code(code)}<p class="hint" style="margin-top:16px">${job.referral_url || code ? 'This opportunity includes a referral. We may earn a commission if you qualify; the referral does not guarantee selection.' : 'No opportunity-specific referral has been configured.'}</p>${job.is_open && p.has_referral && !job.referral_url ? `<a class="button quiet" href="${Site.platformURL(p)}" target="_blank" rel="noopener sponsored">Register</a>` : ''}<button class="button quiet" data-copy="${e(new URL(Site.path(job), document.baseURI).href)}">Copy opportunity link</button>${job.referral_url ? `<button class="text-button" data-copy="${e(job.referral_url)}">Copy direct link</button>` : ''}<div class="notice">Applications and payments are handled by ${e(p.name)}.</div></aside>`;
    if (job.is_open !== false) Discovery.detail(job, catalog);
  } catch (error) {
    container.innerHTML =
      '<div class="empty"><h1>Could not load opportunity</h1><p>Please try again.</p><button id="retry-detail">Retry</button></div>';
    document.querySelector('#retry-detail').addEventListener('click', () => location.reload());
  }
});

document.addEventListener('DOMContentLoaded', async () => {
  Site.header();
  const e = Site.esc,
    container = document.querySelector('#opportunity-detail');
  const ident = new URLSearchParams(location.search).get('id');
  try {
    const catalogResponse = await fetch('data/catalog.json?v=285cab1ca451');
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
      )}</div><h2 style="margin-top:34px">About the opportunity</h2><p class="job-description">${e(job.description)}</p><div class="notice">Check the original listing for the full requirements, current rate and eligible countries. Remote work does not automatically mean worldwide eligibility.</div>${
      Object.keys(job.details || {}).length
        ? `<h2>Role details</h2><dl class="role-details">${Object.entries(job.details)
            .map(
              ([label, value]) =>
                `<div><dt>${e(label)}</dt><dd>${Array.isArray(value) ? value.map((v) => e(v)).join(' · ') : e(value)}</dd></div>`,
            )
            .join('')}</dl>`
        : ''
    }<h2>Before you apply</h2><p class="muted">Review the workload and selection process. Apply on the platform using your own qualifications; this directory does not submit applications or collect your résumé.</p><div class="detail-tools"><a class="button quiet" href="platforms/${e(p.id)}.html#interview-process">Application & interview guide</a><a class="button quiet" href="platforms/${e(p.id)}.html">More from ${e(p.name)}</a></div>${Site.sharing(job)}<p class="hint" style="margin-top:20px">${job.source_checked_at ? 'Source checked ' + e(new Date(job.source_checked_at).toLocaleString()) : 'Owner-published listing'}${job.expires_at ? ' · Closes ' + e(new Date(job.expires_at).toLocaleString()) : ''}</p></article><aside class="panel opportunity-sidebar">${Site.known(job.compensation) ? `<span class="eyebrow">Listed compensation</span><h2>${e(job.compensation)}</h2>` : ''}<p class="hint">Confirm the final rate and payment conditions with the platform.</p>${job.is_open ? `<a class="button primary" href="${Site.outbound(job)}" target="_blank" rel="noopener sponsored">Apply</a>` : ''}${Site.code(code)}<p class="hint" style="margin-top:16px">${job.referral_url || code ? 'This opportunity includes a referral. We may earn a commission if you qualify; the referral does not guarantee selection.' : 'No opportunity-specific referral has been configured.'}</p>${job.is_open && p.has_referral && !job.referral_url ? `<a class="button quiet" href="${Site.platformURL(p)}" target="_blank" rel="noopener sponsored">Register</a>` : ''}<button class="button quiet" data-copy="${e(new URL(Site.path(job), document.baseURI).href)}">Copy opportunity link</button>${job.referral_url ? `<button class="text-button" data-copy="${e(job.referral_url)}">Copy direct referral link</button>` : ''}<div class="notice">Applications and payments are handled by ${e(p.name)}.</div></aside>`;
  } catch (error) {
    container.innerHTML =
      '<div class="empty"><h1>Could not load opportunity</h1><p>Please try again.</p><button id="retry-detail">Retry</button></div>';
    document.querySelector('#retry-detail').addEventListener('click', () => location.reload());
  }
});

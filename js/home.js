document.addEventListener('DOMContentLoaded', async () => {
  Site.header();
  const e = Site.esc;
  document.querySelector('#hero-search').addEventListener('submit', (event) => {
    event.preventDefault();
    location.href =
      'opportunities.html?search=' +
      encodeURIComponent(document.querySelector('#hero-query').value);
  });
  try {
    const response = await fetch('data/catalog.json?v=ff26de77b1ea');
    if (!response.ok) throw new Error('Directory unavailable');
    const data = await response.json(),
      platforms = [...data.platforms].sort((a, b) => a.name.localeCompare(b.name));
    document.querySelector('#home-platform-count').textContent = platforms.length;
    document.querySelector('#home-job-count').textContent =
      data.opportunities.length.toLocaleString();
    document.querySelector('#hero-platforms').innerHTML = platforms
      .map(
        (p) =>
          `<a href="${Site.platformGuide(p)}" target="_blank" rel="noopener sponsored">${Site.logo(p)}<span>${e(p.name)}</span></a>`,
      )
      .join('');
    function showPlatforms() {
      const query = document.querySelector('#platform-search').value.toLowerCase();
      const matches = platforms.filter((p) =>
        [p.name, p.description, ...p.professions].join(' ').toLowerCase().includes(query),
      );
      document.querySelector('#home-platforms').innerHTML = matches.length
        ? matches
            .map(
              (p) =>
                `<article class="platform-tile"><div class="tile-top"><a href="${Site.platformGuide(p)}" target="_blank" rel="noopener sponsored" aria-label="Open ${e(p.name)}">${Site.logo(p)}</a><span class="tile-count">${p.opportunity_count} opportunities</span></div><h3><a href="${Site.platformGuide(p)}" target="_blank" rel="noopener sponsored">${e(p.name)}</a></h3><p>${e(p.description)}</p><div class="tile-bottom"><a class="button primary" href="${Site.platformURL(p)}" target="_blank" rel="noopener sponsored">Explore platform</a><a href="platforms/${e(p.id)}.html">Platform guide</a>${Site.platformSharing(p)}</div></article>`,
            )
            .join('')
        : '<p class="notice">No matching platforms. Try another skill or name.</p>';
      document.querySelector('#platform-search-count').textContent = matches.length + ' platforms';
    }
    document.querySelector('#platform-search').addEventListener('input', showPlatforms);
    showPlatforms();
    const selected = (data.trending_ids || [])
      .map((id) => data.opportunities.find((j) => j.id === id))
      .filter(Boolean);
    const featuredFallback = selected.length === 0;
    if (featuredFallback) {
      for (const platform of platforms) {
        const job = data.opportunities.find(
          (j) => j.platform_id === platform.id && j.referral_url && j.trending_override !== false,
        );
        if (job) selected.push(job);
        if (selected.length === 4) break;
      }
      for (const job of data.opportunities) {
        if (selected.length === 4) break;
        if (job.referral_url && job.trending_override !== false && !selected.includes(job))
          selected.push(job);
      }
      document.querySelector('#preview-title').textContent = 'Featured opportunities';
      document.querySelector('.preview-heading .eyebrow').textContent = 'Explore these roles';
    }
    document.querySelector('#home-opportunities').innerHTML = selected.length
      ? selected
          .map((job) =>
            Site.jobCard(
              job,
              platforms.find((p) => p.id === job.platform_id),
              true,
            ),
          )
          .join('')
      : '<div class="notice"><h3>Discover what interests you</h3><p>Trending roles appear as visitors explore opportunities, or when our editor promotes a role.</p><a class="button primary" href="#browse-opportunities">Browse opportunities</a></div>';
    document.querySelector('#trending-note').textContent = featuredFallback
      ? 'A selection of available listings while trending activity builds.'
      : selected.some((j) => j.trending_override === true)
        ? 'Editor picks first, followed by activity from the last 7 days.'
        : 'Based on opportunity visits and Apply clicks in the last 7 days.';
    let shown = 9;
    const search = document.querySelector('#home-job-search'),
      profession = document.querySelector('#home-profession'),
      layout = document.querySelector('#home-layout');
    profession.innerHTML =
      '<option value="">All professions</option>' +
      data.professions.map((p) => `<option>${e(p)}</option>`).join('');
    Discovery.filters(data);
    function renderJobs() {
      Discovery.highlight();
      const query = search.value.trim().toLowerCase();
      const jobs = data.opportunities.filter(
        (j) =>
          (!profession.value || j.profession === profession.value) &&
          [j.title, j.location, j.profession, platforms.find((p) => p.id === j.platform_id).name]
            .join(' ')
            .toLowerCase()
            .includes(query),
      );
      const grid = document.querySelector('#home-job-grid');
      grid.dataset.columns = layout.value;
      grid.innerHTML =
        jobs
          .slice(0, shown)
          .map((j) =>
            Site.jobCard(
              j,
              platforms.find((p) => p.id === j.platform_id),
            ),
          )
          .join('') ||
        '<p class="notice">No matching opportunities. Try another search or profession.</p>';
      document.querySelector('#home-result-count').textContent =
        `Showing ${Math.min(shown, jobs.length)} of ${jobs.length} opportunities`;
      document.querySelector('#load-more-jobs').hidden = shown >= jobs.length;
    }
    search.addEventListener('input', () => {
      shown = 9;
      renderJobs();
    });
    profession.addEventListener('change', () => {
      shown = 9;
      renderJobs();
    });
    layout.addEventListener('change', renderJobs);
    document.querySelector('#load-more-jobs').addEventListener('click', () => {
      shown += 9;
      renderJobs();
    });
    renderJobs();
  } catch (error) {
    document.querySelector('#home-platforms').innerHTML =
      '<div class="notice error">The directory could not load. <button onclick="location.reload()">Retry</button></div>';
    document.querySelector('#home-opportunities').innerHTML =
      '<p class="notice">Opportunities are temporarily unavailable. <a href="opportunities.html">Try the directory</a>.</p>';
  }
});

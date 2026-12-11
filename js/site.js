window.Site = {
  esc(value) {
    return String(value ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  },
  logo(p) {
    if (p.id === 'begun') return '<span class="logo-fallback" aria-label="Begun">B</span>';
    return `<img class="platform-logo" src="${this.esc(p.logo_path || 'assets/mark.svg')}" alt="${this.esc(p.name)} logo" width="40" height="40" loading="lazy">`;
  },
  header() {
    document.querySelector('#site-header').innerHTML =
      `<div class="wrap nav"><a class="brand" href="index.html"><span class="mark">f.</span><span>Freelance<b>Hub</b></span></a><button class="mobile-toggle" aria-label="Toggle navigation" aria-expanded="false">Menu</button><nav class="navlinks" aria-label="Main navigation"><a href="index.html">Home</a><a href="index.html#directory">Platforms</a><a href="opportunities.html">Opportunities</a><a href="index.html#how-it-works">How it works</a><a href="index.html#faq">FAQ</a><a href="about.html">About</a><a href="contact.html">Contact</a></nav></div>`;
    document.querySelector('.mobile-toggle').addEventListener('click', (e) => {
      const open = e.currentTarget.getAttribute('aria-expanded') !== 'true';
      e.currentTarget.setAttribute('aria-expanded', String(open));
      document.querySelector('.navlinks').classList.toggle('open', open);
    });
    document.querySelectorAll('.navlinks a').forEach((a) =>
      a.addEventListener('click', () => {
        document.querySelector('.navlinks').classList.remove('open');
        document.querySelector('.mobile-toggle').setAttribute('aria-expanded', 'false');
      }),
    );
    document.querySelector('#site-footer').innerHTML =
      `<div class="wrap"><div class="footer-top"><div><a class="brand" href="index.html">Freelance<b>Hub</b></a><p>Good work has no single address.<br>Find the platform that fits your expertise.</p></div><div><h3>Explore</h3><a href="index.html#directory">All platforms</a><a href="opportunities.html">Opportunities</a><a href="guides.html">Application guides</a></div><div><h3>FreelanceHub</h3><a href="about.html">About us</a><a href="contact.html">Contact</a></div><div><h3>Transparency</h3><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a><a href="about.html#referrals">Referral disclosure</a></div></div><section class="footer-social" aria-labelledby="footer-social-heading"><div><h3 id="footer-social-heading">Follow FreelanceHub</h3><p>Get new part-time, freelance and remote opportunities.</p></div><nav class="social-links" aria-label="FreelanceHub social channels"><a href="https://www.linkedin.com/company/freelancehub-co-in/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)">LinkedIn</a><a href="https://whatsapp.com/channel/0029VbEBjM9Eawdqo1KO6P32" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp channel (opens in a new tab)">WhatsApp channel</a><a href="https://t.me/+awTEVBIUUt44M2E1" target="_blank" rel="noopener noreferrer" aria-label="Telegram channel (opens in a new tab)">Telegram channel</a><a href="https://www.instagram.com/freelancehub7/" target="_blank" rel="noopener noreferrer" aria-label="Instagram (opens in a new tab)">Instagram</a><a href="https://x.com/FreelanceHub7" target="_blank" rel="noopener noreferrer" aria-label="X (opens in a new tab)">X</a></nav></section><div class="footer-bottom"><span>© ${new Date().getFullYear()} FreelanceHub</span><span>Independent directory. Platform trademarks belong to their owners.</span></div><p class="disclosure">We may earn a commission when you register or qualify through a referral link. Rates, eligibility and project availability are determined by each platform. A referral is not a guarantee of selection or earnings.</p></div>`;
    if (!document.querySelector('#site-toast')) {
      const t = document.createElement('div');
      t.id = 'site-toast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      document.body.append(t);
    }
    document.addEventListener(
      'error',
      (event) => {
        if (event.target.matches?.('.platform-logo')) {
          event.target.replaceWith(
            Object.assign(document.createElement('span'), {
              className: 'logo-fallback',
              textContent: event.target.alt.replace(' logo', '').slice(0, 2),
            }),
          );
        }
      },
      true,
    );
    document.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-copy],[data-share]');
      if (!button) return;
      const value = button.dataset.copy || button.dataset.share;
      if (button.dataset.share && navigator.share) {
        try {
          await navigator.share({
            title: button.dataset.title || 'FreelanceHub opportunity',
            url: new URL(value, document.baseURI).href,
          });
          return;
        } catch (e) {
          if (e.name === 'AbortError') return;
        }
      }
      await this.copy(
        button.dataset.copy !== undefined ? value : new URL(value, document.baseURI).href,
      );
    });
  },
  async copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      this.toast('Copied to clipboard');
    } catch {
      const input = document.createElement('textarea');
      input.value = value;
      input.style.position = 'fixed';
      input.style.top = '-1000px';
      document.body.append(input);
      input.select();
      const ok = document.execCommand('copy');
      input.remove();
      if (ok) this.toast('Copied to clipboard');
      else this.toast('Copy unavailable. Select and copy the displayed link.');
    }
  },
  toast(message) {
    const t = document.querySelector('#site-toast');
    t.textContent = message;
    t.classList.add('visible');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => t.classList.remove('visible'), 3500);
  },
  path(job) {
    return job.seo_path || 'opportunity.html?id=' + encodeURIComponent(job.id);
  },
  sharing(job) {
    const path = this.path(job),
      full = new URL(path, document.baseURI).href;
    return `<div class="share-actions"><button class="text-button icon-button" aria-label="Share opportunity" title="Share opportunity" data-share="${this.esc(path)}" data-title="${this.esc(job.title)}">${this.icon('share')}</button><button class="text-button icon-button" aria-label="Copy link" title="Copy link" data-copy="${this.esc(full)}">${this.icon('copy')}</button></div>`;
  },
  icon(name) {
    const shape = name === 'share'
      ? '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>'
      : '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>';
    return `<svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg>`;
  },
  known(value) {
    return (
      value !== null &&
      value !== undefined &&
      String(value).trim() !== '' &&
      !['not specified', 'unknown', 'n/a'].includes(String(value).trim().toLowerCase())
    );
  },
  platformGuide(p) {
    return this.esc('platforms/' + encodeURIComponent(p.id) + '.html');
  },
  platformURL(p) {
    return this.esc(p.outbound_url || 'platforms/' + encodeURIComponent(p.id) + '.html#directory');
  },
  outbound(job) {
    return this.esc(job.referral_url || this.path(job));
  },
  platformSharing(p) {
    return `<button class="text-button" data-share="platforms/${this.esc(p.id)}.html" data-title="${this.esc(p.name)}">Share platform</button>`;
  },
  jobCard(job, p, compact = false) {
    const e = this.esc,
      apply = this.outbound(job),
      brand = document.querySelector('#home-platforms')
        ? this.platformGuide(p)
        : this.platformURL(p);
    return `<article class="card opportunity-card ${compact ? 'trending-card' : ''}"><div class="card-head"><a href="${brand}" target="_blank" rel="noopener sponsored" aria-label="Open ${e(p.name)}">${this.logo(p)}</a><div><a class="muted" href="${brand}" target="_blank" rel="noopener sponsored">${e(p.name)}</a><h3><a href="${apply}" target="_blank" rel="noopener sponsored">${e(job.title)}</a></h3></div></div><div class="tags">${[
      job.profession,
      job.work_type,
      job.location,
    ]
      .filter((v) => this.known(v))
      .map((v) => `<span>${e(v)}</span>`)
      .join(
        '',
      )}</div>${this.known(job.compensation) ? `<strong class="job-pay">${e(job.compensation)}</strong>` : ''}<div class="job-actions"><a class="button primary" href="${apply}" target="_blank" rel="noopener sponsored">Apply</a><a class="text-button" href="${this.path(job)}">Details</a><button class="text-button" data-share="${this.path(job)}" data-title="${e(job.title)}" aria-label="Share opportunity" title="Share opportunity">${this.icon("share")}</button>${compact ? '' : `<button class="text-button" data-copy="${e(new URL(this.path(job), document.baseURI).href)}" aria-label="Copy link" title="Copy link">${this.icon("copy")}</button>`}</div></article>`;
  },
  code(code) {
    return code
      ? `<div class="referral-code"><span>Referral code <strong>${this.esc(code)}</strong></span><button class="text-button" data-copy="${this.esc(code)}">Copy code</button></div>`
      : '';
  },
};

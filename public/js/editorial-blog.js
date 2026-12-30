/* ONBOARDS Parent Guides & Kids Activity Blog — Interactive Editorial Engine */
(function () {
  const TOPICS = [
    {
      key: 'playzones',
      label: 'Playzones & Safety',
      img: '/assets/images/illus-playzones.webp',
      match: /playzone|soft-play|hygiene|safety|trampoline|toddler/i
    },
    {
      key: 'stem',
      label: 'STEM & Robotics',
      img: '/assets/images/illus-maker-labs.webp',
      match: /stem|robotics|maker|rover|coding|science|sensor/i
    },
    {
      key: 'weekend',
      label: 'Weekend Activities',
      img: '/assets/images/adv-kids-world.webp',
      match: /weekend|sunday|story|puppet|pottery|clay|workshop/i
    },
    {
      key: 'birthday',
      label: 'Birthday Planning',
      img: '/assets/images/adv-birthday-studio.webp',
      match: /birthday|party|venue|guest|decor|celebration/i
    },
    {
      key: 'camps',
      label: 'Camps & Holidays',
      img: '/assets/images/adv-camps-world.webp',
      match: /camp|winter|summer|holiday|vacation|festive/i
    },
    {
      key: 'education',
      label: 'Education & Parenting',
      img: '/assets/images/illus-tuitions.webp',
      match: /education|parent|learning|school|screen|guide|checklist/i
    }
  ];

  const LOCALITIES = [
    'Bopal', 'Satellite', 'Vastrapur', 'Navrangpura', 'Prahladnagar', 'Thaltej',
    'Bodakdev', 'Chandkheda', 'Gota', 'Maninagar', 'Paldi', 'SG Highway'
  ];

  const AGE_FILTERS = [
    { value: '', label: 'All Ages' },
    { value: '12m-3y', label: '12m–3y (Toddler)', match: /toddler|12m|1 to 9|1–9|age 1|ages 1/i },
    { value: '3-5y', label: '3–5y (Play & Learn)', match: /3y|4y|5y|1 to 9|playzone|story|clay/i },
    { value: '5-8y', label: '5–8y (Curious Minds)', match: /5y|6y|7y|8y|pottery|playzone|birthday/i },
    { value: '8-12y', label: '8–12y (Skill Builder)', match: /8–14|8-14|robotics|stem|sensor|rover|9/i },
    { value: '12-16y', label: '12–16y (Teens)', match: /8–14|8-14|12|14|robotics|stem|camp/i }
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(raw) {
    if (!raw) return 'Published';
    const iso = String(raw).replace(' ', 'T');
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function safeCover(img) {
    const clean = String(img || 'assets/images/forest-events-workshop.webp').replace(/^\/+/, '');
    if (/^https?:\/\//i.test(clean)) return clean;
    return '/' + clean;
  }

  function showToast(msg) {
    let el = document.getElementById('ed-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ed-toast';
      el.className = 'ed-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('is-show'), 2400);
  }

  function initBookTilt() {
    const card = document.getElementById('ed-book-card');
    if (!card || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = null;
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = null;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `rotateY(${(px * 8).toFixed(2)}deg) rotateX(${(-py * 7).toFixed(2)}deg) translateY(-3px)`;
      });
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = 'rotateY(0deg) rotateX(0deg) translateY(0)';
    });
  }

  function animateCards() {
    if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);
    window.gsap.fromTo(
      '.ed-story-card',
      { y: 18, opacity: 0.01 },
      { y: 0, opacity: 1, duration: 0.48, stagger: 0.07, ease: 'power2.out', clearProps: 'transform' }
    );
  }

  function matchesTopic(post, topicKey) {
    if (!topicKey) return true;
    const t = TOPICS.find((x) => x.key === topicKey);
    if (!t) return true;
    const hay = `${post.title || ''} ${post.category || ''} ${post.excerpt || ''}`;
    return t.match.test(hay);
  }

  /* ---------------- Safe Markdown Renderer + TOC ---------------- */
  function renderInlineMd(text) {
    let html = esc(text);
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    return html;
  }

  function renderMarkdown(md) {
    const lines = String(md || '').split(/\r?\n/);
    const toc = [];
    const out = [];
    let inList = false;
    let para = [];

    function flushPara() {
      if (para.length) {
        out.push(`<p>${renderInlineMd(para.join(' '))}</p>`);
        para = [];
      }
    }
    function flushList() {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
    }

    lines.forEach((raw) => {
      const line = raw.trim();
      if (!line) {
        flushPara();
        flushList();
        return;
      }
      if (line.startsWith('## ') || line.startsWith('### ')) {
        flushPara();
        flushList();
        const isSub = line.startsWith('### ');
        const title = line.replace(/^#{2,3}\s+/, '').trim();
        const id = 'sec-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + toc.length;
        toc.push({ id, title, sub: isSub });
        out.push(isSub ? `<h3 id="${esc(id)}">${renderInlineMd(title)}</h3>` : `<h2 id="${esc(id)}">${renderInlineMd(title)}</h2>`);
        return;
      }
      if (line.startsWith('- ') || line.startsWith('* ')) {
        flushPara();
        if (!inList) {
          out.push('<ul>');
          inList = true;
        }
        out.push(`<li>${renderInlineMd(line.slice(2).trim())}</li>`);
        return;
      }
      flushList();
      para.push(line);
    });

    flushPara();
    flushList();
    return { html: out.join('\n'), toc };
  }

  /* ---------------- /blog Listing Platform ---------------- */
  async function initBlogIndex() {
    const root = document.getElementById('ed-blog-app');
    if (!root) return;

    initBookTilt();

    const state = {
      allPosts: [],
      topic: '',
      tab: 'all', // all | guide | blog
      search: '',
      age: '',
      locality: ''
    };

    const grid = document.getElementById('ed-bento-grid');
    const topicShelf = document.getElementById('ed-topic-shelf');
    const heroSearch = document.getElementById('ed-hero-search-input');
    const heroSearchForm = document.getElementById('ed-hero-search-form');
    const ageSel = document.getElementById('ed-age-select');
    const locSel = document.getElementById('ed-locality-select');
    const clearBtn = document.getElementById('ed-clear-filters');
    const countEl = document.getElementById('ed-results-count');
    const statGuides = document.getElementById('ed-stat-guides');

    if (ageSel) {
      ageSel.innerHTML = AGE_FILTERS.map((a) => `<option value="${esc(a.value)}">${esc(a.label)}</option>`).join('');
    }
    if (locSel) {
      locSel.innerHTML = `<option value="">All 66 Localities</option>` +
        LOCALITIES.map((l) => `<option value="${esc(l.toLowerCase())}">${esc(l)}</option>`).join('');
    }

    function renderTopics() {
      if (!topicShelf) return;
      topicShelf.innerHTML = TOPICS.map((t) => {
        const cnt = state.allPosts.filter((p) => matchesTopic(p, t.key)).length;
        const active = state.topic === t.key ? ' is-active' : '';
        return `
          <button type="button" class="ed-topic-card${active}" data-topic="${esc(t.key)}" aria-pressed="${state.topic === t.key ? 'true' : 'false'}">
            <div class="ed-topic-thumb"><img src="${esc(t.img)}" alt="${esc(t.label)}" loading="lazy"></div>
            <span class="ed-topic-title">${esc(t.label)}</span>
            <span class="ed-topic-count">${cnt} ${cnt === 1 ? 'article' : 'articles'}</span>
          </button>`;
      }).join('');

      topicShelf.querySelectorAll('.ed-topic-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.getAttribute('data-topic');
          state.topic = state.topic === k ? '' : k;
          renderTopics();
          renderGrid();
          document.getElementById('ed-library')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
    }

    function getFiltered() {
      const q = state.search.trim().toLowerCase();
      const ageObj = AGE_FILTERS.find((a) => a.value === state.age);
      return state.allPosts.filter((p) => {
        if (state.tab !== 'all' && p.article_type !== state.tab) return false;
        if (!matchesTopic(p, state.topic)) return false;
        const hay = `${p.title || ''} ${p.category || ''} ${p.excerpt || ''}`.toLowerCase();
        if (q && !hay.includes(q)) return false;
        if (state.locality && !hay.includes(state.locality)) return false;
        if (ageObj && ageObj.match && !ageObj.match.test(hay)) return false;
        return true;
      });
    }

    function renderLoading() {
      if (!grid) return;
      grid.innerHTML = [1, 2, 3].map((i) => `<div class="ed-skeleton" style="grid-column:span ${i === 1 ? 12 : 6};height:${i === 1 ? 300 : 260}px;"></div>`).join('');
    }

    function renderError(errMsg) {
      if (!grid) return;
      grid.innerHTML = `
        <div class="ed-state-box">
          <h3>Could not load editorial guides right now</h3>
          <p>${esc(errMsg || 'Please check your connection and try again.')}</p>
          <div class="ed-state-links">
            <button type="button" class="ed-btn-primary" id="ed-retry-btn">Retry Loading</button>
            <a class="ed-btn-ghost" href="/kids">Browse Kids Hub →</a>
          </div>
        </div>`;
      document.getElementById('ed-retry-btn')?.addEventListener('click', loadPosts);
    }

    function renderGrid() {
      if (!grid) return;
      const items = getFiltered();
      const hasFilters = Boolean(state.topic || state.tab !== 'all' || state.search.trim() || state.age || state.locality);
      if (countEl) countEl.textContent = `${items.length} ${items.length === 1 ? 'Story' : 'Stories'}`;
      if (clearBtn) clearBtn.style.display = hasFilters ? 'inline-flex' : 'none';

      if (!items.length) {
        const msg = state.allPosts.length === 0
          ? 'No guides are published yet. In the meantime, explore verified Ahmedabad playzones, STEM workshops, birthday venues, and camps directly.'
          : 'No published guides match your current filters. Try clearing one filter or browse all Ahmedabad family topics.';
        grid.innerHTML = `
          <div class="ed-state-box">
            <h3>${state.allPosts.length === 0 ? 'Editorial library is being updated' : 'No matching stories found'}</h3>
            <p>${esc(msg)}</p>
            <div class="ed-state-links">
              ${hasFilters ? '<button type="button" class="ed-btn-primary" id="ed-empty-reset">Clear Filters</button>' : ''}
              <a class="ed-btn-ghost" href="/kids">Kids Hub</a>
              <a class="ed-btn-ghost" href="/playzone">Playzones</a>
              <a class="ed-btn-ghost" href="/camps">Seasonal Camps</a>
              <a class="ed-btn-ghost" href="/birthday-party">Birthday Studio</a>
            </div>
          </div>`;
        document.getElementById('ed-empty-reset')?.addEventListener('click', resetFilters);
        return;
      }

      grid.classList.toggle('ed-bento--balanced', items.length === 3 && !hasFilters);
      grid.innerHTML = items.map((p, idx) => {
        const featured = idx === 0 && !hasFilters ? ' ed-story-card--featured' : '';
        const typeLabel = p.article_type_label || (p.article_type === 'blog' ? 'Activity Blog' : 'Parent Guide');
        const readMins = p.reading_time_min || 2;
        const url = `/blog/${encodeURIComponent(p.slug)}`;
        return `
          <article class="ed-story-card${featured}">
            <a class="ed-story-media" href="${url}" aria-label="${esc(p.title)}">
              <img src="${esc(safeCover(p.cover_image))}" alt="${esc(p.title)}" loading="${idx === 0 ? 'eager' : 'lazy'}">
              <span class="ed-type-badge">${esc(typeLabel)}</span>
            </a>
            <div class="ed-story-body">
              <div class="ed-story-meta">
                <span class="ed-cat-pill">${esc(p.category || 'Ahmedabad')}</span>
                <span>${esc(formatDate(p.published_at))}</span>
                <span>· ${readMins} min read</span>
              </div>
              <h3 class="ed-story-title"><a href="${url}">${esc(p.title)}</a></h3>
              <p class="ed-story-excerpt">${esc(p.excerpt || '')}</p>
              <div class="ed-story-foot">
                <span>Ahmedabad Editorial</span>
                <a class="ed-btn-primary" style="padding:9px 16px;font-size:0.84rem;" href="${url}">Read Story →</a>
              </div>
            </div>
          </article>`;
      }).join('');

      animateCards();
    }

    function resetFilters() {
      state.topic = '';
      state.tab = 'all';
      state.search = '';
      state.age = '';
      state.locality = '';
      if (heroSearch) heroSearch.value = '';
      if (ageSel) ageSel.value = '';
      if (locSel) locSel.value = '';
      document.querySelectorAll('.ed-tab').forEach((t) => t.classList.toggle('is-active', t.getAttribute('data-tab') === 'all'));
      renderTopics();
      renderGrid();
    }

    document.querySelectorAll('.ed-tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        state.tab = tabBtn.getAttribute('data-tab') || 'all';
        document.querySelectorAll('.ed-tab').forEach((b) => {
          const active = b === tabBtn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        renderGrid();
      });
    });

    if (heroSearch) {
      heroSearch.addEventListener('input', () => {
        state.search = heroSearch.value;
        renderGrid();
      });
    }
    if (heroSearchForm) {
      heroSearchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        state.search = heroSearch ? heroSearch.value : '';
        renderGrid();
        document.getElementById('ed-library')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
    ageSel?.addEventListener('change', () => { state.age = ageSel.value; renderGrid(); });
    locSel?.addEventListener('change', () => { state.locality = locSel.value; renderGrid(); });
    clearBtn?.addEventListener('click', resetFilters);

    async function loadPosts() {
      renderLoading();
      try {
        const res = await fetch('/api/blog', { headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const rows = Array.isArray(data.items) ? data.items : (Array.isArray(data.posts) ? data.posts : []);
        state.allPosts = rows;
        if (statGuides) statGuides.textContent = String(rows.length);
        renderTopics();
        renderGrid();
      } catch (err) {
        renderError('Could not reach the ONBOARDS editorial service. Please try again.');
      }
    }

    loadPosts();
  }

  /* ---------------- /blog/:slug Article Detail View ---------------- */
  async function initArticlePage() {
    const root = document.getElementById('ed-article-app');
    if (!root) return;

    const progress = document.getElementById('ed-progress-bar');
    if (progress) {
      window.addEventListener('scroll', () => {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
        progress.style.width = pct.toFixed(1) + '%';
      }, { passive: true });
    }

    const parts = window.location.pathname.split('/').filter(Boolean);
    const slug = parts[1] || new URLSearchParams(window.location.search).get('slug') || '';

    try {
      const res = await fetch('/api/blog/' + encodeURIComponent(slug), { headers: { Accept: 'application/json' } });
      if (res.status === 404) {
        root.innerHTML = `<div class="ed-wrap" style="padding:56px 0;"><div class="ed-state-box"><h3>Article not found</h3><p>This guide may have been moved or is awaiting publication review.</p><div class="ed-state-links"><a class="ed-btn-primary" href="/blog">Back to All Guides →</a><a class="ed-btn-ghost" href="/kids">Explore Kids Hub</a></div></div></div>`;
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const post = data.post;
      const related = Array.isArray(data.related) ? data.related : [];
      const { html, toc } = renderMarkdown(post.body_md || '');

      // Dynamic SEO metadata
      document.title = `${post.title} | ONBOARDS Ahmedabad`;
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc && post.excerpt) metaDesc.setAttribute('content', post.excerpt);

      const ldScript = document.createElement('script');
      ldScript.type = 'application/ld+json';
      ldScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: post.title,
        description: post.excerpt || '',
        datePublished: post.published_at || '',
        author: { '@type': 'Organization', name: 'ONBOARDS Ahmedabad' },
        publisher: { '@type': 'Organization', name: 'ONBOARDS' }
      });
      document.head.appendChild(ldScript);

      const tocHtml = toc.length
        ? toc.map((t) => `<a href="#${esc(t.id)}" class="${t.sub ? 'is-sub' : ''}">${esc(t.title)}</a>`).join('')
        : '<span style="color:var(--ed-muted);font-size:0.84rem;">Quick overview article</span>';

      root.innerHTML = `
        <section class="aw-hero">
          <div class="ed-wrap">
            <nav class="ed-crumbs" aria-label="Breadcrumb">
              <a href="/blog">Parent Guides</a>
              <span>/</span>
              <span>${esc(post.category || 'Guide')}</span>
            </nav>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <span class="ed-cat-pill">${esc(post.category || 'Ahmedabad')}</span>
              <span class="ed-kicker" style="padding:4px 10px;font-size:0.68rem;">${esc(post.article_type_label || 'Parent Guide')}</span>
            </div>
            <h1 class="ed-article-title">${esc(post.title)}</h1>
            <p class="ed-lead" style="margin-bottom:0;">${esc(post.excerpt || '')}</p>
            <div class="ed-article-meta-bar">
              <span>Published ${esc(formatDate(post.published_at))} · ${post.reading_time_min || 2} min read · ONBOARDS Ahmedabad</span>
              <button type="button" class="ed-btn-ghost" id="ed-share-btn" style="padding:8px 14px;font-size:0.82rem;">Share Link</button>
            </div>
            <div class="ed-cover-frame">
              <img src="${esc(safeCover(post.cover_image))}" alt="${esc(post.title)}">
            </div>
          </div>
        </section>

        <div class="aw-wrap ed-reading-grid">
          <aside class="ed-toc" aria-label="Table of contents">
            <p class="ed-toc-title">In This Guide</p>
            ${tocHtml}
            <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--ed-mint-line);">
              <a href="/kids" class="ed-btn-primary" style="width:100%;font-size:0.82rem;padding:10px 14px;">Explore Kids Hub →</a>
            </div>
          </aside>
          <article class="ed-prose">${html}</article>
        </div>

        <section class="ed-related-band">
          <div class="ed-wrap">
            <div class="ed-section-head">
              <div>
                <span class="ed-eyebrow">Keep Exploring</span>
                <h2 class="ed-h2">Related Ahmedabad Guides</h2>
              </div>
              <a class="ed-btn-ghost" href="/blog">View All Guides →</a>
            </div>
            <div class="ed-bento" id="ed-related-grid">
              ${related.length
                ? related.map((r) => `
                  <article class="ed-story-card" style="grid-column:span 6;">
                    <a class="ed-story-media" href="/blog/${encodeURIComponent(r.slug)}">
                      <img src="${esc(safeCover(r.cover_image))}" alt="${esc(r.title)}" loading="lazy">
                      <span class="ed-type-badge">${esc(r.article_type_label || 'Parent Guide')}</span>
                    </a>
                    <div class="ed-story-body">
                      <div class="ed-story-meta">
                        <span class="ed-cat-pill">${esc(r.category || 'Ahmedabad')}</span>
                        <span>${esc(formatDate(r.published_at))}</span>
                        <span>· ${r.reading_time_min || 2} min read</span>
                      </div>
                      <h3 class="ed-story-title"><a href="/blog/${encodeURIComponent(r.slug)}">${esc(r.title)}</a></h3>
                      <p class="ed-story-excerpt">${esc(r.excerpt || '')}</p>
                    </div>
                  </article>`).join('')
                : `<div class="ed-state-box"><h3>Explore live activities next</h3><div class="ed-state-links"><a class="ed-btn-ghost" href="/kids">Kids Hub</a><a class="ed-btn-ghost" href="/playzone">Playzones</a><a class="ed-btn-ghost" href="/birthday-party">Birthday Studio</a></div></div>`}
            </div>
          </div>
        </section>
      `;

      document.getElementById('ed-share-btn')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          showToast('Guide link copied to clipboard');
        } catch {
          showToast('Copy URL from your browser address bar');
        }
      });
    } catch {
      root.innerHTML = `<div class="ed-wrap" style="padding:56px 0;"><div class="ed-state-box"><h3>Unable to load this guide</h3><p>Please check your connection and reload the page.</p><div class="ed-state-links"><button type="button" class="ed-btn-primary" onclick="location.reload()">Retry</button><a class="ed-btn-ghost" href="/blog">Back to Guides</a></div></div></div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initBlogIndex();
    initArticlePage();
  });
})();

/* ==========================================================================
   SHINOBI APPS — Scalable Product Catalog Registry
   To launch a new product on the studio homepage, add an entry to
   window.SHINOBI_CATALOG below. Filtering, card layout, badges, and reactive
   hover effects bind automatically.
   ========================================================================== */

(function () {
  'use strict';

  const ICONS = {
    gridsift: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2.5"></rect>
      <line x1="3" y1="9.5" x2="21" y2="9.5"></line>
      <line x1="9.5" y1="9.5" x2="9.5" y2="20"></line>
      <line x1="15.5" y1="9.5" x2="15.5" y2="20"></line>
      <line x1="3" y1="14.75" x2="21" y2="14.75"></line>
    </svg>`,
    pipeline: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
      <polyline points="2 17 12 22 22 17"></polyline>
      <polyline points="2 12 12 17 22 12"></polyline>
    </svg>`
  };

  window.SHINOBI_CATALOG = [
    {
      id: 'gridsift',
      code: 'SYS-01',
      name: 'GridSift',
      tagline: 'Extract web tables, directories & paginated lists into styled Excel (.xlsx), CSV, or clipboard.',
      description:
        'A precision Chrome extension engineered for analysts, researchers, and operators. Detect repeating structures on any webpage, capture multi-page lists automatically, and export formatted Excel workbooks locally — zero cloud uploads.',
      category: 'extensions',
      categoryLabel: 'Chrome Extension',
      status: 'live',
      statusLabel: 'Live Release',
      featured: true,
      icon: ICONS.gridsift,
      specs: [
        'Styled .xlsx Export',
        'CSV & Clipboard',
        'Paginated Lists & Directories',
        '100% Local Processing'
      ],
      pricingSummary: [
        { label: 'Free', value: 'Up to 50 rows' },
        { label: 'Pro Monthly', value: '€9 / month' },
        { label: 'Pro Lifetime', value: '€49 one-time' }
      ],
      primaryCta: { label: 'Explore GridSift', href: 'gridsift/index.html' },
      secondaryLinks: [
        { label: 'Privacy Policy', href: 'gridsift/privacy.html' },
        { label: 'Pricing & Plans', href: 'gridsift/index.html#pricing' }
      ]
    },
    {
      id: 'rnd-pipeline',
      code: 'SYS-02 // LABS',
      name: 'Next Shinobi Utilities',
      tagline: 'Privacy-first browser workflows & local developer utilities currently in R&D.',
      description:
        'Shinobi Apps is built as a multi-product studio. Every future release follows the same architecture: local-first execution, transparent one-time or cancel-anytime pricing, and zero invasive tracking.',
      category: 'rnd',
      categoryLabel: 'Studio R&D Pipeline',
      status: 'rnd',
      statusLabel: 'In Development',
      featured: false,
      icon: ICONS.pipeline,
      specs: [
        'Local-First Architecture',
        'Zero Telemetry',
        'Browser & Web Tools'
      ],
      pricingSummary: [
        { label: 'Access', value: 'Announced upon release' },
        { label: 'Suggestions', value: 'shinobi2600@gmail.com' }
      ],
      primaryCta: { label: 'Suggest a Tool', href: 'mailto:shinobi2600@gmail.com?subject=Shinobi%20Apps%20Tool%20Idea' },
      secondaryLinks: []
    }
  ];

  function renderProductCard(item) {
    const badgeClass = item.status === 'live' ? 'badge-live' : 'badge-rnd';
    const dotClass = item.status === 'live' ? '' : 'amber';
    const featuredClass = item.featured ? 'featured' : '';

    const specsHtml = item.specs
      .map((spec) => `<span class="spec-tag">${spec}</span>`)
      .join('');

    const pricingHtml = item.pricingSummary
      .map((p) => `<span>${p.label}: <strong>${p.value}</strong></span>`)
      .join('');

    const secondaryHtml = item.secondaryLinks
      .map((link) => `<a href="${link.href}">${link.label}</a>`)
      .join('');

    return `
      <article class="reactive-card product-card ${featuredClass}" data-tilt data-category="${item.category}">
        <div class="product-card-top">
          <div style="display:flex; align-items:center; gap:1rem;">
            <div class="product-icon">${item.icon}</div>
            <div>
              <div class="mono" style="font-size:0.72rem; color:var(--cyan); letter-spacing:0.1em; margin-bottom:2px;">${item.code} · ${item.categoryLabel}</div>
              <h3 class="product-title">${item.name}</h3>
            </div>
          </div>
          <span class="badge ${badgeClass}"><span class="status-dot ${dotClass}"></span>${item.statusLabel}</span>
        </div>

        <p class="product-tagline">${item.tagline}</p>
        <p style="margin-bottom:0; font-size:0.94rem;">${item.description}</p>

        <div class="product-specs">${specsHtml}</div>

        <div class="product-pricing-strip">${pricingHtml}</div>

        <div class="product-footer">
          <a class="btn ${item.status === 'live' ? 'btn-primary' : 'btn-secondary'}" href="${item.primaryCta.href}">
            ${item.primaryCta.label}
            <span aria-hidden="true">→</span>
          </a>
          ${secondaryHtml ? `<div class="product-links-inline">${secondaryHtml}</div>` : ''}
        </div>
      </article>
    `;
  }

  function initCatalog() {
    const grid = document.getElementById('catalog-grid');
    const countEl = document.getElementById('catalog-count');
    const pills = Array.from(document.querySelectorAll('.filter-pill'));
    if (!grid) return;

    function render(filter) {
      const items =
        filter === 'all'
          ? window.SHINOBI_CATALOG
          : window.SHINOBI_CATALOG.filter((item) => item.category === filter);

      grid.innerHTML = items.map(renderProductCard).join('');

      if (countEl) {
        const total = window.SHINOBI_CATALOG.length;
        const shown = items.length;
        countEl.textContent = `SHOWING ${String(shown).padStart(2, '0')} / ${String(total).padStart(2, '0')} MODULES`;
      }

      if (window.ShinobiUI && window.ShinobiUI.bindReactiveCards) {
        window.ShinobiUI.bindReactiveCards(grid);
      }
    }

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        pills.forEach((p) => {
          p.classList.remove('active');
          p.setAttribute('aria-pressed', 'false');
        });
        pill.classList.add('active');
        pill.setAttribute('aria-pressed', 'true');
        render(pill.dataset.filter || 'all');
      });
    });

    render('all');
  }

  document.addEventListener('DOMContentLoaded', initCatalog);
})();

/* ==========================================================================
   SHINOBI APPS — Reactive Sci-Fi Engine
   - Interactive constellation / node-link canvas reacting to pointer & scroll
   - Spotlight & subtle 3D tilt tracking on glass cards
   - Scroll progress rail & IntersectionObserver reveal choreography
   - Cyber-decode micro-interaction on HUD labels
   - Clipboard copy helper & mobile nav controller
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Toast Feedback Helper (exposed globally for catalog/demo scripts)
     ------------------------------------------------------------------------ */
  let toastEl = null;
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2600);
  }

  window.ShinobiUI = { showToast };

  /* ------------------------------------------------------------------------
     2. Interactive Constellation Field Canvas
     ------------------------------------------------------------------------ */
  function initCanvasField() {
    const canvas = document.getElementById('sci-fi-canvas');
    if (!canvas || prefersReducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let nodes = [];
    const pointer = { x: -9999, y: -9999, active: false };
    let scrollY = window.scrollY || 0;
    let rafId = null;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.max(28, Math.min(68, Math.floor((width * height) / 24000)));
      nodes = Array.from({ length: targetCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.32,
        vy: (Math.random() - 0.5) * 0.32,
        r: Math.random() * 1.6 + 0.9,
        hue: Math.random() > 0.3 ? 'cyan' : 'violet',
        phase: Math.random() * Math.PI * 2
      }));
    }

    function onPointerMove(e) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      updateTelemetry(e.clientX, e.clientY);
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    function updateTelemetry(x, y) {
      const coordEl = document.getElementById('hud-coords');
      if (coordEl) {
        const px = String(Math.round(x)).padStart(4, '0');
        const py = String(Math.round(y)).padStart(4, '0');
        coordEl.textContent = `X:${px} Y:${py}`;
      }
    }

    function render(time) {
      ctx.clearRect(0, 0, width, height);

      const scrollOffset = (scrollY * 0.08) % height;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < -20) n.x = width + 20;
        if (n.x > width + 20) n.x = -20;
        if (n.y < -20) n.y = height + 20;
        if (n.y > height + 20) n.y = -20;

        // Visual y with subtle scroll parallax
        let vy = (n.y - scrollOffset) % height;
        if (vy < 0) vy += height;

        // Gentle pointer attraction/repulsion envelope
        if (pointer.active) {
          const dx = pointer.x - n.x;
          const dy = pointer.y - vy;
          const dist = Math.hypot(dx, dy);
          if (dist > 18 && dist < 175) {
            const pull = (1 - dist / 175) * 0.015;
            n.x += dx * pull;
            n.y += dy * pull;
          }
        }

        // Draw connections to nearby nodes
        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          let my = (m.y - scrollOffset) % height;
          if (my < 0) my += height;

          const dx = n.x - m.x;
          const dy = vy - my;
          const dist = Math.hypot(dx, dy);

          if (dist < 138) {
            const alpha = (1 - dist / 138) * 0.16;
            ctx.strokeStyle = n.hue === 'cyan'
              ? `rgba(34, 211, 238, ${alpha.toFixed(3)})`
              : `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(n.x, vy);
            ctx.lineTo(m.x, my);
            ctx.stroke();
          }
        }

        // Connect to cursor with luminous tether
        if (pointer.active) {
          const pdx = n.x - pointer.x;
          const pdy = vy - pointer.y;
          const pdist = Math.hypot(pdx, pdy);
          if (pdist < 165) {
            const alpha = (1 - pdist / 165) * 0.35;
            ctx.strokeStyle = `rgba(103, 232, 249, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(n.x, vy);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }

        const pulse = 0.55 + 0.45 * Math.sin(time * 0.0018 + n.phase);
        ctx.fillStyle = n.hue === 'cyan'
          ? `rgba(103, 232, 249, ${(0.35 + pulse * 0.45).toFixed(3)})`
          : `rgba(165, 180, 252, ${(0.3 + pulse * 0.4).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, vy, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', () => { scrollY = window.scrollY || 0; }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!rafId) {
        rafId = requestAnimationFrame(render);
      }
    });

    rafId = requestAnimationFrame(render);
  }

  /* ------------------------------------------------------------------------
     3. Spotlight & Gentle Tilt Tracking for .reactive-card Elements
     ------------------------------------------------------------------------ */
  function bindReactiveCards(root) {
    const cards = (root || document).querySelectorAll('.reactive-card');
    cards.forEach((card) => {
      if (card.dataset.reactiveBound === '1') return;
      card.dataset.reactiveBound = '1';

      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);

        if (!prefersReducedMotion && card.hasAttribute('data-tilt')) {
          const rx = ((y / rect.height) - 0.5) * -5;
          const ry = ((x / rect.width) - 0.5) * 5;
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
        }
      });

      card.addEventListener('pointerleave', () => {
        if (card.hasAttribute('data-tilt')) {
          card.style.transform = '';
        }
      });
    });
  }

  window.ShinobiUI.bindReactiveCards = bindReactiveCards;

  /* ------------------------------------------------------------------------
     4. Scroll Progress Rail, Header State & Sticky TOC Highlighting
     ------------------------------------------------------------------------ */
  function initScrollTelemetry() {
    const bar = document.querySelector('.scroll-progress');
    const header = document.querySelector('.site-header');

    function onScroll() {
      const top = window.scrollY || document.documentElement.scrollTop;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar && max > 0) {
        const pct = Math.min(100, Math.max(0, (top / max) * 100));
        bar.style.width = `${pct.toFixed(2)}%`;
      }
      if (header) {
        header.classList.toggle('scrolled', top > 18);
      }
    }

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function initDocTocSpy() {
    const tocLinks = Array.from(document.querySelectorAll('.doc-toc a[href^="#"]'));
    if (!tocLinks.length) return;

    const sections = tocLinks
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    if (!('IntersectionObserver' in window) || !sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            tocLinks.forEach((l) => {
              l.classList.toggle('active', l.getAttribute('href') === `#${id}`);
            });
          }
        });
      },
      { rootMargin: '-18% 0px -68% 0px', threshold: 0.01 }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  /* ------------------------------------------------------------------------
     5. Scroll Reveal Choreography
     ------------------------------------------------------------------------ */
  function initReveal(root) {
    const els = Array.from((root || document).querySelectorAll('[data-reveal]'));
    if (!els.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    els.forEach((el) => observer.observe(el));
  }

  window.ShinobiUI.initReveal = initReveal;

  /* ------------------------------------------------------------------------
     6. Cyber-Decode Hover Micro-Interaction
     ------------------------------------------------------------------------ */
  function initScrambleLabels() {
    if (prefersReducedMotion) return;
    const glyphSet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+#';
    document.querySelectorAll('[data-scramble]').forEach((el) => {
      const original = el.textContent;
      el.setAttribute('aria-label', original);
      let running = false;

      el.addEventListener('pointerenter', () => {
        if (running) return;
        running = true;
        let frame = 0;
        const maxFrames = Math.min(14, original.length + 4);
        const timer = setInterval(() => {
          el.textContent = original
            .split('')
            .map((ch, idx) => {
              if (ch === ' ' || ch === '/' || ch === '·') return ch;
              if (idx < (frame / maxFrames) * original.length) return ch;
              return glyphSet[Math.floor(Math.random() * glyphSet.length)];
            })
            .join('');
          frame++;
          if (frame > maxFrames) {
            clearInterval(timer);
            el.textContent = original;
            running = false;
          }
        }, 28);
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. Copy-to-Clipboard Support Email & Mobile Menu
     ------------------------------------------------------------------------ */
  function initInteractiveUtilities() {
    // Copy buttons
    document.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const value = btn.getAttribute('data-copy');
        if (!value) return;
        try {
          await navigator.clipboard.writeText(value);
          showToast(`Copied to clipboard: ${value}`);
        } catch {
          const temp = document.createElement('textarea');
          temp.value = value;
          document.body.appendChild(temp);
          temp.select();
          document.execCommand('copy');
          temp.remove();
          showToast(`Copied to clipboard: ${value}`);
        }
      });
    });

    // Mobile nav toggle
    const toggle = document.querySelector('.nav-toggle');
    const navLinks = document.querySelector('.nav-links');
    if (toggle && navLinks) {
      toggle.addEventListener('click', () => {
        const open = navLinks.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
      });
      navLinks.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          navLinks.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initCanvasField();
    bindReactiveCards(document);
    initScrollTelemetry();
    initDocTocSpy();
    initReveal(document);
    initScrambleLabels();
    initInteractiveUtilities();
  });
})();

// catch on - Main App
const App = {
  init() {
    this.initTheme();
    this.initNav();
    this.initMobileMenu();
    Gamification.updateStreak();
    if (document.getElementById('quiz-container'))     QuizEngine.render();
    if (document.getElementById('courses-grid'))       this.renderCourses();
    if (document.getElementById('pricing-grid'))       this.renderPricing();
    if (document.getElementById('testimonials-track')) this.renderTestimonials();
    if (document.getElementById('hero-stats'))         this.renderHeroStats();
    if (document.getElementById('featured-courses'))   this.renderFeaturedCourses();
    this.initScrollReveal(); // MUST run after all dynamic content is injected
    this.initCounters();
  },

  // ── Theme ──────────────────────────────────────────────────────────────
  initTheme() {
    const saved = localStorage.getItem('co_theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    const toggle = document.getElementById('theme-toggle');
    if (!toggle) return;
    this._updateThemeIcon(toggle, saved);
    toggle.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('co_theme', next);
      this._updateThemeIcon(toggle, next);
    });
  },
  _updateThemeIcon(toggle, theme) {
    toggle.innerHTML = theme === 'dark'
      ? `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`
      : `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  },

  // ── Navbar scroll ───────────────────────────────────────────────────────
  initNav() {
    const nav = document.querySelector('.navbar');
    if (!nav) return;
    window.addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', window.scrollY > 50);
    });
  },

  // ── Mobile menu ─────────────────────────────────────────────────────────
  initMobileMenu() {
    const burger = document.getElementById('menu-toggle');
    const menu   = document.getElementById('nav-menu');
    if (burger && menu) {
      burger.addEventListener('click', () => {
        menu.classList.toggle('open');
        burger.classList.toggle('active');
      });
      // Close on outside click
      document.addEventListener('click', (e) => {
        if (!burger.contains(e.target) && !menu.contains(e.target)) {
          menu.classList.remove('open');
          burger.classList.remove('active');
        }
      });
    }
  },

  // ── Scroll reveal ───────────────────────────────────────────────────────
  initScrollReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.08 });
    els.forEach(el => observer.observe(el));
  },

  // ── Animated counters ───────────────────────────────────────────────────
  initCounters() {
    document.querySelectorAll('[data-count]').forEach(el => {
      const target = parseInt(el.dataset.count);
      const observer = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting) {
          let current = 0;
          const step = Math.ceil(target / 60);
          const interval = setInterval(() => {
            current += step;
            if (current >= target) { current = target; clearInterval(interval); }
            el.textContent = current.toLocaleString() + (el.dataset.suffix || '');
          }, 20);
          observer.disconnect();
        }
      });
      observer.observe(el);
    });
  },

  // ── Hero stats ──────────────────────────────────────────────────────────
  renderHeroStats() {
    const el = document.getElementById('hero-stats');
    if (!el) return;
    el.innerHTML = `
      <div class="hero-stat"><span class="hero-stat-num" data-count="5200" data-suffix="+">0</span><span class="hero-stat-label">Peserta Aktif</span></div>
      <div class="hero-stat"><span class="hero-stat-num" data-count="150" data-suffix="+">0</span><span class="hero-stat-label">Soal Kuis</span></div>
      <div class="hero-stat"><span class="hero-stat-num" data-count="98" data-suffix="%">0</span><span class="hero-stat-label">Kepuasan Peserta</span></div>
      <div class="hero-stat"><span class="hero-stat-num" data-count="12" data-suffix="">0</span><span class="hero-stat-label">Instruktur Ahli</span></div>`;
    this.initCounters();
  },

  // ── Featured courses (home) ─────────────────────────────────────────────
  renderFeaturedCourses() {
    const el = document.getElementById('featured-courses');
    if (!el) return;
    el.innerHTML = COURSES.slice(0, 4).map((c, i) => this.courseCard(c, i)).join('');
    this.initScrollReveal();
  },

  // ── Courses page ────────────────────────────────────────────────────────
  renderCourses(filter = 'all') {
    const el = document.getElementById('courses-grid');
    if (!el) return;
    const filtered = filter === 'all' ? COURSES : COURSES.filter(c => c.category.toLowerCase() === filter.toLowerCase());
    el.innerHTML = filtered.length
      ? filtered.map((c, i) => this.courseCard(c, i)).join('')
      : '<p class="empty-state">Tidak ada kursus untuk filter ini.</p>';
    this.initScrollReveal();
  },

  courseCard(c, idx = 0) {
    return `<div class="course-card hover-lift card-entry" style="animation-delay:${idx * 0.08}s">
      <div class="course-img" style="background-image:url('${c.image}')">
        <span class="course-badge">${c.category}</span>
        <span class="course-level">${c.level}</span>
      </div>
      <div class="course-body">
        <h3 class="course-title">${c.title}</h3>
        <p class="course-desc">${c.description}</p>
        <div class="course-meta">
          <span class="meta-item">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="#FFD166"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            ${c.rating}
          </span>
          <span class="meta-item">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
            ${c.students.toLocaleString()}
          </span>
          <span class="meta-item">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            ${c.duration}
          </span>
        </div>
        <div class="course-footer">
          <span class="course-price">Rp ${c.price.toLocaleString()}</span>
          <button class="btn btn-sm btn-primary" onclick="Gamification.showToast('Mengarahkan ke halaman pendaftaran...','success')">Daftar</button>
        </div>
      </div>
    </div>`;
  },

  // ── Pricing packages ────────────────────────────────────────────────────
  renderPricing() {
    const el = document.getElementById('pricing-grid');
    if (!el) return;
    el.innerHTML = PACKAGES.map((p, i) => `
      <div class="price-card ${p.popular ? 'popular' : ''} hover-lift reveal" style="animation-delay:${i * 0.1}s">
        ${p.popular ? '<div class="popular-tag">Paling Populer</div>' : ''}
        <div class="price-icon" style="background:${p.color}20;color:${p.color}">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        </div>
        <div class="price-badge" style="background:${p.color}18;color:${p.color}">${p.badge}</div>
        <h3 class="price-name">${p.name}</h3>
        <div class="price-amount">
          <span class="price-currency">Rp</span>
          <span class="price-num">${p.price.toLocaleString()}</span>
          <span class="price-per">/${p.duration}</span>
        </div>
        <ul class="price-features">
          ${p.features.map(f => `
            <li>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${p.popular ? '#fff' : p.color}" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              ${f}
            </li>`).join('')}
        </ul>
        <button class="btn ${p.popular ? 'btn-white' : 'btn-outline'} btn-block"
          style="${!p.popular ? 'border-color:'+p.color+';color:'+p.color : ''}"
          onclick="Gamification.showToast('Mengarahkan ke halaman pembayaran...','success')">
          Pilih Paket ${p.name}
        </button>
      </div>`).join('');
  },

  // ── Testimonials ─────────────────────────────────────────────────────────
  renderTestimonials() {
    const el = document.getElementById('testimonials-track');
    if (!el) return;
    const colors = ['#462C7D','#831C91','#118AB2'];
    el.innerHTML = TESTIMONIALS.map((t, i) => `
      <div class="testimonial-card reveal" style="animation-delay:${i * 0.12}s">
        <div class="testimonial-quote">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="${colors[i % colors.length]}" opacity="0.18"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1zm14 0c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/></svg>
        </div>
        <p class="testimonial-text">"${t.text}"</p>
        <div class="testimonial-author">
          <div class="testimonial-avatar" style="background:${colors[i % colors.length]}">${t.initials}</div>
          <div>
            <strong>${t.name}</strong>
            <span class="testimonial-score">${t.score}</span>
          </div>
        </div>
      </div>`).join('');
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());

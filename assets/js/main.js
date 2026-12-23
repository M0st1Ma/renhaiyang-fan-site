/* ============================================================
   星澜纪 · 交互脚本
   ============================================================ */
(function () {
  'use strict';

  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- 顶部进度条 + 导航 ---------------- */
  const progressBar = $('#progressBar');
  const nav = $('#nav');
  function onScroll() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const p = max > 0 ? (window.scrollY / max) * 100 : 0;
    if (progressBar) progressBar.style.width = p + '%';
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- 移动端菜单 ---------------- */
  const menuBtn = $('#menuBtn');
  const navLinks = $('#navLinks');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? '✕' : '☰';
    });
    $$('a', navLinks).forEach((a) => {
      a.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.textContent = '☰';
      });
    });
  }

  /* ---------------- 滚动显现 ---------------- */
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------------- 倒计时 ---------------- */
  const target = new Date('2026-12-31T19:30:00+08:00').getTime();
  const cd = {
    d: $('#cdDays'), h: $('#cdHours'), m: $('#cdMins'), s: $('#cdSecs')
  };
  function pad(n) { return String(Math.max(0, n)).padStart(2, '0'); }
  function tickCountdown() {
    const now = Date.now();
    let diff = target - now;
    if (diff < 0) diff = 0;
    const days = Math.floor(diff / 86400000);
    const hrs = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    if (cd.d) cd.d.textContent = pad(days);
    if (cd.h) cd.h.textContent = pad(hrs);
    if (cd.m) cd.m.textContent = pad(mins);
    if (cd.s) cd.s.textContent = pad(secs);
  }
  tickCountdown();
  setInterval(tickCountdown, 1000);

  /* ---------------- 星空 canvas ---------------- */
  const canvas = $('#stars');
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
    let stars = [];
    let shooting = [];
    let mouseX = 0, mouseY = 0;

    function buildStars() {
      const count = Math.round((W * H) / 11000);
      stars = Array.from({ length: Math.max(60, Math.min(220, count)) }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.3 + 0.25,
        base: Math.random() * 0.55 + 0.25,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.012 + 0.004,
        drift: Math.random() * 0.04 + 0.01
      }));
    }
    function resize() {
      const rect = canvas.getBoundingClientRect();
      W = rect.width; H = rect.height;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      buildStars();
    }
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / Math.max(1, W) - 0.5) * 16;
      mouseY = ((e.clientY - rect.top) / Math.max(1, H) - 0.5) * 16;
    }, { passive: true });

    function spawnShooting() {
      if (document.hidden) return;
      const startX = Math.random() * W * 0.8 + W * 0.15;
      const startY = Math.random() * H * 0.45;
      shooting.push({
        x: startX, y: startY,
        vx: -(4.2 + Math.random() * 2.4),
        vy: 2.2 + Math.random() * 1.4,
        life: 0, max: 46 + Math.random() * 24
      });
    }
    if (Math.random() < 0.5) spawnShooting();
    setInterval(() => { if (Math.random() < 0.62) spawnShooting(); }, 5200);

    let t0 = performance.now();
    function frame(now) {
      const dt = Math.min(50, now - t0); t0 = now;
      ctx.clearRect(0, 0, W, H);

      // twinkling stars
      for (const s of stars) {
        s.phase += s.speed * (dt / 16.6);
        s.x += s.drift * (dt / 16.6);
        if (s.x > W + 4) s.x = -4;
        const a = s.base * (0.55 + 0.45 * Math.sin(s.phase));
        const px = s.x + mouseX * (s.r * 0.08);
        const py = s.y + mouseY * (s.r * 0.08);
        ctx.beginPath();
        ctx.fillStyle = 'rgba(205,228,255,' + a.toFixed(3) + ')';
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.r > 1.15) {
          ctx.strokeStyle = 'rgba(190,220,255,' + (a * 0.45).toFixed(3) + ')';
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(px - s.r * 3, py); ctx.lineTo(px + s.r * 3, py);
          ctx.moveTo(px, py - s.r * 3); ctx.lineTo(px, py + s.r * 3);
          ctx.stroke();
        }
      }

      // shooting stars
      shooting = shooting.filter((sh) => {
        sh.life += dt / 16.6;
        sh.x += sh.vx; sh.y += sh.vy;
        const k = 1 - sh.life / sh.max;
        if (k <= 0) return false;
        const grad = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.vx * 9, sh.y - sh.vy * 9);
        grad.addColorStop(0, 'rgba(235,246,255,' + (0.85 * k).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(160,205,255,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(sh.x - sh.vx * 9, sh.y - sh.vy * 9);
        ctx.stroke();
        return true;
      });

      requestAnimationFrame(frame);
    }
    resize();
    requestAnimationFrame(frame);
  }

  /* ---------------- 3D 倾斜 ---------------- */
  if (!reduceMotion) {
    $$('.tilt').forEach((el) => {
      let raf = null;
      el.addEventListener('mousemove', (e) => {
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const rx = ((e.clientY - cy) / rect.height) * -8;
        const ry = ((e.clientX - cx) / rect.width) * 10;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          el.style.transition = 'transform .12s ease-out';
          el.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
        });
      });
      el.addEventListener('mouseleave', () => {
        if (raf) cancelAnimationFrame(raf);
        el.style.transition = 'transform .6s cubic-bezier(.22,.7,.2,1)';
        el.style.transform = 'perspective(900px) rotateX(0) rotateY(0)';
      });
    });
  }

  /* ---------------- toast ---------------- */
  const toast = $('#toast');
  let toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  }

  /* ---------------- 应援计数 + 星屑 ---------------- */
  const cheerKey = 'xlg_cheer_count';
  const cheerCountEl = $('#cheerCount');
  let cheerCount = parseInt(localStorage.getItem(cheerKey) || '0', 10);
  if (!Number.isFinite(cheerCount) || cheerCount < 0) cheerCount = 0;
  if (cheerCountEl) cheerCountEl.textContent = String(cheerCount);

  function burstSparkles(x, y, count) {
    if (reduceMotion) return;
    const glyphs = ['♥', '✦', '✧', '★', '♡'];
    for (let i = 0; i < count; i++) {
      const sp = document.createElement('span');
      sp.className = 'spark';
      sp.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
      sp.style.left = x + 'px';
      sp.style.top = y + 'px';
      sp.style.color = Math.random() < 0.5 ? '#ff9fc4' : '#a9dcff';
      sp.style.setProperty('--dx', (Math.random() * 120 - 60).toFixed(0) + 'px');
      sp.style.setProperty('--rot', (Math.random() * 120 - 60).toFixed(0) + 'deg');
      sp.style.animationDelay = (Math.random() * 0.15).toFixed(2) + 's';
      document.body.appendChild(sp);
      setTimeout(() => sp.remove(), 1600);
    }
  }

  const cheerBtn = $('#cheerHeroBtn');
  if (cheerBtn) {
    cheerBtn.addEventListener('click', (e) => {
      cheerCount += 1;
      try { localStorage.setItem(cheerKey, String(cheerCount)); } catch (err) {}
      if (cheerCountEl) {
        cheerCountEl.textContent = String(cheerCount);
        cheerCountEl.style.transform = 'scale(1.35)';
        setTimeout(() => { cheerCountEl.style.transform = ''; }, 220);
      }
      burstSparkles(e.clientX, e.clientY, 10);
      showToast('已为任海洋应援 ♥ 星光澜海，为你应援');
    });
  }

  /* ---------------- 应援车 ---------------- */
  const cartKey = 'xlg_cart_count';
  const cartCountEl = $('#cartCount');
  let cartCount = parseInt(localStorage.getItem(cartKey) || '0', 10);
  if (!Number.isFinite(cartCount) || cartCount < 0) cartCount = 0;
  if (cartCountEl) cartCountEl.textContent = String(cartCount);

  function bumpCart() {
    cartCount += 1;
    try { localStorage.setItem(cartKey, String(cartCount)); } catch (err) {}
    if (cartCountEl) {
      cartCountEl.textContent = String(cartCount);
      cartCountEl.classList.remove('pop');
      void cartCountEl.offsetWidth;
      cartCountEl.classList.add('pop');
    }
  }
  const addSetBtn = $('#addSetBtn');
  if (addSetBtn) {
    addSetBtn.addEventListener('click', () => {
      bumpCart();
      showToast('已加入应援车 · 星光澜海纪念套装 ¥29.9（限量发售中）');
    });
  }
  const cartBtn = $('#cartBtn');
  if (cartBtn) {
    cartBtn.addEventListener('click', () => {
      showToast(cartCount > 0
        ? '应援车里已有 ' + cartCount + ' 件纪念套装'
        : '应援车还是空的，去「星光澜海纪念套装」看看吧');
    });
  }

  /* ---------------- 门票检票 ---------------- */
  const checkBtn = $('#checkTicketBtn');
  if (checkBtn) {
    const ticketCard = $('.ticket-visual .tilt-card');
    let scanning = false;
    checkBtn.addEventListener('click', () => {
      if (scanning || !ticketCard) return;
      if (ticketCard.classList.contains('scanned')) return;
      scanning = true;
      checkBtn.disabled = true;
      checkBtn.textContent = '检票中…';
      ticketCard.classList.add('scanning');
      setTimeout(() => {
        ticketCard.classList.remove('scanning');
        ticketCard.classList.add('scanned');
        checkBtn.textContent = '已检票 ✓';
        showToast('检票成功 · A区 12排 08号，欢迎来到蓝海之夜');
        scanning = false;
      }, 1250);
    });
  }

  /* ---------------- 纪念套装部件 ---------------- */
  const chips = $$('#setChips .chip');
  const chipNote = $('#chipNote');
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      chips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      if (chipNote) {
        chipNote.textContent = '「' + chip.textContent + '」— ' + (chip.dataset.note || '');
        chipNote.classList.remove('flash');
        void chipNote.offsetWidth;
        chipNote.classList.add('flash');
      }
    });
  });

  /* ---------------- 视频播放 / 暂停 ---------------- */
  $$('.play-btn').forEach((btn) => {
    const video = document.getElementById(btn.dataset.video);
    if (!video) return;
    video.muted = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
    btn.textContent = '❚❚';
    btn.addEventListener('click', () => {
      if (video.paused) {
        video.play().catch(() => {});
        btn.textContent = '❚❚';
      } else {
        video.pause();
        btn.textContent = '▶';
      }
    });
    video.addEventListener('click', () => btn.click());
  });

  /* ---------------- 弹幕星星（应援场） ---------------- */
  const lightsWrap = $('#cheerLights');
  if (lightsWrap) {
    const frag = document.createDocumentFragment();
    const total = 70;
    for (let i = 0; i < total; i++) {
      const dot = document.createElement('i');
      dot.style.left = (Math.random() * 100).toFixed(2) + '%';
      dot.style.top = (Math.random() * 100).toFixed(2) + '%';
      dot.style.width = dot.style.height = (Math.random() * 2.4 + 1.5).toFixed(1) + 'px';
      dot.style.transitionDelay = (Math.random() * 0.9).toFixed(2) + 's';
      frag.appendChild(dot);
    }
    lightsWrap.appendChild(frag);
  }
  const lightBtn = $('#lightBtn');
  const cheerSection = $('#cheer');
  if (lightBtn && cheerSection) {
    let lit = false;
    lightBtn.addEventListener('click', () => {
      lit = !lit;
      cheerSection.classList.toggle('lit', lit);
      lightBtn.textContent = lit ? '应援灯已点亮 ✦' : '点亮应援灯';
      if (lit) {
        showToast('应援灯已点亮 · 星光澜海，为你应援');
        const rect = lightBtn.getBoundingClientRect();
        burstSparkles(rect.left + rect.width / 2, rect.top, 14);
      }
    });
  }

  /* ---------------- 合肥站票价 ---------------- */
  const priceBtns = $$('#priceRow .price');
  const zoneNote = $('#zoneNote');
  priceBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      priceBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (zoneNote) {
        zoneNote.textContent = btn.textContent + ' · ' + (btn.dataset.zone || '');
        zoneNote.classList.remove('flash');
        void zoneNote.offsetWidth;
        zoneNote.classList.add('flash');
      }
    });
  });

  /* ---------------- 灯箱 ---------------- */
  const lightbox = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbCap = $('#lbCap');
  const lbClose = $('#lbClose');

  function openLightbox(src, caption, alt) {
    if (!lightbox) return;
    lbImg.src = src;
    lbImg.alt = alt || '';
    lbCap.textContent = caption || '';
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    lbImg.src = '';
    document.body.style.overflow = '';
  }
  $$('.zoomable').forEach((img) => {
    img.addEventListener('click', (e) => {
      e.stopPropagation();
      openLightbox(img.currentSrc || img.src, img.dataset.caption || img.alt, img.alt);
    });
  });
  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox && !lightbox.hidden) closeLightbox();
  });

  /* ---------------- 平滑滚动兜底 ---------------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const targetEl = document.querySelector(id);
    if (targetEl) {
      e.preventDefault();
      targetEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', id);
    }
  });

})();

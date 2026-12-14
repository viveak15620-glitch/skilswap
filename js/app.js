/* ==========================================================================
   SKILLSWAP — Application Controller & Intro Choreography
   ========================================================================== */

(function (global) {
  const SkillSwap = (global.SkillSwap = global.SkillSwap || {});

  const SECTION_META = {
    marketplace: {
      title: 'Skill Marketplace',
      subtitle: 'Discover peer-taught sessions using time credits'
    },
    wallet: {
      title: 'My Wallet',
      subtitle: 'Track your time-credit balance and immutable transaction ledger'
    },
    sessions: {
      title: 'My Sessions',
      subtitle: 'Manage upcoming bookings, cancellations, and session ratings'
    },
    mentor: {
      title: 'Mentor Desk',
      subtitle: 'Publish new skill offers and complete taught sessions'
    }
  };

  let lastKnownBalance = null;

  function navigateTo(sectionId) {
    if (!SECTION_META[sectionId]) sectionId = 'marketplace';

    document.querySelectorAll('.module-view').forEach((view) => {
      view.classList.toggle('active', view.id === `view-${sectionId}`);
    });

    document.querySelectorAll('[data-section]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-section') === sectionId);
    });

    document.getElementById('topbar-title').textContent = SECTION_META[sectionId].title;
    document.getElementById('topbar-subtitle').textContent = SECTION_META[sectionId].subtitle;

    // Close mobile sidebar if open
    document.getElementById('sidebar').classList.remove('is-open');
    document.getElementById('sidebar-backdrop').classList.remove('is-open');
  }

  function renderHeaderAndBadges() {
    const state = SkillSwap.Storage.getState();
    const member = SkillSwap.Storage.getCurrentMember();
    const balance = SkillSwap.Wallet.getBalance(member.id);

    // Member switcher
    const select = document.getElementById('member-switcher');
    if (select.options.length !== state.members.length) {
      select.innerHTML = state.members
        .map((m) => `<option value="${SkillSwap.Utils.escapeHTML(m.id)}">${SkillSwap.Utils.escapeHTML(m.name)}</option>`)
        .join('');
    }
    select.value = member.id;

    document.getElementById('current-member-avatar').textContent = member.avatar;
    document.getElementById('member-skills-caption').textContent = member.skills;

    // Credit balance + pulse feedback on change
    const balanceEl = document.getElementById('header-credit-balance');
    const pillEl = document.getElementById('header-credit-pill');
    balanceEl.textContent = balance;
    if (lastKnownBalance !== null && lastKnownBalance !== balance) {
      pillEl.classList.remove('pulse');
      void pillEl.offsetWidth;
      pillEl.classList.add('pulse');
    }
    lastKnownBalance = balance;

    // Sidebar badges
    const activeSessionsCount = state.bookings.filter(
      (b) => b.learnerId === member.id && b.status === 'Booked'
    ).length;
    const mentorPendingCount = state.bookings.filter(
      (b) => b.mentorId === member.id && b.status === 'Booked'
    ).length;

    document.getElementById('nav-badge-marketplace').textContent = state.offers.length;
    document.getElementById('nav-badge-wallet').textContent = balance;
    document.getElementById('nav-badge-sessions').textContent = activeSessionsCount;
    document.getElementById('nav-badge-mentor').textContent = mentorPendingCount;

    // Notifications
    const memberNotifs = state.notifications.filter((n) => n.memberId === member.id);
    const unreadCount = memberNotifs.filter((n) => !n.read).length;
    const dotEl = document.getElementById('notification-dot');
    if (unreadCount > 0) {
      dotEl.textContent = unreadCount;
      dotEl.classList.remove('hidden');
    } else {
      dotEl.classList.add('hidden');
    }

    const notifList = document.getElementById('notification-list');
    if (memberNotifs.length === 0) {
      notifList.innerHTML = '<div class="notification-item" style="color:var(--text-muted);">No recent notifications.</div>';
    } else {
      notifList.innerHTML = memberNotifs
        .slice(0, 8)
        .map(
          (n) => `
          <div class="notification-item" style="${n.read ? 'opacity:0.7;' : 'font-weight:500;'}">
            <div>${SkillSwap.Utils.escapeHTML(n.message)}</div>
            <div class="notification-item-time">${SkillSwap.Utils.formatDateTime(n.timestamp)}</div>
          </div>
        `
        )
        .join('');
    }
  }

  function renderAll() {
    renderHeaderAndBadges();
    SkillSwap.Marketplace.renderMarketplace();
    SkillSwap.Wallet.renderWallet();
    SkillSwap.Sessions.renderSessions();
    SkillSwap.Mentor.renderMentorDesk();
  }

  function bindEvents() {
    // Navigation buttons (sidebar + mobile bottom nav)
    document.querySelectorAll('[data-section]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigateTo(btn.getAttribute('data-section'));
      });
    });

    document.querySelector('.brand-lockup')?.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo('marketplace');
    });

    // Mobile sidebar drawer
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    document.getElementById('mobile-menu-btn').addEventListener('click', () => {
      sidebar.classList.add('is-open');
      backdrop.classList.add('is-open');
    });
    document.getElementById('sidebar-close-btn').addEventListener('click', () => {
      sidebar.classList.remove('is-open');
      backdrop.classList.remove('is-open');
    });
    backdrop.addEventListener('click', () => {
      sidebar.classList.remove('is-open');
      backdrop.classList.remove('is-open');
    });

    // Member switcher
    document.getElementById('member-switcher').addEventListener('change', (e) => {
      const nextId = e.target.value;
      lastKnownBalance = null;
      SkillSwap.Storage.setCurrentMember(nextId);
      const member = SkillSwap.Storage.getCurrentMember();
      SkillSwap.Utils.showToast(`Switched active profile to ${member.name}.`);
    });

    // Header credit pill navigates to Wallet
    document.getElementById('header-credit-pill').addEventListener('click', () => {
      navigateTo('wallet');
    });

    // Wallet filter
    document.getElementById('wallet-type-filter').addEventListener('change', () => {
      SkillSwap.Wallet.renderWallet();
    });

    // Sessions tabs
    document.querySelectorAll('[data-session-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SkillSwap.Sessions.setActiveTab(btn.getAttribute('data-session-tab'));
      });
    });

    // Notifications popover
    const notifBtn = document.getElementById('notification-btn');
    const notifPanel = document.getElementById('notification-panel');
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = notifPanel.classList.contains('hidden');
      notifPanel.classList.toggle('hidden', !willOpen);
      notifBtn.setAttribute('aria-expanded', String(willOpen));
    });
    document.getElementById('clear-notifications-btn').addEventListener('click', () => {
      const member = SkillSwap.Storage.getCurrentMember();
      SkillSwap.Storage.markNotificationsRead(member.id);
    });
    document.addEventListener('click', (e) => {
      if (!notifPanel.classList.contains('hidden') && !e.target.closest('.notification-wrap')) {
        notifPanel.classList.add('hidden');
        notifBtn.setAttribute('aria-expanded', 'false');
      }
    });

    // Reset Demo button
    document.getElementById('reset-demo-btn').addEventListener('click', () => {
      SkillSwap.Utils.showConfirmDialog({
        title: 'Reset Demo Data?',
        message: 'This will restore all 4 demo members to 10 starting credits, reset bookings, and restore the original 14 skill offers.',
        confirmText: 'Reset Everything',
        danger: true,
        onConfirm: () => {
          lastKnownBalance = null;
          SkillSwap.Storage.resetDemo();
          navigateTo('marketplace');
          SkillSwap.Utils.showToast('Demo data has been restored to its initial state.');
        }
      });
    });

    // Modal close buttons, backdrop click, Escape key
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SkillSwap.Utils.closeModal(btn.getAttribute('data-close-modal'));
      });
    });
    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          SkillSwap.Utils.closeModal(overlay.id);
        }
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay:not(.hidden)').forEach((m) => {
          SkillSwap.Utils.closeModal(m.id);
        });
      }
    });
  }

  function startParticleCanvas(canvas, { count = 42, speed = 0.45, maxDist = 135, lineAlpha = 0.22 } = {}) {
    if (!canvas || !canvas.getContext) return () => {};
    const ctx = canvas.getContext('2d');
    let animId = null;
    let width = 0;
    let height = 0;

    function resize() {
      const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = width;
      canvas.height = height;
    }

    resize();
    window.addEventListener('resize', resize);

    const nodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * speed * 2,
      vy: (Math.random() - 0.5) * speed * 2,
      r: 1.5 + Math.random() * 2,
      color: i % 2 === 0 ? '22, 160, 133' : '56, 189, 248'
    }));

    function tick() {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > width) a.vx *= -1;
        if (a.y < 0 || a.y > height) a.vy *= -1;

        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${a.color}, 0.72)`;
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * lineAlpha;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      animId = global.requestAnimationFrame(tick);
    }

    animId = global.requestAnimationFrame(tick);

    return () => {
      if (animId) global.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }

  function startMoonlightSnowCanvas(canvas) {
    if (!canvas || !canvas.getContext) return () => {};
    const ctx = canvas.getContext('2d');
    let animId = null;
    let width = 0;
    let height = 0;

    function resize() {
      const rect = canvas.parentElement
        ? canvas.parentElement.getBoundingClientRect()
        : { width: window.innerWidth, height: window.innerHeight };
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = width;
      canvas.height = height;
    }

    resize();
    window.addEventListener('resize', resize);

    const flakes = Array.from({ length: 95 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 1.9,
      vy: 0.4 + Math.random() * 0.85,
      swayAmp: 0.25 + Math.random() * 0.45,
      swayFreq: 0.01 + Math.random() * 0.015,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.4 + Math.random() * 0.5,
      warm: i % 5 === 0
    }));

    const fireflies = Array.from({ length: 24 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.4 + Math.random() * 2.2,
      vy: -(0.25 + Math.random() * 0.5),
      swayAmp: 0.35 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2
    }));

    function tick() {
      ctx.clearRect(0, 0, width, height);

      // Gentle falling snow (crisp white + subtle warm lantern-lit flakes)
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += f.swayFreq;
        f.y += f.vy;
        f.x += Math.sin(f.phase) * f.swayAmp;

        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x > width + 6) f.x = -6;
        if (f.x < -6) f.x = width + 6;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.warm
          ? `rgba(253, 230, 138, ${f.alpha.toFixed(3)})`
          : `rgba(248, 250, 252, ${f.alpha.toFixed(3)})`;
        ctx.fill();
      }

      // Rising warm golden lantern fireflies
      for (let i = 0; i < fireflies.length; i++) {
        const g = fireflies[i];
        g.phase += 0.025;
        g.y += g.vy;
        g.x += Math.cos(g.phase) * g.swayAmp;

        if (g.y < -10) {
          g.y = height + 10;
          g.x = Math.random() * width;
        }

        const glow = 0.25 + ((Math.sin(g.phase * 1.5) + 1) / 2) * 0.65;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251, 191, 36, ${glow.toFixed(3)})`;
        ctx.fill();
      }

      animId = global.requestAnimationFrame(tick);
    }

    animId = global.requestAnimationFrame(tick);

    return () => {
      if (animId) global.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }

  function randomHexColors(count) {
    return Array.from({ length: count }, () =>
      '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')
    );
  }

  async function initTubesBackground(canvas, clickTarget, fallbackStarter) {
    if (!canvas) return () => {};
    let stopFallback = () => {};
    let tubesApp = null;
    let disposed = false;

    const onClick = () => {
      if (!tubesApp || !tubesApp.tubes) return;
      tubesApp.tubes.setColors(randomHexColors(3));
      tubesApp.tubes.setLightsColors(randomHexColors(4));
    };

    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/threejs-components@0.0.19/build/cursors/tubes1.min.js');
      const TubesCursor = mod.default;
      if (disposed || !TubesCursor) return () => {};

      tubesApp = TubesCursor(canvas, {
        tubes: {
          colors: ['#f59e0b', '#c084fc', '#f472b6'],
          lights: {
            intensity: 200,
            colors: ['#fbbf24', '#e879f9', '#f472b6', '#fde68a']
          }
        }
      });

      if (clickTarget) {
        clickTarget.addEventListener('click', onClick);
      }
    } catch (err) {
      // Graceful fallback to local 2D constellation canvas if offline/WebGL blocked
      if (!disposed && typeof fallbackStarter === 'function') {
        stopFallback = fallbackStarter();
      }
    }

    return () => {
      disposed = true;
      stopFallback();
      if (clickTarget) {
        clickTarget.removeEventListener('click', onClick);
      }
      tubesApp = null;
    };
  }

  let stopIntroCanvas = () => {};
  let stopIntroSnow = () => {};

  function finishIntro() {
    const intro = document.getElementById('intro-screen');
    const shell = document.getElementById('app-shell');
    if (!intro || !shell) return;

    stopIntroCanvas();
    stopIntroSnow();
    shell.classList.remove('is-hidden');
    intro.classList.add('is-leaving');
    setTimeout(() => {
      intro.remove();
    }, 460);
  }

  function runIntroSequence() {
    const progressBar = document.getElementById('intro-progress-bar');
    const percentEl = document.getElementById('intro-percent');
    const timerEl = document.getElementById('intro-timer');
    const statusText = document.getElementById('intro-status-text');
    const fallbackBox = document.getElementById('intro-fallback-error');
    const continueBtn = document.getElementById('intro-continue-btn');
    const introCanvas = document.getElementById('intro-canvas');
    const introSnowCanvas = document.getElementById('intro-snow-canvas');
    const introSpotlight = document.getElementById('intro-spotlight');
    const introRingArc = document.getElementById('intro-ring-arc');
    const introTickerText = document.getElementById('intro-ticker-text');
    const introWordmark = document.getElementById('intro-wordmark');
    const introTelemetry = document.getElementById('intro-hud-telemetry');
    const heroCanvas = document.getElementById('hero-canvas');
    const wallpaperCanvas = document.getElementById('live-wallpaper-canvas');
    const skipBtn = document.getElementById('intro-skip-btn');
    const ms1 = document.getElementById('ms-1');
    const ms2 = document.getElementById('ms-2');
    const ms3 = document.getElementById('ms-3');

    let introFinished = false;
    const finishOnce = () => {
      if (introFinished) return;
      introFinished = true;
      finishIntro();
    };
    if (skipBtn) {
      skipBtn.addEventListener('click', finishOnce);
    }

    const prefersReducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let initResult = { ok: true };
    try {
      initResult = SkillSwap.Storage.init();
      SkillSwap.Storage.subscribe(renderAll);
      SkillSwap.Marketplace.initMarketplaceControls();
      SkillSwap.Mentor.initMentorForm();
      bindEvents();
      renderAll();
    } catch (err) {
      console.error('Initialization error:', err);
      initResult = { ok: false };
    }

    if (!prefersReducedMotion) {
      const introScreenEl = document.getElementById('intro-screen');
      const heroBannerEl = document.getElementById('marketplace-hero');

      initTubesBackground(introCanvas, introScreenEl, () =>
        startParticleCanvas(introCanvas, { count: 48, speed: 0.48, maxDist: 150, lineAlpha: 0.25 })
      ).then((stopFn) => {
        stopIntroCanvas = stopFn;
      });

      stopIntroSnow = startMoonlightSnowCanvas(introSnowCanvas);

      initTubesBackground(heroCanvas, heroBannerEl, () =>
        startParticleCanvas(heroCanvas, { count: 28, speed: 0.35, maxDist: 115, lineAlpha: 0.18 })
      );

      startMoonlightSnowCanvas(wallpaperCanvas);

      const spotlightEl = document.getElementById('wallpaper-spotlight');
      if (spotlightEl) {
        document.addEventListener('mousemove', (e) => {
          spotlightEl.style.setProperty('--mx', `${e.clientX}px`);
          spotlightEl.style.setProperty('--my', `${e.clientY}px`);
        });
      }
    }

    if (!initResult.ok && fallbackBox && continueBtn) {
      progressBar.style.width = '100%';
      if (percentEl) percentEl.textContent = '100%';
      if (timerEl) timerEl.textContent = '0s';
      statusText.textContent = 'Ready with temporary session storage.';
      fallbackBox.classList.remove('hidden');
      continueBtn.addEventListener('click', finishIntro);
      setTimeout(finishIntro, 2200);
      return;
    }

    if (prefersReducedMotion) {
      progressBar.style.width = '100%';
      if (percentEl) percentEl.textContent = '100%';
      if (timerEl) timerEl.textContent = '0s';
      setTimeout(finishIntro, 200);
      return;
    }

    const DURATION_MS = 5000;
    const startTime = performance.now();
    const RING_CIRCUMFERENCE = 339.292;
    const tickerPairs = [
      'Harsh teaches Python ⇄ Learns UI/UX from Priya',
      'Priya teaches Figma ⇄ Learns Photography from Rohan',
      'Aarav teaches Java DSA ⇄ Learns AI Workflows from Harsh',
      '10 Starting Credits · Peer-to-Peer Time Exchange'
    ];

    if (introSpotlight) {
      const introScreenEl = document.getElementById('intro-screen');
      introScreenEl?.addEventListener('mousemove', (e) => {
        if (introFinished) return;
        const x = (e.clientX / window.innerWidth - 0.5) * 8;
        const y = (e.clientY / window.innerHeight - 0.5) * -8;
        introSpotlight.style.transform = `perspective(1000px) rotateX(${y.toFixed(2)}deg) rotateY(${x.toFixed(2)}deg)`;
      });
    }

    if (introWordmark) {
      const targetWord = 'SKILLSWAP';
      const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%';
      const scrambleStart = performance.now();
      const scrambleInterval = setInterval(() => {
        if (introFinished) {
          clearInterval(scrambleInterval);
          return;
        }
        const progress = Math.min(1, (performance.now() - scrambleStart) / 700);
        const lockedCount = Math.floor(progress * targetWord.length);
        introWordmark.textContent = targetWord
          .split('')
          .map((ch, idx) => (idx < lockedCount ? ch : glyphs[Math.floor(Math.random() * glyphs.length)]))
          .join('');
        if (progress >= 1) {
          introWordmark.textContent = targetWord;
          clearInterval(scrambleInterval);
        }
      }, 40);
    }

    function updateIntro(now) {
      if (introFinished) return;
      const elapsed = Math.min(DURATION_MS, now - startTime);
      const pct = Math.round((elapsed / DURATION_MS) * 100);
      const remainingSec = Math.max(0, Math.ceil((DURATION_MS - elapsed) / 1000));

      progressBar.style.width = `${pct}%`;
      if (introTelemetry) {
        introTelemetry.textContent = `SYNC ${((elapsed / DURATION_MS) * 100).toFixed(1)}%`;
      }
      if (introRingArc) {
        introRingArc.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - elapsed / DURATION_MS));
      }
      if (percentEl) percentEl.textContent = `${pct}%`;
      if (timerEl) timerEl.textContent = `${remainingSec}s`;

      if (introTickerText) {
        const pairIdx = Math.min(tickerPairs.length - 1, Math.floor(elapsed / 1250));
        introTickerText.textContent = tickerPairs[pairIdx];
      }

      if (elapsed < 1600) {
        statusText.textContent = 'Preparing your learning space...';
      } else if (elapsed < 3200) {
        statusText.textContent = 'Syncing time-credit wallet ledger...';
        if (ms1) { ms1.classList.remove('active'); ms1.classList.add('done'); }
        if (ms2) ms2.classList.add('active');
      } else if (elapsed < 4600) {
        statusText.textContent = 'Loading peer marketplace & mentors...';
        if (ms2) { ms2.classList.remove('active'); ms2.classList.add('done'); }
        if (ms3) ms3.classList.add('active');
      } else {
        statusText.textContent = 'Welcome to SkillSwap';
        if (ms3) { ms3.classList.remove('active'); ms3.classList.add('done'); }
      }

      if (elapsed < DURATION_MS) {
        global.requestAnimationFrame(updateIntro);
      } else {
        finishOnce();
      }
    }

    global.requestAnimationFrame(updateIntro);
  }

  SkillSwap.App = {
    navigateTo,
    renderAll
  };

  document.addEventListener('DOMContentLoaded', runIntroSequence);
})(window);

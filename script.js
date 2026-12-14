// ak4sh1a // Interactive Bento Engine (GPU-Accelerated & Touch-Optimized)

(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  // Shared Single Web Audio Context (Prevents multiple-context stutter/limits)
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let sharedAudioCtx = null;

  function getSharedAudioContext() {
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }

  // Pause background loops when tab is hidden
  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('is-tab-hidden', document.hidden);
  });

  // 1. Toast Notification Helper
  const toastEl = $('#toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2400);
  }

  // 2. GPU Cursor Spotlight & Cached Card Radial Glow (Desktop Pointer Only)
  function initSpotlight() {
    if (!window.matchMedia('(hover: hover)').matches) return;

    const root = document.documentElement;
    const cards = $$('.bento-card');
    let cardRects = [];
    let pointerX = window.innerWidth * 0.5;
    let pointerY = window.innerHeight * 0.5;
    let rafPending = false;

    function refreshCardRects() {
      cardRects = cards.map((card) => {
        const r = card.getBoundingClientRect();
        return { el: card, left: r.left, top: r.top };
      });
    }

    function updateGlowPositions() {
      rafPending = false;
      if (document.body.dataset.persona === 'alt' || document.body.classList.contains('modal-open')) {
        return;
      }

      root.style.setProperty('--mouse-x', `${pointerX}px`);
      root.style.setProperty('--mouse-y', `${pointerY}px`);

      for (let i = 0; i < cardRects.length; i++) {
        const item = cardRects[i];
        item.el.style.setProperty('--card-x', `${pointerX - item.left}px`);
        item.el.style.setProperty('--card-y', `${pointerY - item.top}px`);
      }
    }

    refreshCardRects();
    setTimeout(refreshCardRects, 700);
    window.addEventListener('resize', refreshCardRects, { passive: true });
    window.addEventListener('scroll', refreshCardRects, { passive: true });

    window.addEventListener(
      'pointermove',
      (e) => {
        if (document.body.dataset.persona === 'alt' || document.body.classList.contains('modal-open')) {
          return;
        }
        pointerX = e.clientX;
        pointerY = e.clientY;
        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(updateGlowPositions);
        }
      },
      { passive: true }
    );
  }

  // 3. Text Scramble Effect & Dual Account Switcher
  const SCRAMBLE_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789_#';
  let scrambleFrameId = null;

  function scrambleText(element, targetText) {
    if (!element) return;
    cancelAnimationFrame(scrambleFrameId);

    const length = targetText.length;
    let iteration = 0;
    const step = Math.max(0.45, length / 24);

    function tick() {
      let output = '';
      for (let i = 0; i < length; i++) {
        if (i < Math.floor(iteration)) {
          output += targetText[i];
        } else {
          output += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        }
      }
      element.textContent = output;

      if (iteration < length) {
        iteration += step;
        scrambleFrameId = requestAnimationFrame(tick);
      } else {
        element.textContent = targetText;
      }
    }

    scrambleFrameId = requestAnimationFrame(tick);
  }

  function initPersonaSwitcher() {
    const titleEl = $('#scrambleTitle');
    const subEl = $('#activePersonaSub');
    const avatarImg = $('#activeAvatarImg');
    const avatarFallback = $('#avatarFallback');
    const personaButtons = $$('[data-persona-btn]');
    const portalRing = $('#portalRing');

    if (!titleEl || !personaButtons.length) return;

    document.body.dataset.persona = 'main';
    scrambleText(titleEl, titleEl.dataset.text || 'ak4sh1a');

    // Preload active Mewni sky image when browser is idle so first portal open never hitches
    setTimeout(() => {
      const sky = document.body.dataset.sky || 'day';
      const img = new Image();
      img.src = `assets/mewni-${sky}.jpg`;
    }, 1200);

    let currentPersona = 'main';

    function triggerPortalTransition(targetKey, btn, event) {
      const rect = btn.getBoundingClientRect();
      const originX = rect.width > 0 ? rect.left + rect.width / 2 : (event.clientX || window.innerWidth * 0.5);
      const originY = rect.height > 0 ? rect.top + rect.height / 2 : (event.clientY || window.innerHeight * 0.5);

      document.documentElement.style.setProperty('--portal-x', `${originX}px`);
      document.documentElement.style.setProperty('--portal-y', `${originY}px`);
      document.body.dataset.persona = targetKey;

      if (portalRing) {
        portalRing.classList.remove('is-opening', 'is-closing');
        void portalRing.offsetWidth;
        portalRing.classList.add(targetKey === 'alt' ? 'is-opening' : 'is-closing');
      }
    }

    personaButtons.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();

        const targetKey = btn.dataset.personaBtn;
        if (targetKey === currentPersona) return;
        currentPersona = targetKey;

        triggerPortalTransition(targetKey, btn, e);

        const newName = btn.dataset.name || 'ak4sh1a';
        const newAvatar = btn.dataset.avatar || 'assets/av3.png';
        const newSub = btn.dataset.sub || '';

        personaButtons.forEach((item) => {
          item.classList.toggle('is-active', item.dataset.personaBtn === targetKey);
        });

        titleEl.dataset.text = newName;
        scrambleText(titleEl, newName);

        if (subEl) subEl.innerHTML = newSub;

        if (avatarImg) {
          avatarImg.style.opacity = '0.35';
          avatarImg.src = newAvatar;
          avatarImg.alt = `${newName} avatar`;
          avatarImg.style.display = 'block';
          if (avatarFallback) {
            avatarFallback.style.display = 'none';
            avatarFallback.textContent = newName.charAt(0).toUpperCase();
          }
          requestAnimationFrame(() => {
            avatarImg.style.opacity = '1';
          });
        }

        if (typeof window.__setPersonaTrack === 'function') {
          window.__setPersonaTrack(targetKey === 'alt' ? 1 : 0);
        }
      });
    });
  }

  // 4. Live Hanoi Clock (GMT+7) & Birthday Countdown (August 22)
  function initClocks() {
    const liveClockEl = $('#liveClock');
    const cdDays = $('#cdDays');
    const cdHours = $('#cdHours');
    const cdMins = $('#cdMins');
    const cdSecs = $('#cdSecs');

    const hanoiFormatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });

    const pad = (n) => String(n).padStart(2, '0');

    function getNextBirthdayUTC(nowMs) {
      const gmt7Now = new Date(nowMs + 7 * 3600 * 1000);
      const year = gmt7Now.getUTCFullYear();
      const month = gmt7Now.getUTCMonth();
      const day = gmt7Now.getUTCDate();

      let targetYear = year;
      if (month > 7 || (month === 7 && day > 22)) {
        targetYear += 1;
      }

      return Date.UTC(targetYear, 7, 22, -7, 0, 0);
    }

    function updateTimers() {
      const now = Date.now();

      const gmt7Date = new Date(now + 7 * 3600 * 1000);
      const totalMins = gmt7Date.getUTCHours() * 60 + gmt7Date.getUTCMinutes();
      let nextSky = 'night';
      if (totalMins >= 300 && totalMins < 900) {
        nextSky = 'day';
      } else if (totalMins >= 900 && totalMins < 1110) {
        nextSky = 'sunset';
      }
      if (document.body.dataset.sky !== nextSky) {
        document.body.dataset.sky = nextSky;
      }

      if (liveClockEl) {
        liveClockEl.textContent = hanoiFormatter.format(now);
      }

      if (cdDays && cdHours && cdMins && cdSecs) {
        const diff = Math.max(0, getNextBirthdayUTC(now) - now);
        const totalSeconds = Math.floor(diff / 1000);

        const days = Math.floor(totalSeconds / 86400);
        const hours = Math.floor((totalSeconds % 86400) / 3600);
        const mins = Math.floor((totalSeconds % 3600) / 60);
        const secs = totalSeconds % 60;

        cdDays.textContent = pad(days);
        cdHours.textContent = pad(hours);
        cdMins.textContent = pad(mins);
        cdSecs.textContent = pad(secs);
      }
    }

    updateTimers();
    setInterval(updateTimers, 1000);
  }

  // 5. Expandable Detail Modals + Touch Swipe-to-Dismiss
  function initModals() {
    const backdrop = $('#modalBackdrop');
    const sheet = $('#modalSheet');
    const closeBtn = $('#modalClose');
    const panels = $$('.modal-panel');
    const triggers = $$('[data-modal]');
    const secretFrame = $('#secretFrame');

    if (!backdrop || !sheet) return;

    let activePanelName = null;
    let lastFocusedEl = null;

    function openModal(panelName) {
      const targetPanel = $(`#panel-${panelName}`);
      if (!targetPanel) return;

      lastFocusedEl = document.activeElement;
      activePanelName = panelName;

      panels.forEach((p) => p.classList.remove('is-active'));
      targetPanel.classList.add('is-active');

      if (panelName === 'secret' && secretFrame && secretFrame.dataset.src) {
        secretFrame.src = secretFrame.dataset.src;
      }
      if (activePanelName === 'aim' && typeof window.stopAimSession === 'function') {
        window.stopAimSession();
      }

      sheet.scrollTop = 0;
      sheet.style.transform = '';
      backdrop.style.backgroundColor = '';

      document.body.classList.add('modal-open');
      backdrop.classList.add('is-open');
      backdrop.setAttribute('aria-hidden', 'false');

      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }

    function closeModal() {
      if (!backdrop.classList.contains('is-open')) return;

      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');

      sheet.classList.remove('is-dragging');
      sheet.style.transform = '';
      backdrop.style.backgroundColor = '';

      if (activePanelName === 'secret' && secretFrame) {
        secretFrame.src = '';
      }
      if (activePanelName === 'aim' && typeof window.stopAimSession === 'function') {
        window.stopAimSession();
      }

      activePanelName = null;
      if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
        lastFocusedEl.focus({ preventScroll: true });
      }
    }

    triggers.forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        const interactiveChild = e.target.closest('button, a, input');
        if (interactiveChild && interactiveChild !== trigger) return;
        openModal(trigger.dataset.modal);
      });

      trigger.addEventListener('keydown', (e) => {
        if (e.target !== trigger) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal(trigger.dataset.modal);
        }
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && backdrop.classList.contains('is-open')) {
        closeModal();
      }
    });

    // Touch Swipe-to-Dismiss
    let startY = 0;
    let currentY = 0;
    let startTime = 0;
    let isDragging = false;
    let dragRafPending = false;

    function renderDrag() {
      if (!isDragging) return;
      const deltaY = Math.max(0, currentY - startY);
      const progress = Math.min(1, deltaY / 320);

      sheet.style.transform = `translate3d(0, ${deltaY}px, 0)`;
      backdrop.style.backgroundColor = `rgba(4, 4, 6, ${(0.78 * (1 - progress * 0.75)).toFixed(3)})`;
      dragRafPending = false;
    }

    sheet.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) return;
        if (sheet.scrollTop > 2) return;

        startY = e.touches[0].clientY;
        currentY = startY;
        startTime = performance.now();
        isDragging = true;
      },
      { passive: true }
    );

    sheet.addEventListener(
      'touchmove',
      (e) => {
        if (!isDragging) return;
        currentY = e.touches[0].clientY;
        const deltaY = currentY - startY;

        if (deltaY <= 0) {
          if (sheet.classList.contains('is-dragging')) {
            sheet.classList.remove('is-dragging');
            sheet.style.transform = '';
            backdrop.style.backgroundColor = '';
          }
          return;
        }

        if (!sheet.classList.contains('is-dragging')) {
          sheet.classList.add('is-dragging');
        }

        if (!dragRafPending) {
          dragRafPending = true;
          requestAnimationFrame(renderDrag);
        }
      },
      { passive: true }
    );

    function endDrag() {
      if (!isDragging) return;
      isDragging = false;

      const deltaY = Math.max(0, currentY - startY);
      const elapsed = Math.max(1, performance.now() - startTime);
      const velocity = deltaY / elapsed;

      sheet.classList.remove('is-dragging');

      if (deltaY > 115 || (deltaY > 45 && velocity > 0.55)) {
        closeModal();
      } else {
        sheet.style.transform = '';
        backdrop.style.backgroundColor = '';
      }
    }

    sheet.addEventListener('touchend', endDrag, { passive: true });
    sheet.addEventListener('touchcancel', endDrag, { passive: true });
  }

  // 6. Copy Gmail Action (Bot-Safe Reconstruction)
  function initCopyEmail() {
    const copyButtons = $$('[data-copy-email]');

    copyButtons.forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const email = `${btn.dataset.u}@${btn.dataset.d}`;

        try {
          await navigator.clipboard.writeText(email);
          showToast(`Copied: ${email}`);
        } catch {
          const temp = document.createElement('textarea');
          temp.value = email;
          temp.style.position = 'fixed';
          temp.style.opacity = '0';
          document.body.appendChild(temp);
          temp.select();
          document.execCommand('copy');
          document.body.removeChild(temp);
          showToast(`Copied: ${email}`);
        }
      });
    });
  }

  // 7. Single-Track-Per-Persona Vinyl Player & Short Circular Spectrum
  function initVinylPlayer() {
    const audio = $('#bgAudioPlayer');
    if (!audio) return;

    const PERSONA_TRACKS = [
      {
        title: 'Minor Falls',
        artist: 'Pepitos',
        src: encodeURI('assets/Minor Falls - Pepitos.mp3'),
        cover: 'assets/av3.png'
      },
      {
        title: 'Someone Special',
        artist: 'tomatoism',
        src: encodeURI('assets/Someone Special - tomatoism.mp3'),
        cover: 'assets/acacyacyacyacyacyacyacyacyacyann.jpg'
      }
    ];

    const barTitle = $('#barTrackTitle');
    const barArtist = $('#barTrackArtist');
    const barPlayBtn = $('#barPlayBtn');
    const barVolumeSlider = $('#barVolumeSlider');
    const miniDisc = $('#miniDisc');
    const miniDiscArt = $('#miniDiscArt');

    const modalTitle = $('#modalTrackTitle');
    const modalArtist = $('#modalTrackArtist');
    const vinylDisc = $('#vinylDisc');
    const vinylCover = $('#vinylCoverImg');
    const seekSlider = $('#deckSeekSlider');
    const curTimeEl = $('#deckCurrentTime');
    const durTimeEl = $('#deckDuration');
    const deckPlayBtn = $('#deckPlayBtn');
    const deckPrevBtn = $('#deckPrevBtn');
    const deckNextBtn = $('#deckNextBtn');
    const deckLoopBtn = $('#deckLoopBtn');
    const deckVolumeSlider = $('#deckVolumeSlider');
    const playlistEl = $('#deckPlaylist');
    const canvas = $('#spectrumCanvas');
    const ctx = canvas ? canvas.getContext('2d') : null;

    let currentIndex = 0;
    let loadedTrackIndex = -1;
    let analyser = null;
    let dataArray = null;
    let graphConnected = false;
    let rafId = null;
    let isPlayPending = false;
    let lastToggleAt = 0;
    let switchGen = 0;

    if (playlistEl) {
      playlistEl.innerHTML = '';
      playlistEl.style.display = 'none';
    }
    if (deckPrevBtn) deckPrevBtn.style.display = 'none';
    if (deckNextBtn) deckNextBtn.style.display = 'none';

    audio.loop = true;
    if (deckLoopBtn) deckLoopBtn.classList.add('is-active');

    function fmtTime(sec) {
      if (!Number.isFinite(sec) || sec < 0) return '0:00';
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${m}:${s < 10 ? '0' : ''}${s}`;
    }

    function syncPlayState(isPlaying) {
      [barPlayBtn, deckPlayBtn].forEach((btn) => {
        if (!btn) return;
        const playIcon = $('.icon-play', btn);
        const pauseIcon = $('.icon-pause', btn);
        if (playIcon) playIcon.style.display = isPlaying ? 'none' : 'block';
        if (pauseIcon) pauseIcon.style.display = isPlaying ? 'block' : 'none';
      });
      if (miniDisc) miniDisc.classList.toggle('is-spinning', isPlaying);
      if (vinylDisc) vinylDisc.classList.toggle('is-spinning', isPlaying);
    }

    function syncVolume(val) {
      const clamped = Math.min(1, Math.max(0, Number(val)));
      audio.volume = clamped;
      if (barVolumeSlider) barVolumeSlider.value = String(clamped);
      if (deckVolumeSlider) deckVolumeSlider.value = String(clamped);
    }

    function selectPersonaTrack(index) {
      switchGen += 1;
      currentIndex = (index + PERSONA_TRACKS.length) % PERSONA_TRACKS.length;
      const track = PERSONA_TRACKS[currentIndex];

      isPlayPending = false;
      audio.pause();
      loadedTrackIndex = -1;

      if (barTitle) barTitle.textContent = track.title;
      if (barArtist) barArtist.textContent = track.artist;
      if (modalTitle) modalTitle.textContent = track.title;
      if (modalArtist) modalArtist.textContent = track.artist;
      if (miniDiscArt) miniDiscArt.src = track.cover;
      if (vinylCover) vinylCover.src = track.cover;
      if (seekSlider) seekSlider.value = '0';
      if (curTimeEl) curTimeEl.textContent = '0:00';
      if (durTimeEl) durTimeEl.textContent = '0:00';

      syncPlayState(false);
      drawSpectrumFrame(false);
    }

    function setupAudioGraph() {
      if (graphConnected || !ctx) return;
      try {
        const audioCtx = getSharedAudioContext();
        if (!audioCtx) return;
        const source = audioCtx.createMediaElementSource(audio);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.8;
        source.connect(analyser);
        analyser.connect(audioCtx.destination);
        dataArray = new Uint8Array(analyser.frequencyBinCount);
        graphConnected = true;
      } catch {
        analyser = null;
      }
    }

    function drawSpectrumFrame(isActive) {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const innerRadius = 88;
      const minBarLen = 2;
      const maxBarLen = 11;
      const bars = 56;
      const halfQuad = bars / 4;

      if (isActive && analyser) {
        analyser.getByteFrequencyData(dataArray);
      }

      const bandValues = new Float32Array(halfQuad);
      for (let b = 0; b < halfQuad; b++) {
        if (isActive && dataArray) {
          const binIndex = Math.min(dataArray.length - 1, b + 2);
          const raw = dataArray[binIndex] / 255;
          const trebleBoost = 1 + (b / (halfQuad - 1)) * 0.95;
          bandValues[b] = Math.min(1, Math.pow(raw, 0.78) * trebleBoost);
        } else {
          bandValues[b] = 0;
        }
      }

      const smoothValues = new Float32Array(halfQuad);
      for (let b = 0; b < halfQuad; b++) {
        const prev = bandValues[Math.max(0, b - 1)];
        const curr = bandValues[b];
        const next = bandValues[Math.min(halfQuad - 1, b + 1)];
        smoothValues[b] = prev * 0.25 + curr * 0.5 + next * 0.25;
      }

      const isMewni = document.body.dataset.persona === 'alt';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';

      for (let i = 0; i < bars; i++) {
        const posInHalf = i % (halfQuad * 2);
        const bandIdx = posInHalf < halfQuad ? posInHalf : halfQuad * 2 - 1 - posInHalf;
        const barLen = minBarLen + smoothValues[bandIdx] * maxBarLen;
        const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;

        ctx.strokeStyle = isMewni
          ? `hsl(${Math.round((i / bars) * 360)}, 90%, 68%)`
          : '#b482e6';

        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * innerRadius, cy + Math.sin(angle) * innerRadius);
        ctx.lineTo(cx + Math.cos(angle) * (innerRadius + barLen), cy + Math.sin(angle) * (innerRadius + barLen));
        ctx.stroke();
      }
    }

    function spectrumLoop() {
      if (audio.paused || document.hidden) {
        rafId = null;
        if (audio.paused) drawSpectrumFrame(false);
        return;
      }
      // Only draw spectrum when Audio modal is actually visible
      const audioPanel = $('#panel-audio');
      if (audioPanel && audioPanel.classList.contains('is-active')) {
        drawSpectrumFrame(true);
      }
      rafId = requestAnimationFrame(spectrumLoop);
    }

    async function playAudio(gen = switchGen) {
      if (isPlayPending) return;
      isPlayPending = true;
      syncPlayState(true);

      try {
        const track = PERSONA_TRACKS[currentIndex];
        if (loadedTrackIndex !== currentIndex) {
          audio.src = track.src;
          loadedTrackIndex = currentIndex;
        }

        setupAudioGraph();
        getSharedAudioContext();

        await audio.play();
        isPlayPending = false;

        if (gen !== switchGen) {
          audio.pause();
          syncPlayState(false);
          return;
        }

        syncPlayState(true);
        if (!rafId) {
          rafId = requestAnimationFrame(spectrumLoop);
        }
      } catch (err) {
        isPlayPending = false;
        syncPlayState(false);
        if (err && err.name !== 'AbortError') {
          showToast('Check MP3 file in assets/');
        }
      }
    }

    function togglePlay(e) {
      if (e) e.stopPropagation();

      const now = performance.now();
      if (now - lastToggleAt < 140) return;
      lastToggleAt = now;

      if (isPlayPending) return;

      if (audio.paused) {
        playAudio();
      } else {
        audio.pause();
        syncPlayState(false);
      }
    }

    window.__setPersonaTrack = (targetIdx) => {
      if (targetIdx === currentIndex) return;
      selectPersonaTrack(targetIdx);
    };

    [barPlayBtn, deckPlayBtn].forEach((btn) => btn && btn.addEventListener('click', togglePlay));

    if (deckLoopBtn) {
      deckLoopBtn.addEventListener('click', () => {
        audio.loop = !audio.loop;
        deckLoopBtn.classList.toggle('is-active', audio.loop);
        showToast(audio.loop ? 'Loop enabled' : 'Loop disabled');
      });
    }

    [barVolumeSlider, deckVolumeSlider].forEach((slider) => {
      if (!slider) return;
      slider.addEventListener('click', (e) => e.stopPropagation());
      slider.addEventListener('input', (e) => {
        e.stopPropagation();
        syncVolume(slider.value);
      });
    });

    if (seekSlider) {
      seekSlider.addEventListener('input', () => {
        if (audio.duration) {
          audio.currentTime = (Number(seekSlider.value) / 100) * audio.duration;
        }
      });
    }

    audio.addEventListener('timeupdate', () => {
      const cur = audio.currentTime || 0;
      const dur = audio.duration || 0;
      if (seekSlider) seekSlider.value = dur > 0 ? String((cur / dur) * 100) : '0';
      if (curTimeEl) curTimeEl.textContent = fmtTime(cur);
      if (durTimeEl) durTimeEl.textContent = fmtTime(dur);
    });

    audio.addEventListener('ended', () => {
      if (!audio.loop) {
        audio.pause();
        audio.currentTime = 0;
        syncPlayState(false);
        drawSpectrumFrame(false);
      }
    });

    syncVolume(0.75);
    selectPersonaTrack(0);
  }

  // 8. Aim Trainer Mini (3-Target Gridshot with Zero-Delay Pointer Input)
  function initAimTrainer() {
    const arena = $('#aimArena');
    const overlay = $('#aimOverlay');
    const startBtn = $('#aimStartBtn');
    const timeEl = $('#aimTime');
    const hitsEl = $('#aimHits');
    const accEl = $('#aimAcc');
    const paceEl = $('#aimPace');
    const resultTitle = $('#aimResultTitle');
    const resultSub = $('#aimResultSub');
    const cardBestEl = $('#aimCardBest');

    if (!arena || !startBtn) return;

    const SESSION_SECONDS = 15.0;
    const TARGET_COUNT = 3;
    const STORAGE_KEY = 'ak4sh1a_aim_best';

    let bestHits = Number(localStorage.getItem(STORAGE_KEY)) || 0;
    if (cardBestEl && bestHits > 0) {
      cardBestEl.textContent = `Best: ${bestHits} hits`;
    }

    let isRunning = false;
    let hits = 0;
    let shots = 0;
    let startTime = 0;
    let timerInterval = null;
    let activePositions = [];

    function spawnTarget(slotIndex) {
      const target = document.createElement('button');
      target.type = 'button';
      target.className = 'aim-target';
      target.setAttribute('aria-label', 'Target orb');

      let x = 50;
      let y = 50;
      for (let attempt = 0; attempt < 20; attempt++) {
        const candX = 14 + Math.random() * 72;
        const candY = 16 + Math.random() * 68;
        const tooClose = activePositions.some(
          (pos, idx) => idx !== slotIndex && pos && Math.hypot(pos.x - candX, pos.y - candY) < 20
        );
        if (!tooClose) {
          x = candX;
          y = candY;
          break;
        }
      }

      activePositions[slotIndex] = { x, y };
      target.style.left = `${x}%`;
      target.style.top = `${y}%`;

      target.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        if (!isRunning) return;

        hits += 1;
        shots += 1;
        updateHUD();
        target.remove();
        spawnTarget(slotIndex);
      });

      arena.appendChild(target);
    }

    function updateHUD() {
      if (hitsEl) hitsEl.textContent = String(hits);
      const accuracy = shots > 0 ? Math.round((hits / shots) * 100) : 100;
      if (accEl) accEl.textContent = `${accuracy}%`;

      if (paceEl) {
        if (hits > 0) {
          const elapsedMs = Math.max(1, performance.now() - startTime);
          paceEl.textContent = `${Math.round(elapsedMs / hits)} ms`;
        } else {
          paceEl.textContent = '-- ms';
        }
      }
    }

    function clearTargets() {
      $$('.aim-target', arena).forEach((el) => el.remove());
      activePositions = [];
    }

    function finishSession(aborted = false) {
      isRunning = false;
      clearInterval(timerInterval);
      clearTargets();

      if (overlay) overlay.classList.remove('is-hidden');
      if (aborted) {
        if (timeEl) timeEl.textContent = `${SESSION_SECONDS.toFixed(1)}s`;
        return;
      }

      const accuracy = shots > 0 ? Math.round((hits / shots) * 100) : 100;
      const isNewRecord = hits > bestHits;
      if (isNewRecord) {
        bestHits = hits;
        localStorage.setItem(STORAGE_KEY, String(bestHits));
        if (cardBestEl) cardBestEl.textContent = `Best: ${bestHits} hits`;
      }

      if (resultTitle) {
        resultTitle.textContent = isNewRecord ? `New Record: ${hits} Hits!` : `Score: ${hits} Hits`;
      }
      if (resultSub) {
        resultSub.textContent = `Accuracy: ${accuracy}% • Personal Best: ${bestHits} hits`;
      }
      startBtn.textContent = 'Play Again';
    }

    window.stopAimSession = () => finishSession(true);

    arena.addEventListener('pointerdown', (e) => {
      if (!isRunning) return;
      if (e.target === arena) {
        shots += 1;
        updateHUD();
      }
    });

    startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      clearTargets();

      hits = 0;
      shots = 0;
      isRunning = true;
      startTime = performance.now();

      if (overlay) overlay.classList.add('is-hidden');
      if (timeEl) timeEl.textContent = `${SESSION_SECONDS.toFixed(1)}s`;
      updateHUD();

      for (let i = 0; i < TARGET_COUNT; i++) {
        spawnTarget(i);
      }

      clearInterval(timerInterval);
      timerInterval = setInterval(() => {
        const elapsed = (performance.now() - startTime) / 1000;
        const remaining = Math.max(0, SESSION_SECONDS - elapsed);
        if (timeEl) timeEl.textContent = `${remaining.toFixed(1)}s`;

        if (remaining <= 0) {
          finishSession(false);
        }
      }, 50);
    });
  }

  // 9. Mewni Creatures Interaction (Laser Puppy + Hardware-Accelerated Drag & Drop)
  function initMewniCreatures() {
    const puppyBtn = $('#laserPuppy');
    if (puppyBtn) {
      let laserTimer = null;

      function playLaserSfx() {
        const ctx = getSharedAudioContext();
        if (!ctx) return;

        try {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(1250, now);
          osc.frequency.exponentialRampToValueAtTime(260, now + 0.16);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.075, now + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.17);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now);
          osc.stop(now + 0.18);
        } catch (_) {}
      }

      puppyBtn.addEventListener('click', (e) => {
        if (e) e.stopPropagation();
        if (document.body.dataset.persona !== 'alt') return;

        puppyBtn.classList.remove('is-firing');
        void puppyBtn.offsetWidth;
        puppyBtn.classList.add('is-firing');

        playLaserSfx();

        clearTimeout(laserTimer);
        laserTimer = setTimeout(() => {
          puppyBtn.classList.remove('is-firing');
        }, 450);
      });
    }

    const decorLayer = $('.mewni-creatures-layer');
    if (!decorLayer) return;

    const ornaments = Array.from(decorLayer.children);
    let topZ = 20;
    let cloudySquintTimer = null;

    function triggerCloudySquint(cloudyEl, holdOpen) {
      cloudyEl.classList.add('is-squinting');
      clearTimeout(cloudySquintTimer);
      if (!holdOpen) {
        cloudySquintTimer = setTimeout(() => {
          cloudyEl.classList.remove('is-squinting');
        }, 1100);
      }
    }

    ornaments.forEach((el) => {
      let curX = 0;
      let curY = 0;
      let nextX = 0;
      let nextY = 0;
      let startX = 0;
      let startY = 0;
      let originLeft = 0;
      let originTop = 0;
      let itemW = 0;
      let itemH = 0;
      let activePointerId = null;
      const isCloudy = el.classList.contains('mewni-cloudy');

      el.addEventListener('pointerdown', (e) => {
        if (document.body.dataset.persona !== 'alt') return;
        if (e.button !== 0 && e.pointerType === 'mouse') return;

        e.stopPropagation();
        activePointerId = e.pointerId;
        el.setPointerCapture(e.pointerId);

        decorLayer.classList.add('is-elevated');
        el.style.zIndex = String(++topZ);
        el.classList.add('is-dragging');

        if (isCloudy) {
          triggerCloudySquint(el, true);
        }

        const rect = el.getBoundingClientRect();
        itemW = rect.width;
        itemH = rect.height;
        originLeft = rect.left - curX;
        originTop = rect.top - curY;
        startX = e.clientX;
        startY = e.clientY;
      });

      el.addEventListener('pointermove', (e) => {
        if (activePointerId !== e.pointerId) return;

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        const minX = -originLeft;
        const maxX = Math.max(minX, window.innerWidth - itemW - originLeft);
        const minY = -originTop;
        const maxY = Math.max(minY, window.innerHeight - itemH - originTop);

        nextX = Math.min(maxX, Math.max(minX, curX + dx));
        nextY = Math.min(maxY, Math.max(minY, curY + dy));

        el.style.translate = `${nextX}px ${nextY}px`;
      });

      function endDrag(e) {
        if (activePointerId !== e.pointerId) return;
        activePointerId = null;

        curX = nextX;
        curY = nextY;

        el.classList.remove('is-dragging');
        if (el.hasPointerCapture(e.pointerId)) {
          el.releasePointerCapture(e.pointerId);
        }

        if (isCloudy) {
          triggerCloudySquint(el, false);
        }
      }

      el.addEventListener('pointerup', endDrag);
      el.addEventListener('pointercancel', endDrag);
    });
  }

  // 10. Bento Cards Magic Book Ornaments (Module 3.5 - Clean Version)
  function initBentoMewniDecor() {
    const cards = Array.from(document.querySelectorAll('.bento-grid > .bento-card'));
    if (!cards.length) return;

    const suitWatermarks = [
      '<svg viewBox="0 0 32 32"><path d="M16 28 C16 28 3 19 3 10.5 C3 6.5 6.2 4 10 4 C12.8 4 15 5.6 16 7.8 C17 5.6 19.2 4 22 4 C25.8 4 29 6.5 29 10.5 C29 19 16 28 16 28 Z" fill="#ff5ca8"/></svg>',
      '<svg viewBox="0 0 32 32"><polygon points="16,2 20,11 30,12 22.5,19 24.5,29 16,24 7.5,29 9.5,19 2,12 12,11" fill="#f4a261"/></svg>',
      '<svg viewBox="0 0 32 32"><path d="M16 26 C16 26 5 18 5 11 C5 7.5 7.8 5 11 5 C13.2 5 15.1 6.3 16 8.2 C16.9 6.3 18.8 5 21 5 C24.2 5 27 7.5 27 11 C27 18 16 26 16 26 Z" fill="#4ea8de"/></svg>',
      '<svg viewBox="0 0 32 32"><path d="M21 4 A12 12 0 1 0 28 22 A9.5 9.5 0 1 1 21 4 Z" fill="#9d4edd"/></svg>',
      '<svg viewBox="0 0 32 32"><path d="M16 3 C16 3 4 14 4 20.5 C4 24 6.8 26.5 10.2 26.5 C12.5 26.5 14.3 25.2 15 23.5 L13.5 29 L18.5 29 L17 23.5 C17.7 25.2 19.5 26.5 21.8 26.5 C25.2 26.5 28 24 28 20.5 C28 14 16 3 16 3 Z" fill="#7b2cbf"/></svg>',
      '<svg viewBox="0 0 32 32"><polygon points="16,2 28,16 16,30 4,16" fill="#ff758f"/></svg>',
      '<svg viewBox="0 0 32 32"><path d="M16 1 Q19 13 31 16 Q19 19 16 31 Q13 19 1 16 Q13 13 16 1 Z" fill="#0096c7"/></svg>',
      '<svg viewBox="0 0 32 32"><path d="M16 4 C12.5 4 10 6.5 10 9.8 C10 11.4 10.7 12.8 11.8 13.8 C8.8 13.5 6 15.8 6 19 C6 22.2 8.6 24.6 11.8 24.6 C13.4 24.6 14.7 23.9 15.3 22.9 L14 29 L18 29 L16.7 22.9 C17.3 23.9 18.6 24.6 20.2 24.6 C23.4 24.6 26 22.2 26 19 C26 15.8 23.2 13.5 20.2 13.8 C21.3 12.8 22 11.4 22 9.8 C22 6.5 19.5 4 16 4 Z" fill="#d63384"/></svg>',
      '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="none" stroke="#ff5ca8" stroke-width="3"/><circle cx="16" cy="16" r="4" fill="#ff5ca8"/></svg>'
    ];

    cards.forEach((card, idx) => {
      const deco = document.createElement('div');
      deco.className = 'mewni-card-deco';
      deco.setAttribute('aria-hidden', 'true');
      deco.innerHTML = `
        <div class="mewni-inner-border"></div>
        <div class="mewni-holo-sheen"></div>
        <div class="mewni-suit-watermark">${suitWatermarks[idx] || suitWatermarks[0]}</div>
      `;
      card.prepend(deco);
    });

    if (cards[5]) {
      const note = document.createElement('div');
      note.className = 'mewni-spell-sticky';
      note.textContent = '✦ Spell in progress...';
      cards[5].appendChild(note);
    }

    if (cards[7]) {
      const firstSvg = cards[7].querySelector('svg');
      if (firstSvg) {
        cards[7].classList.add('has-crystal-lock');
        const crystalLock = document.createElement('div');
        crystalLock.className = 'mewni-crystal-lock';
        crystalLock.setAttribute('aria-hidden', 'true');
        crystalLock.innerHTML = `
          <svg viewBox="0 0 36 36" width="34" height="34">
            <path d="M12 15 V11 A6 6 0 0 1 24 11 V15" fill="none" stroke="#d97706" stroke-width="2.6" stroke-linecap="round"/>
            <rect x="7" y="14" width="22" height="17" rx="5" fill="#ffd166" stroke="#b45309" stroke-width="2"/>
            <ellipse cx="18" cy="22.5" rx="6.5" ry="4.2" fill="#fff5fa" stroke="#9d174d" stroke-width="1.4"/>
            <circle cx="18" cy="22.5" r="2.4" fill="#ff5ca8"/>
            <circle cx="17.2" cy="21.7" r="0.8" fill="#ffffff"/>
          </svg>
        `;
        firstSvg.parentElement.insertBefore(crystalLock, firstSvg);
      }
    }

    if (cards[8]) {
      const deckCard = cards[8];
      const coverImg = deckCard.querySelector('img');
      if (coverImg && coverImg.parentElement) {
        const coverWrap = coverImg.parentElement;
        if (getComputedStyle(coverWrap).position === 'static') {
          coverWrap.style.position = 'relative';
        }
        const wandArm = document.createElement('div');
        wandArm.className = 'mewni-wand-tonearm';
        wandArm.setAttribute('aria-hidden', 'true');
        wandArm.innerHTML = `
          <svg viewBox="0 0 36 36" width="32" height="32">
            <line x1="27" y1="7" x2="11" y2="25" stroke="#d97706" stroke-width="2.6" stroke-linecap="round"/>
            <circle cx="27" cy="7" r="3.5" fill="#ffd166" stroke="#b45309" stroke-width="1.4"/>
            <polygon points="10,19 12,23 16,25 12,27 10,31 8,27 4,25 8,23" fill="#ff5ca8" stroke="#9d174d" stroke-width="1.2"/>
          </svg>
        `;
        coverWrap.appendChild(wandArm);
      }

      const audioEl = document.querySelector('audio');
      if (audioEl) {
        const syncVinyl = () => {
          deckCard.classList.toggle('is-vinyl-spinning', !audioEl.paused);
        };
        audioEl.addEventListener('play', syncVinyl);
        audioEl.addEventListener('pause', syncVinyl);
        audioEl.addEventListener('ended', syncVinyl);
        syncVinyl();
      }
    }
  }

  // 11. Royal Magic Wand Cursor, Canvas Stardust & Spell Charge FX (Module 4)
  function initMewniWandFX() {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasFinePointer = window.matchMedia('(hover: hover)').matches;

    const canvas = document.createElement('canvas');
    canvas.className = 'mewni-fx-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = 1;
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    function resizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    const wandCursor = document.createElement('div');
    wandCursor.className = 'mewni-wand-cursor';
    wandCursor.setAttribute('aria-hidden', 'true');
    wandCursor.innerHTML = `
      <div class="mewni-wand-inner" id="mewniWandInner">
        <svg viewBox="0 0 56 56" width="52" height="52" overflow="visible">
          <g class="mewni-wand-halo">
            <circle cx="16" cy="16" r="12" fill="none" stroke="#ff5ca8" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.9" />
          </g>
          <g fill="#ffffff" stroke="#1e1b4b" stroke-width="1.2" stroke-linejoin="round">
            <polygon points="16,2 18,9.5 16,11.5 14,9.5" />
            <polygon points="16,30 18,22.5 16,20.5 14,22.5" />
            <polygon points="2,16 9.5,14 11.5,16 9.5,18" />
            <polygon points="30,16 22.5,14 20.5,16 22.5,18" />
          </g>
          <circle cx="16" cy="16" r="2.2" fill="#72efdd" stroke="#1e1b4b" stroke-width="1.1" />
        </svg>
      </div>
    `;
    document.body.appendChild(wandCursor);
    const wandInner = $('#mewniWandInner', wandCursor);

    const PALETTE = ['#ffd166', '#ff5ca8', '#72efdd', '#e0aaff', '#ffffff', '#ff85c0'];
    const MAX_PARTICLES = 110;
    const particles = [];

    let rafId = null;
    let mouseX = -100;
    let mouseY = -100;
    let prevTrailX = -100;
    let prevTrailY = -100;
    let tiltAngle = 0;
    let targetTilt = 0;
    let isCharging = false;
    let chargeStart = 0;
    let lastChargeSpawn = 0;

    function pushParticle(p) {
      if (particles.length >= MAX_PARTICLES) {
        particles.shift();
      }
      particles.push(p);
      ensureLoop();
    }

    function spawnStardust(x, y, speedFactor = 1) {
      if (prefersReducedMotion || document.hidden) return;
      const types = ['star', 'dot', 'heart'];
      const type = types[Math.floor(Math.random() * types.length)];
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.25 + Math.random() * 0.75) * Math.min(1.8, speedFactor);

      pushParticle({
        type,
        x: x + (Math.random() * 6 - 3),
        y: y + (Math.random() * 6 - 3),
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd + 0.35,
        gravity: 0.015,
        drag: 0.96,
        size: type === 'dot' ? 2.4 + Math.random() * 2 : 4.5 + Math.random() * 3.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.08,
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        life: 0,
        maxLife: 24 + Math.floor(Math.random() * 16)
      });
    }

    function spawnBurst(x, y, isSuper = false) {
      if (document.body.dataset.persona !== 'alt' || document.hidden) return;

      pushParticle({
        type: 'ring',
        x,
        y,
        radius: 6,
        maxRadius: isSuper ? 86 : 46,
        color: '#ff758f',
        life: 0,
        maxLife: isSuper ? 32 : 22
      });

      if (isSuper) {
        pushParticle({
          type: 'ring',
          x,
          y,
          radius: 2,
          maxRadius: 62,
          color: '#72efdd',
          life: 0,
          maxLife: 28
        });
      }

      if (prefersReducedMotion) return;

      const count = isSuper ? 20 : 9;
      for (let i = 0; i < count; i++) {
        const baseAngle = (Math.PI * 2 * i) / count;
        const angle = baseAngle + (Math.random() * 0.28 - 0.14);
        const speed = isSuper
          ? 2.4 + Math.random() * 3.8
          : 1.6 + Math.random() * 2.4;
        const type = i % 3 === 0 ? 'heart' : i % 2 === 0 ? 'star' : 'dot';

        pushParticle({
          type,
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 0.025,
          drag: 0.94,
          size: type === 'dot' ? 3 + Math.random() * 2.5 : (isSuper ? 6.5 : 5.2) + Math.random() * 3.5,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.14,
          color: PALETTE[i % PALETTE.length],
          life: 0,
          maxLife: (isSuper ? 40 : 28) + Math.floor(Math.random() * 12)
        });
      }
    }

    function spawnChargeConverge(x, y) {
      if (prefersReducedMotion || document.hidden) return;
      const angle = Math.random() * Math.PI * 2;
      const dist = 34 + Math.random() * 18;
      const sx = x + Math.cos(angle) * dist;
      const sy = y + Math.sin(angle) * dist;

      pushParticle({
        type: 'dot',
        x: sx,
        y: sy,
        vx: (x - sx) * 0.09,
        vy: (y - sy) * 0.09,
        gravity: 0,
        drag: 0.98,
        size: 2.8 + Math.random() * 2,
        rot: 0,
        vRot: 0,
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        life: 0,
        maxLife: 14
      });
    }

    function drawSparkleStar(x, y, r, rot, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;

      const inner = r * 0.28;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(inner, -inner, r, 0);
      ctx.quadraticCurveTo(inner, inner, 0, r);
      ctx.quadraticCurveTo(-inner, inner, -r, 0);
      ctx.quadraticCurveTo(-inner, -inner, 0, -r);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawHeart(x, y, r, rot, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;

      const s = r * 0.11;
      ctx.beginPath();
      ctx.moveTo(0, 3 * s);
      ctx.bezierCurveTo(-5 * s, -2 * s, -9 * s, 2 * s, 0, 8 * s);
      ctx.bezierCurveTo(9 * s, 2 * s, 5 * s, -2 * s, 0, 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function tick(now) {
      if (document.body.dataset.persona !== 'alt' || document.hidden) {
        particles.length = 0;
        ctx.clearRect(0, 0, viewW, viewH);
        rafId = null;
        return;
      }

      if (hasFinePointer && wandInner) {
        tiltAngle += (targetTilt - tiltAngle) * 0.22;
        targetTilt *= 0.85;
        wandCursor.style.transform = `translate3d(${mouseX - 16}px, ${mouseY - 16}px, 0)`;
        wandInner.style.transform = `rotate(${tiltAngle.toFixed(2)}deg)`;
      }

      if (isCharging) {
        const heldMs = now - chargeStart;
        if (heldMs > 160 && hasFinePointer) {
          wandCursor.classList.add('is-charging');
        }
        if (heldMs > 140 && now - lastChargeSpawn > 36) {
          lastChargeSpawn = now;
          spawnChargeConverge(mouseX, mouseY);
        }
      }

      ctx.clearRect(0, 0, viewW, viewH);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }

        const t = p.life / p.maxLife;
        const alpha = 1 - t * t;

        if (p.type === 'ring') {
          const easeOut = 1 - Math.pow(1 - t, 3);
          const curR = p.radius + (p.maxRadius - p.radius) * easeOut;
          ctx.save();
          ctx.globalAlpha = alpha * 0.85;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2.2 * (1 - t * 0.6);
          ctx.beginPath();
          ctx.arc(p.x, p.y, curR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          continue;
        }

        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;

        const scale = t < 0.2 ? 0.5 + (t / 0.2) * 0.5 : 1 - (t - 0.2) * 0.45;
        const r = p.size * Math.max(0.1, scale);

        if (p.type === 'star') {
          drawSparkleStar(p.x, p.y, r, p.rot, p.color, alpha);
        } else if (p.type === 'heart') {
          drawHeart(p.x, p.y, r, p.rot, p.color, alpha);
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (particles.length > 0 || isCharging || Math.abs(tiltAngle) > 0.08) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function ensureLoop() {
      if (!rafId && document.body.dataset.persona === 'alt' && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    }

    if (hasFinePointer) {
      window.addEventListener(
        'pointermove',
        (e) => {
          if (document.body.dataset.persona !== 'alt') return;

          const nx = e.clientX;
          const ny = e.clientY;

          if (mouseX < 0) {
            mouseX = prevTrailX = nx;
            mouseY = prevTrailY = ny;
          }

          const dx = nx - mouseX;
          mouseX = nx;
          mouseY = ny;

          targetTilt = Math.max(-18, Math.min(18, dx * 0.55));

          if (!wandCursor.classList.contains('is-visible')) {
            wandCursor.classList.add('is-visible');
          }

          const interactive = e.target.closest('button, a, input, [role="button"], .mewni-creatures-layer > *');
          wandCursor.classList.toggle('is-hovering', Boolean(interactive));

          const dist = Math.hypot(nx - prevTrailX, ny - prevTrailY);
          if (dist >= 16) {
            const steps = Math.min(3, Math.floor(dist / 16));
            for (let s = 1; s <= steps; s++) {
              const ratio = s / steps;
              const ix = prevTrailX + (nx - prevTrailX) * ratio;
              const iy = prevTrailY + (ny - prevTrailY) * ratio;
              spawnStardust(ix, iy, dist / 24);
            }
            prevTrailX = nx;
            prevTrailY = ny;
          }

          ensureLoop();
        },
        { passive: true }
      );

      document.addEventListener('pointerleave', () => {
        wandCursor.classList.remove('is-visible');
      });
    }

    window.addEventListener(
      'pointerdown',
      (e) => {
        if (document.body.dataset.persona !== 'alt') return;
        if (e.button !== 0 && e.pointerType === 'mouse') return;

        mouseX = prevTrailX = e.clientX;
        mouseY = prevTrailY = e.clientY;
        isCharging = true;
        chargeStart = performance.now();

        if (hasFinePointer && e.pointerType !== 'touch') {
          wandCursor.classList.add('is-visible', 'is-casting');
        }
        ensureLoop();
      },
      { passive: true }
    );

    function releaseCast(e) {
      if (!isCharging) return;
      const heldMs = performance.now() - chargeStart;
      isCharging = false;

      if (hasFinePointer) {
        wandCursor.classList.remove('is-casting', 'is-charging');
      }

      if (document.body.dataset.persona === 'alt') {
        const cx = typeof e.clientX === 'number' ? e.clientX : mouseX;
        const cy = typeof e.clientY === 'number' ? e.clientY : mouseY;
        spawnBurst(cx, cy, heldMs >= 320);
      }
    }

    window.addEventListener('pointerup', releaseCast, { passive: true });
    window.addEventListener('pointercancel', releaseCast, { passive: true });

    const personaObserver = new MutationObserver(() => {
      if (document.body.dataset.persona !== 'alt') {
        isCharging = false;
        particles.length = 0;
        ctx.clearRect(0, 0, viewW, viewH);
        wandCursor.classList.remove('is-visible', 'is-hovering', 'is-casting', 'is-charging');
      }
    });
    personaObserver.observe(document.body, { attributes: true, attributeFilter: ['data-persona'] });
  }

  // 12. 0 KB Web Audio Synth & "Dip Down" Avatar Hold (Module 5)
  function initDipDownAndSynthFX() {
    let chargeNodes = null;

    function playMainClick() {
      const ctx = getSharedAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.042);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    function playMagicArpeggio(isDipDown = false) {
      const ctx = getSharedAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const notes = isDipDown
        ? [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98, 2093.00]
        : [587.33, 739.99, 880.00, 1174.66, 1479.98];

      const step = isDipDown ? 0.052 : 0.058;
      const duration = isDipDown ? 0.68 : 0.48;

      notes.forEach((freq, idx) => {
        const start = now + idx * step;

        const oscMain = ctx.createOscillator();
        const gainMain = ctx.createGain();
        oscMain.type = 'sine';
        oscMain.frequency.setValueAtTime(freq, start);

        gainMain.gain.setValueAtTime(0.0001, start);
        gainMain.gain.linearRampToValueAtTime(isDipDown ? 0.11 : 0.085, start + 0.015);
        gainMain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

        oscMain.connect(gainMain);
        gainMain.connect(ctx.destination);
        oscMain.start(start);
        oscMain.stop(start + duration + 0.02);

        const oscBell = ctx.createOscillator();
        const gainBell = ctx.createGain();
        oscBell.type = 'triangle';
        oscBell.frequency.setValueAtTime(freq * 2, start);

        gainBell.gain.setValueAtTime(0.0001, start);
        gainBell.gain.linearRampToValueAtTime(isDipDown ? 0.032 : 0.022, start + 0.01);
        gainBell.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.65);

        oscBell.connect(gainBell);
        gainBell.connect(ctx.destination);
        oscBell.start(start);
        oscBell.stop(start + duration * 0.7);
      });
    }

    function startChargeTone() {
      const ctx = getSharedAudioContext();
      if (!ctx) return;
      stopChargeTone();

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(523.25, now + 1.5);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.035, now + 1.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);

      chargeNodes = { osc, gain };
    }

    function stopChargeTone() {
      if (!chargeNodes || !sharedAudioCtx) return;
      try {
        const now = sharedAudioCtx.currentTime;
        chargeNodes.gain.gain.cancelScheduledValues(now);
        chargeNodes.gain.gain.setValueAtTime(Math.max(chargeNodes.gain.gain.value, 0.0001), now);
        chargeNodes.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
        chargeNodes.osc.stop(now + 0.07);
      } catch (_) {}
      chargeNodes = null;
    }

    let lastPersona = document.body.dataset.persona || 'main';
    const personaObserver = new MutationObserver(() => {
      const currentPersona = document.body.dataset.persona || 'main';
      if (currentPersona === lastPersona) return;
      lastPersona = currentPersona;

      if (currentPersona === 'alt') {
        playMagicArpeggio(false);
      } else {
        cancelHold();
        clearDipDown();
        playMainClick();
      }
    });
    personaObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-persona']
    });

    const avatarFrame = document.querySelector('.avatar-frame');
    if (!avatarFrame) return;

    if (!avatarFrame.querySelector('.dipdown-hearts')) {
      const heartsWrap = document.createElement('div');
      heartsWrap.className = 'dipdown-hearts';
      heartsWrap.setAttribute('aria-hidden', 'true');
      heartsWrap.innerHTML = `
        <svg class="dipdown-heart is-left" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>
        <svg class="dipdown-heart is-right" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>
      `;
      avatarFrame.appendChild(heartsWrap);
    }

    let holdTimer = null;
    let dipDownTimer = null;
    let starCleanupTimer = null;
    let holdStartTime = 0;
    let suppressNextAvatarClick = false;

    function spawnStarRain() {
      const existingLayer = document.querySelector('.dipdown-star-layer');
      if (existingLayer) existingLayer.remove();
      if (starCleanupTimer) clearTimeout(starCleanupTimer);

      const layer = document.createElement('div');
      layer.className = 'dipdown-star-layer';
      layer.setAttribute('aria-hidden', 'true');

      const grid = document.querySelector('.bento-grid');
      const rect = grid ? grid.getBoundingClientRect() : { left: 0, width: window.innerWidth };
      const minX = Math.max(8, rect.left - 24);
      const spanX = Math.min(window.innerWidth - 16, rect.width + 48);

      const palette = ['#ffd447', '#ff5ca8', '#ffe680', '#ff85c0', '#ffffff'];
      const starCount = 40;
      const frag = document.createDocumentFragment();

      for (let i = 0; i < starCount; i++) {
        const star = document.createElement('span');
        star.className = 'dipdown-star';

        const size = 7 + Math.random() * 11;
        const left = minX + Math.random() * spanX;
        const delay = Math.random() * 1.45;
        const duration = 1.65 + Math.random() * 1.05;
        const drift = (Math.random() - 0.5) * 70;
        const color = palette[i % palette.length];

        star.style.width = `${size}px`;
        star.style.height = `${size}px`;
        star.style.left = `${left}px`;
        star.style.backgroundColor = color;
        star.style.boxShadow = `0 0 8px ${color}`;
        star.style.setProperty('--star-delay', `${delay.toFixed(2)}s`);
        star.style.setProperty('--star-dur', `${duration.toFixed(2)}s`);
        star.style.setProperty('--star-drift', `${drift.toFixed(1)}px`);

        frag.appendChild(star);
      }

      layer.appendChild(frag);
      document.body.appendChild(layer);
      starCleanupTimer = setTimeout(() => {
        layer.remove();
      }, 3600);
    }

    function clearDipDown() {
      if (dipDownTimer) {
        clearTimeout(dipDownTimer);
        dipDownTimer = null;
      }
      document.body.classList.remove('is-dipping-down');
    }

    function triggerDipDown() {
      if (document.body.dataset.persona !== 'alt') return;

      suppressNextAvatarClick = true;
      avatarFrame.classList.remove('is-charging');
      stopChargeTone();
      clearDipDown();

      void document.body.offsetWidth;

      document.body.classList.add('is-dipping-down');
      playMagicArpeggio(true);
      spawnStarRain();

      dipDownTimer = setTimeout(() => {
        document.body.classList.remove('is-dipping-down');
      }, 3000);
    }

    function cancelHold() {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
      if (holdStartTime && performance.now() - holdStartTime > 260) {
        suppressNextAvatarClick = true;
      }
      holdStartTime = 0;
      avatarFrame.classList.remove('is-charging');
      stopChargeTone();
    }

    avatarFrame.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (document.body.dataset.persona !== 'alt') return;

      cancelHold();
      suppressNextAvatarClick = false;
      holdStartTime = performance.now();
      avatarFrame.classList.add('is-charging');
      startChargeTone();

      holdTimer = setTimeout(() => {
        holdTimer = null;
        triggerDipDown();
      }, 1500);
    });

    avatarFrame.addEventListener('click', (e) => {
      if (suppressNextAvatarClick) {
        suppressNextAvatarClick = false;
        e.stopPropagation();
      }
    });

    avatarFrame.addEventListener('pointerup', cancelHold);
    avatarFrame.addEventListener('pointerleave', cancelHold);
    avatarFrame.addEventListener('pointercancel', cancelHold);
    avatarFrame.addEventListener('contextmenu', (e) => {
      if (document.body.dataset.persona === 'alt') e.preventDefault();
    });
  
  
  
  }
 
  // 12. Modular Bento Interaction SFX (0 KB Web Audio — Dual Persona)
  function initBentoSfx() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const MUTE_KEY = 'ak4sh1a_sfx_muted';
    let sfxCtx = null;
    let compressor = null;
    let masterGain = null;
    let isMuted = localStorage.getItem(MUTE_KEY) === 'true';
    let lastHoverAt = 0;
    let aimCombo = 0;

    const isAlt = () => document.body.dataset.persona === 'alt';
    const randPitch = (spread = 0.04) => 1 + (Math.random() * 2 - 1) * spread;

    function ensureGraph() {
      if (!sfxCtx) {
        sfxCtx = new AudioCtx();
        compressor = sfxCtx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-16, sfxCtx.currentTime);
        compressor.knee.setValueAtTime(18, sfxCtx.currentTime);
        compressor.ratio.setValueAtTime(6, sfxCtx.currentTime);
        compressor.attack.setValueAtTime(0.003, sfxCtx.currentTime);
        compressor.release.setValueAtTime(0.12, sfxCtx.currentTime);

        masterGain = sfxCtx.createGain();
        masterGain.gain.setValueAtTime(isMuted ? 0 : 0.85, sfxCtx.currentTime);

        compressor.connect(masterGain);
        masterGain.connect(sfxCtx.destination);
      }
      return sfxCtx;
    }

    function unlock() {
      const c = ensureGraph();
      if (c && c.state === 'suspended') {
        c.resume().catch(() => {});
      }
      return c;
    }

    // Khởi tạo sẵn audio graph lúc load (nếu trình duyệt đã cấp quyền MEI thì hover kêu luôn không cần click)
    if (!isMuted) {
      ensureGraph();
    }

    const onFirstGesture = () => {
      const c = unlock();
      if (c && c.state === 'running') {
        ['pointerdown', 'keydown', 'touchstart'].forEach((evt) => {
          window.removeEventListener(evt, onFirstGesture, { capture: true });
        });
      }
    };

    ['pointerdown', 'keydown', 'touchstart'].forEach((evt) => {
      window.addEventListener(evt, onFirstGesture, { capture: true, passive: true });
    });

    function getCtx(allowCreate = true) {
      if (isMuted) return null;
      const c = allowCreate ? unlock() : ensureGraph();
      if (!c) return null;
      if (!allowCreate && c.state !== 'running') return null;
      return c;
    }
    function tone(c, {
      type = 'sine',
      freq = 440,
      endFreq = null,
      start = 0,
      dur = 0.08,
      gain = 0.08,
      attack = 0.005,
      filterFreq = null
    }) {
      const t0 = c.currentTime + start;
      const osc = c.createOscillator();
      const g = c.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      }

      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gain, t0 + Math.min(attack, dur * 0.4));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      if (filterFreq) {
        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(filterFreq, t0);
        osc.connect(filter);
        filter.connect(g);
      } else {
        osc.connect(g);
      }

      g.connect(compressor);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    // Phím M để bật/tắt nhanh UI SFX
    window.addEventListener('keydown', (e) => {
      if (e.key.toLowerCase() !== 'm' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return;

      isMuted = !isMuted;
      localStorage.setItem(MUTE_KEY, String(isMuted));
      if (masterGain && sfxCtx) {
        masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.85, sfxCtx.currentTime, 0.015);
      }
      showToast(isMuted ? 'UI Sound FX: Muted (M)' : 'UI Sound FX: Active (M)');
    });

    // 1. Hover thẻ Bento & nút điều khiển
    function playHover(scale = 1) {
      const now = performance.now();
      if (now - lastHoverAt < 55) return;
      lastHoverAt = now;

      const c = getCtx(false);
      if (!c) return;
      const p = randPitch(0.045);

      if (isAlt()) {
        tone(c, { type: 'sine', freq: 520 * p, endFreq: 920 * p, dur: 0.042, gain: 0.036 * scale, attack: 0.004 });
        tone(c, { type: 'triangle', freq: 1568 * p, start: 0.012, dur: 0.045, gain: 0.014 * scale, attack: 0.004 });
      } else {
        tone(c, { type: 'triangle', freq: 145 * p, endFreq: 58 * p, dur: 0.028, gain: 0.042 * scale, attack: 0.002, filterFreq: 680 });
        tone(c, { type: 'sine', freq: 2150 * p, endFreq: 1350 * p, dur: 0.016, gain: 0.012 * scale, attack: 0.001 });
      }
    }

    $$('.bento-card, .persona-tab, .quick-copy-btn, .tracker-card, .sub-bento-card, .social-row, .mini-play-btn, .mini-disc-btn, .deck-btn, .deck-play-main, .modal-close')
      .forEach((el) => {
        el.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'touch') return;
          playHover(el.classList.contains('bento-card') ? 1 : 0.72);
        }, { passive: true });
      });

    // 2. Mở / Đóng Modal (bắt trực tiếp qua trạng thái is-open của #modalBackdrop)
    const backdrop = $('#modalBackdrop');
    if (backdrop) {
      let wasOpen = backdrop.classList.contains('is-open');
      const modalObs = new MutationObserver(() => {
        const isOpen = backdrop.classList.contains('is-open');
        if (isOpen === wasOpen) return;
        wasOpen = isOpen;

        const c = getCtx(true);
        if (!c) return;

        if (isOpen) {
          const activePanel = $('.modal-panel.is-active');
          if (activePanel && activePanel.id === 'panel-secret') {
            if (isAlt()) {
              [783.99, 987.77, 1174.66, 1567.98, 1975.53].forEach((f, i) => {
                tone(c, { type: 'sine', freq: f, start: i * 0.042, dur: 0.24, gain: 0.068 });
                tone(c, { type: 'triangle', freq: f * 2, start: i * 0.042, dur: 0.16, gain: 0.018 });
              });
            } else {
              [110, 130.81, 164.81, 220].forEach((f, i) => {
                tone(c, { type: 'sawtooth', freq: f, endFreq: f * 1.01, start: i * 0.05, dur: 0.26, gain: 0.045, filterFreq: 850 });
              });
            }
            return;
          }

          if (isAlt()) {
            tone(c, { type: 'sine', freq: 360, endFreq: 760, dur: 0.075, gain: 0.075, attack: 0.005 });
            [1046.5, 1318.51, 1567.98, 2093.0].forEach((freq, idx) => {
              const st = 0.02 + idx * 0.034;
              tone(c, { type: 'sine', freq, start: st, dur: 0.22, gain: 0.065, attack: 0.006 });
              tone(c, { type: 'triangle', freq: freq * 1.5, start: st, dur: 0.14, gain: 0.018, attack: 0.005 });
            });
          } else {
            tone(c, { type: 'sine', freq: 162, endFreq: 44, dur: 0.17, gain: 0.14, attack: 0.004 });
            tone(c, { type: 'triangle', freq: 622.25, start: 0.01, dur: 0.14, gain: 0.048, attack: 0.004, filterFreq: 1600 });
            tone(c, { type: 'sine', freq: 932.33, start: 0.028, dur: 0.16, gain: 0.036, attack: 0.005, filterFreq: 1800 });
          }
        } else {
          if (isAlt()) {
            [987.77, 783.99, 587.33].forEach((freq, idx) => {
              tone(c, { type: 'sine', freq, start: idx * 0.03, dur: 0.12, gain: 0.055, attack: 0.004 });
            });
          } else {
            tone(c, { type: 'sine', freq: 118, endFreq: 38, dur: 0.12, gain: 0.11, attack: 0.003, filterFreq: 420 });
          }
        }
      });
      modalObs.observe(backdrop, { attributes: true, attributeFilter: ['class'] });
    }

    // 3. Ô Slot 06 (Coming Soon / Spell in progress)
    const slotCard = $('.card-slot');
    if (slotCard) {
      slotCard.addEventListener('click', () => {
        const c = getCtx(true);
        if (!c) return;
        if (isAlt()) {
          tone(c, { type: 'triangle', freq: 330, endFreq: 470, dur: 0.085, gain: 0.075, attack: 0.005 });
          tone(c, { type: 'triangle', freq: 290, endFreq: 420, start: 0.085, dur: 0.11, gain: 0.075, attack: 0.005 });
        } else {
          tone(c, { type: 'sine', freq: 96, endFreq: 58, dur: 0.06, gain: 0.12, attack: 0.002 });
          tone(c, { type: 'sine', freq: 88, endFreq: 52, start: 0.075, dur: 0.07, gain: 0.11, attack: 0.002 });
        }
      });
    }

    // 4. Copy Email
    $$('[data-copy-email]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = getCtx(true);
        if (!c) return;
        if (isAlt()) {
          tone(c, { type: 'sine', freq: 1046.5, dur: 0.15, gain: 0.075, attack: 0.004 });
          tone(c, { type: 'triangle', freq: 2093.0, dur: 0.11, gain: 0.022, attack: 0.004 });
          tone(c, { type: 'sine', freq: 1567.98, start: 0.065, dur: 0.22, gain: 0.08, attack: 0.004 });
        } else {
          tone(c, { type: 'triangle', freq: 587.33, dur: 0.07, gain: 0.075, attack: 0.003, filterFreq: 1900 });
          tone(c, { type: 'sine', freq: 880.0, start: 0.055, dur: 0.12, gain: 0.07, attack: 0.003, filterFreq: 2100 });
        }
      });
    });

    // 5. Audio Deck Play/Pause & Loop
    const audioEl = $('#bgAudioPlayer');
    [$('#barPlayBtn'), $('#deckPlayBtn')].forEach((btn) => {
      if (!btn) return;
      btn.addEventListener('click', () => {
        const c = getCtx(true);
        if (!c) return;
        const willPlay = audioEl ? audioEl.paused : true;
        if (isAlt()) {
          tone(c, {
            type: 'sine',
            freq: willPlay ? 880 : 784,
            endFreq: willPlay ? 1318.51 : 523.25,
            dur: 0.09,
            gain: 0.065
          });
        } else if (willPlay) {
          tone(c, { type: 'sine', freq: 65, endFreq: 165, dur: 0.11, gain: 0.11, attack: 0.005 });
          tone(c, { type: 'triangle', freq: 720, endFreq: 260, dur: 0.03, gain: 0.06, filterFreq: 1500 });
        } else {
          tone(c, { type: 'sine', freq: 150, endFreq: 55, dur: 0.095, gain: 0.1, attack: 0.003 });
        }
      }, { capture: true });
    });

    const loopBtn = $('#deckLoopBtn');
    if (loopBtn) {
      loopBtn.addEventListener('click', () => {
        const c = getCtx(true);
        if (!c) return;
        if (isAlt()) {
          tone(c, { type: 'sine', freq: 784, endFreq: 1174.66, dur: 0.06, gain: 0.065, attack: 0.004 });
        } else {
          tone(c, { type: 'triangle', freq: 420, endFreq: 130, dur: 0.038, gain: 0.075, attack: 0.002, filterFreq: 1400 });
        }
      });
    }

    // 6. Mini Aim Trainer (Gridshot)
    const aimArena = $('#aimArena');
    const aimOverlay = $('#aimOverlay');
    const aimStartBtn = $('#aimStartBtn');

    if (aimStartBtn) {
      aimStartBtn.addEventListener('click', () => {
        aimCombo = 0;
        const c = getCtx(true);
        if (!c) return;
        if (isAlt()) {
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            tone(c, { type: 'sine', freq: f, start: i * 0.045, dur: 0.14, gain: 0.07 });
          });
        } else {
          tone(c, { type: 'triangle', freq: 440, dur: 0.06, gain: 0.08, filterFreq: 1600 });
          tone(c, { type: 'sine', freq: 880, start: 0.07, dur: 0.12, gain: 0.085, filterFreq: 2000 });
        }
      });
    }

    if (aimArena) {
      aimArena.addEventListener('pointerdown', (e) => {
        if (aimOverlay && !aimOverlay.classList.contains('is-hidden')) return;
        const c = getCtx(true);
        if (!c) return;

        if (e.target.closest('.aim-target')) {
          aimCombo += 1;
          if (isAlt()) {
            const scale = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0];
            const note = scale[(aimCombo - 1) % scale.length];
            tone(c, { type: 'sine', freq: 660, endFreq: 1320, dur: 0.048, gain: 0.075, attack: 0.002 });
            tone(c, { type: 'sine', freq: note, start: 0.012, dur: 0.16, gain: 0.065, attack: 0.004 });
          } else {
            const p = randPitch(0.03);
            tone(c, { type: 'triangle', freq: 1850 * p, endFreq: 310 * p, dur: 0.042, gain: 0.095, attack: 0.001, filterFreq: 2600 });
            tone(c, { type: 'sine', freq: 145, endFreq: 48, dur: 0.055, gain: 0.11, attack: 0.002 });
          }
        } else if (e.target === aimArena) {
          aimCombo = 0;
          if (isAlt()) {
            tone(c, { type: 'sine', freq: 310, endFreq: 195, dur: 0.065, gain: 0.055, attack: 0.003 });
          } else {
            tone(c, { type: 'sine', freq: 112, endFreq: 62, dur: 0.05, gain: 0.08, attack: 0.002 });
          }
        }
      }, { capture: true });
    }

    // 7. Chạm / kéo sticker Mewni quanh khung Bento (Cloudy, bướm, sao, vương miện)
    $$('.mewni-creatures-layer > *').forEach((el) => {
      const isCloudy = el.classList.contains('mewni-cloudy');
      el.addEventListener('pointerdown', () => {
        if (!isAlt()) return;
        const c = getCtx(true);
        if (!c) return;
        const p = randPitch(0.06);

        if (isCloudy) {
          tone(c, { type: 'sine', freq: 560 * p, endFreq: 940 * p, dur: 0.075, gain: 0.075, attack: 0.005 });
          tone(c, { type: 'sine', freq: 940 * p, endFreq: 720 * p, start: 0.065, dur: 0.085, gain: 0.06, attack: 0.004 });
        } else {
          tone(c, { type: 'sine', freq: 1174.66 * p, dur: 0.14, gain: 0.055, attack: 0.004 });
          tone(c, { type: 'triangle', freq: 1760 * p, start: 0.025, dur: 0.15, gain: 0.032, attack: 0.004 });
        }
      }, { passive: true });
    });
  }


  // Boot Sequence
  document.addEventListener('DOMContentLoaded', () => {
    initSpotlight();
    initPersonaSwitcher();
    initClocks();
    initModals();
    initCopyEmail();
    initVinylPlayer();
    initAimTrainer();
    initMewniCreatures();
    initBentoMewniDecor();
    initMewniWandFX();
    initDipDownAndSynthFX();
    initBentoSfx();
  });
})();
// ak4sh1a // Interactive Bento Engine (GPU-Accelerated & Touch-Optimized)

(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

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

  // 2. GPU Cursor Spotlight & Card Radial Glow (Desktop Pointer Only)
  function initSpotlight() {
    if (!window.matchMedia('(hover: hover)').matches) return;

    const root = document.documentElement;
    const cards = $$('.bento-card');
    let pointerX = window.innerWidth * 0.5;
    let pointerY = window.innerHeight * 0.5;
    let rafPending = false;

    function updateGlowPositions() {
      root.style.setProperty('--mouse-x', `${pointerX}px`);
      root.style.setProperty('--mouse-y', `${pointerY}px`);

      for (let i = 0; i < cards.length; i++) {
        const rect = cards[i].getBoundingClientRect();
        cards[i].style.setProperty('--card-x', `${pointerX - rect.left}px`);
        cards[i].style.setProperty('--card-y', `${pointerY - rect.top}px`);
      }
      rafPending = false;
    }

    window.addEventListener(
      'pointermove',
      (e) => {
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

  // 3. Text Scramble Effect & Dual Persona Switcher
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

    if (!titleEl || !personaButtons.length) return;

    scrambleText(titleEl, titleEl.dataset.text || 'ak4sh1a');

    let currentPersona = 'main';

    personaButtons.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();

        const targetKey = btn.dataset.personaBtn;
        if (targetKey === currentPersona) return;
        currentPersona = targetKey;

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

        // Switch to dedicated single track for active persona & auto-pause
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
        cover: 'assets/av3.png',
        blobUrl: null
      },
      {
        title: 'Someone Special',
        artist: 'tomatoism',
        src: encodeURI('assets/Someone Special - tomatoism.mp3'),
        cover: 'assets/acacyacyacyacyacyacyacyacyacyann.jpg',
        blobUrl: null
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
    let audioCtx = null;
    let analyser = null;
    let dataArray = null;
    let rafId = null;
    let isPlayPending = false;
    let lastToggleAt = 0;
    let switchGen = 0;

    // Single-track mode: hide queue & prev/next controls so tracks never cross-switch
    if (playlistEl) {
      playlistEl.innerHTML = '';
      playlistEl.style.display = 'none';
    }
    if (deckPrevBtn) deckPrevBtn.style.display = 'none';
    if (deckNextBtn) deckNextBtn.style.display = 'none';

    // Default to looping the active persona's single track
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
      if (audioCtx || !ctx) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        audioCtx = new AudioCtx();
        const source = audioCtx.createMediaElementSource(audio);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.8;
        source.connect(analyser);
        analyser.connect(audioCtx.destination);
        dataArray = new Uint8Array(analyser.frequencyBinCount);
      } catch {
        audioCtx = null;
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

      ctx.strokeStyle = '#b482e6';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';

      for (let i = 0; i < bars; i++) {
        const posInHalf = i % (halfQuad * 2);
        const bandIdx = posInHalf < halfQuad ? posInHalf : halfQuad * 2 - 1 - posInHalf;
        const barLen = minBarLen + smoothValues[bandIdx] * maxBarLen;
        const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;

        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * innerRadius, cy + Math.sin(angle) * innerRadius);
        ctx.lineTo(cx + Math.cos(angle) * (innerRadius + barLen), cy + Math.sin(angle) * (innerRadius + barLen));
        ctx.stroke();
      }
    }

    function spectrumLoop() {
      if (audio.paused) {
        rafId = null;
        drawSpectrumFrame(false);
        return;
      }
      drawSpectrumFrame(true);
      rafId = requestAnimationFrame(spectrumLoop);
    }

    async function resolveTrackUrl(track) {
      if (track.blobUrl) return track.blobUrl;
      if (window.location.protocol === 'file:') return track.src;

      const res = await fetch(track.src);
      if (!res.ok) throw new Error('Audio fetch failed');
      const blob = await res.blob();
      track.blobUrl = URL.createObjectURL(blob);
      return track.blobUrl;
    }

    async function playAudio(gen = switchGen) {
      if (isPlayPending) return;
      isPlayPending = true;
      syncPlayState(true);

      try {
        const track = PERSONA_TRACKS[currentIndex];
        const playableUrl = await resolveTrackUrl(track);

        if (gen !== switchGen) {
          isPlayPending = false;
          syncPlayState(false);
          return;
        }

        if (loadedTrackIndex !== currentIndex || audio.src !== playableUrl) {
          audio.src = playableUrl;
          loadedTrackIndex = currentIndex;
        }

        setupAudioGraph();
        if (audioCtx && audioCtx.state === 'suspended') {
          await audioCtx.resume();
        }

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

    // When loop is toggled off and the track ends, stop cleanly on the same track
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

  // Boot Sequence
  document.addEventListener('DOMContentLoaded', () => {
    initSpotlight();
    initPersonaSwitcher();
    initClocks();
    initModals();
    initCopyEmail();
    initVinylPlayer();
    initAimTrainer();
  });
})();
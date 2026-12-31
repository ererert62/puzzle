(() => {
  'use strict';

  // Всегда начинаем с самого верха (без скачка при F5)
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  let revealed = false;
  function revealPageSmoothly() {
    if (revealed) return;
    revealed = true;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.body.classList.add('is-ready');
      });
    });
  }
  const envPre = new Image();
  envPre.onload = revealPageSmoothly;
  envPre.onerror = revealPageSmoothly;
  envPre.src = 'envelope/env_closed.png';
  setTimeout(revealPageSmoothly, 900);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const smoothstep = (t) => t * t * (3 - 2 * t);

  const escapeHtml = (str) => String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const setMultiline = (el, text) => {
    if (el && typeof text === 'string') {
      el.innerHTML = escapeHtml(text).replace(/\n/g, '<br>');
    }
  };

  // ========== ТЕКСТЫ ИЗ site-texts.js ==========
  const T = window.SITE_TEXTS || null;
  function applySiteTexts() {
    if (!T) return;
    if (T.pageTitle) document.title = T.pageTitle;
    if (T.apkUrl) {
      if ($('#btn-download-main')) $('#btn-download-main').href = T.apkUrl;
      if ($('#btn-download-bottom')) $('#btn-download-bottom').href = T.apkUrl;
    }
    if (T.apkMeta && $('#apk-meta')) $('#apk-meta').textContent = T.apkMeta;
    if (T.scrollHint && $('.scroll-cue-text')) $('.scroll-cue-text').textContent = T.scrollHint;

    if (T.prologue) {
      const p = T.prologue;
      if (p.kicker && $('#env-kicker')) $('#env-kicker').textContent = p.kicker;
      if (p.prompt && $('#env-prompt')) {
        $('#env-prompt').innerHTML = `${escapeHtml(p.prompt)}<br><span>${escapeHtml(p.promptSub || '')}</span>`;
      }
      if (p.letterTitle && $('#letter-card h3')) $('#letter-card h3').textContent = p.letterTitle;
      if (p.letterText) setMultiline($('#letter-card .letter-text p:not(.letter-sign)'), p.letterText);
      if (p.letterSign && $('.letter-sign')) $('.letter-sign').textContent = p.letterSign;
    }

    if (Array.isArray(T.notes)) {
      $$('.note-card').forEach((card, i) => {
        const n = T.notes[i];
        if (!n) return;
        const h = $('h3', card), p = $('p', card), s = $('.note-sign', card);
        if (h && n.title !== undefined) h.textContent = n.title;
        if (p && n.text !== undefined) setMultiline(p, n.text);
        if (s && n.sign !== undefined) s.textContent = n.sign;
      });
    }

    if (T.cta) {
      const c = T.cta;
      if (c.title && $('.site-title')) $('.site-title').textContent = c.title;
      if (c.subtitle) setMultiline($('.site-subtitle'), c.subtitle);
      if (c.downloadBtn && $('#btn-download-main .plate-main')) {
        $('#btn-download-main .plate-main').textContent = c.downloadBtn;
      }
      if (c.installSummary && $('.install-guide summary')) {
        $('.install-guide summary').textContent = c.installSummary;
      }
      if (Array.isArray(c.installSteps) && $('.install-guide ol')) {
        $('.install-guide ol').innerHTML = c.installSteps.map(step => `<li>${escapeHtml(step)}</li>`).join('');
      }
    }

    if (T.gallery) {
      const g = T.gallery;
      if (g.ribbonTitle && $('.section-ribbon span')) $('.section-ribbon span').textContent = g.ribbonTitle;
      if (Array.isArray(g.features)) {
        $$('.feat-card').forEach((card, i) => {
          const f = g.features[i];
          if (!f) return;
          if ($('h3', card) && f.title) $('h3', card).textContent = f.title;
          if ($('p', card) && f.text) $('p', card).textContent = f.text;
        });
      }
      if (g.screenshotsLabel && $('.gallery-label')) $('.gallery-label').textContent = g.screenshotsLabel;
      if (g.modalCloseHint && $('#shot-modal p')) $('#shot-modal p').textContent = g.modalCloseHint;
      if (g.bottomBtn && $('#btn-download-bottom .plate-main')) {
        $('#btn-download-bottom .plate-main').textContent = g.bottomBtn;
      }
      if (g.footerLove && $('.footer-love')) $('.footer-love').textContent = g.footerLove;
    }
  }
  applySiteTexts();

  // Автоматически подтягиваем точную версию, ссылку и вес APK из GitHub Releases
  async function fetchLatestReleaseMeta() {
    const metaEl = $('#apk-meta');
    const mainBtn = $('#btn-download-main');
    const bottomBtn = $('#btn-download-bottom');
    try {
      const resp = await fetch(`https://api.github.com/repos/ererert62/puzzle/releases/latest?t=${Date.now()}`, {
        cache: 'no-store'
      });
      if (!resp.ok) throw new Error('gh_api');
      const data = await resp.json();
      const assets = Array.isArray(data.assets) ? data.assets : [];
      const apk = assets.find(a => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.apk')) || null;
      const tag = String(data.tag_name || '').trim();
      if (apk && apk.browser_download_url) {
        if (mainBtn) mainBtn.href = apk.browser_download_url;
        if (bottomBtn) bottomBtn.href = apk.browser_download_url;
      }
      if (metaEl) {
        const parts = ['Android (.apk)'];
        if (apk && Number(apk.size) > 0) {
          parts.push(`${(Number(apk.size) / (1024 * 1024)).toFixed(1)} МБ`);
        }
        if (tag) parts.push(tag);
        metaEl.textContent = parts.join(' · ');
      }
    } catch {
      // Запасной вариант — лёгкий dlc/app-update.json
      try {
        const r2 = await fetch(`https://raw.githubusercontent.com/ererert62/puzzle/main/dlc/app-update.json?t=${Date.now()}`, {
          cache: 'no-store'
        });
        if (!r2.ok) return;
        const u = await r2.json();
        if (u.apkUrl) {
          if (mainBtn) mainBtn.href = u.apkUrl;
          if (bottomBtn) bottomBtn.href = u.apkUrl;
        }
        if (metaEl && u.versionName) {
          const parts = ['Android (.apk)'];
          if (Number(u.sizeBytes) > 0) {
            parts.push(`${(Number(u.sizeBytes) / (1024 * 1024)).toFixed(1)} МБ`);
          }
          parts.push(`v${String(u.versionName).replace(/^v/i, '')}`);
          metaEl.textContent = parts.join(' · ');
        }
      } catch {}
    }
  }
  fetchLatestReleaseMeta();

  const oldSvg = $('#golden-thread-svg');
  if (oldSvg) oldSvg.style.display = 'none';
  $$('.meteor, .living-star').forEach(el => { el.style.display = 'none'; });

  const sc4Cloud = $('.sc4-cloud-fg');
  if (sc4Cloud) {
    sc4Cloud.style.bottom = '-11%';
    sc4Cloud.style.right = '-14%';
    sc4Cloud.style.width = '52%';
    sc4Cloud.style.opacity = '0.72';
  }

  // Автоподхват .gif вместо 1.png..4.png
  function tryUpgradeToGif(imgEl) {
    const src = imgEl.getAttribute('src');
    if (!src || !/\.png$/i.test(src)) return;
    const gifSrc = src.replace(/\.png$/i, '.gif');
    const probe = new Image();
    probe.onload = () => {
      imgEl.src = gifSrc;
      refreshLayoutCache();
    };
    probe.onerror = () => {};
    probe.src = gifSrc;
  }
  $$('.hero-art').forEach(tryUpgradeToGif);

  // Передний 2D-холст для передней половины 3D-орбиты (пазлики ПЕРЕД шаром)
  const frontCanvas = document.createElement('canvas');
  frontCanvas.id = 'front-fx-canvas';
  frontCanvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:6;';
  document.body.appendChild(frontCanvas);
  const frontCtx = frontCanvas.getContext('2d');

  // ========== МУЗЫКА И МЯГКИЙ ЗВОН ==========
  const bgMusic = new Audio('audio.mp3');
  bgMusic.loop = true;
  bgMusic.preload = 'auto';
  bgMusic.volume = 0;
  let musicOn = true;
  let musicStarted = false;
  let musicFadeTimer = null;

  function syncMusicIcon() {
    $('#music-icon').src = musicOn ? 'icons/ic_sound_on.png' : 'icons/ic_sound_off.png';
  }

  function startMusic() {
    if (musicStarted || !musicOn) return;
    musicStarted = true;
    bgMusic.volume = 0;
    bgMusic.play().then(() => {
      let step = 0;
      const target = 0.42;
      clearInterval(musicFadeTimer);
      musicFadeTimer = setInterval(() => {
        step++;
        if (!musicOn) { clearInterval(musicFadeTimer); return; }
        bgMusic.volume = clamp(target * (step / 28), 0, target);
        if (step >= 28) clearInterval(musicFadeTimer);
      }, 65);
    }).catch(() => { musicStarted = false; });
  }

  $('#btn-music').addEventListener('click', (e) => {
    e.stopPropagation();
    musicOn = !musicOn;
    syncMusicIcon();
    clearInterval(musicFadeTimer);
    if (!musicOn) bgMusic.pause();
    else {
      bgMusic.volume = 0.42;
      bgMusic.play().catch(() => {});
      musicStarted = true;
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!musicStarted) return;
    if (document.hidden) bgMusic.pause();
    else if (musicOn) bgMusic.play().catch(() => {});
  });

  function playSparkleChime() {
    if (!musicOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.25;
      master.connect(ctx.destination);
      [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const t = ctx.currentTime + i * 0.06;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
        osc.connect(g);
        g.connect(master);
        osc.start(t);
        osc.stop(t + 0.7);
      });
    } catch {}
  }

  // ========== КЭШ КООРДИНАТ ==========
  const storyWrap = $('#story-wrap');
  const finalStageEl = $('.final-stage');
  const sec4 = $('#sec-scene4');
  const pxDecor = $$('.px-el:not(.hero-art-wrap)');
  const heroWraps = $$('.hero-art-wrap');
  const noteCards = $$('.note-card');

  let cachedDoc = {
    maxScroll: 1,
    wrapLeft: 0,
    balloonCenterX: 200,
    balloonCenterY: 2000,
    sec4Top: 1800,
    heroes: [],
    notes: [],
    decor: []
  };

  function getScrollY() {
    return window.scrollY || window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
  }

  function docRectCenter(el, sy) {
    const r = el.getBoundingClientRect();
    return {
      cx: r.left + r.width * 0.5,
      cy: r.top + sy + r.height * 0.5,
      top: r.top + sy
    };
  }

  function refreshLayoutCache() {
    const sy = getScrollY();
    cachedDoc.maxScroll = Math.max(1, document.documentElement.scrollHeight - ch);
    cachedDoc.wrapLeft = storyWrap ? storyWrap.getBoundingClientRect().left : 0;

    if (finalStageEl) {
      const bc = docRectCenter(finalStageEl, sy);
      cachedDoc.balloonCenterX = bc.cx;
      cachedDoc.balloonCenterY = bc.cy;
    }
    if (sec4) {
      cachedDoc.sec4Top = sec4.getBoundingClientRect().top + sy;
    }
    cachedDoc.heroes = heroWraps.map(el => ({ el, cy: docRectCenter(el, sy).cy }));
    cachedDoc.notes = noteCards.map(el => ({ el, cy: docRectCenter(el, sy).cy }));
    cachedDoc.decor = pxDecor.map(el => ({
      el,
      cy: docRectCenter(el.parentElement, sy).cy,
      spd: Number(el.dataset.speed || 0.2),
      dx: Number(el.dataset.x || 0),
      rot: el.dataset.rot ? Number(el.dataset.rot) : 0
    }));
  }

  // ========== ХОЛСТ: ЗВЁЗДЫ, СВЕТЛЯЧКИ, ЗВЁЗДНАЯ ПЫЛЬ И КРУТЯЩИЕСЯ ПАДАЮЩИЕ ЗВЁЗДЫ star1 ==========
  const canvas = $('#sky-canvas');
  const ctx = canvas.getContext('2d');
  let cw = window.innerWidth, ch = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  const stars = [];
  const fireflies = [];
  const sparks = [];
  const liveMeteors = [];

  // Подгружаем star1.png для падающих звёзд
  const star1Img = new Image();
  let star1Ready = false;
  star1Img.onload = () => { star1Ready = true; };
  star1Img.src = 'res/star1.png';

  let targetTiltX = 0, targetTiltY = 0;
  let tiltX = 0, tiltY = 0;

  let dustTrailPoints = [];
  let trailLastProg = 0;

  function buildStardustTrail() {
    if (!storyWrap) return;
    const W = storyWrap.clientWidth;
    const H = storyWrap.scrollHeight;
    if (!W || !H) return;

    const startY = Math.round(window.innerHeight * 0.62);
    const endY = H - 170;
    const segs = 8;
    const amp = W * 0.23;

    function curvePos(t) {
      const y = startY + (endY - startY) * t;
      const env = Math.sin(t * Math.PI);
      const x = W * 0.5 + Math.sin(t * segs * Math.PI * 0.5) * amp * clamp(env * 2.2, 0.14, 1);
      return [x, y];
    }

    dustTrailPoints = [];
    const steps = Math.max(240, Math.round((endY - startY) / 8));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const [bx, by] = curvePos(t);

      if (i % 3 === 0) {
        dustTrailPoints.push({
          t, x: bx, y: by,
          offX: rand(-2, 2), offY: rand(-2, 2),
          r: rand(9, 15),
          a: rand(0.11, 0.19),
          ph: rand(0, Math.PI * 2),
          spd: rand(1.0, 2.0),
          isGlow: true, isStar: false
        });
      }

      for (let c = 0; c < 2; c++) {
        dustTrailPoints.push({
          t, x: bx, y: by,
          offX: rand(-3.5, 3.5), offY: rand(-3.5, 3.5),
          r: rand(0.95, 2.05),
          a: rand(0.75, 1.0),
          ph: rand(0, Math.PI * 2),
          spd: rand(1.6, 3.6),
          isGlow: false, isStar: false
        });
      }

      if (Math.random() < 0.85) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const dist = rand(6.5, 19);
        const fadeOut = clamp(1 - (dist - 6.5) / 14, 0.2, 1);
        dustTrailPoints.push({
          t, x: bx, y: by,
          offX: side * dist, offY: rand(-5, 5),
          r: rand(0.55, 1.35),
          a: rand(0.16, 0.42) * fadeOut,
          ph: rand(0, Math.PI * 2),
          spd: rand(1.2, 2.8),
          isGlow: false, isStar: false
        });
      }

      if (i % 10 === 0) {
        dustTrailPoints.push({
          t, x: bx, y: by,
          offX: rand(-4.5, 4.5), offY: rand(-4, 4),
          r: rand(4.2, 7.2),
          a: rand(0.85, 1.0),
          ph: rand(0, Math.PI * 2),
          spd: rand(2.0, 3.4),
          isGlow: false, isStar: true
        });
      }
    }
  }

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = window.innerWidth;
    ch = window.innerHeight;

    const pw = Math.round(cw * dpr);
    const ph = Math.round(ch * dpr);

    canvas.width = pw;
    canvas.height = ph;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    frontCanvas.width = pw;
    frontCanvas.height = ph;
    frontCtx.setTransform(1, 0, 0, 1, 0, 0);

    if (threeSys) threeSys.resize(cw, ch, dpr);
  }

  function populateSky() {
    stars.length = 0;
    fireflies.length = 0;
    const starCount = clamp(Math.floor(cw * ch / 9500), 48, 120);
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * cw,
        y: Math.random() * ch,
        r: rand(0.6, 2.0),
        a: rand(0.22, 0.88),
        ph: Math.random() * Math.PI * 2,
        spd: rand(0.8, 2.4),
        depth: rand(0.06, 0.24)
      });
    }
    for (let i = 0; i < 20; i++) {
      fireflies.push({
        x: Math.random() * cw,
        y: Math.random() * ch,
        r: rand(1.6, 3.1),
        vx: rand(-11, 11),
        vy: rand(-17, -6),
        ph: Math.random() * Math.PI * 2,
        a: rand(0.32, 0.82)
      });
    }
  }

  // Крупные и средние крутящиеся падающие звёзды star1 с конусным хвостом по размеру!
  function spawnShootingStar() {
    const goRight = Math.random() < 0.5;
    const angleDeg = goRight ? rand(32, 48) : rand(132, 148);
    const rad = (angleDeg * Math.PI) / 180;
    const size = rand(24, 52); // разный случайный размер от маленькой до крупной!
    const speed = rand(230, 360);
    liveMeteors.push({
      x: goRight ? rand(-50, cw * 0.45) : rand(cw * 0.55, cw + 50),
      y: rand(-50, ch * 0.34),
      vx: Math.cos(rad) * speed,
      vy: Math.sin(rad) * speed,
      ux: Math.cos(rad),
      uy: Math.sin(rad),
      size,
      tailLen: size * rand(4.2, 5.6), // длина и ширина хвоста строго пропорциональны размеру звезды!
      rot: rand(0, Math.PI * 2),
      spin: rand(2.2, 4.4) * (goRight ? 1 : -1),
      life: 0,
      maxLife: rand(1.8, 2.65)
    });
  }
  setTimeout(spawnShootingStar, 1300);
  setInterval(spawnShootingStar, 4200);

  function spawnSparks(x, y, count = 16, hearts = false) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = rand(38, 175);
      sparks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(18, 56),
        life: 0,
        maxLife: rand(0.55, 1.2),
        r: rand(1.8, 4.6),
        heart: hearts && Math.random() < 0.32,
        color: Math.random() < 0.72 ? '#ffe496' : '#fff7dc'
      });
    }
  }

  function drawFourStar(c, x, y, r) {
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x + r * 0.14, y - r * 0.14, x + r, y);
    c.quadraticCurveTo(x + r * 0.14, y + r * 0.14, x, y + r);
    c.quadraticCurveTo(x - r * 0.14, y + r * 0.14, x - r, y);
    c.quadraticCurveTo(x - r * 0.14, y - r * 0.14, x, y - r);
    c.closePath();
    c.fill();
  }

  function drawHeart(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y + s * 0.35);
    c.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.55, y - s * 1.15, x, y - s * 0.45);
    c.bezierCurveTo(x + s * 0.55, y - s * 1.15, x + s, y - s * 0.4, x, y + s * 0.35);
    c.fill();
  }

  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a, summary, .shot-modal')) return;
    spawnSparks(e.clientX, e.clientY, 10, true);
  });

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    targetTiltX = ((e.clientX / Math.max(1, cw)) - 0.5) * 2;
    targetTiltY = ((e.clientY / Math.max(1, ch)) - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma === null || e.beta === null) return;
    targetTiltX = clamp(e.gamma / 22, -1, 1);
    targetTiltY = clamp((e.beta - 45) / 28, -1, 1);
  }, { passive: true });

  // ========== THREE.JS: 3D-ПАЗЛЫ С 60% ТЕКСТУРОЙ ОТКРЫТКИ 30.jpg ==========
  function createThreeSystem() {
    if (!window.THREE) return null;
    try {
      const THREE = window.THREE;
      const glCanvas = $('#three-canvas');
      const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, alpha: true, antialias: true });
      renderer.setPixelRatio(dpr);
      renderer.setSize(cw, ch, false);
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(46, cw / Math.max(1, ch), 0.1, 90);
      camera.position.set(0, 0, 12);

      scene.add(new THREE.AmbientLight(0x9bb2df, 1.12));
      const keyLight = new THREE.DirectionalLight(0xfff1cf, 0.95);
      keyLight.position.set(-4, 7, 8);
      scene.add(keyLight);
      const warmFill = new THREE.PointLight(0xffcb78, 1.25, 28);
      warmFill.position.set(0, 1.5, 7);
      scene.add(warmFill);

      // Запасная чистая медово-бумажная текстура (работает всегда, включая file://)
      function makeBasePaperCanvas() {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const tc = c.getContext('2d');
        tc.fillStyle = '#f3d48c';
        tc.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 24; i++) {
          const g = tc.createRadialGradient(rand(0, 256), rand(0, 256), 4, rand(0, 256), rand(0, 256), rand(40, 110));
          g.addColorStop(0, Math.random() < 0.5 ? 'rgba(255, 240, 192, 0.32)' : 'rgba(218, 162, 78, 0.24)');
          g.addColorStop(1, 'rgba(243, 212, 140, 0)');
          tc.fillStyle = g;
          tc.fillRect(0, 0, 256, 256);
        }
        for (let i = 0; i < 500; i++) {
          tc.fillStyle = Math.random() < 0.5 ? 'rgba(130, 82, 34, 0.06)' : 'rgba(255, 250, 228, 0.1)';
          tc.fillRect(rand(0, 256), rand(0, 256), rand(1, 2.2), rand(1, 2.2));
        }
        return c;
      }

      const fallbackTex = new THREE.CanvasTexture(makeBasePaperCanvas());

      function makeFaceMat(tex) {
        return new THREE.MeshStandardMaterial({
          map: tex,
          color: 0xffebb8,
          emissive: 0x5c3810,
          emissiveIntensity: 0.32,
          metalness: 0.0,
          roughness: 0.9,
          transparent: true,
          opacity: 0.95
        });
      }

      const sideMat = new THREE.MeshStandardMaterial({
        color: 0x99663a,
        emissive: 0x2c1707,
        emissiveIntensity: 0.26,
        metalness: 0.0,
        roughness: 0.96,
        transparent: true,
        opacity: 0.95
      });

      function addJigsawEdge(shape, x1, y1, x2, y2, dir, tab) {
        if (dir === 0) { shape.lineTo(x2, y2); return; }
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        const ux = dx / len, uy = dy / len;
        const nx = uy * dir, ny = -ux * dir;
        const pt = (s, t) => [x1 + ux * len * s + nx * tab * t, y1 + uy * len * s + ny * tab * t];
        shape.lineTo(...pt(0.35, 0));
        shape.bezierCurveTo(...pt(0.39, 0), ...pt(0.41, 0.28), ...pt(0.34, 0.54));
        shape.bezierCurveTo(...pt(0.27, 0.86), ...pt(0.38, 1.0), ...pt(0.5, 1.0));
        shape.bezierCurveTo(...pt(0.62, 1.0), ...pt(0.73, 0.86), ...pt(0.66, 0.54));
        shape.bezierCurveTo(...pt(0.59, 0.28), ...pt(0.61, 0), ...pt(0.65, 0));
        shape.lineTo(x2, y2);
      }

      function makePuzzleGeom(edges, size = 0.92) {
        const s = new THREE.Shape();
        const h = size / 2;
        const tab = size * 0.24;
        s.moveTo(-h, -h);
        addJigsawEdge(s, -h, -h, h, -h, edges.bottom, tab);
        addJigsawEdge(s, h, -h, h, h, edges.right, tab);
        addJigsawEdge(s, h, h, -h, h, edges.top, tab);
        addJigsawEdge(s, -h, h, -h, -h, edges.left, tab);

        const g = new THREE.ExtrudeGeometry(s, {
          depth: 0.16,
          bevelEnabled: true,
          bevelThickness: 0.032,
          bevelSize: 0.028,
          bevelSegments: 2,
          curveSegments: 14
        });
        g.center();

        // Пересчитываем UV ровно в [0..1] по границам пазла, чтобы кусочки 30.jpg легли идеально!
        g.computeBoundingBox();
        const bb = g.boundingBox;
        const spanX = Math.max(0.001, bb.max.x - bb.min.x);
        const spanY = Math.max(0.001, bb.max.y - bb.min.y);
        const pos = g.attributes.position;
        const uv = g.attributes.uv;
        for (let k = 0; k < uv.count; k++) {
          uv.setXY(k, (pos.getX(k) - bb.min.x) / spanX, (pos.getY(k) - bb.min.y) / spanY);
        }
        uv.needsUpdate = true;
        return g;
      }

      const geoms = [
        makePuzzleGeom({ top: 1, right: -1, bottom: 1, left: -1 }, 0.92),
        makePuzzleGeom({ top: 1, right: 1, bottom: -1, left: 0 }, 0.88),
        makePuzzleGeom({ top: -1, right: 1, bottom: 0, left: -1 }, 0.9)
      ];

      const ambientGroup = new THREE.Group();
      scene.add(ambientGroup);
      const ambientMeshes = [];
      const sides = [-1, 1, -1, 1, -1];
      for (let i = 0; i < 5; i++) {
        const mesh = new THREE.Mesh(geoms[i % geoms.length], [makeFaceMat(fallbackTex), sideMat]);
        ambientGroup.add(mesh);
        ambientMeshes.push({
          mesh,
          side: sides[i],
          laneX: rand(0.39, 0.48),
          yOffset: (i / 4) * 1.8 - 0.9,
          z: rand(-11.5, -7.8),
          rxSpd: rand(0.16, 0.34) * (i % 2 === 0 ? 1 : -1),
          rySpd: rand(0.2, 0.42) * (i % 2 === 0 ? -1 : 1),
          rzSpd: rand(0.08, 0.18),
          ph: rand(0, Math.PI * 2),
          scrollSpeed: rand(0.45, 0.8),
          baseScale: rand(0.5, 0.68)
        });
      }

      const haloGroup = new THREE.Group();
      scene.add(haloGroup);
      const haloCount = 6;
      const haloMeshes = [];
      for (let i = 0; i < haloCount; i++) {
        const mesh = new THREE.Mesh(geoms[i % geoms.length], [makeFaceMat(fallbackTex), sideMat]);
        haloGroup.add(mesh);
        haloMeshes.push({
          mesh,
          angle: (i / haloCount) * Math.PI * 2,
          ph: rand(0, Math.PI * 2)
        });
      }

      // На HTTP/HTTPS (GitHub Pages или Live Server) нарезаем 6 фрагментов из res/30.jpg
      // и накладываем с прозрачностью ~62% поверх тёплого медового тона!
      if (window.location.protocol !== 'file:') {
        const artImg = new Image();
        artImg.crossOrigin = 'anonymous';
        artImg.onload = () => {
          const iw = artImg.naturalWidth, ih = artImg.naturalHeight;
          const regions = [
            [0.08, 0.16, 0.44, 0.34], // левый край + фонарик/котик
            [0.44, 0.16, 0.46, 0.34], // белая кошечка + окно
            [0.14, 0.34, 0.42, 0.34], // обнимающиеся котики
            [0.36, 0.40, 0.44, 0.34], // уютное одеяло
            [0.18, 0.04, 0.46, 0.34], // верхний тёплый интерьер
            [0.24, 0.56, 0.48, 0.34]  // нижняя часть открытки
          ];
          const artTexs = regions.map(([rx, ry, rw, rh]) => {
            const c = makeBasePaperCanvas();
            const tc = c.getContext('2d');
            tc.save();
            tc.globalAlpha = 0.62; // ровно ~60% видимости рисунка поверх тёплого жёлтого фона!
            tc.drawImage(artImg, rx * iw, ry * ih, rw * iw, rh * ih, 0, 0, 256, 256);
            tc.restore();
            // Лёгкая тёплая кайма по периметру кусочка
            tc.strokeStyle = 'rgba(105, 58, 18, 0.35)';
            tc.lineWidth = 6;
            tc.strokeRect(3, 3, 250, 250);
            const t = new THREE.CanvasTexture(c);
            t.needsUpdate = true;
            return t;
          });

          haloMeshes.forEach((item, i) => {
            item.mesh.material[0].map = artTexs[i % artTexs.length];
            item.mesh.material[0].needsUpdate = true;
          });
          ambientMeshes.forEach((item, i) => {
            item.mesh.material[0].map = artTexs[(i + 1) % artTexs.length];
            item.mesh.material[0].needsUpdate = true;
          });
        };
        artImg.src = 'res/30.jpg';
      }

      const dustCount = 150;
      const dustPos = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        dustPos[i * 3] = rand(-12, 12);
        dustPos[i * 3 + 1] = rand(-14, 14);
        dustPos[i * 3 + 2] = rand(-20, 2);
      }
      const dustGeom = new THREE.BufferGeometry();
      dustGeom.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));

      const dotC = document.createElement('canvas');
      dotC.width = 32; dotC.height = 32;
      const dctx = dotC.getContext('2d');
      const rg = dctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      rg.addColorStop(0, 'rgba(255, 240, 185, 0.95)');
      rg.addColorStop(0.45, 'rgba(255, 206, 98, 0.4)');
      rg.addColorStop(1, 'rgba(255, 180, 60, 0)');
      dctx.fillStyle = rg;
      dctx.fillRect(0, 0, 32, 32);

      const dustPoints = new THREE.Points(dustGeom, new THREE.PointsMaterial({
        size: 0.2,
        map: new THREE.CanvasTexture(dotC),
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      }));
      scene.add(dustPoints);

      function getWorldSizeAtZ(z = 0) {
        const dist = camera.position.z - z;
        const visH = 2 * Math.tan((camera.fov * Math.PI) / 360) * dist;
        return { visW: visH * camera.aspect, visH };
      }

      return {
        resize(w, h, ratio) {
          camera.aspect = w / Math.max(1, h);
          camera.updateProjectionMatrix();
          renderer.setPixelRatio(ratio);
          renderer.setSize(w, h, false);
        },
        update(elapsed, targetScrollY, smoothScrollY, globalProg, tX, tY) {
          warmFill.position.x = tX * 4;
          warmFill.position.y = -tY * 2.5 + 1;

          const { visW, visH } = getWorldSizeAtZ(0);

          dustPoints.position.y = (smoothScrollY * 0.0025) % 6 - 3;
          dustPoints.rotation.y = elapsed * 0.018 + tX * 0.1;

          ambientMeshes.forEach(item => {
            const localWS = getWorldSizeAtZ(item.z);
            const rawY = item.yOffset * localWS.visH * 0.55 - (smoothScrollY * 0.0036 * item.scrollSpeed);
            const span = localWS.visH + 4;
            const wrappedY = (((rawY + span / 2) % span) + span) % span - span / 2;

            item.mesh.position.set(
              item.side * (localWS.visW * item.laneX) + Math.cos(elapsed * 0.4 + item.ph) * 0.2 + tX * 0.35,
              wrappedY + Math.sin(elapsed * 0.6 + item.ph) * 0.2,
              item.z
            );
            item.mesh.scale.setScalar(item.baseScale * (0.52 + globalProg * 0.26));
            item.mesh.rotation.x = elapsed * item.rxSpd;
            item.mesh.rotation.y = elapsed * item.rySpd;
            item.mesh.rotation.z = elapsed * item.rzSpd;
          });

          const screenCenterY = cachedDoc.balloonCenterY - targetScrollY;
          const visible = screenCenterY > -ch * 0.7 && screenCenterY < ch * 1.7;

          if (!visible) {
            haloGroup.visible = false;
            ambientGroup.visible = true;
            dustPoints.visible = true;
            frontCtx.clearRect(0, 0, frontCanvas.width, frontCanvas.height);
            renderer.render(scene, camera);
            return;
          }

          const wx = ((cachedDoc.balloonCenterX / Math.max(1, cw)) - 0.5) * visW + tX * 0.12;
          const wy = -((screenCenterY / Math.max(1, ch)) - 0.5) * visH;
          const sec4ScreenTop = cachedDoc.sec4Top - targetScrollY;
          const p4 = easeOutCubic(clamp((ch - sec4ScreenTop) / (ch * 0.85), 0, 1));

          haloGroup.visible = true;
          haloGroup.position.set(wx, wy + 0.58, 0);

          const rx = Math.min(visW * 0.43, 3.5) * (1.16 - p4 * 0.16);
          const rz = 2.6;

          const frontFlags = [];
          haloMeshes.forEach((item, i) => {
            const a = item.angle + elapsed * 0.42;
            const zPos = Math.sin(a) * rz;
            const yTilt = -Math.sin(a) * 0.46 + Math.cos(elapsed * 1.0 + item.ph) * 0.1;
            item.mesh.position.set(Math.cos(a) * rx, yTilt, zPos);

            const depthNorm = (Math.sin(a) + 1) * 0.5;
            const sc = (0.4 + p4 * 0.14) * (0.76 + depthNorm * 0.44);
            item.mesh.scale.setScalar(sc);
            item.mesh.rotation.x = elapsed * 0.36 + item.ph;
            item.mesh.rotation.y = elapsed * 0.58 + item.angle;
            item.mesh.rotation.z = Math.sin(elapsed * 0.45 + item.ph) * 0.22;

            frontFlags[i] = Math.sin(a) >= 0;
          });

          ambientGroup.visible = false;
          dustPoints.visible = false;
          haloMeshes.forEach((item, i) => { item.mesh.visible = frontFlags[i]; });
          renderer.render(scene, camera);
          frontCtx.clearRect(0, 0, frontCanvas.width, frontCanvas.height);
          frontCtx.drawImage(glCanvas, 0, 0);

          ambientGroup.visible = true;
          dustPoints.visible = true;
          haloMeshes.forEach((item, i) => { item.mesh.visible = !frontFlags[i]; });
          renderer.render(scene, camera);
        }
      };
    } catch {
      return null;
    }
  }

  const threeSys = createThreeSystem();

  // ========== ПРЕДЗАГРУЗКА ==========
  const preloadList = [
    'envelope/env_closed.png',
    'envelope/env_back.png',
    'envelope/env_front.png',
    'envelope/letter_paper.png',
    'res/bg.jpg',
    'res/moon.png',
    'res/4.png',
    'res/1.png',
    'res/3.png',
    'res/2.png',
    'res/star1.png'
  ];

  const envClosedBtn = $('#env-closed-btn');
  const loaderFill = $('#loader-fill');
  envClosedBtn.classList.add('loading');

  let loaded = 0;
  let readyDone = false;
  function finishPreload() {
    if (readyDone) return;
    readyDone = true;
    loaderFill.style.width = '100%';
    $('#site-loader').classList.add('hide');
    envClosedBtn.classList.remove('loading');
  }

  preloadList.forEach(src => {
    const im = new Image();
    const bump = () => {
      loaded++;
      loaderFill.style.width = `${Math.round(12 + (loaded / preloadList.length) * 88)}%`;
      if (loaded >= preloadList.length) setTimeout(finishPreload, 180);
    };
    im.onload = bump;
    im.onerror = bump;
    im.src = src;
  });
  setTimeout(finishPreload, 2600);

  // ========== КОНВЕРТ ==========
  let envOpened = false;
  const scrollCue = $('#scroll-cue');

  envClosedBtn.addEventListener('click', () => {
    if (envOpened || envClosedBtn.classList.contains('loading')) return;
    envOpened = true;
    startMusic();
    playSparkleChime();

    const r = $('#envelope-stage').getBoundingClientRect();
    spawnSparks(r.left + r.width / 2, r.top + r.height / 2, 34, true);

    const stack = $('#env-open-stack');
    const card = $('#letter-card');
    const glow = $('#env-glow');

    $('#env-prompt').classList.add('hide');
    $('#env-kicker').classList.add('hide');
    $('#site-loader').classList.add('hide');
    glow.classList.add('flash');
    envClosedBtn.classList.add('burst');
    stack.classList.add('shown');
    $('#env-inner-glow').classList.add('on');

    setTimeout(() => {
      glow.classList.remove('flash');
      card.classList.add('sliding');
    }, 220);

    setTimeout(() => {
      envClosedBtn.style.visibility = 'hidden';
    }, 500);

    setTimeout(() => {
      const slideWrap = $('#letter-slide-wrap');
      const stage = $('#envelope-stage');
      const first = card.getBoundingClientRect();

      card.style.transition = 'none';
      stage.appendChild(slideWrap);
      slideWrap.classList.add('expanded');
      card.classList.remove('sliding');
      card.classList.add('full');
      void card.offsetWidth;
      const last = card.getBoundingClientRect();

      const dx = (first.left + first.width / 2) - (last.left + last.width / 2);
      const dy = (first.top + first.height / 2) - (last.top + last.height / 2);
      const sx = first.width / Math.max(1, last.width);
      const sy = first.height / Math.max(1, last.height);

      stack.classList.add('fade-away');

      const anim = card.animate(
        [
          { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})` },
          { transform: 'translate3d(0px, 0px, 0) scale(1, 1)' }
        ],
        { duration: 760, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' }
      );
      anim.onfinish = () => {
        card.style.transition = '';
        anim.cancel();
        stack.style.visibility = 'hidden';
      };

      setTimeout(() => {
        document.body.classList.remove('locked-intro');
        scrollCue.classList.remove('hidden', 'scrolled-out');
        buildStardustTrail();
        refreshLayoutCache();
      }, 420);
    }, 1020);
  });

  scrollCue.addEventListener('click', () => {
    $('#sec-scene1').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // ========== ГЛАВНЫЙ 60 FPS ЦИКЛ ==========
  const skyFar = $('#sky-layer-far');
  const skyMid = $('#sky-layer-mid');
  const prologueStage = $('#prologue-stage');

  let targetY = 0;
  let smoothY = 0;
  let lastTs = performance.now();
  let elapsed = 0;

  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    elapsed += dt;

    targetY = getScrollY();
    smoothY += (targetY - smoothY) * 0.14;
    tiltX += (targetTiltX - tiltX) * 0.08;
    tiltY += (targetTiltY - tiltY) * 0.08;

    const maxScroll = cachedDoc.maxScroll;
    const globalProg = clamp(targetY / maxScroll, 0, 1);

    if (!document.body.classList.contains('locked-intro')) {
      scrollCue.classList.toggle('scrolled-out', targetY > 55);
    }

    skyFar.style.translate = `${(-tiltX * 6).toFixed(1)}px ${(-smoothY * 0.05 % 400).toFixed(1)}px`;
    skyMid.style.translate = `${(-tiltX * 14).toFixed(1)}px ${(-smoothY * 0.11 % 400).toFixed(1)}px`;

    if (threeSys) {
      threeSys.update(elapsed, targetY, smoothY, globalProg, tiltX, tiltY);
    }

    if (!document.body.classList.contains('locked-intro')) {
      const p = clamp(targetY / (ch * 0.72), 0, 1);
      prologueStage.style.scale = (1 - p * 0.1).toFixed(3);
      prologueStage.style.opacity = (1 - p * 1.1).toFixed(3);
    }

    const vhHalf = ch * 0.5;

    for (const d of cachedDoc.decor) {
      const rel = (d.cy - smoothY) - vhHalf;
      const ty = rel * (d.spd * 0.14);
      const tx = rel * (d.dx * 0.55) + tiltX * (d.spd * 16);
      d.el.style.translate = `${tx.toFixed(1)}px ${ty.toFixed(1)}px`;
      if (d.rot) d.el.style.rotate = `${(rel * d.rot).toFixed(2)}deg`;
    }

    for (const h of cachedDoc.heroes) {
      const rel = (h.cy - targetY) - vhHalf;
      const distNorm = clamp(Math.abs(rel) / (ch * 0.68), 0, 1);
      const focus = 1 - smoothstep(distNorm);
      h.el.style.translate = `${(tiltX * 5).toFixed(1)}px 0px`;
      h.el.style.scale = (0.86 + focus * 0.18).toFixed(4);
      h.el.style.opacity = (0.76 + focus * 0.24).toFixed(3);
    }

    for (const n of cachedDoc.notes) {
      const rel = (n.cy - targetY) - vhHalf;
      const distNorm = clamp(Math.abs(rel) / (ch * 0.72), 0, 1);
      const focus = 1 - smoothstep(distNorm);
      n.el.style.scale = (0.92 + focus * 0.09).toFixed(4);
      n.el.style.opacity = (0.74 + focus * 0.26).toFixed(3);
    }

    ctx.clearRect(0, 0, cw, ch);

    for (const s of stars) {
      s.ph += dt * s.spd;
      const sx = ((s.x - tiltX * s.depth * 32) % cw + cw) % cw;
      const sy = ((s.y - smoothY * s.depth * 0.35) % ch + ch) % ch;
      const alpha = s.a * (0.55 + 0.45 * Math.sin(s.ph));
      ctx.fillStyle = `rgba(255, 240, 198, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Узкая яркая в центре и мягкая по краям звёздная дорожка
    if (dustTrailPoints.length > 0 && !document.body.classList.contains('locked-intro')) {
      const wrapLeft = cachedDoc.wrapLeft;
      const trailProg = clamp((targetY + ch * 0.18) / (maxScroll + ch * 0.18), 0, 1);

      let headPt = null;
      for (const pt of dustTrailPoints) {
        if (pt.t > trailProg) continue;
        headPt = pt;
        const sy = pt.y - targetY + Math.sin(elapsed * 0.9 + pt.ph) * (pt.isGlow ? 0 : 1.6);
        if (sy < -40 || sy > ch + 40) continue;
        const sx = wrapLeft + pt.x + pt.offX + Math.cos(elapsed * 0.7 + pt.ph) * (pt.isGlow ? 0 : 1.4);

        const twinkle = 0.58 + 0.42 * Math.sin(elapsed * pt.spd + pt.ph);
        const leadFade = clamp((trailProg - pt.t) * 28, 0.32, 1);
        const alpha = pt.a * twinkle * leadFade;

        if (pt.isGlow) {
          const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, pt.r);
          g.addColorStop(0, `rgba(255, 232, 152, ${alpha.toFixed(3)})`);
          g.addColorStop(0.5, `rgba(255, 200, 96, ${(alpha * 0.45).toFixed(3)})`);
          g.addColorStop(1, 'rgba(255, 180, 60, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sx, sy, pt.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.isStar) {
          ctx.fillStyle = `rgba(255, 250, 224, ${alpha.toFixed(3)})`;
          drawFourStar(ctx, sx, sy, pt.r * (0.8 + twinkle * 0.35));
        } else {
          ctx.fillStyle = `rgba(255, 240, 186, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, pt.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (headPt && trailProg > 0.01 && trailProg < 0.995) {
        const hx = wrapLeft + headPt.x;
        const hy = headPt.y - targetY;
        const halo = ctx.createRadialGradient(hx, hy, 0, hx, hy, 26);
        halo.addColorStop(0, 'rgba(255, 252, 228, 1)');
        halo.addColorStop(0.35, 'rgba(255, 214, 112, 0.5)');
        halo.addColorStop(1, 'rgba(255, 190, 80, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(hx, hy, 26, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(elapsed * 1.4);
        ctx.fillStyle = '#fffbe6';
        drawFourStar(ctx, 0, 0, 10 + Math.sin(elapsed * 5) * 1.5);
        ctx.restore();

        if (Math.abs(trailProg - trailLastProg) > 0.0007 && Math.random() < 0.85) {
          sparks.push({
            x: hx + rand(-6, 6),
            y: hy + rand(-6, 6),
            vx: rand(-20, 20),
            vy: rand(-24, 10),
            life: 0,
            maxLife: rand(0.55, 1.05),
            r: rand(1.1, 2.8),
            heart: false,
            color: '#ffeca8'
          });
        }
      }
      trailLastProg = trailProg;
    }

    // КРУТЯЩИЕСЯ ПАДАЮЩИЕ ЗВЁЗДЫ star1 С КОНУСНЫМ ХВОСТОМ И РАСТВОРЯЮЩИМИСЯ ЧАСТИЦАМИ
    for (let i = liveMeteors.length - 1; i >= 0; i--) {
      const m = liveMeteors[i];
      m.life += dt;
      if (m.life >= m.maxLife) { liveMeteors.splice(i, 1); continue; }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.rot += m.spin * dt;

      const t = m.life / m.maxLife;
      const fade = t < 0.14 ? t / 0.14 : (t > 0.68 ? (1 - t) / 0.32 : 1);
      const tx = m.x - m.ux * m.tailLen;
      const ty = m.y - m.uy * m.tailLen;
      const nx = -m.uy, ny = m.ux;

      // 1. Внешний мягкий конус-шлейф, сужающийся в точку в конце
      const wOuter = m.size * 0.36;
      const outerGrad = ctx.createLinearGradient(m.x, m.y, tx, ty);
      outerGrad.addColorStop(0, `rgba(255, 224, 132, ${(fade * 0.45).toFixed(3)})`);
      outerGrad.addColorStop(0.45, `rgba(255, 198, 92, ${(fade * 0.16).toFixed(3)})`);
      outerGrad.addColorStop(1, 'rgba(255, 180, 60, 0)');
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.moveTo(m.x + nx * wOuter, m.y + ny * wOuter);
      ctx.lineTo(tx, ty);
      ctx.lineTo(m.x - nx * wOuter, m.y - ny * wOuter);
      ctx.closePath();
      ctx.fill();

      // 2. Яркое внутреннее конусное ядро хвоста
      const wInner = m.size * 0.16;
      const innerGrad = ctx.createLinearGradient(m.x, m.y, tx, ty);
      innerGrad.addColorStop(0, `rgba(255, 250, 224, ${(fade * 0.85).toFixed(3)})`);
      innerGrad.addColorStop(0.35, `rgba(255, 222, 130, ${(fade * 0.42).toFixed(3)})`);
      innerGrad.addColorStop(1, 'rgba(255, 200, 80, 0)');
      ctx.fillStyle = innerGrad;
      ctx.beginPath();
      ctx.moveTo(m.x + nx * wInner, m.y + ny * wInner);
      ctx.lineTo(m.x - m.ux * m.tailLen * 0.82, m.y - m.uy * m.tailLen * 0.82);
      ctx.lineTo(m.x - nx * wInner, m.y - ny * wInner);
      ctx.closePath();
      ctx.fill();

      // 3. Сама крутящаяся звезда star1 (размер от 24 до 52 px)
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      if (star1Ready) {
        ctx.drawImage(star1Img, -m.size / 2, -m.size / 2, m.size, m.size);
      } else {
        ctx.fillStyle = '#fff9de';
        drawFourStar(ctx, 0, 0, m.size * 0.38);
      }
      ctx.restore();

      // 4. Частички-пылинки, вылетающие пропорционально размеру звезды и растворяющиеся к концу хвоста
      if (Math.random() < 0.9) {
        const backDist = rand(m.size * 0.15, m.tailLen * 0.45);
        const taper = 1 - backDist / m.tailLen;
        const spread = m.size * 0.28 * taper;
        sparks.push({
          x: m.x - m.ux * backDist + nx * rand(-spread, spread),
          y: m.y - m.uy * backDist + ny * rand(-spread, spread),
          vx: -m.ux * rand(8, 28) + rand(-10, 10),
          vy: -m.uy * rand(6, 22) + rand(-8, 8),
          life: 0,
          maxLife: rand(0.42, 0.9),
          r: clamp(m.size * 0.065, 1.1, 3.4) * rand(0.6, 1.15),
          heart: false,
          color: Math.random() < 0.65 ? '#ffe8a8' : '#fffbe0'
        });
      }
    }

    // Светлячки
    for (const f of fireflies) {
      f.ph += dt * 2.2;
      f.x += (f.vx + Math.sin(f.ph * 0.7) * 8) * dt;
      f.y += f.vy * dt;
      if (f.y < -12) { f.y = ch + 12; f.x = Math.random() * cw; }
      if (f.x < -12) f.x = cw + 12;
      if (f.x > cw + 12) f.x = -12;
      const alpha = f.a * (0.5 + 0.5 * Math.sin(f.ph));
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 3.8);
      g.addColorStop(0, `rgba(255, 234, 150, ${alpha.toFixed(3)})`);
      g.addColorStop(1, 'rgba(255, 200, 80, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Искорки и сердечки (мягко уменьшаются и тают на нет)
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) { sparks.splice(i, 1); continue; }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 40 * dt;
      sp.vx *= 0.96;
      const t = sp.life / sp.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.pow(1 - t, 1.8);
      ctx.fillStyle = sp.color;
      if (sp.heart) drawHeart(ctx, sp.x, sp.y, sp.r * (1.25 - t * 0.5));
      else {
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, Math.max(0.2, sp.r * (1 - t * 0.65)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    requestAnimationFrame(frame);
  }

  // ========== ПОЯВЛЕНИЕ ЗАПИСОК И НАВИГАЦИЯ ==========
  const revObserver = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) en.target.classList.add('in-view'); });
  }, { threshold: 0.16 });
  $$('.reveal').forEach(el => revObserver.observe(el));

  const sections = ['#sec-prologue', '#sec-scene1', '#sec-scene2', '#sec-scene3', '#sec-scene4', '#sec-gallery'].map(id => $(id));
  const dots = $$('#chapter-dots .c-dot');
  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      const target = sections[i];
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  const secObserver = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const idx = sections.indexOf(en.target);
      if (idx !== -1) dots.forEach((d, i) => d.classList.toggle('active', i === idx));
    });
  }, { threshold: 0.42 });
  sections.forEach(s => s && secObserver.observe(s));

  // ========== ПРОСМОТР СКРИНШОТОВ ==========
  const shotModal = $('#shot-modal');
  const shotModalImg = $('#shot-modal-img');
  $$('.shot-card').forEach(btn => {
    btn.addEventListener('click', () => {
      shotModalImg.src = btn.dataset.shot;
      shotModal.classList.remove('hidden');
    });
  });
  shotModal.addEventListener('click', () => shotModal.classList.add('hidden'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') shotModal.classList.add('hidden');
  });

  // ========== СТАРТ ==========
  window.addEventListener('resize', () => {
    resizeCanvas();
    populateSky();
    refreshLayoutCache();
    if (!document.body.classList.contains('locked-intro')) buildStardustTrail();
  });

  window.addEventListener('load', () => {
    refreshLayoutCache();
    if (!document.body.classList.contains('locked-intro')) buildStardustTrail();
  });

  resizeCanvas();
  populateSky();
  refreshLayoutCache();
  syncMusicIcon();
  requestAnimationFrame(frame);
})();
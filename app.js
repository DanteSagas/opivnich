'use strict';

(() => {
  const app = document.getElementById('app');
  const stage = document.getElementById('stage');
  const intro = document.getElementById('intro');
  const letter = document.getElementById('letter');
  const greeting = document.getElementById('greeting');
  const start = document.getElementById('start');
  const skip = document.getElementById('skip');
  const replay = document.getElementById('replay');
  const next = document.getElementById('next');
  const chapter = document.getElementById('chapter');
  const playback = document.getElementById('playback');
  const progress = document.getElementById('progress');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const narrowPortrait = window.matchMedia('(max-width: 720px) and (orientation: portrait)');
  const scene = window.LoveScene.create(document.getElementById('art'));
  const { timelineEnd, letterDimensions } = window.LoveScene;
  const duration = 37;
  const playbackRate = timelineEnd / duration;
  const scenes = [
    { label: 'Троянда', start: 0, still: 10.1 },
    { label: 'Перетворення на ялинку', start: 12.35, still: 19.55 },
    { label: 'Подарунок під ялинкою', start: 19.85, still: 23.1 },
    { label: 'Ведмедик із серцем', start: 31.6, still: 36.85 },
    { label: 'Лист із привітанням', start: 37.2 }
  ];

  let mode = 'intro';
  let time = 0;
  let frame = 0;
  let previousTime = null;
  let lastPaint = -Infinity;
  let step = 0;
  let lastChapter = '';
  let telegramActive = true;
  let telegram;
  let layoutKey = '';

  const greetingText = window.STORY_CONTENT.greeting;
  const firstSentenceEnd = greetingText.indexOf('! ');
  if (firstSentenceEnd >= 0) {
    const firstSentence = document.createElement('strong');
    firstSentence.textContent = greetingText.slice(0, firstSentenceEnd + 1);
    greeting.replaceChildren(firstSentence, document.createTextNode(greetingText.slice(firstSentenceEnd + 1)));
  } else {
    greeting.textContent = greetingText;
  }

  progress.max = duration;

  function setMode(value) {
    mode = value;
    app.dataset.mode = value;
    intro.hidden = value !== 'intro';
    playback.hidden = value !== 'playing' && value !== 'steps';
    next.hidden = value !== 'steps';
    skip.hidden = value === 'finished';
    replay.hidden = value !== 'finished';
    if (value !== 'finished') {
      letter.hidden = true;
      letter.setAttribute('aria-hidden', 'true');
    }
  }

  function updateChapter() {
    const current = scenes.findLastIndex(item => time >= item.start);
    const label = scenes[Math.max(0, current)].label;
    if (lastChapter !== label) {
      lastChapter = label;
      chapter.textContent = label;
    }
    progress.value = time / playbackRate;
  }

  function showGreeting(opacity) {
    letter.hidden = false;
    letter.style.setProperty('--greeting-opacity', opacity);
  }

  function finish() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = null;
    time = timelineEnd;
    setMode('finished');
    scene?.paint(time);
    showGreeting(1);
    letter.removeAttribute('aria-hidden');
    greeting.focus({ preventScroll: true });
  }

  function paint() {
    scene?.paint(mode === 'intro' ? 8.8 : time, mode === 'intro');
    if (mode === 'playing' || mode === 'steps') updateChapter();
    if (mode === 'playing' && time >= 41) {
      const t = Math.min(1, (time - 41) / 2.6);
      showGreeting(t * t * (3 - 2 * t));
    }
  }

  function animate(now) {
    frame = 0;
    if (mode !== 'playing' || document.hidden || !telegramActive) return;
    if (previousTime !== null) time += ((now - previousTime) / 1000) * playbackRate;
    previousTime = now;

    if (time >= timelineEnd - 0.000001) {
      finish();
      return;
    }
    if (now - lastPaint >= 28) {
      paint();
      lastPaint = now;
    }
    frame = requestAnimationFrame(animate);
  }

  function syncPlayback() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = null;
    if (mode === 'playing' && !document.hidden && telegramActive) {
      lastPaint = -Infinity;
      frame = requestAnimationFrame(animate);
    }
  }

  function showStep(index) {
    if (index >= scenes.length - 1) {
      finish();
      return;
    }
    step = index;
    time = scenes[index].still;
    setMode('steps');
    paint();
    next.focus({ preventScroll: true });
  }

  function begin() {
    if (!scene) {
      finish();
      return;
    }
    if (motion.matches) {
      showStep(0);
      return;
    }
    time = 0;
    setMode('playing');
    paint();
    skip.focus({ preventScroll: true });
    syncPlayback();
  }

  function resize() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    const compact = narrowPortrait.matches;
    const key = `${width}:${height}:${compact}:${window.devicePixelRatio}`;
    if (key === layoutKey) return;
    layoutKey = key;
    const paper = scene?.resize(width, height, compact) ?? letterDimensions(width, height);
    letter.style.setProperty('--letter-width', `${paper.width}px`);
    letter.style.setProperty('--letter-height', `${paper.height}px`);
    letter.style.setProperty('--greeting-size', `${Math.min(paper.width / 12.35, paper.height / 8.3)}px`);
    paint();
  }

  function syncInsets() {
    for (const edge of ['top', 'right', 'bottom', 'left']) {
      const safe = telegram.safeAreaInset?.[edge] ?? 0;
      const content = telegram.contentSafeAreaInset?.[edge] ?? 0;
      app.style.setProperty(`--telegram-${edge}`, `${Math.max(0, safe + content)}px`);
    }
  }

  function connectTelegram() {
    const webApp = window.Telegram?.WebApp;
    if (telegram || !webApp || (!webApp.initData && webApp.platform === 'unknown')) return;
    telegram = webApp;
    if (telegram.isVersionAtLeast?.('6.9')) {
      telegram.setHeaderColor?.('#110a12');
      telegram.setBackgroundColor?.('#110a12');
    }
    syncInsets();
    telegram.onEvent?.('safeAreaChanged', syncInsets);
    telegram.onEvent?.('contentSafeAreaChanged', syncInsets);
    telegram.onEvent?.('viewportChanged', resize);
    telegram.onEvent?.('activated', () => {
      telegramActive = true;
      syncPlayback();
    });
    telegram.onEvent?.('deactivated', () => {
      telegramActive = false;
      syncPlayback();
    });
    telegram.ready?.();
    telegram.expand?.();
  }

  start.addEventListener('click', begin);
  skip.addEventListener('click', finish);
  next.addEventListener('click', () => showStep(step + 1));
  replay.addEventListener('click', begin);
  document.addEventListener('visibilitychange', syncPlayback);
  motion.addEventListener('change', () => {
    if (motion.matches && mode === 'playing') {
      const index = scenes.findLastIndex(item => time >= item.start);
      showStep(Math.max(0, index));
      syncPlayback();
    }
  });

  setMode('intro');
  resize();
  new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);
  connectTelegram();
  document.getElementById('telegram-sdk').addEventListener('load', connectTelegram);
})();

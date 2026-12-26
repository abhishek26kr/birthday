(() => {
  'use strict';

  const canvas = document.getElementById('particleCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const stage = document.querySelector('.hero');
  const nameInput = document.getElementById('herName');
  const messageInput = document.getElementById('personalMessage');
  const photoInput = document.getElementById('photoInput');
  const musicInput = document.getElementById('musicInput');
  const photoStatus = document.getElementById('photoStatus');
  const photoCollection = document.getElementById('photoCollection');
  const photoPreviewGrid = document.getElementById('photoPreviewGrid');
  const photoCount = document.getElementById('photoCount');
  const musicStatus = document.getElementById('musicStatus');
  const playButton = document.getElementById('playButton');
  const downloadButton = document.getElementById('downloadButton');
  const downloadNote = document.getElementById('downloadNote');
  const videoPreview = document.getElementById('videoPreview');
  const flowButton = document.getElementById('flowButton');
  const stageKicker = document.getElementById('stageKicker');
  const stageCounter = document.getElementById('stageCounter');
  const stageHint = document.getElementById('stageHint');

  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let photos = [];
  const MAX_PHOTOS = 10;
  const PRELOADED_PHOTOS = [
    { src: 'assets/photo-01.webp', name: 'A soft smile' },
    { src: 'assets/photo-02.webp', name: 'A beautiful moment' },
    { src: 'assets/photo-03.webp', name: 'A little daydream' },
    { src: 'assets/photo-04.webp', name: 'A moment outdoors' },
    { src: 'assets/photo-05.webp', name: 'Together' },
    { src: 'assets/photo-06.webp', name: 'A little memory' },
    { src: 'assets/photo-07.webp', name: 'A quiet smile' }
  ];
  let preloadPromise = Promise.resolve();
  let audioUrl = 'assets/birthday-song.mp3';
  let animationTime = 0;
  let currentMode = 'flow';
  let sequenceToken = 0;
  let activeCapture = null;
  let generatedVideoBlob = null;
  let generatedVideoUrl = null;
  let audioElement = null;
  let audioContext = null;
  let mediaAudioDestination = null;
  let resizeTimer = null;
  let pointer = { x: -1000, y: -1000, active: false };
  let animationFrameId = null;
  let lastAnimationTimestamp = 0;
  let stageInView = true;
  let sequenceRunning = false;
  let activePauseCancel = null;
  let activeWaitCancel = null;
  let activeFormationCancel = null;
  const photoTargetCache = new WeakMap();
  const renderBins = Array.from({ length: 6 }, () => []);

  const rand = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function resizeCanvas() {
    const rect = stage.getBoundingClientRect();
    width = Math.max(320, rect.width);
    height = Math.max(240, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    createParticles();
  }

  function createParticles() {
    const count = clamp(Math.round((width * height) / 85), 3500, 7600);
    particles = Array.from({ length: count }, (_, i) => {
      const x = rand(0, width);
      const lane = rand(0.16, 0.84);
      const y = height * lane + Math.sin(x * 0.008 + i) * rand(2, 24);
      return {
        x, y,
        vx: rand(-0.3, 0.3),
        vy: rand(-0.3, 0.3),
        tx: x, ty: y,
        size: rand(0.45, 1.35),
        alpha: rand(0.32, 0.95),
        flowSize: rand(0.45, 1.35),
        flowAlpha: rand(0.32, 0.95),
        targetSize: 1,
        targetAlpha: 0.9,
        seed: rand(0, Math.PI * 2)
      };
    });
  }

  function setStatus(kicker, counter, hint = '') {
    stageKicker.textContent = kicker.toUpperCase();
    stageCounter.textContent = counter;
    stageHint.textContent = hint;
  }

  function scheduleAnimation() {
    if (animationFrameId !== null || document.hidden || (!stageInView && !sequenceRunning) || (videoPreview && !videoPreview.hidden)) return;
    animationFrameId = requestAnimationFrame(animate);
  }

  function animate(timestamp = performance.now()) {
    animationFrameId = null;
    if (document.hidden || (!stageInView && !sequenceRunning) || (videoPreview && !videoPreview.hidden)) return;

    const frameScale = lastAnimationTimestamp
      ? clamp((timestamp - lastAnimationTimestamp) / 16.667, 0.5, 2)
      : 1;
    lastAnimationTimestamp = timestamp;
    animationTime += 0.008 * frameScale;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(0, 0, width, height);
    for (const bin of renderBins) bin.length = 0;

    const alphaEase = 1 - Math.pow(1 - 0.055, frameScale);
    for (const p of particles) {
      if (currentMode === 'flow') {
        const angle = Math.sin(p.y * 0.006 + animationTime * 1.25 + p.seed) * 1.55
          + Math.cos(p.x * 0.0035 - animationTime * 0.8 + p.seed * 0.6) * 0.7;
        const desiredVx = Math.cos(angle) * 0.62 + 0.22;
        const desiredVy = Math.sin(angle) * 0.5;
        p.vx += (desiredVx - p.vx) * 0.018 * frameScale;
        p.vy += (desiredVy - p.vy) * 0.018 * frameScale;
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < 13000 && dist2 > 1) {
            const force = (1 - Math.sqrt(dist2) / 114) * 0.055 * frameScale;
            p.vx += (dx / Math.sqrt(dist2)) * force;
            p.vy += (dy / Math.sqrt(dist2)) * force;
          }
        }
        p.x += p.vx * frameScale;
        p.y += p.vy * frameScale;
        if (p.x > width + 4) p.x = -4;
        if (p.x < -4) p.x = width + 4;
        if (p.y > height + 5) p.y = -5;
        if (p.y < -5) p.y = height + 5;
      } else if (currentMode === 'hold') {
        // A completed scene is truly still during its two-second reading pause.
        p.x = p.tx;
        p.y = p.ty;
        p.vx = 0;
        p.vy = 0;
      } else {
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const distanceSq = dx * dx + dy * dy;
        const speedSq = p.vx * p.vx + p.vy * p.vy;
        if (distanceSq <= 1.2 && speedSq <= 0.025) {
          p.x = p.tx;
          p.y = p.ty;
          p.vx = 0;
          p.vy = 0;
        } else {
          const flowAngle = Math.atan2(dy, dx) + Math.sin(animationTime * 1.2 + p.seed) * 0.42;
          const drift = 0.012;
          p.vx += (dx * 0.022 + Math.cos(flowAngle) * drift) * frameScale;
          p.vy += (dy * 0.022 + Math.sin(flowAngle) * drift) * frameScale;
          const damping = Math.pow(0.84, frameScale);
          p.vx *= damping;
          p.vy *= damping;
          p.x += p.vx * frameScale;
          p.y += p.vy * frameScale;
        }
      }

      const desiredAlpha = currentMode === 'flow' ? p.flowAlpha : p.targetAlpha;
      const desiredSize = currentMode === 'flow' ? p.flowSize : p.targetSize;
      p.alpha += (desiredAlpha - p.alpha) * alphaEase;
      p.size += (desiredSize - p.size) * alphaEase;
      const twinkle = currentMode === 'flow'
        ? 0.72 + 0.28 * Math.sin(animationTime * 2.2 + p.seed)
        : 1;
      const alpha = clamp(p.alpha * twinkle, 0.02, 1);
      const binIndex = Math.min(5, Math.floor(alpha * 6));
      renderBins[binIndex].push(p);
    }

    // Batch dots by opacity: six canvas fills replace thousands of per-dot
    // beginPath/fill/shadow operations while preserving tonal differences.
    for (let binIndex = 0; binIndex < renderBins.length; binIndex += 1) {
      const bin = renderBins[binIndex];
      if (!bin.length) continue;
      ctx.beginPath();
      for (const p of bin) {
        ctx.moveTo(p.x + p.size, p.y);
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      }
      ctx.fillStyle = `rgba(255,255,255,${(binIndex + 0.5) / 6})`;
      ctx.shadowColor = 'rgba(255,255,255,0.45)';
      ctx.shadowBlur = currentMode === 'flow' && binIndex >= 4 ? 2 : 0;
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    scheduleAnimation();
  }

  function sampleMask(maskCanvas, options = {}) {
    const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
    const imageData = maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height).data;
    const stride = options.stride || 4;
    const maxPoints = options.maxPoints || Infinity;
    const points = [];
    let accepted = 0;

    const addPoint = point => {
      accepted += 1;
      if (points.length < maxPoints) {
        points.push(point);
      } else {
        // Reservoir sampling keeps a spatially representative, bounded sample.
        const replaceIndex = Math.floor(Math.random() * accepted);
        if (replaceIndex < maxPoints) points[replaceIndex] = point;
      }
    };

    for (let y = 0; y < maskCanvas.height; y += stride) {
      for (let x = 0; x < maskCanvas.width; x += stride) {
        const index = (y * maskCanvas.width + x) * 4;
        const brightness = (imageData[index] * 0.2126)
          + (imageData[index + 1] * 0.7152)
          + (imageData[index + 2] * 0.0722);
        const tone = brightness / 255;

        if (options.photo) {
          const probability = 0.16 + Math.pow(tone, 0.72) * 0.84;
          if (brightness > 9 && Math.random() < probability) {
            addPoint({
              x: (x + rand(-0.35, 0.35) * stride) / maskCanvas.width * width,
              y: (y + rand(-0.35, 0.35) * stride) / maskCanvas.height * height,
              alpha: 0.18 + tone * 0.82,
              size: 0.62 + tone * 1.18
            });
          }
        } else if (brightness > 50 && Math.random() < tone) {
          addPoint({
            x: x / maskCanvas.width * width,
            y: y / maskCanvas.height * height,
            alpha: 0.94,
            size: 1.05
          });
        }
      }
    }
    return points;
  }

  function fitTargets(points, alreadyShuffled = false) {
    if (!points.length) return;
    // Shuffle non-cached targets so particles travel organically instead of in visible rows.
    if (!alreadyShuffled) {
      for (let i = points.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [points[i], points[j]] = [points[j], points[i]];
      }
    }
    for (let i = 0; i < particles.length; i++) {
      const point = points[i % points.length];
      const p = particles[i];
      p.tx = point.x + rand(-0.35, 0.35);
      p.ty = point.y + rand(-0.35, 0.35);
      p.targetAlpha = point.alpha ?? 0.94;
      p.targetSize = point.size ?? 1.05;
    }
    currentMode = 'morph';
  }

  function makeTextTargets(lines, options = {}) {
    const mask = document.createElement('canvas');
    mask.width = Math.round(width);
    mask.height = Math.round(height);
    const mctx = mask.getContext('2d');
    mctx.fillStyle = '#000';
    mctx.fillRect(0, 0, mask.width, mask.height);
    mctx.fillStyle = '#fff';
    mctx.textAlign = 'center';
    mctx.textBaseline = 'middle';
    const fontFamily = options.serif ? 'Georgia, serif' : 'Arial, Helvetica, sans-serif';
    const fontWeight = options.serif ? 'normal' : '600';
    const lineGap = lines.length > 1 ? 1.14 : 1;
    let fontSize = Math.min(height * (lines.length > 1 ? 0.19 : 0.23), width * 0.105);
    const maxWidth = width * 0.84;
    const longest = Math.max(...lines.map(line => line.length));
    fontSize = Math.min(fontSize, maxWidth / Math.max(4, longest * (options.serif ? 0.57 : 0.62)));
    fontSize = Math.max(22, fontSize);
    mctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    while (Math.max(...lines.map(line => mctx.measureText(line).width)) > maxWidth && fontSize > 18) {
      fontSize -= 2;
      mctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    }
    const blockHeight = fontSize * lineGap * lines.length;
    const startY = height / 2 - blockHeight / 2 + fontSize / 2;
    lines.forEach((line, index) => mctx.fillText(line.toUpperCase(), width / 2, startY + index * fontSize * lineGap));
    return sampleMask(mask, { stride: Math.max(3, Math.round(width / 320)) });
  }

  function makePhotoTargets(image) {
    const cacheKey = `${Math.round(width)}x${Math.round(height)}:${particles.length}`;
    let imageCache = photoTargetCache.get(image);
    if (imageCache && imageCache.has(cacheKey)) return imageCache.get(cacheKey);

    // Image processing is deliberately bounded to a 640 x 420 work surface.
    // The particle field cannot display source pixels one-for-one, so full-size
    // canvas reads add cost without adding visible detail.
    const workScale = Math.min(1, 640 / Math.max(1, width), 420 / Math.max(1, height));
    const mask = document.createElement('canvas');
    mask.width = Math.max(1, Math.round(width * workScale));
    mask.height = Math.max(1, Math.round(height * workScale));
    const mctx = mask.getContext('2d', { willReadFrequently: true });
    mctx.fillStyle = '#000';
    mctx.fillRect(0, 0, mask.width, mask.height);

    const maxW = mask.width * 0.78;
    const maxH = mask.height * 0.86;
    const scale = Math.min(maxW / image.width, maxH / image.height);
    const drawW = image.width * scale;
    const drawH = image.height * scale;
    const x = (mask.width - drawW) / 2;
    const y = (mask.height - drawH) / 2;

    mctx.filter = 'grayscale(1) contrast(1.08) brightness(1.02)';
    mctx.drawImage(image, x, y, drawW, drawH);
    mctx.filter = 'none';

    const pixels = mctx.getImageData(0, 0, mask.width, mask.height);
    const data = pixels.data;
    const histogram = new Uint32Array(256);
    let total = 0;
    const left = Math.max(0, Math.floor(x));
    const top = Math.max(0, Math.floor(y));
    const right = Math.min(mask.width, Math.ceil(x + drawW));
    const bottom = Math.min(mask.height, Math.ceil(y + drawH));

    for (let py = top; py < bottom; py += 1) {
      for (let px = left; px < right; px += 1) {
        const i = (py * mask.width + px) * 4;
        const luma = Math.round(data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722);
        histogram[luma] += 1;
        total += 1;
      }
    }

    function percentile(target) {
      const wanted = total * target;
      let sum = 0;
      for (let value = 0; value < 256; value += 1) {
        sum += histogram[value];
        if (sum >= wanted) return value;
      }
      return 255;
    }

    const low = percentile(0.035);
    const high = Math.max(low + 35, percentile(0.965));
    const range = high - low;
    for (let py = top; py < bottom; py += 1) {
      for (let px = left; px < right; px += 1) {
        const i = (py * mask.width + px) * 4;
        const luma = data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722;
        const tone = Math.pow(clamp((luma - low) / range, 0, 1), 0.86);
        const value = Math.round(tone * 255);
        data[i] = data[i + 1] = data[i + 2] = value;
      }
    }
    mctx.putImageData(pixels, 0, 0);

    const photoArea = Math.max(1, drawW * drawH);
    const stride = clamp(Math.sqrt(photoArea / (particles.length * 5.2)), 2, 3.5);
    const points = sampleMask(mask, {
      photo: true,
      stride,
      maxPoints: Math.max(particles.length, Math.round(particles.length * 1.3))
    });

    // Shuffle once and cache the bounded sample; replay no longer reprocesses
    // the source photo or allocates a second large point list.
    for (let i = points.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [points[i], points[j]] = [points[j], points[i]];
    }
    if (!imageCache) {
      imageCache = new Map();
      photoTargetCache.set(image, imageCache);
    }
    imageCache.set(cacheKey, points);
    return points;
  }

  function morphToText(lines, label, counter, hint = '', options = {}) {
    setStatus(label, counter, hint);
    const points = makeTextTargets(lines, options);
    fitTargets(points);
  }

  function morphToPhoto(image, counter = '02 / 04', photoNumber = 1, photoTotal = 1) {
    if (!image) return false;
    const label = photoTotal > 1 ? `A MOMENT, MADE OF LIGHT · ${photoNumber}/${photoTotal}` : 'A MOMENT, MADE OF LIGHT';
    setStatus(label, counter, 'A photograph, appearing one little light at a time.');
    const points = makePhotoTargets(image);
    fitTargets(points, true);
    return true;
  }

  function wait(ms, token) {
    return new Promise(resolve => {
      let completed = false;
      let timer = null;
      const finish = result => {
        if (completed) return;
        completed = true;
        if (timer !== null) clearTimeout(timer);
        if (activeWaitCancel === cancel) activeWaitCancel = null;
        resolve(result && token === sequenceToken);
      };
      const cancel = () => finish(false);
      activeWaitCancel = cancel;
      timer = setTimeout(() => finish(true), ms);
      if (token !== sequenceToken) finish(false);
    });
  }

  function snapParticlesToTargets() {
    for (const p of particles) {
      p.x = p.tx;
      p.y = p.ty;
      p.vx = 0;
      p.vy = 0;
      p.alpha = p.targetAlpha;
      p.size = p.targetSize;
    }
  }

  function waitExactlyTwoSeconds(token) {
    return new Promise(resolve => {
      let finished = false;
      let timerId = null;
      const finish = result => {
        if (finished) return;
        finished = true;
        if (timerId !== null) clearTimeout(timerId);
        if (activePauseCancel === cancel) activePauseCancel = null;
        resolve(result && token === sequenceToken);
      };
      const cancel = () => finish(false);
      const deadline = performance.now() + 2000;
      const checkDeadline = () => {
        const remaining = deadline - performance.now();
        if (remaining <= 0) finish(true);
        else timerId = setTimeout(checkDeadline, remaining);
      };
      activePauseCancel = cancel;
      // Exactly one monotonic two-second deadline is created per completed scene.
      timerId = setTimeout(checkDeadline, 2000);
    });
  }

  async function waitForFormationAndPause(token) {
    const formed = await new Promise(resolve => {
      const started = performance.now();
      let stableSince = 0;
      let checkTimer = null;
      let completed = false;
      const finish = result => {
        if (completed) return;
        completed = true;
        if (checkTimer !== null) clearTimeout(checkTimer);
        if (activeFormationCancel === cancel) activeFormationCancel = null;
        resolve(result);
      };
      const cancel = () => finish(false);
      activeFormationCancel = cancel;
      const check = () => {
        if (token !== sequenceToken) {
          finish(false);
          return;
        }
        const now = performance.now();
        let settled = 0;
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          const dx = p.tx - p.x;
          const dy = p.ty - p.y;
          const speedSq = p.vx * p.vx + p.vy * p.vy;
          if (dx * dx + dy * dy <= 1.44 && speedSq <= 0.025) settled += 1;
        }
        const settledRatio = particles.length ? settled / particles.length : 1;
        if (settledRatio >= 0.985) {
          if (!stableSince) stableSince = now;
          if (now - stableSince >= 160) {
            finish(true);
            return;
          }
        } else {
          stableSince = 0;
        }

        // Safety net: after the natural morph window, finish any stragglers by
        // snapping them to their already-computed targets before the pause.
        if (now - started >= 7000) {
          finish(true);
          return;
        }
        checkTimer = setTimeout(check, 32);
      };
      check();
    });

    if (!formed || token !== sequenceToken) return false;
    snapParticlesToTargets();
    currentMode = 'hold';
    stageHint.textContent = 'A little moment to take it all in · 2 seconds';
    return waitExactlyTwoSeconds(token);
  }

  async function preparePhotoTargets(selectedPhotos, token) {
    for (let index = 0; index < selectedPhotos.length; index += 1) {
      if (token !== sequenceToken) return false;
      makePhotoTargets(selectedPhotos[index].image);
      // Yield between photos so the flowing background and controls stay responsive.
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    return token === sequenceToken;
  }

  async function startSequenceAudio(captureForVideo = false) {
    if (!audioUrl) return [];
    if (!audioElement) {
      audioElement = new Audio(audioUrl);
      audioElement.loop = true;
      audioElement.volume = 0.72;
      audioElement.preload = 'auto';
    }

    let audioTracks = [];
    let resumePromise = Promise.resolve();
    if (captureForVideo) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        try {
          audioContext = new AudioContextClass();
          const source = audioContext.createMediaElementSource(audioElement);
          mediaAudioDestination = audioContext.createMediaStreamDestination();
          source.connect(mediaAudioDestination);
          source.connect(audioContext.destination);
          audioTracks = mediaAudioDestination.stream.getAudioTracks();
          // Start resuming the audio context while the Play button's user
          // activation is still current; don't wait before calling audio.play().
          resumePromise = audioContext.resume().catch(error => {
            console.warn('Audio context could not resume:', error);
          });
        } catch (error) {
          console.warn('Audio capture setup failed:', error);
          audioTracks = [];
          if (audioContext) {
            try { await audioContext.close(); } catch (_) {}
            audioContext = null;
            mediaAudioDestination = null;
          }
        }
      }
    }

    // Invoke play synchronously from the Play Surprise gesture so mobile
    // browsers are less likely to reject the soundtrack as autoplay.
    try {
      audioElement.currentTime = 0;
      const playPromise = audioElement.play();
      await Promise.all([playPromise, resumePromise]);
    } catch (error) {
      console.warn('Background music could not start:', error);
      musicStatus.textContent = 'Click Play again to allow music, or check browser sound settings.';
      await resumePromise;
    }
    return audioTracks;
  }

  function chooseRecordingMimeType() {
    const candidates = [
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ];
    if (!window.MediaRecorder || typeof MediaRecorder.isTypeSupported !== 'function') return '';
    return candidates.find(type => MediaRecorder.isTypeSupported(type)) || '';
  }

  async function beginVideoGeneration(audioTracksPromise) {
    if (!window.MediaRecorder || typeof canvas.captureStream !== 'function') {
      throw new Error('This browser does not support creating downloadable videos. Please use an up-to-date Chrome or Edge browser.');
    }

    const audioTracks = await audioTracksPromise;
    const stream = canvas.captureStream(30);
    audioTracks.forEach(track => stream.addTrack(track));
    const mimeType = chooseRecordingMimeType();
    const options = { videoBitsPerSecond: 6500000 };
    if (mimeType) options.mimeType = mimeType;

    let recorder;
    try {
      recorder = new MediaRecorder(stream, options);
    } catch (error) {
      stream.getTracks().forEach(track => track.stop());
      throw new Error(`Video export could not start: ${error.message || 'unsupported recording format'}`);
    }

    const chunks = [];
    const capture = {
      recorder,
      stream,
      chunks,
      error: null,
      stopped: null,
      mimeType: mimeType || 'video/webm',
      audioIncluded: audioTracks.length > 0
    };
    capture.stopped = new Promise(resolve => {
      recorder.addEventListener('dataavailable', event => {
        if (event.data && event.data.size > 0) chunks.push(event.data);
      });
      recorder.addEventListener('error', event => {
        capture.error = event.error || new Error('The browser reported a video recording error.');
      });
      recorder.addEventListener('stop', () => {
        const actualType = recorder.mimeType || capture.mimeType || 'video/webm';
        resolve(new Blob(chunks, { type: actualType }));
      }, { once: true });
    });

    try {
      recorder.start(500);
    } catch (error) {
      stream.getTracks().forEach(track => track.stop());
      throw new Error(`Video export could not start: ${error.message || 'recording could not begin'}`);
    }
    activeCapture = capture;
    return capture;
  }

  async function closeSequenceAudio() {
    if (audioElement) {
      audioElement.pause();
      audioElement.currentTime = 0;
      audioElement.src = '';
      audioElement = null;
    }
    if (audioContext) {
      try { await audioContext.close(); } catch (error) { console.warn('Audio context cleanup failed:', error); }
      audioContext = null;
      mediaAudioDestination = null;
    }
  }

  async function finishVideoGeneration(capture, keepVideo) {
    if (!capture) return null;
    let blob = null;
    try {
      if (capture.recorder.state !== 'inactive') capture.recorder.stop();
      let stopTimer;
      try {
        blob = await Promise.race([
          capture.stopped,
          new Promise((resolve, reject) => {
            stopTimer = setTimeout(() => reject(new Error('The browser took too long to finish the video file. Please try again.')), 15000);
          })
        ]);
      } finally {
        if (stopTimer) clearTimeout(stopTimer);
      }
      if (capture.error) throw capture.error;
      if (!blob || blob.size === 0 || !blob.type.startsWith('video/')) {
        throw new Error('The browser did not produce a valid video file. Please try again in Chrome or Edge.');
      }
      if (keepVideo) setGeneratedVideo(blob, capture.audioIncluded);
      return blob;
    } finally {
      capture.stream.getTracks().forEach(track => track.stop());
      if (activeCapture === capture) activeCapture = null;
      await closeSequenceAudio();
    }
  }

  function setGeneratedVideo(blob, audioIncluded = true) {
    if (!blob || !blob.type || !blob.type.startsWith('video/') || blob.size === 0) {
      throw new Error('The generated video file is empty or invalid.');
    }
    if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
    generatedVideoBlob = blob;
    generatedVideoUrl = URL.createObjectURL(blob);
    videoPreview.src = generatedVideoUrl;
    videoPreview.hidden = false;
    canvas.hidden = true;
    if (stage.classList) stage.classList.add('video-ready');
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
    videoPreview.load();

    downloadButton.disabled = false;
    downloadButton.setAttribute('aria-busy', 'false');
    downloadButton.innerHTML = '<span aria-hidden="true">↓</span> Download Video';
    const extension = blob.type.includes('mp4') ? 'MP4' : 'WEBM';
    const sizeMb = (blob.size / (1024 * 1024)).toFixed(1);
    downloadNote.textContent = audioIncluded
      ? `Your ${extension} video is ready (${sizeMb} MB), with the soundtrack. Preview it above or download it now.`
      : `Your ${extension} video is ready (${sizeMb} MB). This browser could not embed the soundtrack in the file.`;
  }

  function showCanvasPlayer() {
    videoPreview.pause();
    videoPreview.hidden = true;
    canvas.hidden = false;
    if (stage.classList) stage.classList.remove('video-ready');
    lastAnimationTimestamp = 0;
    scheduleAnimation();
  }

  function downloadGeneratedVideo() {
    if (!generatedVideoBlob || !generatedVideoBlob.type.startsWith('video/') || generatedVideoBlob.size === 0) {
      downloadButton.disabled = true;
      downloadNote.textContent = 'No completed video is available yet. Press Play surprise to generate one.';
      return;
    }

    downloadButton.disabled = true;
    downloadButton.setAttribute('aria-busy', 'true');
    downloadButton.innerHTML = '<span aria-hidden="true">…</span> Preparing Download';
    try {
      const extension = generatedVideoBlob.type.includes('mp4') ? 'mp4' : 'webm';
      const url = generatedVideoUrl || URL.createObjectURL(generatedVideoBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `a-little-universe-birthday-surprise.${extension}`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      downloadNote.textContent = `Download started: a-little-universe-birthday-surprise.${extension}`;
    } catch (error) {
      console.error('Video download failed:', error);
      downloadNote.textContent = 'The download could not start. Try again or use the video player menu to save the file.';
    } finally {
      downloadButton.innerHTML = '<span aria-hidden="true">↓</span> Download Video';
      downloadButton.setAttribute('aria-busy', 'false');
      downloadButton.disabled = !(generatedVideoBlob && generatedVideoBlob.size > 0);
    }
  }

  function scrollToVideoPlayer() {
    const prefersReducedMotion = window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stage.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  async function playSequence() {
    if (sequenceRunning) return;
    scrollToVideoPlayer();
    showCanvasPlayer();
    sequenceRunning = true;
    playButton.disabled = true;
    playButton.setAttribute('aria-busy', 'true');
    downloadButton.disabled = true;
    downloadButton.setAttribute('aria-busy', 'true');
    downloadButton.innerHTML = '<span aria-hidden="true">…</span> Generating Video';
    downloadNote.textContent = 'Your birthday video is being generated while the surprise plays. Keep this page open.';

    sequenceToken += 1;
    const token = sequenceToken;
    const audioStart = startSequenceAudio(true);
    let capture = null;
    let completed = false;
    let captureFailed = false;

    try {
      await preloadPromise;
      if (token !== sequenceToken) return;
      if (!photos.length) {
        alert('No photos are available yet. Check the assets folder.');
        downloadButton.disabled = !(generatedVideoBlob && generatedVideoBlob.size > 0);
        downloadButton.innerHTML = '<span aria-hidden="true">↓</span> Download Video';
        downloadButton.setAttribute('aria-busy', 'false');
        downloadNote.textContent = 'Add at least one photo, then press Play surprise to generate a video.';
        return;
      }

      try {
        capture = await beginVideoGeneration(audioStart);
      } catch (error) {
        captureFailed = true;
        console.error('Video generation is unavailable:', error);
        try { await audioStart; } catch (_) {}
        downloadButton.disabled = !(generatedVideoBlob && generatedVideoBlob.size > 0);
        downloadButton.innerHTML = '<span aria-hidden="true">↓</span> Download Video';
        downloadButton.setAttribute('aria-busy', 'false');
        downloadNote.textContent = generatedVideoBlob && generatedVideoBlob.size > 0
          ? `${error.message} The animation will still play; your last completed video remains available to download.`
          : `${error.message} The animation will still play, but this run cannot be downloaded.`;
      }
      if (token !== sequenceToken) return;

      const name = (nameInput.value || 'Honey').trim().slice(0, 28) || 'Honey';
      const message = (messageInput.value || 'You deserve every beautiful thing.').trim().slice(0, 180);
      const selectedPhotos = [...photos];
      const photoTotal = selectedPhotos.length;
      const totalStages = photoTotal + 4;
      const stageLabel = number => `${String(number).padStart(2, '0')} / ${String(totalStages).padStart(2, '0')}`;

      currentMode = 'flow';
      scheduleAnimation();
      setStatus('PREPARING YOUR PHOTOGRAPHS', stageLabel(1), 'The little lights are getting everything ready...');
      const photoPreparation = preparePhotoTargets(selectedPhotos, token);
      if (!(await wait(2200, token))) return;
      if (!(await photoPreparation)) return;

      morphToText(['TODAY IS', 'ALL ABOUT YOU'], 'A DAY JUST FOR YOU', stageLabel(1), 'Some days deserve their own little universe.');
      if (!(await waitForFormationAndPause(token))) return;

      for (let index = 0; index < photoTotal; index += 1) {
        if (token !== sequenceToken) return;
        morphToPhoto(selectedPhotos[index].image, stageLabel(index + 2), index + 1, photoTotal);
        if (!(await waitForFormationAndPause(token))) return;
      }

      const birthdayStage = photoTotal + 2;
      morphToText(['HAPPY', 'BIRTHDAY'], 'THE MOST BEAUTIFUL DAY', stageLabel(birthdayStage), 'A whole universe, wishing you the happiest birthday.');
      if (!(await waitForFormationAndPause(token))) return;

      const nameStage = photoTotal + 3;
      const nameLines = name.length > 18 ? [name.slice(0, 18), 'THIS IS YOUR DAY'] : [name, 'THIS IS YOUR DAY'];
      morphToText(nameLines, 'FOR YOU', stageLabel(nameStage), 'Every little star is here for you.', { serif: true });
      if (!(await waitForFormationAndPause(token))) return;

      const messageStage = photoTotal + 4;
      const words = wrapMessage(message, 25).slice(0, 3);
      morphToText(words.length ? words : ['YOU DESERVE', 'THE WORLD'], 'A LITTLE NOTE FROM ME', stageLabel(messageStage), 'Made with love, just for you.', { serif: true });
      if (!(await waitForFormationAndPause(token))) return;
      currentMode = 'flow';
      setStatus('MADE WITH LOVE, JUST FOR YOU', stageLabel(totalStages), 'The little lights keep dancing. Replay whenever you like.');
      // Keep the finished scene in the generated file for a brief closing beat.
      if (!(await wait(1200, token))) return;
      completed = token === sequenceToken;
    } catch (error) {
      console.error('The birthday sequence encountered an error:', error);
      stageHint.textContent = 'Something interrupted the animation. Refresh the page and try again.';
      if (!captureFailed) downloadNote.textContent = `Video generation failed: ${error.message || 'unknown error'}`;
    } finally {
      if (capture) {
        downloadButton.disabled = true;
        downloadButton.setAttribute('aria-busy', 'true');
        downloadButton.innerHTML = '<span aria-hidden="true">…</span> Finalizing Video';
        try {
          await finishVideoGeneration(capture, completed && token === sequenceToken);
          if (!(completed && token === sequenceToken)) {
            downloadButton.disabled = !(generatedVideoBlob && generatedVideoBlob.size > 0);
            downloadButton.innerHTML = '<span aria-hidden="true">↓</span> Download Video';
            downloadButton.setAttribute('aria-busy', 'false');
            downloadNote.textContent = 'Video generation was cancelled before the full surprise finished. Press Play surprise to try again.';
          }
        } catch (error) {
          console.error('Could not finalize the birthday video:', error);
          downloadButton.disabled = !(generatedVideoBlob && generatedVideoBlob.size > 0);
          downloadButton.innerHTML = '<span aria-hidden="true">↓</span> Download Video';
          downloadButton.setAttribute('aria-busy', 'false');
          downloadNote.textContent = `Could not finish the video file: ${error.message || 'please try again'}`;
        }
      } else {
        await closeSequenceAudio();
        downloadButton.disabled = !(generatedVideoBlob && generatedVideoBlob.size > 0);
        downloadButton.innerHTML = '<span aria-hidden="true">↓</span> Download Video';
        downloadButton.setAttribute('aria-busy', 'false');
      }
      // A cancelled run also releases the play lock, but only after capture cleanup.
      sequenceRunning = false;
      playButton.disabled = photos.length === 0;
      playButton.setAttribute('aria-busy', 'false');
    }
  }

  function wrapMessage(text, maxChars) {
    const words = text.split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (next.length > maxChars && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }

  function returnToFlow() {
    sequenceToken += 1;
    if (activeWaitCancel) activeWaitCancel();
    if (activeFormationCancel) activeFormationCancel();
    if (activePauseCancel) activePauseCancel();
    // Keep the play control locked until any active capture has been finalized.
    if (audioElement) audioElement.pause();
    showCanvasPlayer();
    currentMode = 'flow';
    setStatus('A LITTLE SOMETHING FOR SOMEONE SPECIAL', '01 / 04', 'Move your pointer through the particles. They will gently drift around it.');
    playButton.disabled = sequenceRunning || photos.length === 0;
    downloadButton.disabled = !(generatedVideoBlob && generatedVideoBlob.size > 0);
    downloadButton.setAttribute('aria-busy', 'false');
    downloadButton.innerHTML = '<span aria-hidden="true">↓</span> Download Video';
    if (!generatedVideoBlob) downloadNote.textContent = 'Play the surprise to generate your video. The download button will be enabled when it is ready.';
  }

  async function loadBundledPhotos() {
    const loaded = await Promise.all(PRELOADED_PHOTOS.map(async (item, index) => {
      const image = new Image();
      image.decoding = 'async';
      image.fetchPriority = 'low';
      image.src = item.src;
      try {
        if (image.decode) await image.decode();
        else await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; });
        return { id: `bundled-${index + 1}`, name: item.name, image, url: item.src, bundled: true, revokeUrl: false };
      } catch (error) {
        console.error(`Could not load bundled photo: ${item.src}`, error);
        return null;
      }
    }));
    photos = loaded.filter(Boolean);
    refreshPhotoCollection();
    if (photos.length) {
      playButton.disabled = false;
      setStatus('YOUR PHOTOS ARE READY', `0${photos.length} MOMENTS`, `${photos.length} preloaded photographs. Press Play surprise when you are ready.`);
      stageHint.textContent = 'Your photos are ready. Press Play surprise.';
    } else {
      setStatus('PHOTOS COULD NOT LOAD', 'CHECK ASSETS', 'Make sure the assets folder is next to index.html.');
      playButton.disabled = true;
    }
  }

  function refreshPhotoCollection() {
    photoPreviewGrid.replaceChildren();
    photos.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'photo-thumb';
      const image = document.createElement('img');
      image.alt = `Selected photo ${index + 1}`;
      image.loading = 'lazy';
      image.decoding = 'async';
      image.fetchPriority = 'low';
      image.src = item.url;
      const name = document.createElement('span');
      name.className = 'photo-thumb-name';
      name.textContent = item.name || item.file?.name || `Photo ${index + 1}`;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.setAttribute('aria-label', `Remove ${item.name || item.file?.name || `photo ${index + 1}`}`);
      remove.title = 'Remove photo';
      remove.textContent = '×';
      remove.addEventListener('click', () => {
        if (item.revokeUrl && item.url) URL.revokeObjectURL(item.url);
        photos = photos.filter(photoItem => photoItem.id !== item.id);
        refreshPhotoCollection();
        setStatus('PHOTO COLLECTION UPDATED', `${photos.length} PHOTO${photos.length === 1 ? '' : 'S'}`, 'Your selected photographs are ready for the particle sequence.');
      });
      card.append(image, name, remove);
      photoPreviewGrid.appendChild(card);
    });
    photoCount.textContent = `${photos.length} PHOTO${photos.length === 1 ? '' : 'S'}`;
    photoCollection.hidden = photos.length === 0;
    photoStatus.textContent = photos.length
      ? `${photos.length} of ${MAX_PHOTOS} photos ready — add one more or press Play surprise`
      : `No photos loaded. Add photos below to begin.`;
  }

  photoInput.addEventListener('change', async event => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    const availableSlots = MAX_PHOTOS - photos.length;
    if (availableSlots <= 0) {
      alert(`You can add up to ${MAX_PHOTOS} photos. Remove one to add another.`);
      photoInput.value = '';
      return;
    }
    const filesToLoad = files.slice(0, availableSlots);
    if (files.length > availableSlots) {
      alert(`Only ${availableSlots} more photo(s) can be added. The first ${availableSlots} selected file(s) will be loaded.`);
    }

    const invalidFiles = filesToLoad.filter(file => !file.type.startsWith('image/'));
    if (invalidFiles.length) alert('Some selected files were not images and will be skipped.');

    const validFiles = filesToLoad.filter(file => file.type.startsWith('image/'));
    for (const file of validFiles) {
      const duplicate = photos.some(item => item.file && item.file.name === file.name && item.file.size === file.size && item.file.lastModified === file.lastModified);
      if (duplicate) continue;
      const objectUrl = URL.createObjectURL(file);
      try {
        const image = await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error(`Could not read ${file.name}`));
          img.src = objectUrl;
        });
        photos.push({ id: `${file.name}-${file.lastModified}-${Math.random()}`, file, name: file.name, image, url: objectUrl, revokeUrl: true });
      } catch (error) {
        URL.revokeObjectURL(objectUrl);
        console.warn(error);
        alert(`Could not open "${file.name}". Try a JPG or PNG version.`);
      }
    }
    refreshPhotoCollection();
    if (photos.length) {
      setStatus('PHOTOS ADDED — READY TO BECOME LIGHT', `${photos.length} PHOTO${photos.length === 1 ? '' : 'S'}`, 'Press Play surprise to let the particles reveal each photograph.');
    }
    // Reset so the same file can be selected again after it has been removed.
    photoInput.value = '';
  });

  musicInput.addEventListener('change', event => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      alert('Please choose an audio file.');
      musicInput.value = '';
      return;
    }
    if (audioElement) {
      audioElement.pause();
      audioElement.src = '';
      audioElement = null;
    }
    if (audioUrl && audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
    audioUrl = URL.createObjectURL(file);
    musicStatus.textContent = `Custom song: ${file.name}`;
    musicInput.value = '';
  });

  playButton.addEventListener('click', playSequence);
  flowButton.addEventListener('click', returnToFlow);
  downloadButton.addEventListener('click', downloadGeneratedVideo);

  stage.addEventListener('pointermove', event => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.active = true;
  });
  stage.addEventListener('pointerleave', () => { pointer.active = false; });
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resizeCanvas, 160);
  });

  musicStatus.textContent = 'Included: Teri Nazron Ka Dil Pe Hua Hai Asar';
  downloadButton.disabled = true;
  downloadButton.setAttribute('aria-busy', 'false');
  playButton.setAttribute('aria-busy', 'false');
  resizeCanvas();
  if ('IntersectionObserver' in window) {
    const stageObserver = new IntersectionObserver(entries => {
      stageInView = Boolean(entries[0] && entries[0].isIntersecting);
      if (stageInView) scheduleAnimation();
    }, { threshold: 0.01 });
    stageObserver.observe(stage);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      lastAnimationTimestamp = 0;
      scheduleAnimation();
    }
  });
  setStatus('LOADING YOUR PHOTOS', 'PLEASE WAIT', 'Seven preloaded photographs and your song are being prepared.');
  window.addEventListener('beforeunload', () => {
    if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
  });
  preloadPromise = loadBundledPhotos();
  scheduleAnimation();
})();

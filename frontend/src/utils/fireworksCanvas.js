export function createFireworksController(canvas) {
  const ctx = canvas.getContext('2d');
  let dpr = 1, w = 0, h = 0, rafId = 0, lastTime = 0, running = false;
  const confetti = [], streamers = [], bursts = [], sparkles = [], celebrationBursts = [];
  const maxParticles = 140;
  let nextConfettiBurst = 0, nextStreamer = 0, nextBurst = 0, nextCelebration = 0;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const resizeObserver = new ResizeObserver(resize);

  const CHAMPAGNE = ['#C69B3C', '#D4AF37', '#E8C56D', '#F3DC9B'];
  const EMERALD = ['#059669', '#047857', '#10B981', '#34D399'];
  const NAVY = ['#0F2342', '#1B3B6F', '#1E40AF', '#2D5A9E'];
  const CORAL = ['#B87333', '#C9853D', '#D4A574'];
  const ROSE = ['#C44569', '#D6336C', '#E85D75'];
  const PALETTES = [CHAMPAGNE, EMERALD, NAVY, CORAL, ROSE];

  function rand(min, max) { return Math.random() * (max - min) + min; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function pickPalette() { return pick(PALETTES); }

  function resize() {
    dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  class ConfettiPiece {
    constructor(x, y, vx, vy, palette, fromTop = false) {
      this.x = x; this.y = y; this.vx = vx; this.vy = vy;
      this.palette = palette; this.color = pick(palette);
      this.w = rand(5, 12); this.h = rand(3, 5);
      this.shape = Math.random() < 0.3 ? 'rect' : Math.random() < 0.5 ? 'diamond' : 'ribbon';
      this.tilt = rand(-Math.PI, Math.PI);
      this.spin = rand(-2.5, 2.5);
      this.swayAmp = rand(0.4, 1.2);
      this.swayFreq = rand(0.7, 1.6);
      this.swayPhase = rand(0, Math.PI * 2);
      this.life = 0; this.maxLife = fromTop ? rand(9, 15) : rand(5, 9);
      this.drag = 0.985; this.gravity = 0.14;
      this.initialY = y;
      this.opacity = 0.85;
    }
    step(dt) {
      this.life += dt;
      this.vy += this.gravity * dt * 60;
      this.vx *= this.drag; this.vy *= this.drag;
      this.swayPhase += dt * this.swayFreq * 2 * Math.PI;
      this.vx += Math.sin(this.swayPhase) * this.swayAmp * dt * 60 * 0.25;
      this.x += this.vx * dt * 60;
      this.y += this.vy * dt * 60;
      this.tilt += this.spin * dt * 60;
    }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      const scaleY = Math.cos(this.tilt);
      if (Math.abs(scaleY) < 0.02) return;
      const alpha = p * this.opacity * (0.7 + 0.3 * Math.abs(scaleY));
      const shimmer = Math.abs(scaleY) > 0.7 && Math.sin(this.life * 25) > 0.5 ? 1.25 : 1;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.tilt);
      ctx.scale(1, scaleY);
      ctx.globalAlpha = alpha * shimmer;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      if (this.shape === 'rect') {
        ctx.rect(-this.w / 2, -this.h / 2, this.w, this.h);
      } else if (this.shape === 'diamond') {
        ctx.moveTo(0, -this.h / 2);
        ctx.lineTo(this.w / 2, 0);
        ctx.lineTo(0, this.h / 2);
        ctx.lineTo(-this.w / 2, 0);
        ctx.closePath();
      } else {
        ctx.moveTo(-this.w / 2, -this.h / 3);
        ctx.lineTo(this.w / 2, -this.h / 4);
        ctx.lineTo(this.w / 3, this.h / 3);
        ctx.lineTo(-this.w / 3, this.h / 4);
        ctx.closePath();
      }
      ctx.fill();
      ctx.restore();
    }
    get done() { return this.life >= this.maxLife || this.y > h + 60; }
  }

  class Streamer {
    constructor(x, y, vx, vy, palette) {
      this.x = x; this.y = y; this.vx = vx; this.vy = vy;
      this.palette = palette; this.segments = 14;
      this.history = Array.from({ length: this.segments }, () => ({ x, y }));
      this.color = pick(palette);
      this.width = rand(1.5, 3);
      this.life = 0; this.maxLife = rand(4, 6);
      this.gravity = 0.11; this.drag = 0.99;
    }
    step(dt) {
      this.life += dt;
      this.vy += this.gravity * dt * 60;
      this.vx *= this.drag; this.vy *= this.drag;
      this.x += this.vx * dt * 60;
      this.y += this.vy * dt * 60;
      this.history.shift();
      this.history.push({ x: this.x, y: this.y });
    }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      ctx.strokeStyle = this.color;
      ctx.lineWidth = this.width * p;
      ctx.lineCap = 'round';
      ctx.globalAlpha = p * 0.85;
      ctx.beginPath();
      ctx.moveTo(this.history[0].x, this.history[0].y);
      for (const pt of this.history) ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    get done() { return this.life >= this.maxLife || this.y > h + 60; }
  }

  class BurstParticle {
    constructor(x, y, angle, speed, color) {
      this.x = x; this.y = y;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.color = color;
      this.history = [];
      this.maxHistory = 8;
      this.life = 0; this.maxLife = rand(1.3, 2.0);
      this.gravity = 0.07; this.drag = 0.975;
      this.sparkleChance = 0.12;
    }
    step(dt) {
      this.life += dt;
      this.history.push({ x: this.x, y: this.y });
      if (this.history.length > this.maxHistory) this.history.shift();
      this.vy += this.gravity * dt * 60;
      this.vx *= this.drag; this.vy *= this.drag;
      this.x += this.vx * dt * 60;
      this.y += this.vy * dt * 60;
    }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      ctx.strokeStyle = this.color;
      ctx.lineWidth = Math.max(1, 2.2 * p);
      ctx.lineCap = 'round';
      ctx.globalAlpha = p;
      ctx.beginPath();
      if (this.history.length > 1) {
        ctx.moveTo(this.history[0].x, this.history[0].y);
        for (const pt of this.history) ctx.lineTo(pt.x, pt.y);
      }
      ctx.lineTo(this.x, this.y);
      ctx.stroke();
      if (p > 0.35 && Math.random() < this.sparkleChance) {
        const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 3.5 * p);
        g.addColorStop(0, '#F3DC9BCC');
        g.addColorStop(1, '#F3DC9B00');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 2.5 * p, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    get done() { return this.life >= this.maxLife; }
  }

  class CelebrationBurst {
    constructor(x, y) {
      this.x = x; this.y = y;
      this.particles = [];
      this.ringRadius = 0;
      this.maxRingRadius = rand(80, 140);
      this.life = 0; this.maxLife = rand(2.2, 3.2);
      const palette = pickPalette();
      const count = rand(35, 50);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + rand(-0.15, 0.15);
        const speed = rand(3, 7);
        this.particles.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: pick(palette),
          size: rand(2.5, 4.5),
          history: [],
          maxHistory: 10,
          life: 0, maxLife: rand(1.8, 2.6),
          gravity: 0.06, drag: 0.97,
        });
      }
    }
    step(dt) {
      this.life += dt;
      this.ringRadius += dt * 60 * (this.maxRingRadius / (this.maxLife * 60));
      for (const p of this.particles) {
        p.life += dt;
        p.history.push({ x: p.x, y: p.y });
        if (p.history.length > p.maxHistory) p.history.shift();
        p.vy += p.gravity * dt * 60;
        p.vx *= p.drag; p.vy *= p.drag;
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
      }
    }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      ctx.save();
      ctx.globalAlpha = p * 0.6;
      ctx.strokeStyle = '#C69B3C';
      ctx.lineWidth = 1.5 * p;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.ringRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      for (const pt of this.particles) {
        const pp = 1 - pt.life / pt.maxLife; if (pp <= 0) continue;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1, 2 * pp);
        ctx.lineCap = 'round';
        ctx.globalAlpha = pp * 0.9;
        ctx.beginPath();
        if (pt.history.length > 1) {
          ctx.moveTo(pt.history[0].x, pt.history[0].y);
          for (const h of pt.history) ctx.lineTo(h.x, h.y);
        }
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    get done() { return this.life >= this.maxLife; }
  }

  class Sparkle {
    constructor(x, y, color) {
      this.x = x; this.y = y;
      this.color = color;
      this.life = 0; this.maxLife = rand(0.7, 1.2);
      this.size = rand(2, 4);
      this.vx = rand(-0.25, 0.25);
      this.vy = rand(-0.4, -0.08);
    }
    step(dt) {
      this.life += dt;
      this.x += this.vx * dt * 60;
      this.y += this.vy * dt * 60;
      this.vy += 0.04 * dt * 60;
    }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size * p * 2);
      g.addColorStop(0, `${this.color}FF`);
      g.addColorStop(1, `${this.color}00`);
      ctx.fillStyle = g;
      ctx.globalAlpha = p;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size * p * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    get done() { return this.life >= this.maxLife; }
  }

  function launchConfettiBurst() {
    const palette = pickPalette();
    const count = rand(12, 18);
    for (let i = 0; i < count; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const x = side < 0 ? rand(w * 0.08, w * 0.28) : rand(w * 0.72, w * 0.92);
      const y = h - rand(15, 45);
      const vx = side * rand(1.2, 3);
      const vy = -rand(3.5, 6.5);
      if (confetti.length + streamers.length + bursts.length + sparkles.length + celebrationBursts.length < maxParticles) {
        confetti.push(new ConfettiPiece(x, y, vx, vy, palette));
      }
    }
    if (Math.random() < 0.35 && streamers.length < 2) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const x = side < 0 ? rand(w * 0.12, w * 0.22) : rand(w * 0.78, w * 0.88);
      const y = h - rand(8, 25);
      const vx = side * rand(1.5, 3.5);
      const vy = -rand(4.5, 7.5);
      streamers.push(new Streamer(x, y, vx, vy, palette));
    }
  }

  function launchTopConfetti() {
    if (confetti.length > maxParticles * 0.5) return;
    const palette = pickPalette();
    const count = rand(2, 5);
    for (let i = 0; i < count; i++) {
      const x = rand(w * 0.18, w * 0.82);
      const y = -rand(15, 35);
      const vx = rand(-0.4, 0.4);
      const vy = rand(0.7, 1.6);
      confetti.push(new ConfettiPiece(x, y, vx, vy, palette, true));
    }
  }

  function launchBurst() {
    const palette = pickPalette();
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side < 0 ? rand(w * 0.18, w * 0.38) : rand(w * 0.62, w * 0.82);
    const y = rand(h * 0.18, h * 0.42);
    const count = rand(25, 35);
    const baseColor = pick(palette);
    for (let i = 0; i < count; i++) {
      const angle = rand(-Math.PI * 0.75, -Math.PI * 0.25) + (side < 0 ? 0 : Math.PI);
      const speed = rand(2.2, 5);
      if (bursts.length + sparkles.length < maxParticles) {
        bursts.push(new BurstParticle(x, y, angle, speed, baseColor));
      }
    }
    for (let i = 0; i < 10; i++) {
      if (sparkles.length < maxParticles) {
        sparkles.push(new Sparkle(x, y, pick(CHAMPAGNE)));
      }
    }
  }

  function launchCelebration() {
    const x = rand(w * 0.25, w * 0.75);
    const y = rand(h * 0.15, h * 0.55);
    celebrationBursts.push(new CelebrationBurst(x, y));
  }

  function tick(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    ctx.clearRect(0, 0, w, h);

    const t = now / 1000;
    if (t >= nextConfettiBurst) {
      launchConfettiBurst();
      nextConfettiBurst = t + rand(2.8, 3.8);
    }
    if (t >= nextStreamer) {
      launchTopConfetti();
      nextStreamer = t + rand(2.0, 3.3);
    }
    if (t >= nextBurst && bursts.length < 50) {
      launchBurst();
      nextBurst = t + rand(1.8, 2.6);
    }
    if (t >= nextCelebration && celebrationBursts.length < 3) {
      launchCelebration();
      nextCelebration = t + rand(3.5, 5.5);
    }

    for (let i = confetti.length - 1; i >= 0; i--) {
      confetti[i].step(dt); confetti[i].draw(); if (confetti[i].done) confetti.splice(i, 1);
    }
    for (let i = streamers.length - 1; i >= 0; i--) {
      streamers[i].step(dt); streamers[i].draw(); if (streamers[i].done) streamers.splice(i, 1);
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      bursts[i].step(dt); bursts[i].draw(); if (bursts[i].done) bursts.splice(i, 1);
    }
    for (let i = celebrationBursts.length - 1; i >= 0; i--) {
      celebrationBursts[i].step(dt); celebrationBursts[i].draw(); if (celebrationBursts[i].done) celebrationBursts.splice(i, 1);
    }
    for (let i = sparkles.length - 1; i >= 0; i--) {
      sparkles[i].step(dt); sparkles[i].draw(); if (sparkles[i].done) sparkles.splice(i, 1);
    }

    rafId = requestAnimationFrame(tick);
  }

  function onVisibility() {
    if (document.hidden) pause(); else if (!prefersReduced.matches) start();
  }
  function onReduced(e) { if (e.matches) pause(); else if (!document.hidden) start(); }

  function start() {
    if (running) return; running = true; lastTime = performance.now();
    const t = lastTime / 1000;
    nextConfettiBurst = t + rand(0.6, 1.4);
    nextStreamer = t + rand(1.0, 1.8);
    nextBurst = t + rand(0.4, 1.0);
    nextCelebration = t + rand(1.5, 2.5);
    rafId = requestAnimationFrame(tick);
  }
  function pause() { running = false; cancelAnimationFrame(rafId); }
  function destroy() {
    pause();
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVisibility);
    prefersReduced.removeEventListener('change', onReduced);
    resizeObserver.disconnect();
  }

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibility);
  prefersReduced.addEventListener('change', onReduced);
  resizeObserver.observe(canvas);
  if (prefersReduced.matches) return { start: () => {}, pause: () => {}, destroy };
  return { start, pause, destroy };
}
export function createFireworksController(canvas) {
  const ctx = canvas.getContext('2d');
  let dpr = 1, w = 0, h = 0, rafId = 0, lastTime = 0, running = false;
  const confetti = [], fireworks = [], skyBlooms = [];
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const resizeObserver = new ResizeObserver(resize);

  const GOLD = '#FFD700';
  const CHAMPAGNE = '#FFF3B0';
  const CORAL = '#FB7185';
  const MAGENTA = '#E879F9';
  const CYAN = '#38BDF8';
  const EMERALD = '#34D399';
  const WHITE = '#FFFFFF';
  const PALETTES = [
    [GOLD, CHAMPAGNE, WHITE],
    [CORAL, GOLD, WHITE],
    [CYAN, MAGENTA, WHITE],
    [EMERALD, GOLD, WHITE],
    [MAGENTA, CYAN, WHITE],
  ];

  function rand(min, max) { return Math.random() * (max - min) + min; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function pickPalette() { return pick(PALETTES); }

  function resize() {
    dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  class FoilConfetti {
    constructor() {
      this.x = rand(w * 0.02, w * 0.98);
      this.y = h + rand(10, 60);
      this.vx = rand(-0.8, 0.8);
      this.vy = -rand(1.2, 2.8);
      this.color = pick([GOLD, CHAMPAGNE, CYAN, WHITE]);
      this.w = rand(6, 14); this.h = rand(3, 6);
      this.tilt = rand(-Math.PI, Math.PI);
      this.spin = rand(-1.8, 1.8);
      this.swayAmp = rand(0.5, 1.5);
      this.swayFreq = rand(0.6, 1.3);
      this.swayPhase = rand(0, Math.PI * 2);
      this.life = 0; this.maxLife = rand(12, 20);
      this.drag = 0.988; this.gravity = 0.06;
    }
    step(dt) {
      this.life += dt;
      this.vy += this.gravity * dt * 60;
      this.vx *= this.drag; this.vy *= this.drag;
      this.swayPhase += dt * this.swayFreq * 2 * Math.PI;
      this.vx += Math.sin(this.swayPhase) * this.swayAmp * dt * 60 * 0.2;
      this.x += this.vx * dt * 60;
      this.y += this.vy * dt * 60;
      this.tilt += this.spin * dt * 60;
    }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      const scaleY = Math.cos(this.tilt);
      if (Math.abs(scaleY) < 0.02) return;
      const alpha = p * 0.9 * (0.6 + 0.4 * Math.abs(scaleY));
      const shimmer = Math.abs(scaleY) > 0.7 && Math.sin(this.life * 30) > 0.6 ? 1.3 : 1;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.tilt);
      ctx.scale(1, scaleY);
      ctx.globalAlpha = alpha * shimmer;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.rect(-this.w / 2, -this.h / 2, this.w, this.h);
      ctx.fill();
      ctx.restore();
    }
    get done() { return this.life >= this.maxLife || this.y < -40; }
  }

  class FireworkParticle {
    constructor(x, y, angle, speed, color, type, maxHistory = 10) {
      this.x = x; this.y = y;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.color = color;
      this.type = type;
      this.history = [];
      this.maxHistory = maxHistory;
      this.life = 0; this.maxLife = rand(1.2, 2.0);
      this.gravity = type === 'willow' ? 0.035 : 0.065;
      this.drag = type === 'crackle' ? 0.965 : 0.975;
      this.size = type === 'willow' ? rand(1.5, 2.5) : rand(2, 3.5);
      this.twinklePhase = rand(0, Math.PI * 2);
    }
    step(dt) {
      this.life += dt;
      this.history.push({ x: this.x, y: this.y });
      if (this.history.length > this.maxHistory) this.history.shift();
      this.vy += this.gravity * dt * 60;
      this.vx *= this.drag; this.vy *= this.drag;
      this.x += this.vx * dt * 60;
      this.y += this.vy * dt * 60;
      this.twinklePhase += dt * 15;
    }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      ctx.globalCompositeOperation = 'lighter';
      const twinkle = this.type === 'willow' && Math.sin(this.twinklePhase) > 0.7;
      if (this.history.length > 1) {
        const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size * p * 4);
        g.addColorStop(0, this.color + (twinkle ? 'FF' : Math.floor(p * 200).toString(16).padStart(2, '0')));
        g.addColorStop(1, this.color + '00');
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(1, 2.5 * p);
        ctx.lineCap = 'round';
        ctx.globalAlpha = p * (twinkle ? 1.2 : 0.9);
        ctx.beginPath();
        ctx.moveTo(this.history[0].x, this.history[0].y);
        for (const pt of this.history) ctx.lineTo(pt.x, pt.y);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();
      }
      if (this.type === 'crackle' && p < 0.4 && Math.random() < 0.15) {
        const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 4 * p);
        g.addColorStop(0, WHITE + 'CC');
        g.addColorStop(1, WHITE + '00');
        ctx.fillStyle = g;
        ctx.globalAlpha = p * 1.5;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 2.5 * p, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    get done() { return this.life >= this.maxLife; }
  }

  class Firework {
    constructor(x, y, palette, style) {
      this.x = x; this.y = y; this.palette = palette; this.style = style;
      this.particles = [];
      this.coreLife = 0; this.coreMaxLife = 0.15;
      this.ringRadius = 0;
      this.maxRingRadius = rand(110, 210);
      this.maxLife = rand(2.5, 3.8);
      this.life = 0;
      const count = rand(65, 95);
      const historyLen = rand(9, 11);
      if (style === 'chrysanthemum') {
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + rand(-0.1, 0.1);
          const speed = rand(2.5, 6.5);
          const color = i < count * 0.15 ? WHITE : pick(palette);
          this.particles.push(new FireworkParticle(x, y, angle, speed, color, 'chrysanthemum', historyLen));
        }
      } else if (style === 'willow') {
        for (let i = 0; i < count; i++) {
          const angle = rand(-Math.PI * 0.6, -Math.PI * 0.4) + rand(-0.3, 0.3);
          const speed = rand(1.5, 4.5);
          const color = pick([GOLD, CHAMPAGNE]);
          this.particles.push(new FireworkParticle(x, y, angle, speed, color, 'willow', historyLen));
        }
      } else if (style === 'doubleRing') {
        const outerColor = pick(palette);
        const innerColor = pick(palette.filter(c => c !== outerColor) || [WHITE]);
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + rand(-0.08, 0.08);
          const ring = i < count * 0.5 ? 0 : 1;
          const speed = ring === 0 ? rand(3.5, 6.5) : rand(2, 4.5);
          const color = ring === 0 ? outerColor : innerColor;
          this.particles.push(new FireworkParticle(x, y, angle, speed, color, 'doubleRing', historyLen));
        }
        this.ringRadius = 0;
      } else {
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + rand(-0.12, 0.12);
          const speed = rand(2.8, 6);
          const color = pick(palette);
          this.particles.push(new FireworkParticle(x, y, angle, speed, color, 'crackle', historyLen));
        }
      }
    }
    step(dt) {
      this.life += dt;
      this.coreLife += dt;
      if (this.style === 'doubleRing') this.ringRadius += dt * 60 * (this.maxRingRadius / (this.maxLife * 60 * 0.6));
      for (const p of this.particles) p.step(dt);
    }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      ctx.globalCompositeOperation = 'lighter';
      if (this.coreLife < this.coreMaxLife) {
        const cp = 1 - this.coreLife / this.coreMaxLife;
        const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 30 * cp);
        g.addColorStop(0, WHITE + Math.floor(cp * 255).toString(16).padStart(2, '0'));
        g.addColorStop(0.5, this.palette[0] + Math.floor(cp * 180).toString(16).padStart(2, '0'));
        g.addColorStop(1, this.palette[0] + '00');
        ctx.fillStyle = g;
        ctx.globalAlpha = cp * 0.9;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 30 * cp, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.style === 'doubleRing' && this.ringRadius > 0 && this.ringRadius < this.maxRingRadius) {
        const rp = 1 - this.ringRadius / this.maxRingRadius;
        ctx.strokeStyle = this.palette[0];
        ctx.lineWidth = 2 * rp;
        ctx.globalAlpha = rp * 0.7;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.ringRadius, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const pt of this.particles) pt.draw();
      ctx.globalAlpha = 1;
    }
    get done() { return this.life >= this.maxLife; }
  }

  class SkyBloom {
    constructor(x, y, color) {
      this.x = x; this.y = y; this.color = color;
      this.life = 0; this.maxLife = 0.42;
      this.maxRadius = rand(180, 280);
    }
    step(dt) { this.life += dt; }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      const r = this.maxRadius * (1 - p);
      const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r);
      g.addColorStop(0, this.color + Math.floor(p * 56).toString(16).padStart(2, '0'));
      g.addColorStop(1, this.color + '00');
      ctx.fillStyle = g;
      ctx.globalAlpha = p * 0.22;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    get done() { return this.life >= this.maxLife; }
  }

  let nextLaunch = 0;
  let openingSalvoDone = false;

  function launchSalvo() {
    const cx = w / 2;
    const positions = [w * 0.22, cx, w * 0.78];
    positions.forEach((x, i) => {
      const palette = pickPalette();
      const style = ['chrysanthemum', 'doubleRing', 'willow'][i];
      const y = h * rand(0.22, 0.38);
      fireworks.push(new Firework(x, y, palette, style));
      skyBlooms.push(new SkyBloom(x, y, palette[0]));
    });
  }

  function launchFirework() {
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side < 0 ? rand(w * 0.12, w * 0.38) : rand(w * 0.62, w * 0.88);
    const y = rand(h * 0.15, h * 0.45);
    const palette = pickPalette();
    const style = pick(['chrysanthemum', 'willow', 'doubleRing', 'crackle']);
    fireworks.push(new Firework(x, y, palette, style));
    skyBlooms.push(new SkyBloom(x, y, palette[0]));
    if (Math.random() < 0.15) {
      setTimeout(() => launchFirework(), rand(80, 180));
      setTimeout(() => launchFirework(), rand(200, 350));
    }
  }

  function spawnConfetti() {
    if (confetti.length < 45) confetti.push(new FoilConfetti());
  }

  function tick(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    ctx.clearRect(0, 0, w, h);

    const t = now / 1000;
    if (!openingSalvoDone) {
      launchSalvo();
      openingSalvoDone = true;
      nextLaunch = t + rand(0.55, 0.95);
    } else if (t >= nextLaunch && fireworks.length < 7) {
      launchFirework();
      nextLaunch = t + rand(0.55, 0.95);
    }
    if (t * 1000 % 1200 < dt * 1000 && confetti.length < 45) spawnConfetti();

    for (let i = confetti.length - 1; i >= 0; i--) {
      confetti[i].step(dt); confetti[i].draw(); if (confetti[i].done) confetti.splice(i, 1);
    }
    for (let i = fireworks.length - 1; i >= 0; i--) {
      fireworks[i].step(dt); fireworks[i].draw(); if (fireworks[i].done) fireworks.splice(i, 1);
    }
    for (let i = skyBlooms.length - 1; i >= 0; i--) {
      skyBlooms[i].step(dt); skyBlooms[i].draw(); if (skyBlooms[i].done) skyBlooms.splice(i, 1);
    }

    rafId = requestAnimationFrame(tick);
  }

  function onVisibility() {
    if (document.hidden) pause(); else if (!prefersReduced.matches) start();
  }
  function onReduced(e) { if (e.matches) pause(); else if (!document.hidden) start(); }

  function start() {
    if (running) return; running = true; lastTime = performance.now();
    openingSalvoDone = false;
    nextLaunch = lastTime / 1000 + rand(0.55, 0.95);
    confetti.length = 0; fireworks.length = 0; skyBlooms.length = 0;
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
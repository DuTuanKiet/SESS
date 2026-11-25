export function createFireworksController(canvas) {
  const ctx = canvas.getContext('2d');
  let dpr = 1, w = 0, h = 0, rafId = 0, lastTime = 0, running = false;
  const confetti = [], fireworks = [], skyBlooms = [];
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const resizeObserver = new ResizeObserver(resize);

  const GOLD = '#C69214';
  const CRIMSON = '#B91C1C';
  const ROYAL_BLUE = '#1D4ED8';
  const EMERALD = '#047857';
  const SAPPHIRE = '#7C3AED';
  const COPPER = '#EA580C';
  const WHITE = '#FFFFFF';
  const PALETTES = [
    [GOLD, WHITE],
    [CRIMSON, GOLD],
    [ROYAL_BLUE, WHITE],
    [EMERALD, GOLD],
    [SAPPHIRE, WHITE],
    [COPPER, GOLD],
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
      this.vx = rand(-0.6, 0.6);
      this.vy = -rand(1.0, 2.2);
      this.color = pick([GOLD, CRIMSON, ROYAL_BLUE, EMERALD, SAPPHIRE, COPPER, WHITE]);
      this.w = rand(7, 12); this.h = rand(4, 7);
      this.tilt = rand(-Math.PI, Math.PI);
      this.spin = rand(-1.5, 1.5);
      this.swayAmp = rand(0.4, 1.2);
      this.swayFreq = rand(0.5, 1.1);
      this.swayPhase = rand(0, Math.PI * 2);
      this.life = 0; this.maxLife = rand(14, 22);
      this.drag = 0.985; this.gravity = 0.055;
    }
    step(dt) {
      this.life += dt;
      this.vy += this.gravity * dt * 60;
      this.vx *= this.drag; this.vy *= this.drag;
      this.swayPhase += dt * this.swayFreq * 2 * Math.PI;
      this.vx += Math.sin(this.swayPhase) * this.swayAmp * dt * 60 * 0.18;
      this.x += this.vx * dt * 60;
      this.y += this.vy * dt * 60;
      this.tilt += this.spin * dt * 60;
    }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      const scaleY = Math.cos(this.tilt);
      if (Math.abs(scaleY) < 0.02) return;
      const alpha = p * 0.95 * (0.65 + 0.35 * Math.abs(scaleY));
      const shimmer = Math.abs(scaleY) > 0.7 && Math.sin(this.life * 28) > 0.55 ? 1.25 : 1;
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
      this.life = 0; this.maxLife = rand(1.3, 2.2);
      this.gravity = type === 'willow' ? 0.03 : 0.06;
      this.drag = type === 'crackle' ? 0.96 : 0.97;
      this.size = type === 'willow' ? rand(2, 3) : rand(2.5, 4);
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
      this.twinklePhase += dt * 14;
    }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      ctx.globalCompositeOperation = 'source-over';
      const twinkle = this.type === 'willow' && Math.sin(this.twinklePhase) > 0.7;
      if (this.history.length > 1) {
        const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size * p * 5);
        g.addColorStop(0, this.color + (twinkle ? 'FF' : Math.floor(p * 220).toString(16).padStart(2, '0')));
        g.addColorStop(1, this.color + '00');
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(1.5, 3 * p);
        ctx.lineCap = 'round';
        ctx.globalAlpha = p * (twinkle ? 1.15 : 0.95);
        ctx.beginPath();
        ctx.moveTo(this.history[0].x, this.history[0].y);
        for (const pt of this.history) ctx.lineTo(pt.x, pt.y);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();
      }
      if (this.type === 'crackle' && p < 0.45 && Math.random() < 0.12) {
        const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 4 * p);
        g.addColorStop(0, WHITE + 'DD');
        g.addColorStop(1, WHITE + '00');
        ctx.fillStyle = g;
        ctx.globalAlpha = p * 1.3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 3 * p, 0, Math.PI * 2);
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
      this.coreLife = 0; this.coreMaxLife = 0.18;
      this.ringRadius = 0;
      this.maxRingRadius = rand(120, 220);
      this.maxLife = rand(2.8, 4.2);
      this.life = 0;
      const count = rand(40, 56);
      const historyLen = rand(10, 12);
      if (style === 'chrysanthemum') {
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + rand(-0.08, 0.08);
          const speed = rand(2.8, 6.8);
          const color = i < count * 0.12 ? WHITE : pick(palette);
          this.particles.push(new FireworkParticle(x, y, angle, speed, color, 'chrysanthemum', historyLen));
        }
      } else if (style === 'willow') {
        for (let i = 0; i < count; i++) {
          const angle = rand(-Math.PI * 0.65, -Math.PI * 0.35) + rand(-0.25, 0.25);
          const speed = rand(1.6, 4.8);
          const color = pick([GOLD, WHITE]);
          this.particles.push(new FireworkParticle(x, y, angle, speed, color, 'willow', historyLen));
        }
      } else if (style === 'doubleRing') {
        const outerColor = pick(palette);
        const innerColor = pick(palette.filter(c => c !== outerColor) || [WHITE]);
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + rand(-0.06, 0.06);
          const ring = i < count * 0.5 ? 0 : 1;
          const speed = ring === 0 ? rand(3.8, 7) : rand(2.2, 4.8);
          const color = ring === 0 ? outerColor : innerColor;
          this.particles.push(new FireworkParticle(x, y, angle, speed, color, 'doubleRing', historyLen));
        }
        this.ringRadius = 0;
      } else {
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + rand(-0.1, 0.1);
          const speed = rand(3, 6.5);
          const color = pick(palette);
          this.particles.push(new FireworkParticle(x, y, angle, speed, color, 'crackle', historyLen));
        }
      }
    }
    step(dt) {
      this.life += dt;
      this.coreLife += dt;
      if (this.style === 'doubleRing') this.ringRadius += dt * 60 * (this.maxRingRadius / (this.maxLife * 60 * 0.55));
      for (const p of this.particles) p.step(dt);
    }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      ctx.globalCompositeOperation = 'source-over';
      if (this.coreLife < this.coreMaxLife) {
        const cp = 1 - this.coreLife / this.coreMaxLife;
        const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 35 * cp);
        g.addColorStop(0, WHITE + Math.floor(cp * 255).toString(16).padStart(2, '0'));
        g.addColorStop(0.5, this.palette[0] + Math.floor(cp * 200).toString(16).padStart(2, '0'));
        g.addColorStop(1, this.palette[0] + '00');
        ctx.fillStyle = g;
        ctx.globalAlpha = cp * 0.95;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 35 * cp, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.style === 'doubleRing' && this.ringRadius > 0 && this.ringRadius < this.maxRingRadius) {
        const rp = 1 - this.ringRadius / this.maxRingRadius;
        ctx.strokeStyle = this.palette[0];
        ctx.lineWidth = 2.5 * rp;
        ctx.globalAlpha = rp * 0.8;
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
      this.life = 0; this.maxLife = 0.38;
      this.maxRadius = rand(160, 260);
    }
    step(dt) { this.life += dt; }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      const r = this.maxRadius * (1 - p);
      const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r);
      g.addColorStop(0, this.color + Math.floor(p * 50).toString(16).padStart(2, '0'));
      g.addColorStop(1, this.color + '00');
      ctx.fillStyle = g;
      ctx.globalAlpha = p * 0.18;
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
    const positions = [w * 0.2, cx, w * 0.8];
    positions.forEach((x, i) => {
      const palette = pickPalette();
      const style = ['chrysanthemum', 'doubleRing', 'willow'][i];
      const y = h * rand(0.18, 0.35);
      fireworks.push(new Firework(x, y, palette, style));
      skyBlooms.push(new SkyBloom(x, y, palette[0]));
    });
  }

  function launchFirework() {
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side < 0 ? rand(w * 0.1, w * 0.35) : rand(w * 0.65, w * 0.9);
    const y = rand(h * 0.12, h * 0.42);
    const palette = pickPalette();
    const style = pick(['chrysanthemum', 'willow', 'doubleRing', 'crackle']);
    fireworks.push(new Firework(x, y, palette, style));
    skyBlooms.push(new SkyBloom(x, y, palette[0]));
    if (Math.random() < 0.12) {
      setTimeout(() => launchFirework(), rand(70, 160));
      setTimeout(() => launchFirework(), rand(180, 320));
    }
  }

  function spawnConfetti() {
    if (confetti.length < 50) confetti.push(new FoilConfetti());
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
      nextLaunch = t + rand(0.4, 0.7);
    } else if (t >= nextLaunch && fireworks.length < 6) {
      launchFirework();
      nextLaunch = t + rand(1.2, 1.8);
    }
    if (t * 1000 % 1100 < dt * 1000 && confetti.length < 50) spawnConfetti();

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
    nextLaunch = lastTime / 1000 + rand(0.4, 0.7);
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
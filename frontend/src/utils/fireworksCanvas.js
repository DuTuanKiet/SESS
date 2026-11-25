export function createFireworksController(canvas) {
  const ctx = canvas.getContext('2d');
  let dpr = 1, w = 0, h = 0, rafId = 0, lastTime = 0, running = false;
  const rockets = [], particles = [], flashes = [];
  const maxConcurrent = 4;
  let nextLaunch = 0;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const colorPairs = [
    ['#FFD166', '#FF9F1C'], ['#FF4D6D', '#FF758F'],
    ['#38BDF8', '#22D3EE'], ['#34D399', '#2DD4BF'],
    ['#C084FC', '#F472B6'], ['#FFFDF5', '#FDE68A']
  ];

  function resize() {
    dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function rand(min, max) { return Math.random() * (max - min) + min; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  class Rocket {
    constructor() {
      this.x = rand(w * 0.2, w * 0.8);
      this.y = h;
      this.targetY = rand(h * 0.15, h * 0.45);
      this.vx = rand(-0.8, 0.8);
      this.vy = rand(-8.5, -6.5);
      this.trail = []; this.color = pick(colorPairs)[0];
      this.exploded = false; this.life = 0;
    }
    step(dt) {
      if (this.exploded) return;
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 10) this.trail.shift();
      this.vy += 9.8 * dt * 0.3;
      this.x += this.vx * dt * 60;
      this.y += this.vy * dt * 60;
      this.life += dt;
      if (this.y <= this.targetY || this.vy > 0) this.explode();
    }
    draw() {
      ctx.strokeStyle = this.color; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath();
      ctx.moveTo(this.trail[0]?.x ?? this.x, this.trail[0]?.y ?? this.y);
      for (const p of this.trail) ctx.lineTo(p.x, p.y);
      ctx.lineTo(this.x, this.y);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    explode() {
      if (this.exploded) return;
      this.exploded = true;
      const [c1, c2] = pick(colorPairs);
      const type = Math.floor(Math.random() * 4);
      const count = type === 2 ? 180 : type === 1 ? 140 : 120;
      for (let i = 0; i < count; i++) particles.push(new Particle(this.x, this.y, c1, c2, type));
      flashes.push(new SkyFlash(this.x, this.y, c1));
      if (rockets.length < maxConcurrent) nextLaunch = performance.now() / 1000 + rand(0.85, 1.4);
    }
  }

  class SkyFlash {
    constructor(x, y, color) { this.x = x; this.y = y; this.color = color; this.life = 0; this.maxLife = 0.35; }
    step(dt) { this.life += dt; }
    draw() {
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, w * 0.6);
      g.addColorStop(0, `${this.color}CC`); g.addColorStop(1, `${this.color}00`);
      ctx.fillStyle = g; ctx.globalAlpha = 0.16 * p; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
    }
    get done() { return this.life >= this.maxLife; }
  }

  class Particle {
    constructor(x, y, c1, c2, type) {
      this.x = x; this.y = y; this.c1 = c1; this.c2 = c2; this.type = type;
      this.history = []; this.life = 0; this.maxLife = type === 1 ? 2.8 : type === 3 ? 1.2 : 2.0;
      const angle = Math.random() * Math.PI * 2;
      const speed = type === 1 ? rand(1.5, 3.5) : type === 2 ? rand(2.5, 5.5) : rand(2, 4.5);
      this.vx = Math.cos(angle) * speed; this.vy = Math.sin(angle) * speed;
      this.twinkle = Math.random() < 0.3; this.twinkleTimer = 0;
    }
    step(dt) {
      this.history.push({ x: this.x, y: this.y });
      if (this.history.length > 8) this.history.shift();
      this.vy += 9.8 * dt * 0.4; this.vx *= 0.992; this.vy *= 0.992;
      this.x += this.vx * dt * 60; this.y += this.vy * dt * 60;
      this.life += dt;
      if (this.twinkle) { this.twinkleTimer += dt; if (this.twinkleTimer > 0.12) this.twinkleTimer = 0; }
    }
    draw() {
      if (this.history.length < 2) return;
      const p = 1 - this.life / this.maxLife; if (p <= 0) return;
      const color = this.life < this.maxLife * 0.6 ? this.c1 : this.c2;
      const tw = this.twinkle && this.twinkleTimer < 0.06 ? 1 : p;
      ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, 2.5 * p);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = tw;
      ctx.beginPath();
      ctx.moveTo(this.history[0].x, this.history[0].y);
      for (const pt of this.history) ctx.lineTo(pt.x, pt.y);
      ctx.lineTo(this.x, this.y);
      ctx.stroke();
      if (p > 0.4) {
        const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 4 * p);
        g.addColorStop(0, `${color}FF`); g.addColorStop(1, `${color}00`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(this.x, this.y, 3 * p, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    get done() { return this.life >= this.maxLife; }
  }

  function tick(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000); lastTime = now;
    ctx.clearRect(0, 0, w, h);
    if (now / 1000 >= nextLaunch && rockets.length < maxConcurrent) {
      rockets.push(new Rocket()); nextLaunch = now / 1000 + rand(0.85, 1.4);
    }
    for (let i = rockets.length - 1; i >= 0; i--) {
      rockets[i].step(dt); rockets[i].draw(); if (rockets[i].exploded) rockets.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      particles[i].step(dt); particles[i].draw(); if (particles[i].done) particles.splice(i, 1);
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].step(dt); flashes[i].draw(); if (flashes[i].done) flashes.splice(i, 1);
    }
    rafId = requestAnimationFrame(tick);
  }

  function onVisibility() {
    if (document.hidden) pause(); else if (!prefersReduced.matches) start();
  }
  function onReduced(e) { if (e.matches) pause(); else if (!document.hidden) start(); }

  function start() {
    if (running) return; running = true; lastTime = performance.now();
    nextLaunch = lastTime / 1000 + rand(0.2, 0.6); rafId = requestAnimationFrame(tick);
  }
  function pause() { running = false; cancelAnimationFrame(rafId); }
  function destroy() {
    pause(); window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVisibility);
    prefersReduced.removeEventListener('change', onReduced);
  }

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibility);
  prefersReduced.addEventListener('change', onReduced);
  if (prefersReduced.matches) return { start: () => {}, pause: () => {}, destroy };
  return { start, pause, destroy };
}
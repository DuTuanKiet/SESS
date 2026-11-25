export function createFireworksController(canvas) {
  const ctx = canvas.getContext('2d');
  let raf = null;
  let running = false;
  let particles = [];
  let confetti = [];
  let lastLaunch = 0;
  let lastConfettiBurst = 0;
  const dpr = window.devicePixelRatio || 1;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const colors = ['#D4AF37','#F59E0B','#E11D48','#2563EB','#10B981','#8B5CF6','#EC4899'];

  function spawnConfetti() {
    const w = canvas.width / dpr;
    for (let i = 0; i < 60; i++) {
      confetti.push({
        x: Math.random() * w,
        y: -20,
        vx: (Math.random() - 0.5) * 1.5,
        vy: 1 + Math.random() * 2,
        color: colors[Math.floor(Math.random()*colors.length)],
        size: 6 + Math.random()*6,
        shape: Math.floor(Math.random()*3),
        spin: Math.random()*Math.PI*2,
        spinSpeed: (Math.random()-0.5)*0.2,
        sway: Math.random()*Math.PI*2,
        swaySpeed: 0.02 + Math.random()*0.03,
        life: 1
      });
    }
  }

  function launchFirework(side) {
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    const x = side === 'left' ? w*(0.10+Math.random()*0.14) : w*(0.76+Math.random()*0.14);
    const y = h*(0.14+Math.random()*0.34);
    const count = 38 + Math.floor(Math.random()*15);
    for (let i=0;i<count;i++){
      const ang = (i/count)*Math.PI*2;
      const speed = 2 + Math.random()*2.5;
      particles.push({
        x, y,
        vx: Math.cos(ang)*speed,
        vy: Math.sin(ang)*speed,
        color: colors[Math.floor(Math.random()*colors.length)],
        life: 1,
        trail: []
      });
    }
  }

  function step() {
    if (document.hidden) { raf = requestAnimationFrame(step); return; }
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation = 'source-over';

    // confetti
    if (confetti.length < 65) spawnConfetti();
    confetti = confetti.filter(c => c.y < h+20);
    confetti.forEach(c => {
      c.x += c.vx + Math.sin(c.sway)*0.5;
      c.y += c.vy;
      c.sway += c.swaySpeed;
      c.spin += c.spinSpeed;
      ctx.save();
      ctx.translate(c.x,c.y);
      ctx.rotate(c.spin);
      const scaleY = Math.cos(c.spin);
      ctx.scale(1, Math.abs(scaleY)+0.1);
      ctx.fillStyle = c.color;
      if (c.shape === 0) ctx.fillRect(-c.size/2,-3,c.size,6);
      else if (c.shape === 1) ctx.fillRect(-7,-2,14,4);
      else { ctx.beginPath(); ctx.moveTo(0,-4); ctx.lineTo(4,0); ctx.lineTo(0,4); ctx.lineTo(-4,0); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    });

    // fireworks
    const now = performance.now();
    if (now - lastLaunch > 900 + Math.random()*600) {
      launchFirework(Math.random()<0.5?'left':'right');
      lastLaunch = now;
    }
    particles = particles.filter(p => p.life > 0.02);
    particles.forEach(p => {
      p.trail.push({x:p.x,y:p.y});
      if (p.trail.length > 7) p.trail.shift();
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.05;
      p.vx *= 0.98;
      p.life -= 0.012;
      // trail
      for (let i=0;i<p.trail.length-1;i++){
        ctx.globalAlpha = (i/p.trail.length)*p.life;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.trail[i].x,p.trail[i].y);
        ctx.lineTo(p.trail[i+1].x,p.trail[i+1].y);
        ctx.stroke();
      }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x,p.y,2,0,Math.PI*2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    // confetti burst every 2.8s
    if (now - lastConfettiBurst > 2800) {
      lastConfettiBurst = now;
      const w2 = canvas.width/dpr;
      for (let side of ['left','right']) {
        const sx = side==='left'? w2*0.05 : w2*0.95;
        for (let i=0;i<12;i++){
          confetti.push({
            x: sx, y: canvas.height/dpr,
            vx: (side==='left'?1:-1)*(1+Math.random()*2),
            vy: -4 - Math.random()*3,
            color: colors[Math.floor(Math.random()*colors.length)],
            size: 7, shape: Math.floor(Math.random()*3),
            spin: 0, spinSpeed: (Math.random()-0.5)*0.3,
            sway: 0, swaySpeed: 0.03, life:1
          });
        }
      }
    }

    raf = requestAnimationFrame(step);
  }

  function start(){ if(running) return; running=true; lastLaunch=performance.now(); lastConfettiBurst=performance.now(); launchFirework('left'); launchFirework('right'); raf=requestAnimationFrame(step); }
  function pause(){ running=false; if(raf) cancelAnimationFrame(raf); }
  function destroy(){ pause(); ro.disconnect(); particles=[]; confetti=[]; }
  return { start, pause, destroy };
}

// Partial canvas scene: plain black backdrop, stars/glow, roofed-well.png, and basic Mimic reactions.
// Missing: ResizeObserver, emerge animation, particle bursts, slash/shield/feather VFX, reduced motion.
const scene = $('scene'), ctx = scene.getContext('2d');
const images = {};
const ready = Promise.all(['well', 'neutral', 'laugh', 'hurt'].map(name => new Promise((ok, fail) => {
  const img = images[name] = new Image();
  img.onload = ok;
  img.onerror = () => fail(new Error('Cannot load ' + name));
  img.src = 'assets/' + (name === 'well' ? 'roofed-well' : name) + '.png';
})));
const stars = Array.from({length: 50}, () => ({
  x: Math.random(), y: .12 + Math.random() * .68, seed: Math.random() * 30, size: 1 + Math.random() * 1.5
}));
let stage, face = 'neutral', reactionAt = -1e5, lastTime = 0, raf;
let active = false;

function layout() {
  const box = scene.getBoundingClientRect(), w = box.width, h = box.height;
  const scale = Math.min(2, window.devicePixelRatio || 1);
  const buffer = canvas(Math.round(w * scale), Math.round(h * scale));
  scene.width = buffer.width; scene.height = buffer.height;
  const bg = buffer.getContext('2d');
  bg.scale(scale, scale); ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const top = h * .19;
  const wellH = h * .585 - top;
  const wy = top;
  const wellW = Math.min(wellH * .86, w * .39);
  const rim = wy + .84 * wellH;
  const size = Math.min(wellH * .58, wellW * .68);
  bg.fillStyle = '#000';
  bg.fillRect(0, 0, w, h);
  const glow = bg.createRadialGradient(w / 2, rim - size * .4, 0, w / 2, rim - size * .4, size * .75);
  glow.addColorStop(0, '#85bcff77'); glow.addColorStop(1, '#7187ff00');
  bg.fillStyle = glow; bg.fillRect(0, 0, w, h);
  bg.imageSmoothingEnabled = false;
  bg.drawImage(images.well, 250, 0, 754, 1254, (w - wellW) / 2, wy, wellW, wellH);
  stage = {w, h, wellW, rim, size, buffer};
}

function react(result) {
  face = result === 'hit' ? 'hurt' : result === 'hurt' ? 'laugh' : 'neutral';
  reactionAt = performance.now();
}

function drawMimic(t) {
  if (!active) return;
  const {w, size, rim, wellW} = stage;
  const age = t - reactionAt;
  const rise = Math.sin(t * .0028) * .012;
  const hit = Math.max(0, 1 - age / 450);
  const dx = face === 'hurt' ? Math.sin(age * .07) * hit * .05 : 0;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, rim - wellW * .052);
  ctx.lineTo(w / 2 + wellW * .36, rim - wellW * .038);
  ctx.quadraticCurveTo(w / 2, rim + wellW * .05, w / 2 - wellW * .36, rim - wellW * .038);
  ctx.lineTo(0, rim - wellW * .052); ctx.closePath(); ctx.clip();
  ctx.translate(w / 2 + dx * size, rim + size * .02);
  ctx.scale(1, 1 + rise);
  ctx.imageSmoothingEnabled = false;
  const key = state.game.end || age < 1200 ? face : 'neutral';
  const offset = key === 'hurt' ? -.018 : key === 'neutral' ? .016 : 0;
  ctx.drawImage(images[key], size * (-.5 + offset), -size, size, size);
  ctx.restore();
}

function frame(now) {
  if (now - lastTime >= 30) {
    lastTime = now;
    const {w, h, buffer} = stage;
    ctx.drawImage(buffer, 0, 0, w, h);
    const t = now / 1000;
    for (const s of stars) {
      const bright = (.5 + .5 * Math.cos(t * 1.6 + s.seed)) ** 2;
      ctx.globalAlpha = .8 * bright;
      ctx.fillStyle = '#fff5aa';
      ctx.fillRect(s.x * w, s.y * h, s.size, s.size);
    }
    ctx.globalAlpha = 1;
    drawMimic(now);
  }
  raf = requestAnimationFrame(frame);
}

ready.then(() => {
  layout();
  // BUG: missing ResizeObserver(layout), so window resizing distorts the scene.
  frame(performance.now());
});

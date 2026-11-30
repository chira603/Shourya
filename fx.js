// J.A.R.V.I.S. explosion effects: bomb-style blasts, shockwaves, screen shake and a fiery colour change
// that run while a question is being processed, and a big final blast when the answer arrives.
(function () {
'use strict'
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const rnd = (a, b) => a + Math.random() * (b - a)
const mode = () => { try { return JSON.parse(localStorage.getItem('jarvis.settings') || '{}').fx || 'on' } catch { return 'on' } }
let cv, ctx, W = 0, H = 0, dpr = 1, raf = 0, last = 0
const P = [], R = []
let flash = 0, busy = false, loop = 0, badge = null, au = null, gotToken = false, hideT = 0

function ensure() {
  if (cv) return
  cv = document.createElement('canvas'); cv.id = 'fxCanvas'; cv.setAttribute('aria-hidden', 'true')
  document.body.appendChild(cv); ctx = cv.getContext('2d')
  badge = document.createElement('div'); badge.id = 'fxBadge'; badge.setAttribute('aria-hidden', 'true'); document.body.appendChild(badge)
  size(); addEventListener('resize', size)
}
function size() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px' }

/* ---------- sound ---------- */
function boom(p) {
  if (mode() !== 'on') return
  try {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return
    au = au || new A(); if (au.state === 'suspended') au.resume()
    const t = au.currentTime, d = 0.9, len = (au.sampleRate * d) | 0, buf = au.createBuffer(1, len, au.sampleRate), ch = buf.getChannelData(0)
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
    const n = au.createBufferSource(); n.buffer = buf
    const lp = au.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2200, t); lp.frequency.exponentialRampToValueAtTime(120, t + d)
    const g = au.createGain(); g.gain.value = Math.min(0.45, 0.16 * p)
    n.connect(lp); lp.connect(g); g.connect(au.destination); n.start(t)
    const o = au.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.5)
    const og = au.createGain(); og.gain.setValueAtTime(Math.min(0.45, 0.2 * p), t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.6)
    o.connect(og); og.connect(au.destination); o.start(t); o.stop(t + 0.7)
  } catch {}
}

/* ---------- screen shake ---------- */
function shake(p) {
  if (reduce) return
  const cls = p > 1.5 ? 'fx-shake-big' : 'fx-shake'
  document.querySelectorAll('.shell,.vstage,.scan-modal').forEach((e) => {
    e.classList.remove('fx-shake', 'fx-shake-big'); void e.offsetWidth; e.classList.add(cls)
    setTimeout(() => e.classList.remove(cls), 700)
  })
}

/* ---------- the explosion ---------- */
function explode(x, y, power) {
  if (mode() === 'off') return
  ensure()
  if (reduce) { flash = Math.min(0.35, flash + 0.2); kick(); return }
  const k = Math.sqrt(power), lite = P.length > 700, mob = W < 700 ? 0.6 : 1
  for (let i = 0, n = Math.round(34 * power * mob); i < n; i++) { const a = rnd(0, 6.283), s = rnd(40, 380) * k; P.push({ t: 'f', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: -60, d: 2.2, r: rnd(8, 26) * k, life: 0, max: rnd(0.5, 1.0) }) }
  for (let i = 0, n = Math.round(48 * power * mob); i < n; i++) { const a = rnd(0, 6.283), s = rnd(200, 900) * k; P.push({ t: 's', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 520, d: 0.6, r: 1.6, life: 0, max: rnd(0.5, 1.3) }) }
  if (!lite) {
    for (let i = 0, n = Math.round(10 * power * mob); i < n; i++) { const a = rnd(0, 6.283), s = rnd(20, 120) * k; P.push({ t: 'm', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: -30, d: 1.2, r: rnd(18, 44) * k, life: 0, max: rnd(1.2, 2.2) }) }
    for (let i = 0, n = Math.round(14 * power * mob); i < n; i++) { const a = rnd(0, 6.283), s = rnd(120, 520) * k; P.push({ t: 'd', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, g: 700, d: 0.4, r: rnd(2, 5), rot: rnd(0, 6), vr: rnd(-12, 12), life: 0, max: rnd(0.8, 1.6) }) }
  }
  R.push({ x, y, life: 0, max: 0.75, size: rnd(200, 340) * Math.pow(power, 0.6) }, { x, y, life: -0.08, max: 0.95, size: rnd(300, 480) * Math.pow(power, 0.6) })
  flash = Math.min(0.9, flash + 0.28 * power)
  shake(power); kick()
}
function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } }
const fire = (t) => (t < 0.15 ? '255,250,220' : t < 0.4 ? '255,200,60' : t < 0.7 ? '255,90,20' : '120,30,10')

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H)
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.life += dt
    if (p.life >= p.max) { P.splice(i, 1); continue }
    p.vx -= p.vx * p.d * dt; p.vy -= p.vy * p.d * dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt
    if (p.rot !== undefined) p.rot += p.vr * dt
  }
  ctx.globalCompositeOperation = 'source-over'
  for (const p of P) if (p.t === 'm') { const t = p.life / p.max; ctx.fillStyle = `rgba(70,60,55,${0.28 * (1 - t)})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + t), 0, 6.283); ctx.fill() }
  for (const p of P) if (p.t === 'd') { const t = p.life / p.max; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = `rgba(255,${Math.round(150 - 100 * t)},40,${1 - t})`; ctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2); ctx.restore() }
  ctx.globalCompositeOperation = 'lighter'
  for (const p of P) {
    const t = p.life / p.max
    if (p.t === 'f') { ctx.fillStyle = `rgba(${fire(t)},${0.85 * (1 - t)})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - t * 0.5), 0, 6.283); ctx.fill() }
    else if (p.t === 's') { ctx.strokeStyle = `rgba(255,${Math.round(210 - 110 * t)},90,${1 - t})`; ctx.lineWidth = p.r; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); ctx.stroke() }
  }
  for (let i = R.length - 1; i >= 0; i--) {
    const r = R[i]; r.life += dt
    if (r.life >= r.max) { R.splice(i, 1); continue }
    if (r.life < 0) continue
    const t = r.life / r.max, e = 1 - Math.pow(1 - t, 3)
    ctx.strokeStyle = `rgba(255,170,70,${0.7 * (1 - t)})`; ctx.lineWidth = 3 + 10 * (1 - t); ctx.beginPath(); ctx.arc(r.x, r.y, r.size * e, 0, 6.283); ctx.stroke()
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - t)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(r.x, r.y, r.size * e * 0.97, 0, 6.283); ctx.stroke()
  }
  ctx.globalCompositeOperation = 'source-over'
  if (flash > 0.01) { ctx.fillStyle = `rgba(255,236,205,${flash})`; ctx.fillRect(0, 0, W, H); flash *= Math.pow(0.02, dt) } else flash = 0
  if (P.length || R.length || flash) raf = requestAnimationFrame(frame)
  else { raf = 0; ctx.clearRect(0, 0, W, H) }
}

/* ---------- helpers ---------- */
function origin() {
  const el = document.getElementById('vsMic') || document.getElementById('sendBtn')
  if (el) { const r = el.getBoundingClientRect(); if (r.width) return [r.left + r.width / 2, r.top + r.height / 2] }
  return [innerWidth / 2, innerHeight * 0.8]
}
function say(t) { if (!badge) return; clearTimeout(hideT); badge.textContent = t; badge.classList.add('on') }
function tickLoop() {
  if (!busy) return
  if (!document.hidden && !reduce && mode() !== 'off') {
    explode(rnd(W * 0.08, W * 0.92), rnd(H * 0.1, H * 0.85), rnd(0.45, 0.95))
    if (Math.random() < 0.35) boom(0.35)
  }
  loop = setTimeout(tickLoop, rnd(550, 1000))
}

/* ---------- public API ---------- */
window.JarvisFX = {
  // A question was sent: ignition blast, screen turns fiery, mini-explosions keep going until the answer is ready.
  start() {
    if (mode() === 'off') return
    ensure(); busy = true; gotToken = false; clearTimeout(loop); clearTimeout(hideT)
    document.body.classList.remove('fx-reveal'); document.body.classList.add('fx-busy')
    say('⚡ IGNITION · PROCESSING QUESTION')
    const [x, y] = origin(); explode(x, y, 1.4); boom(1.5)
    setTimeout(() => { if (busy) { explode(W / 2, H / 2, 2.2); boom(1.8) } }, 180)
    if (!reduce) loop = setTimeout(tickLoop, 700)
  },
  // A real processing step happened (searching, reading, analysing…).
  step(label) {
    if (!busy || mode() === 'off') return
    say('⚡ ' + String(label).replace(/…$/, '').toUpperCase().slice(0, 60))
    if (!reduce) { explode(rnd(W * 0.2, W * 0.8), rnd(H * 0.2, H * 0.7), 1.1); boom(0.6) }
  },
  // First words of the answer arrived.
  token() {
    if (!busy || gotToken || mode() === 'off') return
    gotToken = true; say('⚡ ANSWER INCOMING'); explode(W / 2, H * 0.4, 1.3); boom(1)
  },
  // Answer finished ('ok'), failed ('error') or was stopped ('abort'): final blast and the screen returns to normal.
  finish(state) {
    if (!busy && !document.body.classList.contains('fx-busy')) return
    busy = false; clearTimeout(loop)
    if (mode() === 'off') { document.body.classList.remove('fx-busy'); return }
    ensure()
    if (state === 'ok') {
      say('✔ ANSWER READY')
      explode(W / 2, H / 2, 2.8); boom(2.4)
      setTimeout(() => explode(W * 0.22, H * 0.45, 1.6), 140); setTimeout(() => explode(W * 0.78, H * 0.45, 1.6), 260)
      setTimeout(() => { document.body.classList.remove('fx-busy'); document.body.classList.add('fx-reveal') }, 90)
      setTimeout(() => document.body.classList.remove('fx-reveal'), 1300)
    } else {
      say(state === 'error' ? '✖ REQUEST FAILED' : '■ STOPPED')
      explode(W / 2, H / 2, 0.9); document.body.classList.remove('fx-busy')
    }
    hideT = setTimeout(() => badge && badge.classList.remove('on'), 1500)
  },
  explode, boom,
}
})()

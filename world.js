// J.A.R.V.I.S. world scene (no text, animation only).
//  "think"  phase: a dotted globe starts at YOUR location and signals shoot out from here to cities all over the world.
//  "answer" phase: satellites orbit the globe, scan the surface and beam the answer down to your location.
(function () {
'use strict'
const D = Math.PI / 180, TAU = Math.PI * 2
const HERE = { lat: 23.02, lon: 72.57 } // Ahmedabad
const CITIES = [[51.5,-0.1],[40.7,-74],[-23.5,-46.6],[6.5,3.4],[30,31.2],[55.7,37.6],[39.9,116.4],[35.7,139.7],[-33.9,151.2],[1.35,103.8],[25.2,55.3],[34,-118.2],[-26.2,28],[19.4,-99.1],[48.9,2.35],[28.6,77.2],[-1.3,36.8],[59.3,18],[37.5,127],[-34.6,-58.4]]
// coarse continent outlines [lon,lat,...] used to build the dotted land
const POLY = [
 [-168,66,-162,70,-141,70,-128,70,-115,68,-95,72,-85,70,-80,64,-94,58,-86,55,-80,52,-78,58,-70,60,-62,58,-56,52,-66,45,-70,42,-76,38,-76,35,-81,31,-80,26,-83,29,-90,30,-97,27,-97,22,-94,18,-88,21,-87,16,-83,10,-78,8,-86,11,-92,14,-105,20,-106,23,-112,29,-115,30,-117,33,-121,35,-124,40,-124,47,-130,54,-140,60,-152,59,-165,55,-158,58,-165,62],
 [-78,8,-72,12,-62,10,-52,5,-50,0,-40,-3,-35,-6,-39,-14,-41,-22,-48,-26,-53,-34,-58,-38,-65,-41,-66,-47,-69,-52,-72,-54,-75,-48,-73,-38,-71,-30,-70,-18,-76,-14,-81,-6,-80,0,-77,4],
 [-9,43,-9,37,-5,36,3,43,9,44,16,38,19,41,23,36,27,37,36,36,35,31,34,29,38,20,43,13,45,12,52,16,58,19,60,22,56,26,51,25,48,29,57,26,62,25,67,24,72,21,73,16,77,8,80,13,80,16,87,21,92,22,94,17,98,16,98,8,101,3,104,1,101,6,103,10,105,9,109,12,108,17,106,20,110,21,117,23,122,30,121,36,119,39,122,40,125,38,129,35,129,40,135,43,141,52,142,59,156,51,163,58,170,60,180,65,180,69,160,70,140,72,110,77,100,78,80,73,70,73,60,69,45,68,35,69,25,71,15,69,5,62,8,58,11,58,14,56,19,60,25,65,30,61,22,54,14,54,9,54,4,52,-1,50,-4,48,-2,44],
 [-17,21,-13,28,-9,32,-6,36,10,37,11,33,20,31,32,31,34,28,38,20,43,12,51,12,48,5,40,-3,40,-15,35,-24,33,-27,27,-34,20,-35,17,-30,12,-17,13,-6,9,-1,9,4,3,6,-5,5,-13,8,-17,14],
 [-5,50,1,51,2,53,-2,57,-5,58,-6,55,-3,53],
 [130,32,135,34,140,35,141,41,142,45,140,43,136,37],
 [114,-22,122,-18,130,-12,137,-12,142,-11,146,-19,153,-26,150,-37,141,-38,131,-31,115,-34],
 [-55,60,-45,60,-20,70,-18,78,-30,83,-60,82,-72,78,-58,70],
 [95,5,98,4,106,-3,105,-6,101,-3],[109,1,117,7,119,1,116,-4,110,-3],[44,-25,47,-25,50,-15,49,-12,44,-16],[172,-34,178,-38,175,-41,172,-41],[131,-1,141,-3,150,-10,141,-9,135,-4],[-85,22,-74,20,-77,23],[80,9,82,7,80,6]
]
const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c } return c }
const toV = (lat, lon) => { const a = lat * D, b = lon * D; return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)] }
const rnd = (a, b) => a + Math.random() * (b - a)
const TILT = 0.38, CT = Math.cos(TILT), ST = Math.sin(TILT)
const tilt = (v) => [v[0], v[1] * CT - v[2] * ST, v[1] * ST + v[2] * CT]
const view = (v, s) => { const c = Math.cos(s), n = Math.sin(s); return tilt([v[0] * c - v[2] * n, v[1], v[0] * n + v[2] * c]) }
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

let cv, ctx, stopBtn, W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 100, raf = 0, last = 0
let land = null, stars = []
let on = false, phase = 'think', alpha = 0, time = 0, tPhase = 0, spin = HERE.lon * D
let arcs = [], rings = [], packets = [], accArc = 0, accRing = 0, accPkt = 0
const HV = toV(HERE.lat, HERE.lon)
const SATS = [{ i: 0.5, om: 0, a: 0, w: 0.55, r: 1.35 }, { i: 1.1, om: 1.2, a: 2, w: -0.45, r: 1.5 }, { i: 0.2, om: 2.4, a: 4, w: 0.7, r: 1.28 }, { i: 1.4, om: 3.6, a: 1, w: 0.4, r: 1.6 }, { i: 0.8, om: 5, a: 3, w: -0.6, r: 1.42 }]

function buildLand() {
  land = []
  for (let lat = -88; lat <= 88; lat += 2.6) {
    const n = Math.max(1, Math.round((360 * Math.cos(lat * D)) / 2.6))
    for (let k = 0; k < n; k++) { const lon = -180 + ((k + 0.5) * 360) / n; if (POLY.some((p) => inPoly(lon, lat, p))) land.push(toV(lat, lon)) }
  }
}
function ensure() {
  if (cv) return
  buildLand()
  cv = document.createElement('canvas'); cv.id = 'fxWorld'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); ctx = cv.getContext('2d')
  stopBtn = document.createElement('button'); stopBtn.id = 'fxStop'; stopBtn.setAttribute('aria-label', 'Stop')
  stopBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>'
  stopBtn.addEventListener('click', () => window.JarvisWorld.onStop && window.JarvisWorld.onStop())
  document.body.appendChild(stopBtn)
  size(); addEventListener('resize', size)
}
function size() {
  dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'
  cx = W / 2; cy = H / 2; R = Math.min(W * 0.36, H * 0.3)
  stars = []; for (let i = 0; i < 90; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, r: rnd(0.4, 1.4), p: rnd(0, 6) })
}
const scr = (p, alt) => [cx + p[0] * R * alt, cy - p[1] * R * alt]
// visible = on the near side of the globe, or outside its disc
const vis = (p, alt) => p[2] >= 0 || p[0] * p[0] + p[1] * p[1] > 1 / (alt * alt)

function slerp(a, b, ang, t) { if (ang < 1e-4) return a; const s = Math.sin(ang), k1 = Math.sin((1 - t) * ang) / s, k2 = Math.sin(t * ang) / s; return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2] }
function addRing(v, big) { rings.push({ v, age: 0, max: big ? 2 : 1.3, big }) }
function surfaceRing(r) {
  const c = r.v, up = Math.abs(c[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]
  let u = [up[1] * c[2] - up[2] * c[1], up[2] * c[0] - up[0] * c[2], up[0] * c[1] - up[1] * c[0]]; const ul = Math.hypot(...u); u = u.map((x) => x / ul)
  const w = [c[1] * u[2] - c[2] * u[1], c[2] * u[0] - c[0] * u[2], c[0] * u[1] - c[1] * u[0]]
  const rho = (r.age / r.max) * (r.big ? 0.9 : 0.32), cr = Math.cos(rho), sr = Math.sin(rho)
  ctx.strokeStyle = `rgba(120,240,255,${0.85 * (1 - r.age / r.max)})`; ctx.lineWidth = 2; ctx.beginPath()
  let pen = false
  for (let k = 0; k <= 48; k++) {
    const th = (k / 48) * TAU, ct = Math.cos(th), st = Math.sin(th)
    const q = [cr * c[0] + sr * (ct * u[0] + st * w[0]), cr * c[1] + sr * (ct * u[1] + st * w[1]), cr * c[2] + sr * (ct * u[2] + st * w[2])]
    const p = view(q, spin)
    if (p[2] > 0) { const [x, y] = scr(p, 1); pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true } else pen = false
  }
  ctx.stroke()
}
function satPos(s) {
  const x = Math.cos(s.a), y = Math.sin(s.a) * Math.sin(s.i), z = Math.sin(s.a) * Math.cos(s.i)
  const c = Math.cos(s.om), n = Math.sin(s.om)
  return tilt([x * c + z * n, y, -x * n + z * c])
}
function drawSat(p, ang, s, a) {
  const [x, y] = scr(p, s.r), k = 0.8 + 0.35 * p[2]
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(k, k); ctx.globalAlpha = a
  ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 10
  ctx.fillStyle = '#2f7bff'; ctx.strokeStyle = '#7df9ff'; ctx.lineWidth = 1
  ctx.fillRect(-15, -3, 10, 6); ctx.strokeRect(-15, -3, 10, 6); ctx.fillRect(5, -3, 10, 6); ctx.strokeRect(5, -3, 10, 6)
  ctx.fillStyle = '#e8fbff'; ctx.fillRect(-4, -4, 8, 8)
  ctx.fillStyle = Math.sin(time * 6 + s.om) > 0 ? '#ff5d6c' : '#7df9ff'; ctx.beginPath(); ctx.arc(0, -7, 1.6, 0, TAU); ctx.fill()
  ctx.restore()
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt
  alpha += ((on ? 1 : 0) - alpha) * Math.min(1, dt * 5); cv.style.opacity = alpha.toFixed(3)
  if (!on && alpha < 0.02) { cv.classList.remove('on'); stopBtn.classList.remove('on'); raf = 0; return }
  const ans = phase === 'answer', ta = time - tPhase, satA = ans ? Math.min(1, ta / 0.9) : 0
  // spin: think = slow turn starting from here; answer = settle back so your location faces the camera
  if (!ans) spin += dt * 0.22
  else { const d = ((HERE.lon * D - spin + Math.PI * 3) % TAU) - Math.PI; spin += d * Math.min(1, dt * 1.6) }
  SATS.forEach((s) => (s.a += s.w * dt))

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const bg = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, Math.max(W, H) * 0.75); bg.addColorStop(0, '#071a36'); bg.addColorStop(1, '#01030a')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
  for (const s of stars) { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 1.5 + s.p); ctx.fillStyle = '#cfefff'; ctx.fillRect(s.x, s.y, s.r, s.r) }
  ctx.globalAlpha = 1

  // satellites + orbits: far side first (the globe will cover them)
  const orbit = (front) => {
    if (!satA) return
    ctx.save(); ctx.globalAlpha = 0.28 * satA; ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 1; ctx.setLineDash([3, 7])
    for (const s of SATS) {
      let pen = false; ctx.beginPath()
      for (let k = 0; k <= 90; k++) {
        const a = (k / 90) * TAU, x = Math.cos(a), y = Math.sin(a) * Math.sin(s.i), z = Math.sin(a) * Math.cos(s.i), c = Math.cos(s.om), n = Math.sin(s.om)
        const p = tilt([x * c + z * n, y, -x * n + z * c]), ok = front ? p[2] >= 0 : p[2] < 0
        if (ok) { const [sx, sy] = scr(p, s.r); pen ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); pen = true } else pen = false
      }
      ctx.stroke()
    }
    ctx.restore()
    for (const s of SATS) {
      const p = satPos(s), q = satPos({ ...s, a: s.a + 0.03 * Math.sign(s.w) }), [x1, y1] = scr(p, s.r), [x2, y2] = scr(q, s.r)
      if ((p[2] >= 0) === front) drawSat(p, Math.atan2(y2 - y1, x2 - x1), s, satA)
    }
  }
  orbit(false)

  // globe body + atmosphere
  const glow = ctx.createRadialGradient(cx, cy, R * 0.95, cx, cy, R * 1.3); glow.addColorStop(0, 'rgba(0,229,255,.35)'); glow.addColorStop(1, 'rgba(0,229,255,0)')
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, R * 1.3, 0, TAU); ctx.fill()
  const gb = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.35, R * 0.1, cx, cy, R); gb.addColorStop(0, '#0e3a6e'); gb.addColorStop(1, '#030b1c')
  ctx.fillStyle = gb; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill()
  ctx.strokeStyle = 'rgba(0,229,255,.7)'; ctx.lineWidth = 1.5; ctx.stroke()
  // grid
  ctx.strokeStyle = 'rgba(0,229,255,.12)'; ctx.lineWidth = 1
  for (let lo = -180; lo < 180; lo += 30) { ctx.beginPath(); let pen = false; for (let la = -90; la <= 90; la += 6) { const p = view(toV(la, lo), spin); if (p[2] > 0) { const [x, y] = scr(p, 1); pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true } else pen = false } ctx.stroke() }
  for (let la = -60; la <= 60; la += 30) { ctx.beginPath(); let pen = false; for (let lo = -180; lo <= 180; lo += 6) { const p = view(toV(la, lo), spin); if (p[2] > 0) { const [x, y] = scr(p, 1); pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true } else pen = false } ctx.stroke() }
  // land dots
  ctx.fillStyle = '#4fe9ff'
  for (const v of land) { const p = view(v, spin); if (p[2] > 0.03) { ctx.globalAlpha = 0.25 + 0.65 * p[2]; const [x, y] = scr(p, 1), s = 1.2 + 1.2 * p[2]; ctx.fillRect(x - s / 2, y - s / 2, s, s) } }
  ctx.globalAlpha = 1

  // beacon at YOUR location
  accRing += dt; if (accRing > (ans ? 1.4 : 0.9)) { accRing = 0; addRing(HV, false) }
  const hp = view(HV, spin)
  if (hp[2] > 0) {
    const [hx, hy] = scr(hp, 1), [tx, ty] = scr(hp, 1.28)
    const g = ctx.createLinearGradient(hx, hy, tx, ty); g.addColorStop(0, 'rgba(255,209,102,.95)'); g.addColorStop(1, 'rgba(255,209,102,0)')
    ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke()
    ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 16; ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(hx, hy, 4 + Math.sin(time * 5), 0, TAU); ctx.fill(); ctx.shadowBlur = 0
  }
  // rings on the surface
  for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.age += dt; if (r.age >= r.max) { rings.splice(i, 1); continue } surfaceRing(r) }

  // THINK: signals shoot from here to cities all over the world
  if (!ans) {
    accArc += dt
    if (accArc > 0.26) { accArc = 0; const c = CITIES[(Math.random() * CITIES.length) | 0], b = toV(c[0], c[1]); arcs.push({ b, ang: Math.acos(Math.max(-1, Math.min(1, dot(HV, b)))), t: 0, dur: rnd(1, 1.6) }) }
  }
  for (let i = arcs.length - 1; i >= 0; i--) {
    const a = arcs[i]; a.t += dt / a.dur
    if (a.t >= 1) { addRing(a.b, false); arcs.splice(i, 1); continue }
    const at = (t) => { const alt = 1 + 0.34 * Math.sin(Math.PI * t) * Math.min(1, a.ang / 1.8); return [view(slerp(HV, a.b, a.ang, t), spin), alt] }
    let prev = null
    for (let k = 0; k <= 26; k++) {
      const t = Math.max(0, a.t - 0.5) + ((a.t - Math.max(0, a.t - 0.5)) * k) / 26, [p, alt] = at(t), v = vis(p, alt), [x, y] = scr(p, alt)
      if (prev && prev.v && v) { ctx.strokeStyle = `rgba(150,245,255,${0.15 + 0.85 * (k / 26)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(x, y); ctx.stroke() }
      prev = { x, y, v }
    }
    const [hpz, ha] = at(a.t)
    if (vis(hpz, ha)) { const [x, y] = scr(hpz, ha); ctx.shadowColor = '#7df9ff'; ctx.shadowBlur = 14; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); ctx.shadowBlur = 0 }
  }

  // satellites in front of the globe + scan beams
  orbit(true)
  if (satA) {
    for (const s of SATS) {
      const p = satPos(s)
      if (p[2] > 0.15) {
        const [sx, sy] = scr(p, s.r), n = [p[0], p[1], p[2]], [nx, ny] = scr(n, 1)
        const g = ctx.createLinearGradient(sx, sy, nx, ny); g.addColorStop(0, `rgba(0,229,255,${0.5 * satA})`); g.addColorStop(1, `rgba(0,229,255,${0.05 * satA})`)
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(nx - 9, ny + 3); ctx.lineTo(nx + 9, ny - 3); ctx.closePath(); ctx.fill()
        ctx.strokeStyle = `rgba(125,249,255,${0.6 * satA * (0.5 + 0.5 * Math.sin(time * 4 + s.om))})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(nx, ny, 10 + 4 * Math.sin(time * 4 + s.om), 4, 0, 0, TAU); ctx.stroke()
      }
    }
    // data packets: satellites send the answer down to your location
    accPkt += dt
    if (accPkt > 0.4 && hp[2] > 0.3) { accPkt = 0; const cand = SATS.map((_, i) => i).filter((i) => satPos(SATS[i])[2] > 0.1); if (cand.length) packets.push({ i: cand[(Math.random() * cand.length) | 0], t: 0, dur: 0.9 }) }
  }
  for (let i = packets.length - 1; i >= 0; i--) {
    const k = packets[i]; k.t += dt / k.dur
    if (k.t >= 1) { addRing(HV, true); packets.splice(i, 1); continue }
    const s = SATS[k.i], sp = satPos(s), sx = sp[0] * s.r, sy = sp[1] * s.r, sz = sp[2] * s.r
    const at = (t) => [sx + (hp[0] - sx) * t, sy + (hp[1] - sy) * t, sz + (hp[2] - sz) * t]
    ctx.lineWidth = 2.5
    for (let j = 0; j < 8; j++) {
      const t0 = Math.max(0, k.t - 0.3 + (0.3 * j) / 8), t1 = Math.max(0, k.t - 0.3 + (0.3 * (j + 1)) / 8), a = at(t0), b = at(t1)
      if ((a[2] < 0 && Math.hypot(a[0], a[1]) < 1) || (b[2] < 0 && Math.hypot(b[0], b[1]) < 1)) continue
      ctx.strokeStyle = `rgba(255,209,102,${(j + 1) / 8})`; ctx.beginPath(); ctx.moveTo(cx + a[0] * R, cy - a[1] * R); ctx.lineTo(cx + b[0] * R, cy - b[1] * R); ctx.stroke()
    }
    const h = at(k.t); if (h[2] >= 0 || Math.hypot(h[0], h[1]) >= 1) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 14; ctx.fillStyle = '#fff6d6'; ctx.beginPath(); ctx.arc(cx + h[0] * R, cy - h[1] * R, 3.2, 0, TAU); ctx.fill(); ctx.shadowBlur = 0 }
  }
  raf = requestAnimationFrame(frame)
}

window.JarvisWorld = {
  onStop: null,
  show() {
    ensure(); on = true; phase = 'think'; time = 0; tPhase = 0; spin = HERE.lon * D; arcs = []; rings = []; packets = []; accArc = 0; accRing = 0; accPkt = 0
    SATS.forEach((s, i) => (s.a = [0, 2, 4, 1, 3][i]))
    addRing(HV, true)
    cv.classList.add('on'); stopBtn.classList.add('on')
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) }
  },
  answer() { if (!on || phase === 'answer') return; phase = 'answer'; tPhase = time; arcs = []; addRing(HV, true) },
  hide() { on = false; if (stopBtn) stopBtn.classList.remove('on') },
  get active() { return on },
}
})()

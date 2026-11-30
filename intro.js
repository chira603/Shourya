// JARVIS startup intro: animated HUD + synthesized power-up sound + spoken welcome.
(function () {
  const el = document.getElementById('intro')
  if (!el) return
  let cfg = {}
  try { cfg = JSON.parse(localStorage.getItem('jarvis.settings') || '{}') } catch {}
  if (cfg.intro === 'off') { el.remove(); return }

  const $ = (s) => el.querySelector(s)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const LINES = ['INITIALIZING CORE SYSTEMS', 'LOADING NEURAL NETWORK', 'CONNECTING KNOWLEDGE BASE', 'VOICE INTERFACE CALIBRATED', 'ALL SYSTEMS ONLINE']
  const SPEECH = ['Initializing. All systems online.', 'Welcome. I am Jarvis, your personal A I research assistant.', 'How may I assist you today?']
  let started = false, finished = false, welcomed = false, actx = null, raf = 0
  const timers = []
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t }

  /* waveform bars */
  const wave = $('#introWave')
  for (let i = 0; i < 30; i++) { const b = document.createElement('i'); b.style.animationDelay = (i % 10) * 0.07 + 's'; wave.appendChild(b) }

  /* corner HUD live values */
  const pw = $('#hudPower'), clk = $('#hudClock')
  const tick = () => { clk.textContent = new Date().toLocaleTimeString([], { hour12: false }) }
  tick(); const clkTimer = setInterval(tick, 1000)
  function countUp() {
    const t0 = performance.now()
    const step = (t) => { const p = Math.min(1, (t - t0) / 2600); pw.textContent = Math.round(p * 100) + '%'; if (p < 1 && !finished) requestAnimationFrame(step) }
    requestAnimationFrame(step)
  }

  /* particle network background */
  const cv = $('#introFx')
  if (cv && !reduce) {
    const ctx = cv.getContext('2d'); let W = 0, H = 0, pts = []
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = cv.width = innerWidth * d; H = cv.height = innerHeight * d; cv.dpr = d }
    size(); addEventListener('resize', size)
    const n = innerWidth < 600 ? 40 : 80
    for (let i = 0; i < n; i++) pts.push({ x: Math.random(), y: Math.random(), vx: (Math.random() - .5) * 2e-4, vy: (Math.random() - .5) * 2e-4 })
    const draw = () => {
      ctx.clearRect(0, 0, W, H)
      for (const p of pts) { p.x = (p.x + p.vx + 1) % 1; p.y = (p.y + p.vy + 1) % 1 }
      const lim = (170 * cv.dpr) ** 2
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], ax = a.x * W, ay = a.y * H
        ctx.fillStyle = 'rgba(0,229,255,.8)'; ctx.fillRect(ax, ay, 2 * cv.dpr, 2 * cv.dpr)
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], dx = ax - b.x * W, dy = ay - b.y * H, d = dx * dx + dy * dy
          if (d < lim) { ctx.strokeStyle = `rgba(22,139,255,${0.35 * (1 - d / lim)})`; ctx.lineWidth = cv.dpr; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(b.x * W, b.y * H); ctx.stroke() }
        }
      }
      raf = requestAnimationFrame(draw)
    }
    draw()
  }

  /* sound effects (WebAudio, no files) */
  function audio() {
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume() } catch { actx = null }
    return actx
  }
  function tone(freq, t0, dur, type, vol, freqEnd) {
    if (!actx) return
    const o = actx.createOscillator(), g = actx.createGain()
    o.type = type; o.frequency.setValueAtTime(freq, actx.currentTime + t0)
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, actx.currentTime + t0 + dur)
    g.gain.setValueAtTime(0.0001, actx.currentTime + t0)
    g.gain.exponentialRampToValueAtTime(vol, actx.currentTime + t0 + Math.min(0.08, dur / 3))
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + t0 + dur)
    o.connect(g).connect(actx.destination); o.start(actx.currentTime + t0); o.stop(actx.currentTime + t0 + dur + 0.05)
  }
  const powerUp = () => { tone(70, 0, 2.2, 'sawtooth', 0.05, 520); tone(140, 0.1, 2, 'sine', 0.07, 1040); tone(45, 0, 2.6, 'sine', 0.09) }
  const beep = (i) => tone(880 + i * 120, 0, 0.09, 'square', 0.025)
  const chime = () => { tone(660, 0, 0.7, 'sine', 0.06); tone(990, 0.12, 0.9, 'sine', 0.05); tone(1320, 0.24, 1.1, 'sine', 0.035) }

  /* voice: deep male "Ultron" voice.
     Tier 1: a system voice known to be male, pitched down.  Tier 2: online voice slowed to a deep tone (Audio element).  Tier 3: any system voice with a very low pitch. */
  const V = window.JarvisVoice
  const LANG = /^en-/i.test(navigator.language || '') ? navigator.language : 'en-GB'
  let audible = false
  // System (device) voice. Starts synchronously inside the tap so iOS/Safari and Chrome allow sound.
  const sysTier = (text, h, high) => V.speak(text, { lang: LANG, rate: Number(cfg.rate) || 0.97, forceHigh: high, onStart: () => { audible = true; h.onStart() } })
  function cloudTier(text, h) {
    V.cloud.onStart = () => { audible = true; h.onStart() }
    return V.cloud(text, LANG.toLowerCase().startsWith('en-in') ? 'en-in' : 'en')
  }
  async function speak(onWelcome, onDone, onFail) {
    // Only wait for the voice list if it is not loaded yet (normally it already is, so speech starts right inside the tap).
    if (V.canSpeak && !speechSynthesis.getVoices().length) await V.ready(1200)
    const { confident } = V.pick(LANG)
    const tiers = []
    if (V.canSpeak && confident) tiers.push((t, h) => sysTier(t, h, false))
    tiers.push(cloudTier)
    if (V.canSpeak) tiers.push((t, h) => sysTier(t, h, true))
    let ti = 0
    for (let i = 0; i < SPEECH.length; i++) {
      let ok = false
      while (!finished && ti < tiers.length && !ok) {
        try {
          await tiers[ti](SPEECH[i], { onStart: () => { el.classList.add('speaking'); if (i === 1) onWelcome() } })
          ok = true
        } catch (e) { if (finished) return; if (audible) ok = true; else ti++ }
      }
      if (finished) return
      if (!ok) { el.classList.remove('speaking'); onFail(); return }
    }
    el.classList.remove('speaking'); onDone()
  }

  function showWelcome() { if (welcomed || finished) return; welcomed = true; el.classList.add('welcomed'); chime() }

  function finish() {
    if (finished) return
    finished = true
    timers.forEach(clearTimeout); clearInterval(clkTimer); cancelAnimationFrame(raf)
    try { speechSynthesis.cancel() } catch {}
    const listenNext = started // the user tapped to initialize → start listening automatically
    el.classList.remove('speaking'); el.classList.add('out')
    later(() => {
      el.remove(); try { actx && actx.close() } catch {}
      const i = document.getElementById('input'); i && i.focus()
      if (listenNext && window.JarvisApp) setTimeout(() => window.JarvisApp.startListening(), 250)
    }, 850)
  }

  function start() {
    if (started) return
    started = true
    el.classList.add('started', 'on')
    audio(); powerUp(); countUp()
    // boot lines, one every ~450ms (real timing, purely visual)
    const boot = $('#bootLines')
    LINES.forEach((t, i) => later(() => {
      const d = document.createElement('div'); d.innerHTML = `&gt; ${t}<b>[ OK ]</b>`; boot.appendChild(d); beep(i)
    }, 500 + i * 480))
    // spoken welcome (wait briefly for the voice list on first load)
    // the voice is chosen/loaded inside speak(); visuals keep their own timers so they never wait on audio
    if (!V.canSpeak && typeof Audio === 'undefined') { later(showWelcome, 3200); later(finish, 8000) }
    else {
      speak(showWelcome, () => later(finish, 1100), () => { later(showWelcome, 2600); later(finish, 7500) })
      later(showWelcome, 5200)          // if no audio ever starts, still show the welcome
      later(finish, 20000)              // hard stop
    }
  }

  $('#introStart').addEventListener('click', (e) => { e.stopPropagation(); start() })
  $('#introSkip').addEventListener('click', (e) => { e.stopPropagation(); finish() })
  el.addEventListener('click', start)
  addEventListener('keydown', (e) => { if (finished) return; if (e.key === 'Escape') finish(); else if (!started) start() })
  // If the browser already counts this page as user-activated, autoplay with sound is allowed.
  if (navigator.userActivation && navigator.userActivation.hasBeenActive) later(start, 400)
})()

// Deep male "Ultron" voice selection shared by the welcome intro and spoken replies.
(function () {
  const canSpeak = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
  const FEMALE = /\bfemale\b|woman|girl|zira|aria|jenny|sonia|libby|maisie|michelle|natasha|neerja|heera|swara|dhwani|kalpana|lekha|veena|priya|raveena|google us english|google (uk english female|हिन्दी|hindi)|samantha|karen|moira|tessa|fiona|victoria|serena|kate|allison|susan|hazel|catherine|ava\b|emma|olivia|zoe|joanna|salli|kimberly|ivy|amy|nicole|sara\b|siri|nora|laura|claire|amelie|alice|elena|ioana|monica|paulina|yuna|kyoko|ting-?ting|mei-?jia|sin-?ji|anna|helena|lucia|sabina|katya|tamil|valluvar_f/i
  const MALE = /\bmale\b|niranjan|madhur|mohan|kumar|guy|david|\bmark\b|george|ryan|\bguy\b|\balex\b|daniel|james|richard|ravi|hemant|prabhat|rishi|fred|arthur|oliver|aaron|thomas|brian|matthew|jorge|diego|pablo|luca|bruce|eddy|rocko|reed|ralph|junior|albert|\bbad\b|bahh|bells|boing|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox/i

  const genderOf = (v) => (MALE.test(v.name) && !/\bfemale\b/i.test(v.name) ? 'male' : FEMALE.test(v.name) ? 'female' : 'unknown')

  function score(v, lang) {
    const g = genderOf(v)
    let s = g === 'male' ? 100 : g === 'female' ? -200 : 0
    if (/david|\bmark\b|george|daniel|ryan|\bguy\b|prabhat|hemant|niranjan|madhur|\balex\b|fred|google uk english male|\bmale\b/i.test(v.name)) s += 10 // deeper-sounding voices first
    const l = (v.lang || '').replace('_', '-').toLowerCase(), want = lang.toLowerCase()
    if (l === want) s += 30; else if (l.split('-')[0] === want.split('-')[0]) s += 20
    if (/natural|online|neural/i.test(v.name)) s += 15
    if (/google|microsoft|samantha|apple/i.test(v.name)) s += 5
    return s
  }

  // Returns { voice, confident }. confident = the voice is known to be male.
  function pick(lang, preferredName) {
    if (!canSpeak) return { voice: null, confident: false }
    const vs = speechSynthesis.getVoices()
    if (preferredName) { const p = vs.find((v) => v.name === preferredName); if (p) return { voice: p, confident: genderOf(p) === 'male' } }
    const base = lang.split('-')[0].toLowerCase()
    const pool = vs.filter((v) => (v.lang || '').toLowerCase().replace('_', '-').startsWith(base))
    if (!pool.length) return { voice: null, confident: false }
    const best = pool.map((v) => [v, score(v, lang)]).sort((a, b) => b[1] - a[1])[0][0]
    return { voice: best, confident: genderOf(best) === 'male' }
  }

  function ready(ms = 800) {
    if (!canSpeak) return Promise.resolve()
    if (speechSynthesis.getVoices().length) return Promise.resolve()
    return new Promise((res) => {
      const done = () => res()
      speechSynthesis.addEventListener('voiceschanged', done, { once: true })
      setTimeout(done, ms)
    })
  }

  // Configure an utterance with the Ultron voice: a male system voice, pitched down and slowed for a deep, menacing tone.
  function utter(text, { lang = 'en-US', rate = 1, preferredName = '' } = {}) {
    const u = new SpeechSynthesisUtterance(text)
    const { voice, confident } = pick(lang, preferredName)
    if (voice) { u.voice = voice; u.lang = voice.lang } else u.lang = lang
    u.rate = Math.max(0.5, rate * 0.9)
    u.pitch = confident ? 0.55 : 0.4
    return u
  }

  // Split text into short chunks (long utterances get cut off by Chrome and are unreliable on mobile).
  function split(text) {
    const parts = (text.replace(/\s+/g, ' ').trim().match(/[^.!?।\n]+[.!?।]*/g) || []).map((x) => x.trim()).filter(Boolean)
    const out = []
    let cur = ''
    for (const p of parts) {
      if ((cur + ' ' + p).trim().length <= 180) { cur = (cur + ' ' + p).trim(); continue }
      if (cur) out.push(cur)
      if (p.length <= 180) { cur = p; continue }
      cur = ''
      let line = ''
      for (const w of p.split(' ')) { if ((line + ' ' + w).trim().length > 180) { out.push(line); line = w } else line = (line + ' ' + w).trim() }
      if (line) out.push(line)
    }
    if (cur) out.push(cur)
    return out
  }

  // Utterances must stay referenced until they finish, otherwise Chrome may garbage-collect them and the voice goes silent.
  const keep = new Set()
  const stop = () => { if (canSpeak) try { speechSynthesis.cancel() } catch {} }

  // Speak text with the Ultron voice. Resolves when finished; rejects only if speech never started.
  function speak(text, { lang = 'en-US', rate = 1, preferredName = '', forceHigh = false, startTimeout = 3500, interrupt = false, onStart } = {}) {
    return new Promise((resolve, reject) => {
      if (!canSpeak) { reject(new Error('speech not supported')); return }
      const chunks = split(text)
      if (!chunks.length) { resolve(); return }
      let idx = 0, started = false, dead = false, wd = 0
      const end = (err) => {
        if (dead) return
        dead = true; clearTimeout(wd)
        if (err && !started) { try { speechSynthesis.cancel() } catch {} reject(err) } else resolve()
      }
      const next = () => {
        if (dead) return
        if (idx >= chunks.length) { end(); return }
        const u = utter(chunks[idx++], { lang, rate, preferredName })
        if (forceHigh) u.pitch = 0.4 // unknown voice: push the pitch down hard to sound male
        keep.add(u)
        u.onstart = () => { if (!started) { started = true; clearTimeout(wd); onStart && onStart() } }
        u.onend = () => { keep.delete(u); next() }
        u.onerror = (e) => {
          keep.delete(u)
          if (e && (e.error === 'canceled' || e.error === 'interrupted')) { end(); return }
          end(new Error((e && e.error) || 'speech error'))
        }
        try { speechSynthesis.speak(u) } catch (err) { end(err) }
      }
      const go = () => {
        if (dead) return
        try { if (speechSynthesis.paused) speechSynthesis.resume() } catch {}
        wd = setTimeout(() => { if (!started) end(new Error('speech did not start')) }, startTimeout)
        next()
      }
      // cancel() followed immediately by speak() is dropped by Chrome, so give it a moment.
      if (interrupt && (speechSynthesis.speaking || speechSynthesis.pending)) { try { speechSynthesis.cancel() } catch {} setTimeout(go, 120) } else go()
    })
  }

  // Online voice played through an <audio> element (no key needed), slowed down so the pitch drops to a deep tone. Rejects if it cannot start.
  function cloud(text, lang = 'en') {
    return new Promise((resolve, reject) => {
      const a = new Audio(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text.slice(0, 190))}`)
      a.preservesPitch = false; a.mozPreservesPitch = false; a.webkitPreservesPitch = false; a.playbackRate = 0.78
      let started = false
      const t = setTimeout(() => { if (!started) { a.pause(); reject(new Error('cloud voice timeout')) } }, 3500)
      a.addEventListener('playing', () => { started = true; clearTimeout(t); cloud.onStart && cloud.onStart() })
      a.addEventListener('ended', () => resolve())
      a.addEventListener('error', () => { clearTimeout(t); started ? resolve() : reject(new Error('cloud voice error')) })
      a.play().catch((e) => { clearTimeout(t); reject(e) })
    })
  }

  // Ask the browser to start loading its voice list early (Chrome loads it asynchronously).
  if (canSpeak) { try { speechSynthesis.getVoices() } catch {} }

  window.JarvisVoice = { canSpeak, pick, ready, utter, speak, stop, cloud, genderOf }
})()

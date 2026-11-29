// Female AI voice selection shared by the welcome intro and spoken replies.
(function () {
  const canSpeak = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
  const FEMALE = /\bfemale\b|woman|girl|zira|aria|jenny|sonia|libby|maisie|michelle|natasha|neerja|heera|swara|dhwani|kalpana|lekha|veena|priya|raveena|google us english|google (uk english female|हिन्दी|hindi)|samantha|karen|moira|tessa|fiona|victoria|serena|kate|allison|susan|hazel|catherine|ava\b|emma|olivia|zoe|joanna|salli|kimberly|ivy|amy|nicole|sara\b|siri|nora|laura|claire|amelie|alice|elena|ioana|monica|paulina|yuna|kyoko|ting-?ting|mei-?jia|sin-?ji|anna|helena|lucia|sabina|katya|tamil|valluvar_f/i
  const MALE = /\bmale\b|david|\bmark\b|george|ryan|\bguy\b|\balex\b|daniel|james|richard|ravi|hemant|prabhat|rishi|fred|arthur|oliver|aaron|thomas|brian|matthew|jorge|diego|pablo|luca|bruce|eddy|rocko|reed|ralph|junior|albert|\bbad\b|bahh|bells|boing|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox/i

  const genderOf = (v) => (MALE.test(v.name) && !/\bfemale\b/i.test(v.name) ? 'male' : FEMALE.test(v.name) ? 'female' : 'unknown')

  function score(v, lang) {
    const g = genderOf(v)
    let s = g === 'female' ? 100 : g === 'male' ? -200 : 0
    const l = (v.lang || '').replace('_', '-').toLowerCase(), want = lang.toLowerCase()
    if (l === want) s += 30; else if (l.split('-')[0] === want.split('-')[0]) s += 20
    if (/natural|online|neural/i.test(v.name)) s += 15
    if (/google|microsoft|samantha|apple/i.test(v.name)) s += 5
    return s
  }

  // Returns { voice, confident }. confident = the voice is known to be female.
  function pick(lang, preferredName) {
    if (!canSpeak) return { voice: null, confident: false }
    const vs = speechSynthesis.getVoices()
    if (preferredName) { const p = vs.find((v) => v.name === preferredName); if (p) return { voice: p, confident: genderOf(p) === 'female' } }
    const base = lang.split('-')[0].toLowerCase()
    const pool = vs.filter((v) => (v.lang || '').toLowerCase().replace('_', '-').startsWith(base))
    if (!pool.length) return { voice: null, confident: false }
    const best = pool.map((v) => [v, score(v, lang)]).sort((a, b) => b[1] - a[1])[0][0]
    return { voice: best, confident: genderOf(best) === 'female' }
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

  // Configure an utterance with a female-sounding voice. Unknown-gender voices get a raised pitch.
  function utter(text, { lang = 'en-US', rate = 1, preferredName = '' } = {}) {
    const u = new SpeechSynthesisUtterance(text)
    const { voice, confident } = pick(lang, preferredName)
    if (voice) { u.voice = voice; u.lang = voice.lang } else u.lang = lang
    u.rate = rate
    u.pitch = confident ? 1.05 : 1.3
    return u
  }

  // Online female voice played through an <audio> element (no key needed). Rejects if it cannot start.
  function cloud(text, lang = 'en') {
    return new Promise((resolve, reject) => {
      const a = new Audio(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text.slice(0, 190))}`)
      let started = false
      const t = setTimeout(() => { if (!started) { a.pause(); reject(new Error('cloud voice timeout')) } }, 4500)
      a.addEventListener('playing', () => { started = true; clearTimeout(t); cloud.onStart && cloud.onStart() })
      a.addEventListener('ended', () => resolve())
      a.addEventListener('error', () => { clearTimeout(t); started ? resolve() : reject(new Error('cloud voice error')) })
      a.play().catch((e) => { clearTimeout(t); reject(e) })
    })
  }

  window.JarvisVoice = { canSpeak, pick, ready, utter, cloud, genderOf }
})()

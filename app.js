// J.A.R.V.I.S. – plain JavaScript UI. No build step, no dependencies.
(function () {
'use strict'
const $ = (s, r = document) => r.querySelector(s)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
const load = (k, d) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : d } catch { return d } }
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { console.warn('localStorage unavailable', e) } }

/* ---------- icons ---------- */
const P = {
  plus: 'M12 5v14M5 12h14', search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
  mic: 'M12 2a3 3 0 00-3 3v7a3 3 0 006 0V5a3 3 0 00-3-3zM19 10v2a7 7 0 01-14 0v-2M12 19v3',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z', stop: 'M6 6h12v12H6z', copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  refresh: 'M21 12a9 9 0 11-3-6.7L21 8M21 3v5h-5', volume: 'M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 010 7M19 5a9 9 0 010 14',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14', settings: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6', edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z',
  star: 'M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z', panel: 'M3 3h18v18H3zM15 3v18',
  help: 'M12 17h.01M9.1 9a3 3 0 115.8 1c0 2-3 2-3 4M12 22a10 10 0 100-20 10 10 0 000 20z', menu: 'M3 6h18M3 12h18M3 18h18',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z', play: 'M6 4l14 8-14 8z', bolt: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z',
  check: 'M5 12l5 5 9-10', link: 'M10 13a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 11a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1',
}
const icon = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`

function core(size, busy) {
  let ticks = ''
  for (let i = 0; i < 60; i++) ticks += `<line x1="100" y1="6" x2="100" y2="${i % 5 === 0 ? 16 : 11}" transform="rotate(${i * 6} 100 100)"/>`
  return `<div class="core ${busy ? 'busy' : ''}" style="width:${size}px;height:${size}px" aria-hidden="true"><svg viewBox="0 0 200 200">
    <g class="ring r1"><circle cx="100" cy="100" r="94"/>${ticks}</g>
    <g class="ring r2"><circle cx="100" cy="100" r="76" stroke-dasharray="60 30 10 30"/></g>
    <g class="ring r3"><circle cx="100" cy="100" r="58" stroke-dasharray="4 8"/></g>
    <circle class="halo" cx="100" cy="100" r="38"/><circle class="nucleus" cx="100" cy="100" r="22"/><circle cx="100" cy="100" r="8" fill="#e8fbff"/></svg></div>`
}

/* ---------- safe mini markdown renderer ---------- */
function inline(text, sources) {
  const stash = []
  const keep = (h) => '\u0000' + (stash.push(h) - 1) + '\u0000'
  let t = esc(text)
  t = t.replace(/`([^`]+)`/g, (m, c) => keep(`<code>${c}</code>`))
  t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, l, u) => keep(`<a href="${u}" target="_blank" rel="noopener noreferrer">${l}</a>`))
  t = t.replace(/\[(\d{1,2})\](?!\()/g, (m, n) => {
    const s = sources && sources[Number(n) - 1]
    return s ? keep(`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.title || '')}">[${n}]</a>`) : m
  })
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
  return t.replace(/\u0000(\d+)\u0000/g, (m, i) => stash[i])
}
function md(src, sources) {
  const out = []
  const parts = String(src).split(/```/)
  parts.forEach((part, pi) => {
    if (pi % 2 === 1) { out.push(`<pre><code>${esc(part.replace(/^[^\n]*\n/, ''))}</code></pre>`); return }
    const lines = part.split('\n')
    let i = 0
    while (i < lines.length) {
      const ln = lines[i]
      if (!ln.trim()) { i++; continue }
      let m
      if ((m = ln.match(/^(#{1,4})\s+(.*)$/))) { out.push(`<h${m[1].length}>${inline(m[2], sources)}</h${m[1].length}>`); i++; continue }
      if (/^\s*([-*_])\1{2,}\s*$/.test(ln)) { out.push('<hr>'); i++; continue }
      if (/^\s*\|/.test(ln) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
        const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
        const head = cells(ln); i += 2
        const rows = []
        while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]))
        out.push(`<div class="tablewrap"><table><thead><tr>${head.map((c) => `<th>${inline(c, sources)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c, sources)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)
        continue
      }
      if (/^\s*[-*+]\s+/.test(ln)) {
        const items = []
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*+]\s+/, ''))
        out.push(`<ul>${items.map((x) => `<li>${inline(x, sources)}</li>`).join('')}</ul>`); continue
      }
      if (/^\s*\d+[.)]\s+/.test(ln)) {
        const items = []
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)]\s+/, ''))
        out.push(`<ol>${items.map((x) => `<li>${inline(x, sources)}</li>`).join('')}</ol>`); continue
      }
      if (/^>\s?/.test(ln)) {
        const q = []
        while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''))
        out.push(`<blockquote>${inline(q.join(' '), sources)}</blockquote>`); continue
      }
      const para = []
      while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|\s*[-*+]\s|\s*\d+[.)]\s|\s*\||>)/.test(lines[i])) para.push(lines[i++])
      if (!para.length) { para.push(lines[i++]) }
      out.push(`<p>${inline(para.join(' '), sources)}</p>`)
    }
  })
  return out.join('')
}

/* ---------- voice ---------- */
const LANG = { English: 'en-US', Hindi: 'hi-IN', Gujarati: 'gu-IN' }
const SR = window.SpeechRecognition || window.webkitSpeechRecognition
const canSpeak = 'speechSynthesis' in window
const plain = (t) => t.replace(/```[\s\S]*?```/g, ' code block omitted. ').replace(/\[(\d+)\]/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[#*_`>|~-]+/g, ' ').replace(/\s+/g, ' ').trim()

/* ---------- state ---------- */
const MODES = [
  ['quick', 'Quick Answer', 'Fast answers for everyday questions'], ['deep', 'Deep Research', 'Detailed investigation using multiple sources'],
  ['comparison', 'Comparison', 'Compare products, companies, services or concepts'], ['latest', 'Latest Information', 'Prioritise the newest available information'],
  ['explain', 'Explain Mode', 'Simple language with examples'],
]
const SUGGESTIONS = [['deep', 'Research the latest AI technologies'], ['comparison', 'Compare two companies'], ['explain', 'Explain stock market trends'],
  ['deep', 'Analyse a business idea'], ['latest', 'Find the latest government job notifications'], ['explain', 'Explain a complicated topic']]
const ORDER = ['understand', 'search', 'read', 'analyse']
const DEFAULTS = { theme: 'dark', voiceName: '', rate: 1, style: 'detailed', language: 'English', baseUrl: Engine.DEFAULT_BASE, model: Engine.DEFAULT_MODEL, searchProvider: 'wikipedia', intro: 'on' }
const S = {
  settings: { ...DEFAULTS, ...load('jarvis.settings', {}) }, keys: { ai: '', search: '', ...load('jarvis.keys', {}) },
  chats: load('jarvis.chats', []), activeId: null, view: 'chat', mode: 'quick', busy: false, panelOpen: window.innerWidth > 1100,
  voiceMode: false, listening: false, speaking: false, paused: false, filter: '', openSrc: new Set(), abort: null, rec: null,
}
const active = () => S.chats.find((c) => c.id === S.activeId) || null
const persist = () => { save('jarvis.chats', S.chats.filter((c) => c.messages.length)); save('jarvis.settings', S.settings); save('jarvis.keys', S.keys) }
const status = () => ({ online: true, free: !S.keys.ai, model: S.keys.ai ? S.settings.model : 'Free AI', search: S.settings.searchProvider === 'tavily' && S.keys.search ? 'Tavily' : 'Wikipedia' })
const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return '' } }

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url)
}
const chatMd = (c) => `# ${c.title}\n\n` + c.messages.map((m) => {
  const src = m.sources && m.sources.length ? '\n\n**Sources**\n' + m.sources.map((s, i) => `${i + 1}. [${s.title}](${s.url})${s.date ? ' – ' + s.date : ''}`).join('\n') : ''
  return `## ${m.role === 'user' ? 'You' : 'JARVIS'}\n\n${m.content}${src}`
}).join('\n\n---\n\n')

/* ---------- rendering: chrome ---------- */
function renderChrome() {
  document.documentElement.dataset.theme = S.settings.theme
  const st = status()
  const navs = { new: ['plus', 'New Conversation'], deep: ['search', 'Deep Research'], quick: ['bolt', 'Quick Search'], saved: ['star', 'Saved Research'], voice: ['mic', 'Voice Assistant'], settings: ['settings', 'Settings'], help: ['help', 'Help & Support'] }
  document.querySelectorAll('.nav-btn[data-action]').forEach((b) => {
    const a = b.dataset.action; const [ic, label] = navs[a]
    const count = a === 'saved' ? S.chats.filter((c) => c.saved).length : 0
    b.innerHTML = icon(ic) + label + (count ? `<em>${count}</em>` : '')
    b.classList.toggle('on', (a === 'saved' && S.view === 'saved') || (a === 'settings' && S.view === 'settings') || (a === 'voice' && S.voiceMode))
  })
  $('[data-action=menu]').innerHTML = icon('menu'); $('[data-action=panel]').innerHTML = icon('panel')
  $('.topbar [data-action=settings]').innerHTML = icon('settings')
  $('#sys').innerHTML = `<div><span class="dot ${st.online ? 'ok' : 'bad'}"></span>AI connection: <b>${st.free ? 'Free AI · no key needed' : 'Your own key'}</b></div><div class="mono">Model: ${esc(st.model || '—')}</div><div class="mono">Profile: Local user</div>`
  $('#chips').innerHTML = `<span class="chip ${st.online ? 'ok' : 'bad'}"><span class="dot ${st.online ? 'ok' : 'bad'}"></span>${st.online ? 'ONLINE' : 'OFFLINE'}</span>
    <span class="chip mono hide-sm">Model ${esc(st.model || '—')}</span><span class="chip mono hide-sm">Search ${st.search}</span><span class="chip mono hide-md" id="clock"></span>`
  tick()
  const q = S.filter.toLowerCase()
  const list = S.chats.filter((c) => !q || c.title.toLowerCase().includes(q) || c.messages.some((m) => m.content.toLowerCase().includes(q)))
  $('#historyList').innerHTML = list.length ? list.map((c) => `<div class="hist ${c.id === S.activeId && S.view === 'chat' ? 'on' : ''}">
      <button class="hist-title" data-action="open" data-id="${c.id}" title="${esc(c.title)}">${c.saved ? icon('star', 12) + ' ' : ''}${esc(c.title)}</button>
      <button class="mini" data-action="rename" data-id="${c.id}" aria-label="Rename">${icon('edit', 14)}</button>
      <button class="mini" data-action="delete" data-id="${c.id}" aria-label="Delete">${icon('trash', 14)}</button></div>`).join('')
    : `<p class="muted small">${S.chats.length ? 'No matches.' : 'Your conversations will appear here.'}</p>`
  $('#intel').classList.toggle('hidden', !S.panelOpen)
  renderIntel(); renderComposer()
}
function tick() {
  const el = $('#clock'); if (!el) return
  const d = new Date(); el.textContent = d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }) + ' · ' + d.toLocaleTimeString()
}
function lastAssistant() {
  const c = active(); if (!c) return null
  for (let i = c.messages.length - 1; i >= 0; i--) if (c.messages[i].role === 'assistant') return c.messages[i]
  return null
}
function renderIntel() {
  const c = active(), m = lastAssistant()
  $('#intel').innerHTML = `<div class="intel-in"><h3>Intelligence</h3>
    <div class="kv"><span>Status</span><b>${S.busy ? 'Processing' : 'Standing by'}</b></div>
    <div class="kv"><span>Mode</span><b>${esc(MODES.find((x) => x[0] === S.mode)[1])}</b></div>
    <div class="kv"><span>Conversation</span><b>${c ? c.messages.length + ' messages' : 'None'}</b></div>
    <h4>Search queries</h4>${m && m.queries && m.queries.length ? `<ul class="plain">${m.queries.map((q) => `<li class="mono">${esc(q)}</li>`).join('')}</ul>` : '<p class="muted small">No searches in this conversation yet.</p>'}
    <h4>Sources discovered</h4>${m && m.sources && m.sources.length ? `<ul class="plain">${m.sources.map((s, i) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">[${i + 1}] ${esc(s.title || hostOf(s.url))}</a><span class="muted small"> ${esc(hostOf(s.url))}</span></li>`).join('')}</ul>` : '<p class="muted small">None yet.</p>'}</div>`
}
function renderComposer() {
  $('#modes').innerHTML = MODES.map(([id, label, hint]) => `<button role="tab" aria-selected="${S.mode === id}" title="${esc(hint)}" class="mode ${S.mode === id ? 'on' : ''}" data-action="mode" data-mode="${id}">${label}</button>`).join('')
  const mic = $('#micBtn'); mic.style.display = SR ? '' : 'none'; mic.innerHTML = icon('mic'); mic.classList.toggle('live', S.listening)
  mic.setAttribute('aria-label', S.listening ? 'Stop listening' : 'Speak')
  const send = $('#sendBtn')
  send.innerHTML = icon(S.busy ? 'stop' : 'send'); send.dataset.action = S.busy ? 'stop' : 'send'; send.setAttribute('aria-label', S.busy ? 'Stop response' : 'Send')
  $('#composerWrap').classList.toggle('hidden', S.view === 'settings' || S.view === 'saved')
  const vb = $('#voicebar'); vb.classList.toggle('hidden', !S.voiceMode)
  if (S.voiceMode) vb.innerHTML = `<span class="dot ${S.listening ? 'ok pulse' : ''}"></span><span>${S.listening ? 'Listening…' : S.speaking ? (S.paused ? 'Speech paused' : 'JARVIS is speaking…') : 'Voice assistant ready. Press the microphone to talk.'}</span>` +
    (S.speaking ? (S.paused ? `<button class="mini" data-action="vresume" aria-label="Resume">${icon('play', 14)}</button>` : `<button class="mini" data-action="vpause" aria-label="Pause">${icon('pause', 14)}</button>`) + `<button class="mini" data-action="vstop" aria-label="Stop voice">${icon('stop', 14)}</button>` : '')
}

/* ---------- rendering: workspace ---------- */
function renderWorkspace() {
  const v = $('#view')
  if (S.view === 'settings') v.innerHTML = settingsHtml()
  else if (S.view === 'saved') v.innerHTML = savedHtml()
  else {
    const c = active()
    if (!c || !c.messages.length) v.innerHTML = homeHtml()
    else { renderThread(true); return }
  }
  renderComposer()
}
function homeHtml() {
  return `<section class="home">${core(230, S.busy)}<h1>${greeting()}. I am JARVIS.</h1>
    <p class="sub">Your personal AI research and intelligence assistant. How may I assist you today?</p>
    <div class="suggest">${SUGGESTIONS.map(([m, t]) => `<button class="glass sug" data-action="pick" data-mode="${m}" data-text="${esc(t)}">${esc(t)}</button>`).join('')}</div></section>`
}
function messageHtml(m, i, c, isLast) {
  if (m.role === 'user') return `<div class="msg user"><div class="bubble">${esc(m.content)}</div></div>`
  const key = c.id + ':' + i
  const steps = (m.steps || []).map((s) => `<li class="${s.status}"><span class="tick">${s.status === 'done' ? icon('check', 12) : '<i></i>'}</span>${esc(s.label)}</li>`).join('')
  const progress = m.streaming || (m.steps && m.steps.length) ? `<ul class="progress">${steps || '<li class="active"><span class="tick"><i></i></span>Starting…</li>'}</ul>` : ''
  let h = `<div class="msg ai"><div class="avatar">${core(34, m.streaming)}</div><div class="body">${progress}`
  if (m.content) h += `<div class="md ${m.streaming ? 'cursor' : ''}">${md(m.content, m.sources)}</div>`
  if (m.error) h += `<div class="error" role="alert"><b>Request failed.</b> ${esc(m.error)}</div>`
  if (!m.streaming && (m.content || m.error)) {
    if (m.sources && m.sources.length && S.openSrc.has(key)) h += `<ol class="sources glass">${m.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title || s.url)}</a><span class="muted small"> ${esc(hostOf(s.url))}${s.date ? ' · ' + esc(s.date) : ''}</span></li>`).join('')}</ol>`
    h += `<div class="actions"><button data-action="copy" data-i="${i}">${icon('copy', 15)}Copy</button>
      ${isLast ? `<button data-action="regen" ${S.busy ? 'disabled' : ''}>${icon('refresh', 15)}Regenerate</button>` : ''}
      ${canSpeak ? `<button data-action="speak" data-i="${i}">${icon('volume', 15)}Read aloud</button>` : ''}
      ${m.sources && m.sources.length ? `<button data-action="src" data-i="${i}">${icon('link', 15)}Sources (${m.sources.length})</button>` : ''}
      <button data-action="export">${icon('download', 15)}Export</button>
      <button data-action="savechat">${icon('star', 15)}${c.saved ? 'Saved' : 'Save research'}</button>
      ${isLast ? `<button data-action="follow">${icon('plus', 15)}Follow-up</button>` : ''}</div>`
  }
  return h + '</div></div>'
}
function renderThread(forceBottom) {
  if (S.view !== 'chat') return
  const c = active(); if (!c) return
  let t = $('.thread')
  const stick = forceBottom || !t || t.scrollHeight - t.scrollTop - t.clientHeight < 140
  const top = t ? t.scrollTop : 0
  $('#view').innerHTML = `<div class="thread" role="log" aria-live="polite">${c.messages.map((m, i) => messageHtml(m, i, c, i === c.messages.length - 1)).join('')}</div>`
  t = $('.thread'); t.scrollTop = stick ? t.scrollHeight : top
  renderComposer()
}
let raf = 0
const scheduleThread = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; renderThread(); renderIntel() }) }

function savedHtml() {
  const list = S.chats.filter((c) => c.saved)
  return `<section class="page"><h2>Saved Research</h2>${list.length ? list.map((c) => `<div class="glass row"><button class="link-btn" data-action="open" data-id="${c.id}">${esc(c.title)}</button><span class="muted small">${new Date(c.updated).toLocaleString()}</span><button class="mini" data-action="export-one" data-id="${c.id}" aria-label="Export">${icon('download', 14)}</button></div>`).join('') : '<p class="muted">Nothing saved yet. Use “Save research” under any answer.</p>'}</section>`
}
const row = (label, note, body) => `<div class="srow"><label><b>${label}</b>${note ? `<span class="muted small">${note}</span>` : ''}</label><div>${body}</div></div>`
const sel = (key, opts, val) => `<select data-setting="${key}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`
function settingsHtml() {
  const s = S.settings, k = S.keys, st = status()
  const voices = canSpeak ? speechSynthesis.getVoices() : []
  const keyRow = (which, ph) => k[which]
    ? `<div class="inline"><span class="chip ok"><span class="dot ok"></span>Key saved</span><button class="btn danger" data-action="rm-${which}">Remove</button></div>`
    : `<div class="inline"><input type="password" id="key-${which}" autocomplete="off" placeholder="${ph}"><button class="btn" data-action="save-${which}">Save key</button></div>`
  return `<section class="page"><h2>Settings</h2>
  <div class="glass sgroup">
    ${row('AI API key (optional)', 'Not needed: JARVIS uses a free built-in AI by default. Add a key only if you want your own provider. Stored only in this browser.', keyRow('ai', 'sk-…'))}
    ${row('AI model', 'Used only with your own key.', `<input data-setting="model" value="${esc(s.model)}">`)}
    ${row('Provider base URL', 'Used only with your own key. Any OpenAI-compatible API (OpenAI, Groq, OpenRouter…)', `<input data-setting="baseUrl" value="${esc(s.baseUrl)}">`)}
    ${row('API status', '', `<div class="inline"><span class="chip ${st.online ? 'ok' : 'bad'}"><span class="dot ${st.online ? 'ok' : 'bad'}"></span>${st.free ? 'Free AI (no key needed)' : 'Your own key'}</span><button class="btn" data-action="test">Test connection</button><span class="muted small" id="testResult"></span></div>`)}
  </div>
  <div class="glass sgroup">
    ${row('Research provider', 'Wikipedia is free and needs no key. Tavily gives full web search but may block browser requests.', sel('searchProvider', [['wikipedia', 'Wikipedia (free, no key)'], ['tavily', 'Tavily (API key)']], s.searchProvider))}
    ${s.searchProvider === 'tavily' ? row('Tavily API key', 'Stored only in this browser.', keyRow('search', 'tvly-…')) : ''}
  </div>
  <div class="glass sgroup">
    ${row('Welcome intro', 'Animated startup with voice greeting (browsers need one tap to allow sound).', sel('intro', [['on', 'On'], ['off', 'Off']], s.intro))}
    ${row('Theme', '', sel('theme', [['dark', 'Dark'], ['light', 'Light']], s.theme))}
    ${row('Language', '', sel('language', [['English', 'English'], ['Hindi', 'Hindi'], ['Gujarati', 'Gujarati']], s.language))}
    ${row('Response style', '', sel('style', [['short', 'Short'], ['detailed', 'Detailed']], s.style))}
    ${row('Voice', canSpeak ? '' : 'Speech output is not supported in this browser.', sel('voiceName', [['', 'Browser default'], ...voices.map((v) => [v.name, `${v.name} (${v.lang})`])], s.voiceName))}
    ${row(`Speech speed <span id="rateLabel">${Number(s.rate).toFixed(1)}×</span>`, '', `<input type="range" data-setting="rate" min="0.5" max="2" step="0.1" value="${s.rate}">`)}
  </div>
  <div class="glass sgroup">
    ${row('Chat history', `${S.chats.length} conversation(s) stored in this browser`, `<div class="inline"><button class="btn" data-action="export-all" ${S.chats.length ? '' : 'disabled'}>Export all</button><button class="btn danger" data-action="delete-all" ${S.chats.length ? '' : 'disabled'}>Delete all</button></div>`)}
  </div></section>`
}

/* ---------- speech ---------- */
function say(text) {
  if (!canSpeak) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(plain(text))
  u.rate = Number(S.settings.rate) || 1; u.lang = LANG[S.settings.language] || 'en-US'
  const v = speechSynthesis.getVoices().find((x) => x.name === S.settings.voiceName); if (v) u.voice = v
  u.onend = u.onerror = () => { S.speaking = false; S.paused = false; renderComposer() }
  S.speaking = true; S.paused = false; speechSynthesis.speak(u); renderComposer()
}
const stopSpeech = () => { if (canSpeak) speechSynthesis.cancel(); S.speaking = false; S.paused = false }
function toggleMic() {
  if (S.listening) { S.rec && S.rec.stop(); return }
  if (!SR) return
  stopSpeech()
  let finalText = ''
  const rec = new SR(); rec.lang = LANG[S.settings.language] || 'en-US'; rec.interimResults = true; rec.continuous = false
  rec.onresult = (e) => { let t = ''; for (const r of e.results) t += r[0].transcript; $('#input').value = t; autosize(); if (e.results[e.results.length - 1].isFinal) finalText = t }
  rec.onend = () => { S.listening = false; renderComposer(); if (finalText && S.voiceMode) send(finalText) }
  rec.onerror = () => { S.listening = false; renderComposer() }
  S.rec = rec; rec.start(); S.listening = true; renderComposer()
}

/* ---------- sending ---------- */
async function send(text, baseMessages) {
  text = (text || '').trim()
  if (!text || S.busy) return
  S.view = 'chat'; $('#input').value = ''; autosize(); stopSpeech()
  let chat = active()
  const history = baseMessages || (chat ? chat.messages : [])
  const userMsg = { role: 'user', content: text, mode: S.mode }
  const ai = { role: 'assistant', content: '', sources: [], steps: [], queries: [], mode: S.mode, streaming: true }
  if (!chat) { chat = { id: uid(), title: text.slice(0, 48), updated: Date.now(), saved: false, messages: [] }; S.chats.unshift(chat); S.activeId = chat.id }
  chat.messages = [...history, userMsg, ai]; chat.updated = Date.now()
  const ctrl = new AbortController(); S.abort = ctrl; S.busy = true
  renderChrome(); renderWorkspace()
  let finalText = ''
  try {
    await Engine.runJarvis({
      settings: S.settings, keys: S.keys, mode: S.mode, signal: ctrl.signal,
      messages: chat.messages.slice(0, -1).map(({ role, content }) => ({ role, content })),
      onEvent: (e) => {
        if (e.type === 'step') ai.steps = [...ai.steps.filter((s) => s.id !== e.id), { id: e.id, label: e.label, status: e.status }].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))
        else if (e.type === 'queries') ai.queries = e.queries
        else if (e.type === 'sources') ai.sources = e.sources
        else if (e.type === 'token') { ai.content += e.text; finalText += e.text }
        else if (e.type === 'replace') { ai.content = e.text; finalText = e.text }
        scheduleThread()
      },
    })
  } catch (err) {
    if (err.name !== 'AbortError') ai.error = err.message || 'Something went wrong.'
  } finally {
    ai.streaming = false; ai.steps.forEach((s) => (s.status = 'done'))
    S.busy = false; S.abort = null; persist()
    if (raf) { cancelAnimationFrame(raf); raf = 0 }
    renderChrome(); if (S.view === 'chat') renderThread()
    if (S.voiceMode && finalText) say(finalText)
  }
}

/* ---------- events ---------- */
function autosize() { const t = $('#input'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; }
const closeMenu = () => { $('#sidebar').classList.remove('open'); $('#scrim').style.display = 'none' }
function go(view) { S.view = view; closeMenu(); renderChrome(); renderWorkspace() }
function newChat(mode) { if (mode) S.mode = mode; S.activeId = null; S.view = 'chat'; closeMenu(); renderChrome(); renderWorkspace(); $('#input').focus() }
const chatById = (id) => S.chats.find((c) => c.id === id)

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-action]'); if (!el) return
  const a = el.dataset.action, id = el.dataset.id, c = active(), i = Number(el.dataset.i)
  switch (a) {
    case 'new': newChat(); break
    case 'deep': newChat('deep'); break
    case 'quick': newChat('quick'); break
    case 'saved': go('saved'); break
    case 'settings': go('settings'); break
    case 'help': alert('Help: pick a mode above the input box, type a question, and JARVIS will research it. No API key is needed. See README.md for details.'); break
    case 'menu': $('#sidebar').classList.add('open'); $('#scrim').style.display = 'block'; break
    case 'close-menu': closeMenu(); break
    case 'panel': S.panelOpen = !S.panelOpen; renderChrome(); break
    case 'voice':
      S.voiceMode = !S.voiceMode; S.view = 'chat'
      if (S.voiceMode) say('Good evening. JARVIS systems are online. All intelligence services are ready. How may I assist you?'); else stopSpeech()
      renderChrome(); renderWorkspace(); break
    case 'mode': S.mode = el.dataset.mode; renderComposer(); renderIntel(); break
    case 'pick': S.mode = el.dataset.mode; send(el.dataset.text); break
    case 'send': send($('#input').value); break
    case 'stop': S.abort && S.abort.abort(); break
    case 'mic': toggleMic(); break
    case 'open': S.activeId = id; S.view = 'chat'; closeMenu(); renderChrome(); renderWorkspace(); break
    case 'rename': { const ch = chatById(id), t = prompt('Rename conversation', ch.title); if (t && t.trim()) { ch.title = t.trim(); persist(); renderChrome() } break }
    case 'delete': { const ch = chatById(id); if (confirm(`Delete “${ch.title}”?`)) { S.chats = S.chats.filter((x) => x.id !== id); if (S.activeId === id) S.activeId = null; persist(); renderChrome(); renderWorkspace() } break }
    case 'copy': navigator.clipboard.writeText(c.messages[i].content).then(() => { el.innerHTML = icon('check', 15) + 'Copied'; setTimeout(() => (el.innerHTML = icon('copy', 15) + 'Copy'), 1200) }); break
    case 'regen': {
      if (!c || S.busy) break
      const idx = c.messages.map((m) => m.role).lastIndexOf('user'); if (idx < 0) break
      send(c.messages[idx].content, c.messages.slice(0, idx)); break
    }
    case 'speak': say(c.messages[i].content); break
    case 'src': { const key = c.id + ':' + i; S.openSrc.has(key) ? S.openSrc.delete(key) : S.openSrc.add(key); renderThread(); break }
    case 'export': download(`${c.title}.md`, chatMd(c)); break
    case 'export-one': { const ch = chatById(id); download(`${ch.title}.md`, chatMd(ch)); break }
    case 'export-all': download('jarvis-conversations.md', S.chats.map(chatMd).join('\n\n====\n\n')); break
    case 'delete-all': if (confirm('Delete all conversations from this browser?')) { S.chats = []; S.activeId = null; persist(); renderChrome(); renderWorkspace() } break
    case 'savechat': c.saved = !c.saved; persist(); renderChrome(); renderThread(); break
    case 'follow': $('#input').focus(); break
    case 'vpause': if (canSpeak) speechSynthesis.pause(); S.paused = true; renderComposer(); break
    case 'vresume': if (canSpeak) speechSynthesis.resume(); S.paused = false; renderComposer(); break
    case 'vstop': stopSpeech(); renderComposer(); break
    case 'save-ai': case 'save-search': {
      const w = a === 'save-ai' ? 'ai' : 'search', v = $('#key-' + w).value.trim()
      if (v) { S.keys[w] = v; persist(); renderChrome(); renderWorkspace() } break
    }
    case 'rm-ai': case 'rm-search': S.keys[a === 'rm-ai' ? 'ai' : 'search'] = ''; persist(); renderChrome(); renderWorkspace(); break
    case 'test': {
      const out = $('#testResult'); out.textContent = 'Testing…'
      const r = await Engine.testConnection({ base: S.settings.baseUrl, key: S.keys.ai })
      out.textContent = r.ok ? 'Connected ✓' : r.message; break
    }
  }
})
document.addEventListener('input', (e) => {
  const el = e.target
  if (el.id === 'filter') { S.filter = el.value; renderChrome(); return }
  if (el.id === 'input') { autosize(); return }
  if (el.dataset && el.dataset.setting) {
    const k = el.dataset.setting; S.settings[k] = k === 'rate' ? Number(el.value) : el.value
    if (k === 'rate') $('#rateLabel').textContent = Number(el.value).toFixed(1) + '×'
    persist()
    if (el.tagName === 'SELECT') { renderChrome(); if (k === 'searchProvider') renderWorkspace() }
    else if (k === 'model') renderChrome()
  }
})
document.addEventListener('keydown', (e) => {
  if (e.target.id === 'input' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e.target.value) }
})
if (canSpeak) speechSynthesis.addEventListener('voiceschanged', () => { if (S.view === 'settings') { const y = $('#view .page').scrollTop; renderWorkspace(); $('#view .page').scrollTop = y } })

/* ---------- boot ---------- */
setInterval(tick, 1000)
renderChrome(); renderWorkspace()
})()

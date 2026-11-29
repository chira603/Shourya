# J.A.R.V.I.S. AI – Personal AI Research Assistant

Plain **HTML + CSS + JavaScript**. No backend, no npm, no build step.

```
index.html   page structure (+ intro markup)
voice.js     female AI voice selection (used by the intro and spoken replies)
styles.css   JARVIS look
intro.css    startup animation
intro.js     startup animation, sound effects and spoken welcome
engine.js    research engine (plan → search → collect → cross-check → cited answer)
app.js       interface, chat history, voice, settings
```

## Use it
- **Locally:** double-click `index.html`.
- **On GitHub Pages:** upload these files to a repository (root of `main`), then *Settings → Pages → Deploy from a branch → main / (root)*. Your site appears at `https://YOUR-USERNAME.github.io/REPO-NAME/`.

## First run
**No API key needed.** Open the page and ask anything. JARVIS uses free built-in AI services (Pollinations, Kilo Gateway, OVHcloud: no signup) and Wikipedia for research.

Optional: in **Settings** you can paste your own AI key (OpenAI, Groq, OpenRouter…) and change the base URL / model. If you add a key it is used instead of the free AI; remove it to go back to free mode.

## Welcome intro
On open, JARVIS plays an animated startup (HUD reactor, boot sequence, "WELCOME") with a power-up sound and a spoken greeting. Browsers only allow sound after a tap, so the first screen shows **TAP TO INITIALIZE** (press any key also works; Esc or SKIP to skip). Turn it off in Settings → Welcome intro. The welcome is always spoken by a female AI voice. JARVIS picks a female voice installed on your device (e.g. Microsoft Neerja/Aria/Zira, Google UK English Female, Samantha). If your device has none, it uses an online female voice, and as a last resort a system voice with a raised pitch. Spoken replies use the same female voice unless you choose another voice in Settings → Voice. Chrome/Edge (Windows/Android) and Safari (Mac/iPhone) sound best.

## Always gets you an answer
Free AI services are shared and sometimes busy. JARVIS handles this automatically:
1. It tries several free AI services in turn (about 10 model routes across 3 providers) and switches within seconds when one is busy, slow or blocked.
2. It remembers which service is busy for about a minute, so your next question skips it instead of waiting again.
3. If every AI service is busy, it still answers: the reply is assembled directly from the Wikipedia sources it found (marked "not AI-written"), so you always get a related answer with citations. Ask again later for a fuller AI-written answer.

## Speed
Answers start faster because JARVIS makes one AI call per question (no separate planning call), uses the fastest free model first for Quick/Explain, keeps prompts and Wikipedia extracts small, caps answer length, and moves to a backup service if one stalls for 9 seconds. Quick Answer is the fastest mode; Deep Research is deliberately longer.

## Features
Five modes, streaming answers with tables, code and clickable `[n]` citations, copy / regenerate / read aloud / export / save, voice input and spoken replies (browser Web Speech API), local chat history (rename, delete, search, export), English/Hindi/Gujarati, dark/light theme. Progress steps shown are real: each appears only when that operation actually happens.

## Privacy
Questions are sent from your browser to the free AI service (text.pollinations.ai) and to Wikipedia. Chats are stored only in your browser. No key is stored unless you add your own.

## Limits
Wikipedia search has no live news; use Tavily or a provider with browsing for current events. Voice quality and Hindi/Gujarati support depend on your browser and OS (Chrome/Edge work best).

Free AI services are shared and can be slow, change limits or disappear without notice, and quality is lower than paid models. Check important facts. For the most reliable and fastest answers, add your own free Groq or OpenRouter key in Settings.

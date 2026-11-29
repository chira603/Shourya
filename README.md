# J.A.R.V.I.S. AI – Personal AI Research Assistant

Plain **HTML + CSS + JavaScript**. No backend, no npm, no build step.

```
index.html   page structure (+ intro markup)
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
**No API key needed.** Open the page and ask anything. JARVIS uses a free built-in AI (Pollinations, no signup) and Wikipedia for research.

Optional: in **Settings** you can paste your own AI key (OpenAI, Groq, OpenRouter…) and change the base URL / model. If you add a key it is used instead of the free AI; remove it to go back to free mode.

## Welcome intro
On open, JARVIS plays an animated startup (HUD reactor, boot sequence, "WELCOME") with a power-up sound and a spoken greeting. Browsers only allow sound after a tap, so the first screen shows **TAP TO INITIALIZE** (press any key also works; Esc or SKIP to skip). Turn it off in Settings → Welcome intro. The spoken voice is your browser's own voice (Chrome/Edge sound best).

## Speed
Answers start faster because JARVIS no longer makes a separate AI call to plan the search, uses the fastest free model first for Quick/Explain, keeps prompts and Wikipedia extracts small, caps answer length, and switches to a backup model if one stalls for 12 seconds. Quick Answer is the fastest mode; Deep Research is deliberately longer.

## Features
Five modes, streaming answers with tables, code and clickable `[n]` citations, copy / regenerate / read aloud / export / save, voice input and spoken replies (browser Web Speech API), local chat history (rename, delete, search, export), English/Hindi/Gujarati, dark/light theme. Progress steps shown are real: each appears only when that operation actually happens.

## Privacy
Questions are sent from your browser to the free AI service (text.pollinations.ai) and to Wikipedia. Chats are stored only in your browser. No key is stored unless you add your own.

## Limits
Wikipedia search has no live news; use Tavily or a provider with browsing for current events. Voice quality and Hindi/Gujarati support depend on your browser and OS (Chrome/Edge work best).

The free AI service is shared: it can be slow or busy at times (JARVIS retries automatically and tries backup models), and quality is lower than paid models. Check important facts.

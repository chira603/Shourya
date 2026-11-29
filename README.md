# J.A.R.V.I.S. AI – Personal AI Research Assistant

Plain **HTML + CSS + JavaScript**. No backend, no npm, no build step.

```
index.html   page structure
styles.css   JARVIS look
engine.js    research engine (plan → search → collect → cross-check → cited answer)
app.js       interface, chat history, voice, settings
```

## Use it
- **Locally:** double-click `index.html`.
- **On GitHub Pages:** upload these files to a repository (root of `main`), then *Settings → Pages → Deploy from a branch → main / (root)*. Your site appears at `https://YOUR-USERNAME.github.io/REPO-NAME/`.

## First run
**No API key needed.** Open the page and ask anything. JARVIS uses a free built-in AI (Pollinations, no signup) and Wikipedia for research.

Optional: in **Settings** you can paste your own AI key (OpenAI, Groq, OpenRouter…) and change the base URL / model. If you add a key it is used instead of the free AI; remove it to go back to free mode.

## Features
Five modes, streaming answers with tables, code and clickable `[n]` citations, copy / regenerate / read aloud / export / save, voice input and spoken replies (browser Web Speech API), local chat history (rename, delete, search, export), English/Hindi/Gujarati, dark/light theme. Progress steps shown are real: each appears only when that operation actually happens.

## Privacy
Questions are sent from your browser to the free AI service (text.pollinations.ai) and to Wikipedia. Chats are stored only in your browser. No key is stored unless you add your own.

## Limits
Wikipedia search has no live news; use Tavily or a provider with browsing for current events. Voice quality and Hindi/Gujarati support depend on your browser and OS (Chrome/Edge work best).

The free AI service is shared: it can be slow or busy at times (JARVIS retries automatically and tries backup models), and quality is lower than paid models. Check important facts.

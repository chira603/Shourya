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
1. Open **Settings** and paste your AI API key (default: OpenAI, model `gpt-4.1-mini`). Click **Test connection**.
2. Research provider: **Wikipedia** (free, no key) or **Tavily** (needs a key; if the browser blocks it, the app falls back to Wikipedia and says so).
3. Ask anything. Pick a mode above the input box.

Other providers: change *Provider base URL* and *model* (e.g. Groq `https://api.groq.com/openai/v1`, OpenRouter `https://openrouter.ai/api/v1`). The provider must allow browser (CORS) requests.

## Features
Five modes, streaming answers with tables, code and clickable `[n]` citations, copy / regenerate / read aloud / export / save, voice input and spoken replies (browser Web Speech API), local chat history (rename, delete, search, export), English/Hindi/Gujarati, dark/light theme. Progress steps shown are real: each appears only when that operation actually happens.

## Security – please read
There is no server, so your API key is stored in **your browser's localStorage** and sent straight to your AI provider. Never put a key in the code or commit it to GitHub. Anyone using your site must enter their own key. Use a key with a spending limit and don't use it on a shared computer.

## Limits
Wikipedia search has no live news; use Tavily or a provider with browsing for current events. Voice quality and Hindi/Gujarati support depend on your browser and OS (Chrome/Edge work best).

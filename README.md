# Lumi — Milestone 1 (Desktop Shell + FSM)

## What this gives you
- Transparent, always-on-top floating window
- A circular character that changes color/animation based on state
- Click-through: clicks pass through empty space to apps underneath, but work normally on the character/controls
- A working finite state machine: `idle -> listening -> thinking -> speaking -> idle`
- Text input wired to a FAKE LLM response (so you can test the flow without an API key yet)
- Mic button wired to Web Speech API (real voice-to-text, browser-based)

## How to run it (on YOUR computer, not this sandbox)
This is a desktop GUI app — it needs to run on your actual machine, not in a
browser or cloud sandbox, because it creates a real always-on-top OS window.

```bash
# 1. Extract/copy this folder to your computer
cd desktop-companion

# 2. Install dependencies
npm install

# 3. Run it
npm start
```

You should see a floating circle in the bottom-right corner of your screen,
above other windows. Try:
- Typing a question in the text box + Enter
- Clicking the mic button and speaking
- Watch the circle change color: blue (idle) -> yellow (listening) -> purple (thinking) -> green (speaking)

## Files to actually UNDERSTAND (not just vibecode)
1. **src/state.js** — the finite state machine. This is the concept that
   prevents Lumi from getting confused about what it's doing. Read the
   comments at the top.
2. **main.js** — the `BrowserWindow` config (transparent/alwaysOnTop) and the
   click-through IPC message. This is Electron-specific and worth understanding
   because bugs here are hard to describe to an AI ("it looks wrong") vs
   understand yourself.

## Files safe to vibecode freely
- `src/style.css` — colors, sizes, animations
- `src/renderer.js` — swap the fake `askLumi()` for a real API call
- `src/index.html` — layout

## Next step (Milestone 2)
Replace the `askLumi()` fake function in `renderer.js` with a real call to
Claude's API. You'll need:
1. An Anthropic API key
2. A small `api/llm.js` file that sends the question and returns the text
3. Keep the API key in a `.env` file — NEVER commit it to GitHub

Ask your AI assistant to build `api/llm.js` next, and wire it into the
`askLumi()` function in place of the `setTimeout` fake delay.

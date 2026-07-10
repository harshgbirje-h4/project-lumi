/**
 * geminiProvider.js
 * 
 * Handles strict isolation of the Gemini API.
 * Includes model fallback (tries multiple models when one hits quota),
 * rate limiting (minimum 3s gap between calls), and token-efficient prompts.
 */

// ── Rate Limiter ──────────────────────────────────────────────────────────────
let lastCallTime = 0;
const MIN_CALL_GAP_MS = 1500; // Reduced to 1.5s for faster back-to-back interactions

// When ALL models hit quota, enforce a cooldown before trying again
let quotaCooldownUntil = 0;

// Models tried in order — each has its own separate free-tier quota pool
const MODEL_FALLBACK_LIST = [
  'gemini-flash-lite-latest', // FASTEST model prioritized first
  'gemini-flash-latest',
  'gemini-2.0-flash',
  'gemini-2.5-flash',
  'gemini-3.5-flash'
];

export async function generateResponse(prompt, context) {
  const API_KEY = await window.lumi.getEnvKey();

  if (!API_KEY) {
    return {
      success: false,
      text: "I cannot connect to my brain. The Gemini API key is missing from your .env file."
    };
  }

  // ── Rate Limiting ──────────────────────────────────────────────────────────
  const now = Date.now();
  if (now < quotaCooldownUntil) {
    const waitSec = Math.ceil((quotaCooldownUntil - now) / 1000);
    return { success: false, text: `My brain is resting for ${waitSec} more seconds due to rate limiting. Try again shortly!` };
  }
  const timeSinceLast = now - lastCallTime;
  if (timeSinceLast < MIN_CALL_GAP_MS) {
    await new Promise(r => setTimeout(r, MIN_CALL_GAP_MS - timeSinceLast));
  }
  lastCallTime = Date.now();

  // ── Build Context ──────────────────────────────────────────────────────────
  const fused = context.fusedContext || {};
  const osContext = fused.os || {};
  const visionContext = fused.vision || {};

  const runningAppsStr = (osContext.runningApps && osContext.runningApps.length > 0)
    ? osContext.runningApps.slice(0, 10).join(', ')
    : "No windowed apps detected";

  const focusedWinStr = osContext.focusedWindow
    ? (osContext.focusedWindow.title ? `${osContext.focusedWindow.title} (${osContext.focusedWindow.owner})` : "Unknown")
    : "Unknown";

  const editableStr = osContext.hasEditableField ? "Yes" : "No";

  // Compact browser string to save tokens
  const browserCtx = osContext.browser || {};
  const browserStr = browserCtx.isBrowser
    ? `${browserCtx.currentBrowser} | domain: ${browserCtx.currentDomain || 'unknown'} | title: ${(browserCtx.currentTitle || '').substring(0, 60)}`
    : "No browser focused";

  // Only keep last 4 conversation turns to save tokens
  const recentHistory = (context.recentHistory || []).slice(-4);

  const fullPrompt = `${context.systemPrompt}

---
CONTEXT (ground truth — do not assume anything outside this):
Time: ${context.time} | Date: ${context.date}
Focused Window: ${focusedWinStr}
Editable Field Active: ${editableStr}
Browser State: ${browserStr}
Running Apps: ${runningAppsStr}
Clipboard Content: ${osContext.clipboardContent || 'Empty'}

RECENT HISTORY:
${recentHistory.map(h => `${h.role}: ${h.text}`).join('\n')}

USER: ${prompt}`;

  // ── Build request body ────────────────────────────────────────────────────
  const parts = [{ text: fullPrompt }];
  if (visionContext.screenshotBase64) {
    const base64Data = visionContext.screenshotBase64.replace(/^data:image\/\w+;base64,/, '');
    parts.push({ inlineData: { data: base64Data, mimeType: "image/png" } });
  }

  const generationCfg = {
    responseMimeType: "application/json",
    responseSchema: {
      type: "object",
      properties: {
        intent: { type: "string" },
        text: { type: "string" },
        emotion: { type: "string" },
        actions: {
          type: "array",
          items: {
            type: "object",
            required: ["type"],
            properties: {
              type: {
                type: "string",
                enum: [
                  "OPEN_APP", "CLOSE_APP", "OPEN_WEBSITE", "OPEN_BROWSER", "OPEN_URL",
                  "SEARCH_GOOGLE", "SEARCH_YOUTUBE", "SEARCH_WEB", "CLOSE_TAB",
                  "TYPE_TEXT", "PASTE_TEXT", "WRITE_EMAIL", "WRITE_CODE",
                  "READ_CLIPBOARD", "COPY_TEXT", "READ_SELECTION",
                  "WAIT_WINDOW", "WAIT_READY", "VERIFY_URL", "GENERATE_PROMPT",
                  "MOUSE_CLICK", "MOUSE_RIGHT_CLICK", "MOUSE_DOUBLE_CLICK",
                  "MOUSE_MOVE", "MOUSE_SCROLL", "MOUSE_DRAG",
                  "CLICK", "RIGHT_CLICK", "DOUBLE_CLICK", "CLICK_ELEMENT",
                  "DRAG_DROP", "SCROLL", "SHORTCUT", "KEY_SHORTCUT", "PRESS_KEY",
                  "OCR", "READ_SCREEN"
                ]
              },
              params: {
                type: "object",
                properties: {
                  app: { type: "string" },
                  url: { type: "string" },
                  browser: { type: "string" },
                  text: { type: "string" },
                  query: { type: "string" },
                  key: { type: "string" },
                  keys: { type: "string" },
                  shortcut: { type: "string" },
                  direction: { type: "string" },
                  button: { type: "string" },
                  x: { type: "number" },
                  y: { type: "number" },
                  amount: { type: "number" },
                  fromX: { type: "number" },
                  fromY: { type: "number" },
                  toX: { type: "number" },
                  toY: { type: "number" }
                }
              }
            }
          }
        }
      },
      required: ["intent", "text", "emotion", "actions"]
    },
    temperature: 0.7,
    maxOutputTokens: 1500
  };

  const safetySettings = [
    { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
  ];

  // ── Try Models in Fallback Order ──────────────────────────────────────────
  try {
    let finalResponse = null;
    let lastError = null;

    for (const model of MODEL_FALLBACK_LIST) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts }], generationConfig: generationCfg, safetySettings })
        });

        if (response.status === 429) {
          console.warn(`[Gemini] ${model} quota exceeded, trying next model...`);
          lastError = `Model ${model}: quota exceeded`;
          continue;
        }

        if (!response.ok) {
          const errBody = await response.text();
          console.warn(`[Gemini] ${model} returned ${response.status}: ${errBody.substring(0, 200)}`);
          lastError = `Model ${model}: HTTP ${response.status}`;
          continue;
        }

        console.log(`[Gemini] Responding with model: ${model}`);
        finalResponse = response;
        break;
      } catch (fetchErr) {
        console.warn(`[Gemini] ${model} fetch error:`, fetchErr.message);
        lastError = fetchErr.message;
      }
    }

    if (!finalResponse) {
      console.error('[Gemini] All models failed. Last error:', lastError);
      quotaCooldownUntil = Date.now() + 60000; // 60s cooldown before next attempt
      throw new Error(`All Gemini models are quota-exhausted or unavailable. Last error: ${lastError}`);
    }

    // ── Parse Response ────────────────────────────────────────────────────
    const data = await finalResponse.json();
    let rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      throw new Error("Empty response from Gemini model.");
    }

    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (jsonMatch) rawText = jsonMatch[0];

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (parseErr) {
      console.error("[Gemini] JSON parse failed. Raw output:", rawText);
      throw new Error("Invalid JSON returned from model.");
    }

    console.log("[Gemini] Actions:", JSON.stringify(parsed.actions));

    // Merge split type/params items that Gemini sometimes produces
    const rawActions = parsed.actions || [];
    const mergedActions = [];
    for (let i = 0; i < rawActions.length; i++) {
      const curr = rawActions[i];
      const next = rawActions[i + 1];
      if (curr.type && !curr.params && next && next.params && !next.type) {
        mergedActions.push({ type: curr.type, params: next.params });
        i++;
      } else {
        mergedActions.push(curr);
      }
    }

    return {
      success: true,
      intent: parsed.intent || 'UNKNOWN',
      text: parsed.text || "Done!",
      emotion: parsed.emotion || 'neutral',
      actions: mergedActions
    };

  } catch (err) {
    console.error("[Gemini Provider Error]", err.message);
    return {
      success: false,
      text: "I'm sorry... I couldn't reach my brain right now. Could you try again in a moment?"
    };
  }
}

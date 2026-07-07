/**
 * geminiProvider.js
 * 
 * Handles strict isolation of the Gemini API.
 * The Brain passes Context + System Prompt + Message to ProviderManager, 
 * which passes it here.
 */

export async function generateResponse(prompt, context) {
  // Retrieve API key securely from main process (read from .env)
  const API_KEY = await window.lumi.getEnvKey();

  if (!API_KEY) {
    return {
      success: false,
      text: "I cannot connect to my brain. The Gemini API key is missing from your .env file."
    };
  }

  // Construct the prompt with System Prompt + Context + History
  const fullPrompt = `
${context.systemPrompt}

---
CURRENT CONTEXT:
Time: ${context.time}
Date: ${context.date}

RECENT HISTORY:
${context.recentHistory.map(h => `${h.role}: ${h.text}`).join('\n')}

USER INPUT:
${prompt}
  `;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${API_KEY}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: fullPrompt }]
        }],
        // We instruct the model to always return JSON conforming to our schema
        generationConfig: {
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
                  properties: {
                    type: { type: "string" },
                    params: { type: "object" }
                  }
                } 
              }
            },
            required: ["intent", "text", "emotion", "actions"]
          },
          temperature: 0.7,
          maxOutputTokens: 150 // Strict cap to guarantee sub-second latency!
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API Error: ${response.statusText}`);
    }

    const data = await response.json();
    let rawText = data.candidates[0].content.parts[0].text;
    
    // Strip out markdown or <think> blocks by extracting the outermost JSON object
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      rawText = jsonMatch[0];
    }
    
    // Parse the JSON returned by Gemini
    const parsed = JSON.parse(rawText);
    
    return {
      success: true,
      intent: parsed.intent || 'UNKNOWN',
      text: parsed.text || "I didn't quite know what to say.",
      emotion: parsed.emotion || 'neutral',
      actions: parsed.actions || []
    };

  } catch (err) {
    console.error("[Gemini Provider Error]", err);
    return {
      success: false,
      text: "I'm sorry... I couldn't reach my brain right now. Could you try again in a moment?"
    };
  }
}

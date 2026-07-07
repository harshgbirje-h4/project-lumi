/**
 * geminiSTTProvider.js
 * 
 * Uses the Gemini API purely as a Speech-to-Text transcription engine.
 */

export async function transcribeAudio(audioData, mimeType) {
  // Retrieve API key securely from main process (read from .env)
  const API_KEY = await window.lumi.getEnvKey();

  if (!API_KEY) {
    return {
      success: false,
      transcript: "",
      confidence: 0,
      duration: 0,
      provider: "gemini",
      error: "API key is missing"
    };
  }

  const prompt = `You are an expert Speech-to-Text transcription engine. 
Listen to the attached audio clip and transcribe what the user is saying EXACTLY word-for-word.
If there is no human speech (only silence, background noise, or a single click), you MUST return an empty string.
Do not answer the user, do not add conversational filler, do not include Markdown.
Just return the raw text transcript.`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${API_KEY}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
            { inlineData: { mimeType: mimeType, data: audioData } }
          ]
        }],
        generationConfig: {
          temperature: 0.0, // Low temperature for factual transcription
          maxOutputTokens: 1000 // Cap transcript size
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini STT Error: ${response.statusText}`);
    }

    const data = await response.json();
    let transcript = data.candidates[0].content.parts[0].text;
    
    // Clean up transcript
    transcript = transcript.trim();

    return {
      success: true,
      transcript: transcript,
      confidence: 1.0, // Gemini doesn't provide word-level confidence yet
      duration: null,  // Placeholder for future metadata
      provider: "gemini"
    };

  } catch (err) {
    console.error("[Gemini STT Error]", err);
    return {
      success: false,
      transcript: "",
      confidence: 0,
      duration: null,
      provider: "gemini",
      error: err.message
    };
  }
}

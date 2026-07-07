require('dotenv').config();
const API_KEY = process.env.GEMINI_API_KEY;

const fullPrompt = `
You are Lumi.
Response Format:
Return your response strictly as a JSON object with the following schema:
{
  "success": true,
  "intent": "QUESTION",
  "text": "Your natural conversational response here",
  "emotion": "neutral",
  "actions": []
}

---
USER INPUT:
what is machine learning
`;

async function testGemini() {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${API_KEY}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: "Hello" }]
        }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.7
        }
      })
    });
    
    if (!response.ok) {
        console.error("API Error", response.status, response.statusText);
        console.error(await response.text());
        return;
    }
    
    const data = await response.json();
    console.log(JSON.stringify(data, null, 2));
  } catch (err) {
    console.error(err);
  }
}
testGemini();
testGemini();

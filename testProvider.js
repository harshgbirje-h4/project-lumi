import { generateResponse } from './src/providers/geminiProvider.js';
import { getSystemPrompt } from './src/brain/personality.js';

// Mock window.lumi for the test
global.window = {
  lumi: {
    getEnvKey: async () => process.env.GEMINI_API_KEY
  }
};

async function run() {
  const context = {
    systemPrompt: getSystemPrompt(),
    time: "12:00",
    date: "01/01",
    recentHistory: []
  };
  
  console.log("Sending request...");
  const start = Date.now();
  const res = await generateResponse("What is machine learning?", context);
  console.log("Response in", Date.now() - start, "ms");
  console.log(res);
}

run();

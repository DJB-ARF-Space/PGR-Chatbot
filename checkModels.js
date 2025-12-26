require('dotenv').config();

// We will use node-fetch to make API calls
const apiKey = process.env.GEMINI_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

async function checkModels() {
  console.log("🔍 Checking available models...");

  // 1. Check if the Key is loaded
  if (!apiKey) {
    console.log("❌ ERROR: API Key not loaded from .env file!");
    console.log("👉 Make sure you have created a .env file and added GEMINI_API_KEY.");
    return;
  }
  
  // For security, only the first 8 characters of the key will be printed
  console.log(`🔑 Key Loaded: ${apiKey.substring(0, 8)}...`);

  try {
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.error) {
        console.log("❌ GOOGLE API ERROR:");
        console.log(data.error.message);
    } else if (data.models) {
        console.log("\n✅ AVAILABLE MODELS FOR YOUR ACCOUNT:");
        // Filter only models that support 'generateContent'
        const chatModels = data.models.filter(m => m.supportedGenerationMethods.includes("generateContent"));
        chatModels.forEach(m => console.log(`   👉 ${m.name.replace('models/', '')}`));
    } else {
        console.log("⚠️ No models found. The API Key might be restricted.");
    }
  } catch (error) {
    console.error("❌ Network Error:", error);
  }
}

checkModels();
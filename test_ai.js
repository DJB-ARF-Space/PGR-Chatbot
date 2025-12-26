// To test Gemini AI integration
require('dotenv').config(); 

// Our custom AI service import
const { getGeminiResponse } = require('./src/services/aiService');

async function testGemini() {
    console.log("⏳ Testing Gemini Connection...");
    
    try {
        // We will ask a simple question to Gemini
        const question = "Explain how a water pump works in 1 sentence.";
        console.log(`🗣️ Question: ${question}`);

        const answer = await getGeminiResponse(question);
        
        console.log("-------------------------------------------------");
        console.log(`🤖 Gemini Answer: ${answer}`);
        console.log("-------------------------------------------------");
        console.log("✅ SUCCESS: AI Integration is working!");
        
    } catch (error) {
        console.log("❌ ERROR: Connection failed.");
        console.error(error);
    }
}

testGemini();
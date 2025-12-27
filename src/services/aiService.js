const { GoogleGenerativeAI } = require("@google/generative-ai");

// Check if API Key exists
if (!process.env.GEMINI_API_KEY) {
  console.error("❌ CRITICAL ERROR: GEMINI_API_KEY is missing in .env file!");
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Robust JSON Cleaner Function
function cleanAndParseJSON(text) {
  try {
    // 1. Remove Markdown code blocks
    let clean = text.replace(/```json/g, "").replace(/```/g, "");
    
    // 2. Find first { and last }
    const firstOpen = clean.indexOf("{");
    const lastClose = clean.lastIndexOf("}");
    
    if (firstOpen !== -1 && lastClose !== -1) {
      clean = clean.substring(firstOpen, lastClose + 1);
      return JSON.parse(clean);
    }
    
    throw new Error("No JSON structure found in response");
  } catch (e) {
    console.error("⚠️ JSON CLEANING FAILED. Raw Text:", text);
    return null;
  }
}

async function analyzeComplaint(userText, currentData) {
  try {
    // 👇 CHANGED: Using 'gemini-pro' (Most stable standard model)
    // If this fails, your API key might be invalid.
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    const validCategories = `
    SUB-CATEGORY GROUP: SEWER
    - Sewer Blockage / Overflow / Leakage
    - Missing Manhole Cover
    
    SUB-CATEGORY GROUP: WATER SUPPLY
    - Dirty Water (Contamination)
    - No Water Supply
    - Leakage in Pipeline
    - Low Water Pressure

    SUB-CATEGORY GROUP: TANKER
    - Water Tanker Required
    `;

    const prompt = `
      You are an AI assistant for Delhi Jal Board.
      
      TASK:
      Analyze User Input and update the Current Data JSON.
      
      STRICT RULES:
      1. Reply in the User's Language (Hindi/English).
      2. Ask for missing fields (Name, Mobile, Address, Issue) ONE BY ONE.
      3. If all fields are present, set "isComplete": true and "nextQuestion" MUST be a summary confirmation (Yes/No).
      4. RETURN ONLY JSON. NO TEXT OUTSIDE JSON.

      Current Data: ${JSON.stringify(currentData)}
      User Input: "${userText}"

      Example Output JSON:
      {
        "extractedData": { "name": "...", "mobile": "...", "address": "...", "issue": "...", "category": "CRM", "subCategory": "..." },
        "isComplete": false,
        "nextQuestion": "Please tell me your name?"
      }
    `;

    console.log("🔹 Sending request to Gemini Pro...");
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    console.log("✅ Gemini Response Received");
    // Use Cleaner
    return cleanAndParseJSON(text);

  } catch (error) {
    // 👇 Ye log terminal me asli error dikhayega
    console.error("❌ GOOGLE AI ERROR DETAILS:", error);
    return null;
  }
}

module.exports = { analyzeComplaint };
const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function analyzeComplaint(userText, currentData) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    const validCategories = `
    === CATEGORY: CRM (Water Supply & Sewer Related) ===
    SUB-CATEGORY GROUP: SEWER
    - Missing of Manhole Cover
    - Pits on Road Sewer / Road Construction Sewer
    - Repairing Manhole Cover
    - Sewer Blockage / Overflow / Leakage
    - Sewer Garbage
    - Unauthorized Sewer Connection

    SUB-CATEGORY GROUP: WATER SUPPLY
    - Dirty Water (Contamination)
    - Leakages in Water Pipeline
    - Low Water Pressure
    - No Water Supply
    - Pits on Road / Road Construction (water line related)
    - Short Water Supply
    - Unauthorized Water Connection
    - Wastage of Water

    SUB-CATEGORY GROUP: TANKER
    - Water Tanker Required
    - Water Tanker – Missed Trip

    SUB-CATEGORY GROUP: WATER LOGGING
    - Water Logging
    `;

    const prompt = `
      You are an intelligent Grievance Officer for Delhi Jal Board (DJB).
      
      YOUR TASK:
      1. Analyze "Current Data" and "New User Input".
      2. MERGE them to update the complaint details.
      3. Classify the issue.
      4. Generate the next response.

      --- VALID LIST ---
      ${validCategories}
      ------------------

      Current Data: ${JSON.stringify(currentData)}
      New User Input: "${userText}"

      === STRICT RULES ===
      1. **LANGUAGE ENFORCEMENT:** - User speaks Hindi/Hinglish -> Reply in Hindi.
         - User speaks English -> Reply in English.
      
      2. **DATA GATHERING:**
         - Keep existing data unless changed.
         - Ask for missing fields (Name, Mobile, Address, Issue) ONE BY ONE.
      
      3. **CONFIRMATION:**
         - If Name, Mobile, Address, and Issue are present -> Set "isComplete": true.
         - When complete, "nextQuestion" MUST be a summary asking to confirm (Yes/No).

      4. **OUTPUT FORMAT:**
         - You MUST return strictly valid JSON.
         - Do not wrap in markdown like \`\`\`json ... \`\`\`. Just raw JSON.

      RETURN JSON STRUCTURE:
      {
        "extractedData": {
          "name": "Name or null",
          "mobile": "Mobile or null",
          "address": "Address or null",
          "issue": "Issue or null",
          "category": "CRM",
          "subCategory": "Sub Category String"
        },
        "isComplete": true/false, 
        "nextQuestion": "Your response string here"
      }
    `;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    console.log("🔹 RAW AI RESPONSE:", text); // Debugging log

    // 👇 ROBUST JSON CLEANING (Fixes the crash)
    // Sometimes AI adds text before/after JSON. We extract only the JSON part.
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
        throw new Error("No JSON found in response");
    }

    const cleanJson = jsonMatch[0];
    return JSON.parse(cleanJson);

  } catch (error) {
    console.error("AI Analysis Error:", error);
    // Return null so the main loop handles the error gracefully
    return null; 
  }
}

module.exports = { analyzeComplaint };
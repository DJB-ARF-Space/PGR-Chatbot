const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// 👇 Helper function to clean AI mess
function cleanAndParseJSON(text) {
  try {
    // 1. Remove Markdown code blocks (```json ... ```)
    let clean = text.replace(/```json/g, "").replace(/```/g, "");
    
    // 2. Find the FIRST '{' and LAST '}' to ignore intro/outro text
    const firstOpen = clean.indexOf("{");
    const lastClose = clean.lastIndexOf("}");
    
    if (firstOpen !== -1 && lastClose !== -1) {
      clean = clean.substring(firstOpen, lastClose + 1);
      return JSON.parse(clean);
    }
    
    throw new Error("No JSON object found in text");
  } catch (e) {
    console.error("JSON Parse Error. Raw Text:", text);
    return null;
  }
}

async function analyzeComplaint(userText, currentData) {
  try {
    // Using 'gemini-1.5-flash' explicitly as it is more stable for JSON
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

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
         - If Name, Mobile, Address, and Issue are ALL present -> Set "isComplete": true.
         - When complete, "nextQuestion" MUST be a summary asking to confirm (Yes/No).

      4. **OUTPUT FORMAT:**
         - Return ONLY a valid JSON object.
         - NO introductory text like "Here is the JSON".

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

    console.log("🔹 RAW AI RESPONSE:", text); 

    // Use our robust cleaner
    return cleanAndParseJSON(text);

  } catch (error) {
    console.error("AI Analysis Error:", error);
    return null; 
  }
}

module.exports = { analyzeComplaint };
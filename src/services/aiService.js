const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function analyzeComplaint(userText, currentData) {
  try {
    // 👇 FIX: Hum 'gemini-flash-latest' use karenge.
    // Ye aapki 'check_models.js' wali list mein available tha.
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

    === CATEGORY: RMS (Revenue/Bills Related) ===
    - General Billing Issue (Select this for ANY bill, meter, or payment issue)
    `;

    const prompt = `
      You are an intelligent Grievance Officer for Delhi Jal Board.
      
      YOUR TASK:
      1. Analyze the "Current Data" and the "New User Input".
      2. MERGE them to form a complete complaint.
      3. Classify the issue into Category/Sub-Category from the VALID LIST.

      --- VALID LIST ---
      ${validCategories}
      ------------------

      Current Data (What we already know): ${JSON.stringify(currentData)}
      New User Input: "${userText}"

      CRITICAL INSTRUCTIONS:
      - If "Current Data" has a value (e.g., issue="Dirty water"), KEEP IT unless the user explicitly changes it.
      - DO NOT reset existing fields to null just because the new input doesn't mention them.
      - Extract Name, Mobile (10 digits), Address from the NEW input and merge with Current Data.
      
      RETURN JSON ONLY (No Markdown):
      {
        "extractedData": {
          "name": "Name found",
          "mobile": "Mobile found",
          "address": "Address found",
          "issue": "The Issue Description (Combine Old + New)",
          "category": "CRM or RMS",
          "subCategory": "Exact String from Valid List"
        },
        "isComplete": true/false, 
        "nextQuestion": "Question to ask for missing details (in Hindi/English based on input)."
      }
      (Set isComplete to true ONLY if Name, Mobile, Address, Category, and SubCategory are ALL present)
    `;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const cleanText = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();
    return JSON.parse(cleanText);
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return null;
  }
}

module.exports = { analyzeComplaint };

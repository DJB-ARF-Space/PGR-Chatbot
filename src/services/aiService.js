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
      4. Generate the next response based on missing info.

      --- VALID LIST ---
      ${validCategories}
      ------------------

      Current Data (What we already know): ${JSON.stringify(currentData)}
      New User Input: "${userText}"

      CRITICAL INSTRUCTIONS:
      - If "Current Data" has a value (e.g., issue="Dirty water"), KEEP IT unless the user explicitly changes it.
      - DO NOT reset existing fields to null just because the new input doesn't mention them.
      - Extract Name, Mobile (10 digits), Address from the NEW input and merge with Current Data.

      === STRICT RULES ===
      1. **LANGUAGE ENFORCEMENT:** - If the user writes in HINDI or HINGLISH -> Your "nextQuestion" MUST be in HINDI.
         - If the user writes in ENGLISH -> Your "nextQuestion" MUST be in ENGLISH.
         - Do not mix languages. Match the user's vibe.
         - Check if initially user has selected a language preference in Current Data. Honor that throughout.

      2. **DATA GATHERING (Slot Filling):**
         - Keep existing data unless the user changes it.
         - REQUIRED FIELDS: Name, Mobile (10 digits), Email ID (Valid), Address, Issue/Category.
         - If fields are missing, ask for them ONE BY ONE. Do not overwhelm the user.
         - Example: If Name is missing, ask "May I know your name?".

      3. **CONFIRMATION (Final Step):**
         - If ALL required fields (Name, Mobile, Email ID, Address, Issue) are present, set "isComplete": true.
         - In this case, "nextQuestion" should be a SUMMARY for confirmation.
         - Format for Summary:
           "Here are the details I captured:
              Address: [Address]
              Name: [Name]
              Issue: [Issue]
              Mobile: [Mobile]
            
            Is this correct? Please type 'Yes' to submit."
      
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
        "nextQuestion": "The generated response string (Follow Language Rule)"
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
    return {
        extractedData: currentData,
        isComplete: false,
        nextQuestion: "Sorry, I encountered a technical error. Please try again."
    };
  }
}

module.exports = { analyzeComplaint };

const UserSession = require("../models/UserSession");
const Ticket = require("../models/Ticket");
const {
  sendMessage,
  sendInteractiveButtons,
  sendFlow,
  sendInteractiveList
} = require("./whatsappService");
const { getMessage } = require("../utils/locale");
const { analyzeComplaint } = require("./aiService");
const { generateTicketID, validateMobile } = require("../utils/helpers");

async function handleConversation(phoneNumber, messageText) {
  try {
    const userInput = messageText.trim();

    // Reset Command
    if (userInput.toLowerCase() === "hi" || userInput.toLowerCase() === "reset") {
      await UserSession.findOneAndDelete({ phoneNumber });
    }

    let session = await UserSession.findOne({ phoneNumber });

    // 🆕 Create New Session if not exists
    if (!session) {
      console.log(`🆕 Creating New Session for ${phoneNumber}`);
      session = new UserSession({
        phoneNumber,
        currentStep: "ASK_LANGUAGE",
        language: "en",
      });
      await session.save();

      const buttons = [
        { id: "LANG_EN", title: "English" },
        { id: "LANG_HI", title: "Hindi (हिंदी)" },
      ];
      await sendInteractiveButtons(
        phoneNumber,
        "Welcome to Delhi Jal Board (DJB)! I am JalMitr.\nदिल्ली जल बोर्ड (DJB) में आपका स्वागत है! मैं जलमित्र हूँ। \n\nPlease select your preferred language: \nकृपया अपनी पसंदीदा भाषा चुनें:",
        buttons
      );
      return;
    }

    // Handle Flow Response (If flow is enabled later)
    if (userInput.startsWith("FLOW_RESPONSE:")) {
      const flowData = JSON.parse(userInput.replace("FLOW_RESPONSE:", ""));
      await handleFlowResponse(session, flowData);
      return;
    }

    await processStep(session, userInput);
  } catch (error) {
    console.error("Error in conversation:", error);
  }
}

async function processStep(session, userInput) {
  const { currentStep, language, phoneNumber } = session;

  switch (currentStep) {
    case "ASK_LANGUAGE":
      await handleLanguageSelection(session, userInput);
      break;
    case "MAIN_MENU":
      await handleMainMenu(session, userInput);
      break;
      
    // --- MANUAL FLOW CASES ---
    case "ASK_NAME":
      session.name = userInput;
      session.currentStep = "ASK_MOBILE";
      await session.save();
      await sendMessage(phoneNumber, getMessage(language, "askMobile"));
      break;
    case "ASK_MOBILE":
      if (!validateMobile(userInput)) {
        await sendMessage(phoneNumber, getMessage(language, "invalidMobile"));
        return;
      }
      session.mobile = userInput;
      session.currentStep = "ASK_USER_ADDRESS";
      await session.save();
      await sendMessage(phoneNumber, getMessage(language, "askUserAddress"));
      break;
    case "ASK_USER_ADDRESS":
      session.address = userInput;
      session.currentStep = "ASK_GRIEVANCE_ADDRESS";
      await session.save();
      await sendMessage(phoneNumber, getMessage(language, "askGrievanceAddress"));
      break;
    case "ASK_GRIEVANCE_ADDRESS":
      session.description = `[Location: ${userInput}]`;
      session.currentStep = "ASK_CATEGORY";
      await session.save();

      const buttons = [
        { id: "CAT_CRM", title: "Water/Sewer (CRM)" },
        { id: "CAT_RMS", title: "Billing (RMS)" },
      ];
      await sendInteractiveButtons(
        phoneNumber,
        getMessage(language, "askCategory"),
        buttons
      );
      break;
    case "ASK_CATEGORY":
      await handleCategorySelection(session, userInput);
      break;
    case "ASK_SUB_CATEGORY":
      await handleSubCategorySelection(session, userInput);
      break;
    case "ASK_DESCRIPTION":
      if (session.description) {
        session.description = session.description + " " + userInput;
      } else {
        session.description = userInput;
      }
      await createTicket(session, "Manual Form");
      break;
      
    // --- STATUS CHECK ---
    case "VIEW_STATUS_INPUT":
      // Placeholder for DB check logic
      await sendMessage(
        phoneNumber,
        "The status tracking feature is being upgraded. Please check back later! 🛠️"
      );
      session.currentStep = "MAIN_MENU";
      await session.save();
      break;

    // --- AI CHAT FLOW ---
    case "AI_CHAT_MODE":
      await handleAIChatLoop(session, userInput);
      break;
      
    // 👇 NEW: Confirmation Step Handler
    case "AI_CONFIRMATION_MODE":
      await handleAIConfirmation(session, userInput);
      break;

    default:
      await sendMessage(
        phoneNumber,
        "I'm not sure I understood that. Type 'Hi' to start over."
      );
  }
}

async function handleLanguageSelection(session, userInput) {
  if (userInput.toLowerCase().includes("hi")) session.language = "hi";
  else session.language = "en";
  
  session.currentStep = "MAIN_MENU";
  await session.save();

  // Updated Buttons as per your request
  const buttons = [
    { id: "MENU_AI", title: "Fill Form with AI" },     
    { id: "MENU_MANUAL", title: "Fill Form Manually" }, 
    { id: "MENU_STATUS", title: "Track Complaint Status" }, 
  ];
  
  await sendInteractiveButtons(
    session.phoneNumber,
    session.language === 'en' 
      ? "How can I assist you today?" 
      : "आज मैं आपकी क्या सहायता कर सकता हूँ?",
    buttons
  );
}

async function handleMainMenu(session, userInput) {
  const choice = userInput;
  
  if (choice === "MENU_MANUAL") {
    session.currentStep = "ASK_NAME";
    await session.save();
    await sendMessage(session.phoneNumber, getMessage(session.language, "askName"));
    
  } else if (choice === "MENU_STATUS") {
    session.currentStep = "VIEW_STATUS_INPUT";
    await session.save();
    await sendMessage(session.phoneNumber, "Please enter your Ticket ID:");
    
  } else if (choice === "MENU_AI") {
    session.currentStep = "AI_CHAT_MODE";
    await session.save();
    await sendMessage(
      session.phoneNumber,
      session.language === 'en'
        ? "Welcome! I am *JalMitr* 💧.\nPlease tell me about your problem, and I will help you register a complaint."
        : "नमस्ते! मैं *जलमित्र* हूँ 💧।\nकृपया मुझे अपनी समस्या बताएं, और मैं शिकायत दर्ज करने में आपकी मदद करूँगा।"
    );
    
  } else {
    // Default to AI mode if user types text instead of clicking buttons
    session.currentStep = "AI_CHAT_MODE";
    await session.save();
    await handleAIChatLoop(session, userInput);
  }
}

// === FLOW RESPONSE LOGIC (Restored Fully) ===
async function handleFlowResponse(session, flowData) {
  console.log("📝 Flow Data Received:", flowData);

  // Extract data from the WhatsApp Flow JSON payload
  session.name = flowData.name;
  session.mobile = flowData.mobile;
  session.email = flowData.email || "Not Provided";
  session.address = flowData.user_address;

  // Construct Grievance Address from structured fields
  const grievanceAddr = `${flowData.house_no}, ${flowData.colony}, ${
    flowData.landmark || ""
  }, Delhi - ${flowData.pincode}`;

  // Store grievance address in description, prefixed (Standard logic for this bot)
  session.description = `[Location: ${grievanceAddr}]`;

  // Move to Category selection
  session.currentStep = "ASK_CATEGORY";
  await session.save();

  // Ask Category
  const buttons = [
    { id: "CAT_CRM", title: "Water/Sewer (CRM)" },
    { id: "CAT_RMS", title: "Billing (RMS)" },
  ];
  await sendInteractiveButtons(
    session.phoneNumber,
    getMessage(session.language, "askCategory"),
    buttons
  );
}

async function handleCategorySelection(session, userInput) {
    if (userInput === 'CAT_CRM') {
        session.category = 'CRM';
        session.currentStep = 'ASK_SUB_CATEGORY';
        await session.save();
        const sections = [{
          title: "Select Issue",
          rows: [
            { id: 'SUB_SEWER', title: 'Sewer Issue' },
            { id: 'SUB_WATER', title: 'Water Supply' },
            { id: 'SUB_TANKER', title: 'Tanker Request' },
            { id: 'SUB_LOGGING', title: 'Water Logging' }
          ]
        }];
        await sendInteractiveList(session.phoneNumber, getMessage(session.language, 'askSubCategoryCRM'), "Select Issue", sections);
      } else if (userInput === 'CAT_RMS') {
        session.category = 'RMS';
        session.subCategory = 'Billing';
        session.currentStep = 'ASK_DESCRIPTION';
        await session.save();
        await sendMessage(session.phoneNumber, getMessage(session.language, 'askDescription'));
      } else {
        await sendMessage(session.phoneNumber, "Please select a valid category.");
      }
}

async function handleSubCategorySelection(session, userInput) {
    const subCatMap = {
        'SUB_SEWER': 'Sewer',
        'SUB_WATER': 'Water Supply',
        'SUB_TANKER': 'Tanker',
        'SUB_LOGGING': 'Water Logging'
      };
      if (subCatMap[userInput]) {
        session.subCategory = subCatMap[userInput];
        session.currentStep = 'ASK_DESCRIPTION';
        await session.save();
        await sendMessage(session.phoneNumber, getMessage(session.language, 'askDescription'));
      } else {
        await sendMessage(session.phoneNumber, "Please select a valid option from the list.");
      }
}

// === CORE AI LOGIC (With Confirmation) ===

async function handleAIChatLoop(initialSession, userInput) {
  // RELOAD SESSION to get latest state
  const session = await UserSession.findOne({ phoneNumber: initialSession.phoneNumber });

  const currentData = {
    name: session.name || null,
    mobile: session.mobile || null,
    address: session.address || null,
    issue: session.description || null,
  };

  console.log("🔍 Sending to AI (Context):", JSON.stringify(currentData));

  // Call the AI Service
  const aiResult = await analyzeComplaint(userInput, currentData);

  if (!aiResult) {
    await sendMessage(session.phoneNumber, "⚠️ Service unavailable momentarily. Please try again.");
    return;
  }

  const extracted = aiResult.extractedData;
  console.log("🤖 Received from AI:", JSON.stringify(extracted));

  // Update Session with extracted data
  if (extracted.name) session.name = extracted.name;
  if (extracted.mobile) session.mobile = extracted.mobile;
  if (extracted.address) session.address = extracted.address;
  if (extracted.category) session.category = extracted.category;
  if (extracted.subCategory) session.subCategory = extracted.subCategory;
  if (extracted.issue && extracted.issue !== "null") session.description = extracted.issue;

  await session.save();

  // 👇 CRITICAL CHANGE: Handling Confirmation
  if (aiResult.isComplete) {
    // DO NOT create ticket yet. Switch to Confirmation Mode.
    session.currentStep = "AI_CONFIRMATION_MODE";
    await session.save();
    
    // This message from AI will be the SUMMARY (e.g. "Name: Rohit... Is this correct?")
    await sendMessage(session.phoneNumber, aiResult.nextQuestion);
  
  } else {
    // Continue asking questions
    await sendMessage(session.phoneNumber, aiResult.nextQuestion);
  }
}

// === NEW: Handle User's Reply to Confirmation ===
async function handleAIConfirmation(session, userInput) {
    const text = userInput.toLowerCase();
    
    // Check for affirmative words
    const affirmative = ["yes", "confirm", "ok", "okay", "correct", "sahi", "haan", "ha", "submit", "thik"];
    
    // Check if user agreed
    const isConfirmed = affirmative.some(word => text.includes(word));

    if (isConfirmed) {
        // Create Ticket
        await createTicket(session, "AI-Assistant");
    } else {
        // User wants to CHANGE something (e.g., "Change address to Block C")
        // Send back to AI Loop to process the correction
        session.currentStep = "AI_CHAT_MODE";
        await session.save();
        
        await sendMessage(session.phoneNumber, "Okay, updating details...");
        await handleAIChatLoop(session, userInput);
    }
}

async function createTicket(session, source) {
  const ticketID = generateTicketID();

  // Parsing location logic (Keep existing)
  let grievanceAddr = session.address || "Address Not Provided";
  let finalDescription = session.description;

  if (session.description && session.description.startsWith("[Location:")) {
    const parts = session.description.split("]");
    if (parts.length > 1) {
      grievanceAddr = parts[0].replace("[Location: ", "").trim();
      finalDescription = parts.slice(1).join("]").trim();
    }
  }

  const ticket = new Ticket({
    ticketID,
    status: "OPEN",
    description: finalDescription,
    grievanceAddress: grievanceAddr,
    userResidentialAddress: session.address || "Address Not Provided",
    name: session.name,
    mobile: session.mobile,
    email: "whatsapp_user@djb.gov.in",
    category: session.category || "General",
    subCategory: session.subCategory || "Others",
    submissionDate: new Date(),
  });

  await ticket.save();
  
  // Final Success Message
  const successMsg = session.language === 'en' 
    ? `✅ *Complaint Registered Successfully!*\n\n🆔 *Ticket ID:* ${ticketID}\n\nThank you for using JalMitr.`
    : `✅ *शिकायत सफलतापूर्वक दर्ज की गई!*\n\n🆔 *टिकट आईडी:* ${ticketID}\n\nजलमित्र सेवा का उपयोग करने के लिए धन्यवाद।`;

  await sendMessage(session.phoneNumber, successMsg);
  await UserSession.findOneAndDelete({ phoneNumber: session.phoneNumber });
}

module.exports = { handleConversation };
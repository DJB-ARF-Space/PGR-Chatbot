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

    if (
      userInput.toLowerCase() === "hi" ||
      userInput.toLowerCase() === "reset"
    ) {
      await UserSession.findOneAndDelete({ phoneNumber });
    }

    let session = await UserSession.findOne({ phoneNumber });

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
        { id: "LANG_HI", title: "Hindi" },
      ];
      await sendInteractiveButtons(
        phoneNumber,
        "Welcome to DJB! I am JalMitr. Select Language / भाषा चुनें:",
        buttons
      );
      return;
    }

    // Handle Flow Response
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
      await sendMessage(
        phoneNumber,
        getMessage(language, "askGrievanceAddress")
      );
      break;
    case "ASK_GRIEVANCE_ADDRESS":
      // Store grievance address in description as per previous logic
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
      // Append description to the existing one (which might contain location)
      if (session.description) {
        session.description = session.description + " " + userInput;
      } else {
        session.description = userInput;
      }
      await createTicket(session, "Manual Form");
      break;
    case "VIEW_STATUS_INPUT":
      await sendMessage(
        phoneNumber,
        "The status tracking feature is currently being upgraded. Please check back soon! 🛠️"
      );
      session.currentStep = "MAIN_MENU";
      await session.save();
      break;
    case "AI_CHAT_MODE":
      await handleAIChatLoop(session, userInput);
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
const buttons = [
    { id: "MENU_MANUAL", title: "Fill Form Manually" }, 
    { id: "MENU_AI", title: "Fill Form with AI" },
    { id: "MENU_STATUS", title: "Check Status" }, 
];
  await sendInteractiveButtons(
    session.phoneNumber,
    "How can I help you today?",
    buttons
  );
}

async function handleMainMenu(session, userInput) {
  const choice = userInput;
  if (choice === "MENU_MANUAL") {
    /* 
    // FLOW MODE (Disabled for now as business is not verified)
    const flowId = process.env.FLOW_ID || 'YOUR_FLOW_ID';
    await sendFlow(
      session.phoneNumber, 
      flowId, 
      'COMPLAINT_FORM', 
      getMessage(session.language, 'openFormMessage'), 
      getMessage(session.language, 'openFormButton')
    );
    */

    // MANUAL TEXT MODE
    session.currentStep = "ASK_NAME";
    await session.save();
    await sendMessage(
      session.phoneNumber,
      getMessage(session.language, "askName")
    );
  } else if (choice === "MENU_STATUS") {
    session.currentStep = "VIEW_STATUS_INPUT";
    await session.save();
    await sendMessage(session.phoneNumber, "Please enter your Ticket ID:");
  } else if (choice === "MENU_AI") {
    session.currentStep = "AI_CHAT_MODE";
    await session.save();
    await sendMessage(
      session.phoneNumber,
      "Namaste! I am *JalMitr* 💧.\nPlease tell me about your problem in your own words (Hindi or English), and I will help you register a complaint."
    );
  } else {
    session.currentStep = "AI_CHAT_MODE";
    await session.save();
    await handleAIChatLoop(session, userInput);
  }
}

async function handleFlowResponse(session, flowData) {
  console.log("📝 Flow Data Received:", flowData);

  session.name = flowData.name;
  session.mobile = flowData.mobile;
  session.email = flowData.email || "Not Provided";
  session.address = flowData.user_address;

  // Construct Grievance Address from structured fields
  const grievanceAddr = `${flowData.house_no}, ${flowData.colony}, ${
    flowData.landmark || ""
  }, Delhi - ${flowData.pincode}`;

  // Store grievance address in description temporarily or a new field if we could.
  // We will prepend it to the description when the user eventually provides it,
  // OR we can store it in session.address if the user's residential address is less important for the ticket?
  // Actually, Ticket has `grievanceAddress` and `userResidentialAddress`.
  // createTicket uses `session.address` for BOTH.
  // Let's store it in a temporary property on session (mongoose will ignore it if not in schema, but we can use it in memory if we don't reload session).
  // BUT handleCategorySelection reloads session? No, it uses the passed session object usually.
  // Wait, handleCategorySelection does `await session.save()`.
  // If I add a property not in schema, it won't be saved to DB.
  // So I must use an existing field.
  // Let's use `session.description` to store the Grievance Address for now, prefixed.
  session.description = `[Location: ${grievanceAddr}]`;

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
    
    // Send List for Sub-Categories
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
    // If user types something else, maybe treat it as description if valid? 
    // But for now let's enforce selection or allow fallback
    await sendMessage(session.phoneNumber, "Please select a valid option from the list.");
  }
}

async function handleAIChatLoop(initialSession, userInput) {
  // RELOAD SESSION
  const session = await UserSession.findOne({
    phoneNumber: initialSession.phoneNumber,
  });

  const currentData = {
    name: session.name || null,
    mobile: session.mobile || null,
    address: session.address || null,
    issue: session.description || null,
  };

  console.log("🔍 Sending to AI (Context):", JSON.stringify(currentData));

  const aiResult = await analyzeComplaint(userInput, currentData);

  if (!aiResult) {
    await sendMessage(
      session.phoneNumber,
      "I'm having trouble connecting to the server right now. Please try again in a moment. ⏳"
    );
    return;
  }

  const extracted = aiResult.extractedData;
  console.log("🤖 Received from AI:", JSON.stringify(extracted));

  if (extracted.name) session.name = extracted.name;
  if (extracted.mobile) session.mobile = extracted.mobile;
  if (extracted.address) session.address = extracted.address;
  if (extracted.category) session.category = extracted.category;
  if (extracted.subCategory) session.subCategory = extracted.subCategory;

  if (extracted.issue && extracted.issue !== "null") {
    session.description = extracted.issue;
  }

  await session.save();
  console.log(
    "✅ VERIFIED DB STATE:",
    JSON.stringify({ issue: session.description, name: session.name })
  );

  if (aiResult.isComplete) {
    await createTicket(session, "AI-Assistant");
  } else {
    await sendMessage(session.phoneNumber, aiResult.nextQuestion);
  }
}

async function createTicket(session, source) {
  const ticketID = generateTicketID();

  // Extract Grievance Address if stored in description
  let grievanceAddr = session.address || "Address Not Provided";
  let finalDescription = session.description;

  if (session.description && session.description.startsWith("[Location:")) {
    const parts = session.description.split("]");
    if (parts.length > 1) {
      grievanceAddr = parts[0].replace("[Location: ", "").trim();
      finalDescription = parts.slice(1).join("]").trim(); // The rest is the actual description
      if (!finalDescription) finalDescription = "No description provided";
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
  await sendMessage(
    session.phoneNumber,
    `✅ *Complaint Registered Successfully!*\n\nThank you for reaching out to JalMitr.\n🆔 *Grievance ID:* ${ticketID}\n\nWe will resolve this as soon as possible.`
  );
  await UserSession.findOneAndDelete({ phoneNumber: session.phoneNumber });
}

module.exports = { handleConversation };

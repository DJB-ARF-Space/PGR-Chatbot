const UserSession = require('../models/UserSession');
const Ticket = require('../models/Ticket');
const { sendMessage, sendInteractiveButtons } = require('./whatsappService');
const { getMessage } = require('../utils/locale');
const { analyzeComplaint } = require('./aiService');
const { generateTicketID, validateMobile } = require('../utils/helpers');

async function handleConversation(phoneNumber, messageText) {
  try {
    const userInput = messageText.trim();
    
    if (userInput.toLowerCase() === 'hi' || userInput.toLowerCase() === 'reset') {
      await UserSession.findOneAndDelete({ phoneNumber });
    }

    let session = await UserSession.findOne({ phoneNumber });
    
    if (!session) {
      console.log(`🆕 Creating New Session for ${phoneNumber}`);
      session = new UserSession({
        phoneNumber,
        currentStep: 'ASK_LANGUAGE',
        language: 'en'
      });
      await session.save();
      
      const buttons = [
        { id: 'LANG_EN', title: 'English' },
        { id: 'LANG_HI', title: 'Hindi' },
      ];
      await sendInteractiveButtons(phoneNumber, "Welcome to DJB! Select Language / भाषा चुनें:", buttons);
      return;
    }

    await processStep(session, userInput);
    
  } catch (error) {
    console.error('Error in conversation:', error);
  }
}

async function processStep(session, userInput) {
  const { currentStep, language, phoneNumber } = session;

  switch (currentStep) {
    case 'ASK_LANGUAGE':
      await handleLanguageSelection(session, userInput);
      break;
    case 'MAIN_MENU':
      await handleMainMenu(session, userInput);
      break;
    case 'ASK_NAME':
      session.name = userInput; 
      session.currentStep = 'ASK_MOBILE';
      await session.save();
      await sendMessage(phoneNumber, getMessage(language, 'askMobile'));
      break;
    case 'ASK_MOBILE':
      if (!validateMobile(userInput)) {
        await sendMessage(phoneNumber, getMessage(language, 'invalidMobile'));
        return;
      }
      session.mobile = userInput;
      session.currentStep = 'ASK_USER_ADDRESS';
      await session.save();
      await sendMessage(phoneNumber, getMessage(language, 'askUserAddress'));
      break;
    case 'ASK_USER_ADDRESS':
      session.address = userInput;
      session.currentStep = 'ASK_DESCRIPTION';
      await session.save();
      await sendMessage(phoneNumber, getMessage(language, 'askDescription'));
      break;
    case 'ASK_DESCRIPTION':
      session.description = userInput;
      session.category = 'Manual';
      session.subCategory = 'General';
      await createTicket(session, 'Manual Form');
      break;
    case 'VIEW_STATUS_INPUT':
       await sendMessage(phoneNumber, "Status feature is under maintenance.");
       session.currentStep = 'MAIN_MENU';
       await session.save();
       break;
    case 'AI_CHAT_MODE':
      await handleAIChatLoop(session, userInput);
      break;
    default:
      await sendMessage(phoneNumber, "Sorry, I lost track. Type 'Hi' to restart.");
  }
}

async function handleLanguageSelection(session, userInput) {
  if (userInput.toLowerCase().includes('hi')) session.language = 'hi';
  else session.language = 'en';
  session.currentStep = 'MAIN_MENU';
  await session.save();
  const buttons = [
    { id: 'MENU_MANUAL', title: 'Manual Complaint' },
    { id: 'MENU_STATUS', title: 'Check Status' },
    { id: 'MENU_AI', title: 'Tell AI' }
  ];
  await sendInteractiveButtons(session.phoneNumber, "What would you like to do?", buttons);
}

async function handleMainMenu(session, userInput) {
  const choice = userInput;
  if (choice === 'MENU_MANUAL') {
    session.currentStep = 'ASK_NAME';
    await session.save();
    await sendMessage(session.phoneNumber, getMessage(session.language, 'askName'));
  } else if (choice === 'MENU_STATUS') {
    session.currentStep = 'VIEW_STATUS_INPUT';
    await session.save();
    await sendMessage(session.phoneNumber, "Please enter Ticket ID:");
  } else if (choice === 'MENU_AI') {
    session.currentStep = 'AI_CHAT_MODE';
    await session.save();
    await sendMessage(session.phoneNumber, "Hello! I am the DJB AI Assistant.\nPlease tell me your problem.");
  } else {
    session.currentStep = 'AI_CHAT_MODE';
    await session.save();
    await handleAIChatLoop(session, userInput); 
  }
}

async function handleAIChatLoop(initialSession, userInput) {
  // RELOAD SESSION
  const session = await UserSession.findOne({ phoneNumber: initialSession.phoneNumber });

  const currentData = {
    name: session.name || null,
    mobile: session.mobile || null,
    address: session.address || null,
    issue: session.description || null
  };

  console.log("🔍 Sending to AI (Context):", JSON.stringify(currentData));

  const aiResult = await analyzeComplaint(userInput, currentData);

  if (!aiResult) {
    await sendMessage(session.phoneNumber, "System busy. Please try again later.");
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
  console.log("✅ VERIFIED DB STATE:", JSON.stringify({ issue: session.description, name: session.name }));

  if (aiResult.isComplete) {
    await createTicket(session, 'AI-Assistant');
  } else {
    await sendMessage(session.phoneNumber, aiResult.nextQuestion);
  }
}

async function createTicket(session, source) {
  const ticketID = generateTicketID();
  const finalAddress = session.address || "Address Not Provided";

  const ticket = new Ticket({
    ticketID,
    status: 'OPEN',
    description: session.description,
    grievanceAddress: finalAddress,
    userResidentialAddress: finalAddress,
    name: session.name,
    mobile: session.mobile,
    email: "whatsapp_user@djb.gov.in",
    category: session.category || 'General',
    subCategory: session.subCategory || 'Others',
    submissionDate: new Date()
  });

  await ticket.save();
  await sendMessage(session.phoneNumber, `✅ *Ticket Registered Successfully!*\n🆔 *ID:* ${ticketID}`);
  await UserSession.findOneAndDelete({ phoneNumber: session.phoneNumber });
}

module.exports = { handleConversation };
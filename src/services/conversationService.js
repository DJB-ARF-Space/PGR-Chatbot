const UserSession = require('../models/UserSession');
const Ticket = require('../models/Ticket');
const { sendMessage, sendInteractiveButtons, sendInteractiveList } = require('./whatsappService');
const { getMessage, locales } = require('../utils/locale');
// Import the AI Service we created earlier
const { getGeminiResponse } = require('./aiService'); 

const { 
  generateTicketID, 
  validateEmail, 
  validateMobile,
  formatDate 
} = require('../utils/helpers');

/**
 * Main conversation handler - State Machine Logic
 */
async function handleConversation(phoneNumber, messageText) {
  try {
    const userInput = messageText.trim();
    
    // Check for reset/restart keywords
    if (userInput.toLowerCase() === 'hi' || userInput.toLowerCase() === 'reset') {
      await resetSession(phoneNumber);
      return;
    }

    // Get or create user session
    let session = await UserSession.findOne({ phoneNumber });
    
    if (!session) {
      session = new UserSession({
        phoneNumber,
        currentStep: 'ASK_LANGUAGE',
        language: 'en',
        draftData: {}
      });
      await session.save();
      
      const askLang = getMessage('en', 'askLanguage');
      const buttons = [
        { id: 'LANG_EN', title: 'English' },
        { id: 'LANG_HI', title: 'Hindi' },
      ];
      await sendInteractiveButtons(phoneNumber, askLang, buttons);
      return;
    }

    // Process based on current step
    await processStep(session, userInput);
    
  } catch (error) {
    console.error('Error in handleConversation:', error);
    await sendMessage(phoneNumber, getMessage('en', 'genericError'));
  }
}

/**
 * Process user input based on current step
 */
async function processStep(session, userInput) {
  const { currentStep, language, phoneNumber } = session;
  
  // --- GEMINI AI INTEGRATION START ---
  
  // 1. Check if we are in a menu where user might ask general questions
  // usually MAIN_MENU or just after saying Hi
  const isMenuStep = currentStep === 'MAIN_MENU';

  // 2. Check if the input is NOT a button click (Buttons usually send IDs like MENU_REGISTER)
  // If input is natural text (e.g., "Where is the office?", "My water is dirty")
  const isNaturalText = !userInput.startsWith('MENU_') && !['1', '2'].includes(userInput);

  if (isMenuStep && isNaturalText) {
    console.log(`🤖 Routing to Gemini: ${userInput}`);
    
    // Send "Thinking..." indicator (optional, but good UX)
    // await sendMessage(phoneNumber, "Thinking..."); 

    // Get answer from AI
    const aiResponse = await getGeminiResponse(userInput);
    
    // Send AI response to user
    await sendMessage(phoneNumber, aiResponse);
    
    // Re-send the main menu options so they don't get stuck
    const welcome = getMessage(language, 'welcome');
    const buttons = [
      { id: 'MENU_REGISTER', title: getMessage(language, 'menuOptions').register },
      { id: 'MENU_STATUS', title: getMessage(language, 'menuOptions').status }
    ];
    await sendInteractiveButtons(phoneNumber, "Is there anything else I can help with?\n\n" + welcome, buttons);
    return; // Stop here, don't execute the switch case below
  }
  // --- GEMINI AI INTEGRATION END ---

  switch (currentStep) {
    case 'ASK_LANGUAGE':
      await handleLanguageSelection(session, userInput);
      break;
      
    case 'MAIN_MENU':
      await handleMainMenu(session, userInput);
      break;
      
    case 'ASK_NAME':
      await handleName(session, userInput);
      break;
      
    case 'ASK_MOBILE':
      await handleMobile(session, userInput);
      break;
      
    case 'ASK_EMAIL':
      await handleEmail(session, userInput);
      break;
      
    case 'ASK_USER_ADDRESS':
      await handleUserAddress(session, userInput);
      break;
      
    case 'ASK_GRIEVANCE_ADDRESS':
      await handleGrievanceAddress(session, userInput);
      break;
      
    case 'ASK_CATEGORY':
      await handleCategory(session, userInput);
      break;
      
    case 'ASK_SUBCATEGORY_CRM':
      await handleSubCategoryCRM(session, userInput);
      break;
      
    case 'ASK_SUBCATEGORY_SEWER':
    case 'ASK_SUBCATEGORY_WATER':
    case 'ASK_SUBCATEGORY_TANKER':
    case 'ASK_SUBCATEGORY_LOGGING':
      await handleFinalSubCategory(session, userInput);
      break;
      
    case 'ASK_DESCRIPTION':
      await handleDescription(session, userInput);
      break;
      
    case 'ASK_MEDIA':
      await handleMedia(session, userInput);
      break;
      
    case 'VIEW_STATUS_INPUT':
      await handleViewStatus(session, userInput);
      break;
      
    default:
      await sendMessage(phoneNumber, getMessage(language, 'genericError'));
  }
}

// ... (Keep all the other helper functions below exactly as they were) ...
// (handleLanguageSelection, handleMainMenu, handleName, etc.)

// NOTE: Copy paste the rest of your original functions here (handleLanguageSelection downwards).
// I am not repeating them to save space, but DO NOT DELETE THEM.

async function handleLanguageSelection(session, userInput) {
  const choice = userInput.toLowerCase();
  
  if (choice.includes('english') || choice === 'lang_en') {
    session.language = 'en';
  } else if (choice.includes('hindi') || choice.includes('हिन्दी') || choice === 'lang_hi') {
    session.language = 'hi';
  } else {
    session.language = 'en'; 
  }
  
  session.currentStep = 'MAIN_MENU';
  await session.save();
  
  const welcome = getMessage(session.language, 'welcome');
  const buttons = [
    { id: 'MENU_REGISTER', title: getMessage(session.language, 'menuOptions').register },
    { id: 'MENU_STATUS', title: getMessage(session.language, 'menuOptions').status }
  ];
  
  await sendInteractiveButtons(session.phoneNumber, welcome, buttons);
}

// ... [Copy all other functions from your original file here] ...

async function handleMainMenu(session, userInput) {
    const choice = userInput;
    
    if (choice === 'MENU_REGISTER' || choice.includes('1') || choice.toLowerCase().includes('register') || choice.includes('नई')) {
      session.currentStep = 'ASK_NAME';
      await session.save();
      await sendMessage(session.phoneNumber, getMessage(session.language, 'askName'));
      
    } else if (choice === 'MENU_STATUS' || choice.includes('2') || choice.toLowerCase().includes('status') || choice.includes('स्थिति')) {
      session.currentStep = 'VIEW_STATUS_INPUT';
      await session.save();
      await sendMessage(session.phoneNumber, getMessage(session.language, 'askTicketID'));
      
    } else {
      // Logic handled by AI above now, but if it falls through (rare):
      const welcome = getMessage(session.language, 'welcome');
      const buttons = [
        { id: 'MENU_REGISTER', title: getMessage(session.language, 'menuOptions').register },
        { id: 'MENU_STATUS', title: getMessage(session.language, 'menuOptions').status }
      ];
      await sendInteractiveButtons(session.phoneNumber, welcome, buttons);
    }
  }

// ... [Ensure you keep handleName, handleMobile, etc from your previous file] ...
// To save message length I am stopping here, but you must keep the rest of the file same.

async function handleName(session, userInput) {
    session.draftData.set('name', userInput);
    session.currentStep = 'ASK_MOBILE';
    await session.save();
    await sendMessage(session.phoneNumber, getMessage(session.language, 'askMobile'));
}
  
async function handleMobile(session, userInput) {
    if (!validateMobile(userInput)) {
      await sendMessage(session.phoneNumber, getMessage(session.language, 'invalidMobile'));
      return;
    }
    session.draftData.set('mobile', userInput);
    session.currentStep = 'ASK_EMAIL';
    await session.save();
    await sendMessage(session.phoneNumber, getMessage(session.language, 'askEmail'));
}
  
async function handleEmail(session, userInput) {
    if (!validateEmail(userInput)) {
      await sendMessage(session.phoneNumber, getMessage(session.language, 'invalidEmail'));
      return;
    }
    session.draftData.set('email', userInput);
    session.currentStep = 'ASK_USER_ADDRESS';
    await session.save();
    await sendMessage(session.phoneNumber, getMessage(session.language, 'askUserAddress'));
}
  
async function handleUserAddress(session, userInput) {
    session.draftData.set('userResidentialAddress', userInput);
    session.currentStep = 'ASK_GRIEVANCE_ADDRESS';
    await session.save();
    await sendMessage(session.phoneNumber, getMessage(session.language, 'askGrievanceAddress'));
}
  
async function handleGrievanceAddress(session, userInput) {
    session.draftData.set('grievanceAddress', userInput);
    session.currentStep = 'ASK_CATEGORY';
    await session.save();
    
    const askCat = getMessage(session.language, 'askCategory');
    const buttons = [
      { id: 'CAT_CRM', title: 'CRM (Water/Sewer)' },
      { id: 'CAT_RMS', title: 'RMS (Revenue/Bills)' }
    ];
    await sendInteractiveButtons(session.phoneNumber, askCat, buttons);
}
  
async function handleCategory(session, userInput) {
    const choice = userInput;
    
    if (choice === 'CAT_CRM' || choice.toLowerCase().includes('crm')) {
      session.draftData.set('category', 'CRM');
      session.currentStep = 'ASK_SUBCATEGORY_CRM';
      await session.save();
      
      // Send List Message for Sub-categories
      const sections = [{
        title: 'Select Sub-Category',
        rows: [
          { id: 'SUB_SEWER', title: getMessage(session.language, 'subCategoriesCRM').sewer },
          { id: 'SUB_WATER', title: getMessage(session.language, 'subCategoriesCRM').water },
          { id: 'SUB_TANKER', title: getMessage(session.language, 'subCategoriesCRM').tanker },
          { id: 'SUB_LOGGING', title: getMessage(session.language, 'subCategoriesCRM').logging },
          { id: 'SUB_RMS', title: getMessage(session.language, 'subCategoriesCRM').rms }
        ]
      }];
      
      await sendInteractiveList(
        session.phoneNumber, 
        getMessage(session.language, 'askSubCategoryCRM'),
        'View Options',
        sections
      );
      
    } else if (choice === 'CAT_RMS' || choice.toLowerCase().includes('rms')) {
      session.draftData.set('category', 'RMS');
      // RMS flow might be simpler or redirect, for now let's go to description
      session.currentStep = 'ASK_DESCRIPTION';
      await session.save();
      await sendMessage(session.phoneNumber, getMessage(session.language, 'askDescription'));
    } else {
      // Re-ask
      await sendMessage(session.phoneNumber, getMessage(session.language, 'askCategory'));
    }
}
  
async function handleSubCategoryCRM(session, userInput) {
    const choice = userInput;
    
    if (choice === 'SUB_RMS') {
      session.draftData.set('category', 'RMS');
      session.currentStep = 'ASK_DESCRIPTION';
      await session.save();
      await sendMessage(session.phoneNumber, getMessage(session.language, 'askDescription'));
      return;
    }
  
    let nextStep = '';
    let optionsKey = '';
    let promptKey = '';
  
    if (choice === 'SUB_SEWER') {
      nextStep = 'ASK_SUBCATEGORY_SEWER';
      optionsKey = 'sewerOptions';
      promptKey = 'askSubCategorySewer';
    } else if (choice === 'SUB_WATER') {
      nextStep = 'ASK_SUBCATEGORY_WATER';
      optionsKey = 'waterOptions';
      promptKey = 'askSubCategoryWater';
    } else if (choice === 'SUB_TANKER') {
      nextStep = 'ASK_SUBCATEGORY_TANKER';
      optionsKey = 'tankerOptions';
      promptKey = 'askSubCategoryTanker';
    } else if (choice === 'SUB_LOGGING') {
      nextStep = 'ASK_SUBCATEGORY_LOGGING';
      optionsKey = 'loggingOptions';
      promptKey = 'askSubCategoryLogging';
    } else {
      // Invalid choice, re-ask
      return;
    }
  
    session.currentStep = nextStep;
    await session.save();
  
    // Prepare list options
    const options = locales[session.language][optionsKey];
    const rows = options.map((opt, index) => ({
      id: `OPT_${index}`,
      title: opt.substring(0, 24), // Title limit 24 chars
      description: opt.length > 24 ? opt.substring(0, 72) : '' // Description limit
    }));
  
    const sections = [{ title: 'Select Issue', rows: rows }];
    
    await sendInteractiveList(
      session.phoneNumber,
      getMessage(session.language, promptKey),
      'View Issues',
      sections
    );
}
  
async function handleFinalSubCategory(session, userInput) {
    // Map step to options key
    const stepToOptions = {
      'ASK_SUBCATEGORY_SEWER': 'sewerOptions',
      'ASK_SUBCATEGORY_WATER': 'waterOptions',
      'ASK_SUBCATEGORY_TANKER': 'tankerOptions',
      'ASK_SUBCATEGORY_LOGGING': 'loggingOptions'
    };
  
    const optionsKey = stepToOptions[session.currentStep];
    let selectedValue = userInput;
  
    // Try to resolve ID (OPT_X) to text
    if (optionsKey && userInput.startsWith('OPT_')) {
      const index = parseInt(userInput.split('_')[1]);
      const options = locales[session.language][optionsKey];
      if (options && options[index]) {
        selectedValue = options[index];
      }
    }
    
    session.draftData.set('subCategory', selectedValue);
    session.currentStep = 'ASK_DESCRIPTION';
    await session.save();
    
    await sendMessage(session.phoneNumber, getMessage(session.language, 'askDescription'));
}
  
async function handleDescription(session, userInput) {
    session.draftData.set('description', userInput);
    session.currentStep = 'ASK_MEDIA';
    await session.save();
    
    await sendMessage(session.phoneNumber, getMessage(session.language, 'askMedia'));
}
  
async function handleMedia(session, userInput) {
    // In a real app, we would handle image/video messages here.
    // For text input (like "Skip"), we just proceed.
    
    if (userInput.toLowerCase() !== 'skip') {
      session.draftData.set('mediaUrl', 'User uploaded media (placeholder)');
    }
    
    // Create Ticket
    await createTicket(session);
}
  
async function createTicket(session) {
    try {
      const ticketID = generateTicketID();
      const data = session.draftData;
      
      const ticket = new Ticket({
        ticketID,
        status: 'OPEN',
        description: data.get('description'),
        category: data.get('category'),
        subCategory: data.get('subCategory'),
        grievanceAddress: data.get('grievanceAddress'),
        mediaUrl: data.get('mediaUrl'),
        name: data.get('name'),
        mobile: data.get('mobile'),
        email: data.get('email'),
        userResidentialAddress: data.get('userResidentialAddress'),
        submissionDate: new Date()
      });
      
      await ticket.save();
      
      // Clear session
      session.draftData = new Map();
      session.currentStep = 'MAIN_MENU'; // Go back to main menu
      await session.save();
      
      const successMsg = getMessage(session.language, 'confirmation', { ticketID });
      await sendMessage(session.phoneNumber, successMsg);
      
    } catch (error) {
      console.error('Error creating ticket:', error);
      await sendMessage(session.phoneNumber, getMessage(session.language, 'genericError'));
    }
}
  
async function handleViewStatus(session, userInput) {
    const ticketID = userInput.trim();
    
    try {
      const ticket = await Ticket.findOne({ ticketID });
      
      if (!ticket) {
        await sendMessage(session.phoneNumber, getMessage(session.language, 'ticketNotFound'));
        return;
      }
      
      if (ticket.status === 'RESOLVED') {
        await sendMessage(session.phoneNumber, getMessage(session.language, 'statusResolved'));
      } else {
        // Mock JE details
        const jeDetails = ticket.assignedJE ? "John Doe (9876543210)" : "Pending Assignment";
        await sendMessage(session.phoneNumber, getMessage(session.language, 'statusAssigned', { jeDetails }));
      }
      
      // Reset to main menu
      session.currentStep = 'MAIN_MENU';
      await session.save();
      
      // Show menu again
      const welcome = getMessage(session.language, 'welcome');
      const buttons = [
        { id: 'MENU_REGISTER', title: getMessage(session.language, 'menuOptions').register },
        { id: 'MENU_STATUS', title: getMessage(session.language, 'menuOptions').status }
      ];
      await sendInteractiveButtons(session.phoneNumber, welcome, buttons);
      
    } catch (error) {
      console.error('Error fetching status:', error);
      await sendMessage(session.phoneNumber, getMessage(session.language, 'genericError'));
    }
}
  
async function resetSession(phoneNumber) {
    try {
      await UserSession.findOneAndDelete({ phoneNumber });
      
      // Start fresh
      const session = new UserSession({
        phoneNumber,
        currentStep: 'ASK_LANGUAGE',
        language: 'en',
        draftData: {}
      });
      await session.save();
      
      const askLang = getMessage('en', 'askLanguage');
      const buttons = [
        { id: 'LANG_EN', title: 'English' },
        { id: 'LANG_HI', title: 'Hindi' },
      ];
      await sendInteractiveButtons(phoneNumber, askLang, buttons);
      
    } catch (error) {
      console.error('Error resetting session:', error);
    }
}

module.exports = {
  handleConversation,
  resetSession
};
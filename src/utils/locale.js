/**
 * Localization Dictionary for English and Hindi
 * Based on Delhi Jal Board WhatsApp Grievance Bot Flow
 */

const locales = {
  en: {
    // 1. Language Selection
    askLanguage: "Dear customer, please select your language.\nप्रिय ग्राहक, कृपया अपनी भाषा चुनें।",
    
    // 2. Welcome & Main Menu
    welcome: "Welcome to Delhi Jal Board query assistance. Do you want to register a new grievance or want updates on a previously registered grievance?",
    menuOptions: {
      register: "Register Complaint",
      status: "Check Status"
    },
    
    // 3A. Register New Complaint - Step 1: Personal Details
    askName: "Please enter your name:",
    askMobile: "Please enter your mobile no.:",
    askEmail: "Please enter your email address:",
    askUserAddress: "Please enter your address:",
    
    // Step 2: Grievance Address
    askGrievanceAddress: "Enter the address of the grievance.\n(Address format - House No./Block/Gali No./Colony Name/Landmark/Delhi/Pincode)",
    
    // Step 3: Category Selection
    askCategory: "Select the category of your grievance:",
    categories: {
      crm: "Water Supply/Sewer (CRM)",
      rms: "Revenue/Bills (RMS)"
    },
    
    // 4. CRM - Sub-Category Selection
    askSubCategoryCRM: "Select a sub-category for your complaint:",
    subCategoriesCRM: {
      sewer: "Sewer",
      water: "Water Supply",
      tanker: "Tanker",
      logging: "Water Logging",
      rms: "None, go to RMS"
    },
    
    // 4.1 Sewer Complaints
    askSubCategorySewer: "Select specific Sewer complaint:",
    sewerOptions: [
      "Missing of Manhole Cover",
      "Pits on Road Sewer / Road Construction Sewer",
      "Repairing Manhole Cover",
      "Sewer Blockage / Overflow / Leakage",
      "Sewer Garbage",
      "Unauthorized Sewer Connection"
    ],
    
    // 4.2 Water Supply Complaints
    askSubCategoryWater: "Select specific Water Supply complaint:",
    waterOptions: [
      "Dirty Water (Contamination)",
      "Leakages in Water Pipeline",
      "Low Water Pressure",
      "No Water Supply",
      "Pits on Road / Road Construction",
      "Short Water Supply",
      "Unauthorized Water Connection",
      "Wastage of Water"
    ],
    
    // 4.3 Tanker Complaints
    askSubCategoryTanker: "Select specific Tanker complaint:",
    tankerOptions: [
      "Water Tanker Required",
      "Water Tanker – Missed Trip"
    ],
    
    // 4.4 Water Logging
    askSubCategoryLogging: "Select specific Water Logging complaint:",
    loggingOptions: [
      "Water Logging"
    ],
    
    // 5. Grievance Description & Media
    askDescription: "Enter grievance description:",
    askMedia: "Upload photos/videos related to the grievance, if available. (Or type 'Skip')",
    
    // 6. Confirmation
    confirmation: "Your grievance has been registered successfully. You have been assigned the following grievance number through which you can access the progress of your complaint.\n\n*Registered Grievance number: {ticketID}*\n\nKindly save this number for checking in later.",
    
    // 3B. View Grievance Status
    askTicketID: "Please enter the registered grievance number.",
    statusAssigned: "Your grievance status: Assigned to JE/AE {jeDetails}",
    statusResolved: "It has been resolved successfully.",
    ticketNotFound: "Ticket not found. Please check the number and try again.",
    
    // Validation & Errors
    invalidMobile: "Invalid mobile number. Please enter a 10-digit mobile number:",
    invalidEmail: "Invalid email format. Please provide a valid email address:",
    genericError: "Sorry, something went wrong. Please try again or type 'Hi' to restart.",
    resetMessage: "Session reset. Type 'Hi' to start."
  },
  
  hi: {
    // 1. Language Selection
    askLanguage: "प्रिय ग्राहक, कृपया अपनी भाषा चुनें। {हिन्दी/अंग्रेज़ी}",
    
    // 2. Welcome & Main Menu
    welcome: "दिल्ली जल बोर्ड प्रश्न सहायता में आपका स्वागत है। क्या आप नई शिकायत दर्ज करना चाहते हैं या पहले दर्ज की गई शिकायत की स्थिति जानना चाहते हैं?",
    menuOptions: {
      register: "शिकायत दर्ज करें",
      status: "स्थिति देखें"
    },
    
    // 3A. Register New Complaint - Step 1: Personal Details
    askName: "कृपया अपना नाम दर्ज करें:",
    askMobile: "कृपया अपना मोबाइल नंबर दर्ज करें:",
    askEmail: "कृपया अपना ईमेल पता दर्ज करें:",
    askUserAddress: "कृपया अपना पता दर्ज करें:",
    
    // Step 2: Grievance Address
    askGrievanceAddress: "शिकायत का पता दर्ज करें।\n(पता प्रारूप - घर संख्या/ब्लॉक/गली संख्या/कॉलोनी का नाम/मुख्य चिन्ह/दिल्ली/पिनकोड)",
    
    // Step 3: Category Selection
    askCategory: "अपनी शिकायत की श्रेणी चुनें:",
    categories: {
      crm: "पानी/सीवर (CRM)",
      rms: "राजस्व/बिल (RMS)"
    },
    
    // 4. CRM - Sub-Category Selection
    askSubCategoryCRM: "अपनी शिकायत के लिए एक उप-श्रेणी चुनें:",
    subCategoriesCRM: {
      sewer: "सीवर",
      water: "पानी की आपूर्ति",
      tanker: "टैंकर",
      logging: "पानी भरना",
      rms: "कोई नहीं, RMS पर जाएं"
    },
    
    // 4.1 Sewer Complaints
    askSubCategorySewer: "विशिष्ट सीवर शिकायत चुनें:",
    sewerOptions: [
      "मैनहोल कवर गायब",
      "सड़कों पर गड्ढे / सड़क निर्माण सीवर",
      "मैनहोल कवर की मरम्मत",
      "सीवर में ब्लॉकेज / ओवरफ़्लो / लीकेज",
      "सीवर कचरा",
      "अनधिकृत सीवर कनेक्शन"
    ],
    
    // 4.2 Water Supply Complaints
    askSubCategoryWater: "विशिष्ट जल आपूर्ति शिकायत चुनें:",
    waterOptions: [
      "गंदा पानी (प्रदूषण)",
      "जल पाइपलाइन में रिसाव",
      "कम पानी का दबाव",
      "जल आपूर्ति नहीं",
      "सड़क पर गड्ढे / सड़क निर्माण",
      "सीमित जल आपूर्ति",
      "अवैध जल कनेक्शन",
      "पानी की बर्बादी"
    ],
    
    // 4.3 Tanker Complaints
    askSubCategoryTanker: "विशिष्ट टैंकर शिकायत चुनें:",
    tankerOptions: [
      "पानी का टैंकर आवश्यक",
      "पानी का टैंकर – चूकी हुई यात्रा"
    ],
    
    // 4.4 Water Logging
    askSubCategoryLogging: "विशिष्ट जलभराव शिकायत चुनें:",
    loggingOptions: [
      "जलभराव"
    ],
    
    // 5. Grievance Description & Media
    askDescription: "शिकायत विवरण दर्ज करें:",
    askMedia: "यदि उपलब्ध हों तो शिकायत से संबंधित फ़ोटो/वीडियो अपलोड करें। (या 'Skip' टाइप करें)",
    
    // 6. Confirmation
    confirmation: "आपकी शिकायत सफलतापूर्वक दर्ज कर ली गई है। आपको निम्नलिखित शिकायत क्रमांक प्रदान किया गया है जिसके माध्यम से आप अपनी शिकायत की प्रगति की जांच कर सकते हैं।\n\n*दर्ज की गई शिकायत क्रमांक: {ticketID}*\n\nकृपया इसे बाद में जांच करने के लिए सुरक्षित रखें।",
    
    // 3B. View Grievance Status
    askTicketID: "कृपया पंजीकृत शिकायत संख्या दर्ज करें।",
    statusAssigned: "आपकी शिकायत की स्थिति: JE/AE {jeDetails} को सौंप दी गई है",
    statusResolved: "यह सफलतापूर्वक हल कर दी गई है।",
    ticketNotFound: "टिकट नहीं मिला। कृपया संख्या की जांच करें और पुनः प्रयास करें।",
    
    // Validation & Errors
    invalidMobile: "अमान्य मोबाइल नंबर। कृपया 10 अंकों का मोबाइल नंबर दर्ज करें:",
    invalidEmail: "अमान्य ईमेल प्रारूप। कृपया एक मान्य ईमेल पता प्रदान करें:",
    genericError: "क्षमा करें, कुछ गलत हो गया। कृपया पुनः प्रयास करें या 'Hi' टाइप करें।",
    resetMessage: "सत्र रीसेट हो गया। 'Hi' टाइप करें।"
  }
};

/**
 * Get localized message
 * @param {string} lang - Language code ('en' or 'hi')
 * @param {string} key - Message key
 * @param {object} params - Parameters to replace in message (optional)
 * @returns {string} Localized message
 */
function getMessage(lang, key, params = {}) {
  const language = lang || 'en';
  let message = locales[language]?.[key] || locales['en'][key] || key;
  
  // Replace parameters in message
  Object.keys(params).forEach(param => {
    message = message.replace(`{${param}}`, params[param]);
  });
  
  return message;
}

module.exports = {
  locales,
  getMessage
};

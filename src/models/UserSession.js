const mongoose = require('mongoose');

const userSessionSchema = new mongoose.Schema({
  phoneNumber: {
    type: String,
    required: true,
    unique: true,
    index: true,
    trim: true
  },
  currentStep: {
    type: String,
    required: true,
    default: 'ASK_LANGUAGE',
    enum: [
      'ASK_LANGUAGE',
      'MAIN_MENU',
      'ASK_NAME',
      'ASK_MOBILE',
      'ASK_EMAIL',
      'ASK_USER_ADDRESS',
      'ASK_GRIEVANCE_ADDRESS',
      'ASK_CATEGORY',
      'ASK_SUBCATEGORY_CRM',
      'ASK_SUBCATEGORY_SEWER',
      'ASK_SUBCATEGORY_WATER',
      'ASK_SUBCATEGORY_TANKER',
      'ASK_SUBCATEGORY_LOGGING',
      'ASK_DESCRIPTION',
      'ASK_MEDIA',
      'CONFIRMATION',
      'VIEW_STATUS_INPUT'
    ]
  },
  language: {
    type: String,
    enum: ['en', 'hi'],
    default: 'en'
  },
  draftData: {
    type: Map,
    of: String,
    default: {}
  },
  lastInteraction: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Update lastInteraction on save
userSessionSchema.pre('save', function(next) {
  this.lastInteraction = Date.now();
  next();
});

module.exports = mongoose.model('UserSession', userSessionSchema);

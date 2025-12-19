const config = require('../config/config');
const { handleConversation } = require('../services/conversationService');
const { markAsRead } = require('../services/whatsappService');

/**
 * Webhook verification handler (GET request)
 * Meta sends this to verify the webhook endpoint
 */
async function verifyWebhook(req, res) {
  try {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    console.log('Webhook verification request received');
    console.log('Mode:', mode);
    console.log('Token:', token);

    if (mode === 'subscribe' && token === config.WEBHOOK_VERIFY_TOKEN) {
      console.log('✓ Webhook verified successfully');
      res.status(200).send(challenge);
    } else {
      console.log('✗ Webhook verification failed');
      res.status(403).send('Forbidden');
    }
  } catch (error) {
    console.error('Error in webhook verification:', error);
    res.status(500).send('Internal Server Error');
  }
}

/**
 * Webhook message handler (POST request)
 * Receives incoming WhatsApp messages
 */
async function handleWebhook(req, res) {
  try {
    const body = req.body;
    console.log('📥 Webhook received:', JSON.stringify(body, null, 2));

    // Quick response to Meta to avoid timeout
    res.status(200).send('EVENT_RECEIVED');

    // Check if this is a WhatsApp message event
    if (body.object !== 'whatsapp_business_account') {
      console.log('Not a WhatsApp business account event');
      return;
    }

    // Process each entry
    if (body.entry && body.entry.length > 0) {
      for (const entry of body.entry) {
        if (entry.changes && entry.changes.length > 0) {
          for (const change of entry.changes) {
            if (change.value && change.value.messages) {
              await processMessages(change.value);
            }
          }
        }
      }
    }
  } catch (error) {
    console.error('Error in webhook handler:', error);
  }
}

/**
 * Process incoming messages
 * @param {object} value - Message value object from webhook
 */
async function processMessages(value) {
  try {
    const messages = value.messages;
    
    if (!messages || messages.length === 0) {
      return;
    }

    for (const message of messages) {
      let messageText = '';
      const phoneNumber = message.from; // Sender's phone number
      const messageId = message.id;

      // Handle Text Messages
      if (message.type === 'text') {
        messageText = message.text.body;
      } 
      // Handle Interactive Messages (Buttons/Lists)
      else if (message.type === 'interactive') {
        const interactive = message.interactive;
        if (interactive.type === 'button_reply') {
          messageText = interactive.button_reply.id;
          console.log(`🔘 Button reply from ${phoneNumber}: ${messageText} (${interactive.button_reply.title})`);
        } else if (interactive.type === 'list_reply') {
          messageText = interactive.list_reply.id;
          console.log(`📜 List reply from ${phoneNumber}: ${messageText} (${interactive.list_reply.title})`);
        }
      }
      else {
        console.log(`Ignoring message type: ${message.type}`);
        continue;
      }

      console.log(`📨 Received message from ${phoneNumber}: ${messageText}`);

      // Mark message as read
      await markAsRead(messageId);

      // Process the conversation
      await handleConversation(phoneNumber, messageText);
    }
  } catch (error) {
    console.error('Error processing messages:', error);
  }
}

module.exports = {
  verifyWebhook,
  handleWebhook
};

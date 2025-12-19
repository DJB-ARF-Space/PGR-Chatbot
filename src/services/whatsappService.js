const axios = require('axios');
const config = require('../config/config');

/**
 * Send a text message via WhatsApp Cloud API
 * @param {string} to - Recipient phone number (with country code, no +)
 * @param {string} text - Message text to send
 * @returns {Promise<object>} API response
 */
async function sendMessage(to, text) {
  try {
    const url = `https://graph.facebook.com/${config.GRAPH_API_VERSION}/${config.PHONE_NUMBER_ID}/messages`;
    
    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to,
      type: 'text',
      text: {
        preview_url: false,
        body: text
      }
    };

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.META_API_TOKEN}`
    };

    const response = await axios.post(url, payload, { headers });
    
    console.log(`✓ Message sent to ${to}:`, text.substring(0, 50) + '...');
    return response.data;
  } catch (error) {
    console.error('Error sending WhatsApp message:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Mark a message as read
 * @param {string} messageId - Message ID to mark as read
 * @returns {Promise<object>} API response
 */
async function markAsRead(messageId) {
  try {
    const url = `https://graph.facebook.com/${config.GRAPH_API_VERSION}/${config.PHONE_NUMBER_ID}/messages`;
    
    const payload = {
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: messageId
    };

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.META_API_TOKEN}`
    };

    await axios.post(url, payload, { headers });
    console.log(`✓ Message ${messageId} marked as read`);
  } catch (error) {
    console.error('Error marking message as read:', error.response?.data || error.message);
  }
}

/**
 * Send an interactive button message
 * @param {string} to - Recipient phone number
 * @param {string} bodyText - Body text of the message
 * @param {Array} buttons - Array of button objects [{id, title}] (Max 3)
 * @returns {Promise<object>} API response
 */
async function sendInteractiveButtons(to, bodyText, buttons) {
  try {
    const url = `https://graph.facebook.com/${config.GRAPH_API_VERSION}/${config.PHONE_NUMBER_ID}/messages`;
    
    const buttonAction = buttons.map(btn => ({
      type: 'reply',
      reply: {
        id: btn.id,
        title: btn.title
      }
    }));

    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to,
      type: 'interactive',
      interactive: {
        type: 'button',
        body: {
          text: bodyText
        },
        action: {
          buttons: buttonAction
        }
      }
    };

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.META_API_TOKEN}`
    };

    const response = await axios.post(url, payload, { headers });
    console.log(`✓ Interactive message sent to ${to}`);
    return response.data;
  } catch (error) {
    console.error('Error sending interactive message:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Send an interactive list message (for >3 options)
 * @param {string} to - Recipient phone number
 * @param {string} bodyText - Body text of the message
 * @param {string} buttonText - Text for the menu button
 * @param {Array} sections - Array of section objects [{title, rows: [{id, title, description}]}]
 * @returns {Promise<object>} API response
 */
async function sendInteractiveList(to, bodyText, buttonText, sections) {
  try {
    const url = `https://graph.facebook.com/${config.GRAPH_API_VERSION}/${config.PHONE_NUMBER_ID}/messages`;
    
    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to,
      type: 'interactive',
      interactive: {
        type: 'list',
        body: {
          text: bodyText
        },
        action: {
          button: buttonText,
          sections: sections
        }
      }
    };

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.META_API_TOKEN}`
    };

    const response = await axios.post(url, payload, { headers });
    console.log(`✓ List message sent to ${to}`);
    return response.data;
  } catch (error) {
    console.error('Error sending list message:', error.response?.data || error.message);
    throw error;
  }
}

module.exports = {
  sendMessage,
  markAsRead,
  sendInteractiveButtons,
  sendInteractiveList
};

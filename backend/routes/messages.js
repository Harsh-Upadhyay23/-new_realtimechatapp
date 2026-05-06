const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// GET /api/messages — fetch chat history
router.get('/messages', async (req, res) => {
  try {
    const messages = await Message.find().sort({ createdAt: 1 }).limit(100);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching messages.' });
  }
});

// POST /api/agreement — generate AI agreement from chat history
router.post('/agreement', async (req, res) => {
  try {
    const messages = await Message.find().sort({ createdAt: 1 });

    if (messages.length === 0) {
      return res.status(400).json({ message: 'No conversation history found.' });
    }

    const chatHistory = messages
      .map(m => `${new Date(m.createdAt).toLocaleString()} - ${m.sender}: ${m.message}`)
      .join('\n');

    const participants = [...new Set(messages.map(m => m.sender))];

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `Generate a simple formal real estate agreement document in plain text based on the following chat conversation.
Include key agreed points, obligations, terms, and conditions. Structure it with clear sections.
Do not use ** to bold words. Do not use placeholder names like "xyz" or "Party A/B" — use the actual sender names.
If any field is missing, leave a blank underline for physical handwriting.

Chat History:
${chatHistory}`;

    const result = await model.generateContent(prompt);
    const agreementText = result.response.text();

    res.json({ agreement: agreementText, parties: participants });
  } catch (err) {
    console.error('Agreement error:', err);
    res.status(500).json({ message: 'Error generating agreement.' });
  }
});

module.exports = router;

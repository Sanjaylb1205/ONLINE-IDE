const express = require('express');
const { verifyAuth } = require('../middlewares/auth');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { GoogleGenAI } = require('@google/genai');
const OpenAI = require('openai');
const router = express.Router();

// 1. Get all conversations for a user
router.get('/conversations', verifyAuth, async (req, res) => {
  try {
    const conversations = await Conversation.find({ userId: req.user._id })
      .sort({ updatedAt: -1 });
    res.json(conversations);
  } catch (err) {
    console.error('Error fetching conversations:', err);
    res.status(500).json({ error: 'Server error while fetching conversations' });
  }
});

// 2. Create a new conversation
router.post('/conversations', verifyAuth, async (req, res) => {
  try {
    const { title } = req.body;
    const conversation = new Conversation({
      userId: req.user._id,
      title: title || 'New Conversation'
    });
    await conversation.save();
    res.json(conversation);
  } catch (err) {
    console.error('Error creating conversation:', err);
    res.status(500).json({ error: 'Server error while creating conversation' });
  }
});

// 3. Get messages for a conversation
router.get('/conversations/:id/messages', verifyAuth, async (req, res) => {
  try {
    // Verify ownership
    const conversation = await Conversation.findOne({ _id: req.params.id, userId: req.user._id });
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const messages = await Message.find({ conversationId: req.params.id })
      .sort({ createdAt: 1 });
    res.json(messages);
  } catch (err) {
    console.error('Error fetching messages:', err);
    res.status(500).json({ error: 'Server error while fetching messages' });
  }
});

// 4. Delete a conversation
router.delete('/conversations/:id', verifyAuth, async (req, res) => {
  try {
    const conversation = await Conversation.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    // Delete all associated messages
    await Message.deleteMany({ conversationId: req.params.id });
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting conversation:', err);
    res.status(500).json({ error: 'Server error while deleting conversation' });
  }
});

// 5. Clear all AI history for a user
router.delete('/history/clear', verifyAuth, async (req, res) => {
  try {
    const conversations = await Conversation.find({ userId: req.user._id });
    const conversationIds = conversations.map(c => c._id);
    
    await Message.deleteMany({ conversationId: { $in: conversationIds } });
    await Conversation.deleteMany({ userId: req.user._id });
    
    res.json({ success: true });
  } catch (err) {
    console.error('Error clearing AI history:', err);
    res.status(500).json({ error: 'Server error while clearing AI history' });
  }
});

// 5. Rename a conversation
router.put('/conversations/:id', verifyAuth, async (req, res) => {
  try {
    const { title } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });

    const conversation = await Conversation.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { title },
      { new: true }
    );

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    res.json(conversation);
  } catch (err) {
    console.error('Error renaming conversation:', err);
    res.status(500).json({ error: 'Server error while renaming conversation' });
  }
});

// 6. Stream AI Response and save to DB
router.post('/stream', verifyAuth, async (req, res) => {
  try {
    const { conversationId, content, provider = 'gemini' } = req.body;

    if (!content) {
      return res.status(400).json({ error: 'Message content is required' });
    }

    let currentConvId = conversationId;

    // If no conversationId, create one automatically
    if (!currentConvId) {
      const newConv = new Conversation({
        userId: req.user._id,
        title: content.substring(0, 30) + (content.length > 30 ? '...' : '')
      });
      await newConv.save();
      currentConvId = newConv._id;
    } else {
      // Verify ownership
      const conversation = await Conversation.findOne({ _id: currentConvId, userId: req.user._id });
      if (!conversation) {
        return res.status(404).json({ error: 'Conversation not found' });
      }
    }

    // Save user message
    const userMessage = new Message({
      conversationId: currentConvId,
      role: 'user',
      content: content
    });
    await userMessage.save();

    // Fetch previous messages for context (limit to last 20 for token reasons)
    const history = await Message.find({ conversationId: currentConvId })
      .sort({ createdAt: -1 })
      .limit(20);
    
    // Reverse to chronological order
    history.reverse();

    // Format for Gemini (strictly alternating roles)
    const contents = [];
    for (const msg of history) {
      const role = msg.role === 'model' ? 'model' : 'user';
      if (contents.length > 0 && contents[contents.length - 1].role === role) {
        contents[contents.length - 1].parts.push({ text: '\n\n' + msg.content });
      } else {
        contents.push({
          role: role,
          parts: [{ text: msg.content }]
        });
      }
    }

    // Gemini strictly requires the first message to be from the user
    if (contents.length > 0 && contents[0].role === 'model') {
      contents.shift();
    }

    // Setup streaming headers
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    let fullResponse = '';

    if (provider === 'gemini') {
      if (!process.env.GOOGLE_API_KEY) {
         res.write("Error: Gemini API key not configured on server.");
         return res.end();
      }
      const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY });
      
      const stream = await ai.models.generateContentStream({
        model: 'gemini-3.5-flash',
        contents: contents,
        config: {
          systemInstruction: "You are an intelligent personal AI coding assistant embedded within an online IDE. Be accurate and helpful. Clearly explain answers. Format technical answers properly. Put code inside fenced code blocks. Maintain conversation context. When writing Objective-C code, DO NOT use Grand Central Dispatch (GCD, e.g., dispatch_queue_t or dispatch_sync). Use standard GNUStep-compatible thread safety like NSLock, NSThread, or @synchronized instead.",
        }
      });
  
      for await (const chunk of stream) {
        if (chunk.text) {
           res.write(chunk.text);
           fullResponse += chunk.text;
        }
      }
    } else {
      let apiKey, baseURL, model;
      if (provider === 'deepseek') {
        apiKey = process.env.DEEPSEEK_API_KEY;
        baseURL = "https://api.deepseek.com";
        model = "deepseek-chat";
      } else {
        apiKey = process.env.OPENAI_API_KEY;
        baseURL = undefined; // OpenAI default
        model = "gpt-4o-mini";
      }

      if (!apiKey) {
        res.write(`Error: ${provider} API key not configured on server.`);
        return res.end();
      }

      const openai = new OpenAI({ apiKey, baseURL });
      const messages = [
        { role: 'system', content: "You are an intelligent personal AI coding assistant embedded within an online IDE. Be accurate and helpful. Clearly explain answers. Format technical answers properly. Put code inside fenced code blocks. Maintain conversation context." },
        ...history.map(msg => ({ role: msg.role === 'model' ? 'assistant' : 'user', content: msg.content })),
        { role: 'user', content }
      ];

      const stream = await openai.chat.completions.create({
        model,
        messages,
        stream: true,
      });

      for await (const chunk of stream) {
        const text = chunk.choices[0]?.delta?.content || "";
        if (text) {
          res.write(text);
          fullResponse += text;
        }
      }
    }
    
    res.end();

    // Save AI message to DB after streaming completes
    if (fullResponse) {
      const aiMessage = new Message({
        conversationId: currentConvId,
        role: 'model',
        content: fullResponse
      });
      await aiMessage.save();
      
      // Update conversation timestamp
      await Conversation.findByIdAndUpdate(currentConvId, { updatedAt: Date.now() });
    }

  } catch (err) {
    console.error('Error in chat stream:', err);
    if (!res.headersSent) {
      res.removeHeader('Transfer-Encoding');
      res.status(500).json({ error: 'Server error during chat stream', details: err.message });
    } else {
      res.write('\n\n[Error: Connection interrupted. Please try again later.]');
      res.end();
    }
  }
});

// 7. Fast Reply / Quick Action
router.post('/quick-action', verifyAuth, async (req, res) => {
  try {
    const { action, language, code, output, error, conversationId, projectId, provider = 'gemini' } = req.body;

    if (!action || !language) {
      return res.status(400).json({ error: 'Action and language are required' });
    }

    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    const systemInstruction = "You are a strict, deterministic personal AI coding assistant embedded within an online IDE. Be accurate, concise, and helpful. When performing actions that modify code (Fix, Optimize, Refactor, Generate Tests), you MUST output the resulting code inside exactly ONE markdown code block. Do not hallucinate external context. Provide only the necessary explanation followed by the code block. When writing Objective-C code, DO NOT use Grand Central Dispatch (GCD, e.g., dispatch_queue_t). Use standard GNUStep-compatible thread safety like NSLock, NSThread, or @synchronized instead.";
    
    let prompt = `Action requested: ${action}\nLanguage: ${language}\n\n`;
    if (code) prompt += `Code:\n\`\`\`${language}\n${code}\n\`\`\`\n\n`;
    if (output) prompt += `Execution Output:\n\`\`\`\n${output}\n\`\`\`\n\n`;
    if (error) prompt += `Error:\n\`\`\`\n${error}\n\`\`\`\n\n`;
    
    let fullResponse = '';

    if (provider === 'gemini') {
      if (!process.env.GOOGLE_API_KEY) {
         res.write(JSON.stringify({ type: 'error', data: "Error: Gemini API key not configured on server." }) + '\n');
         return res.end();
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY });
      
      const stream = await ai.models.generateContentStream({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          systemInstruction,
        }
      });
  
      for await (const chunk of stream) {
        if (chunk.text) {
          res.write(JSON.stringify({ type: 'chunk', data: chunk.text }) + '\n');
          fullResponse += chunk.text;
        }
      }
    } else {
      let apiKey, baseURL, model;
      if (provider === 'deepseek') {
        apiKey = process.env.DEEPSEEK_API_KEY;
        baseURL = "https://api.deepseek.com";
        model = "deepseek-chat";
      } else {
        apiKey = process.env.OPENAI_API_KEY;
        baseURL = undefined; // OpenAI default
        model = "gpt-4o-mini";
      }

      if (!apiKey) {
        res.write(JSON.stringify({ type: 'error', data: `Error: ${provider} API key not configured on server.` }) + '\n');
        return res.end();
      }

      const openai = new OpenAI({ apiKey, baseURL });
      const stream = await openai.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: prompt }
        ],
        stream: true,
      });

      for await (const chunk of stream) {
        const text = chunk.choices[0]?.delta?.content || "";
        if (text) {
          res.write(JSON.stringify({ type: 'chunk', data: text }) + '\n');
          fullResponse += text;
        }
      }
    }
    
    res.write(JSON.stringify({ type: 'completed' }) + '\n');
    res.end();

    // Optionally save to DB if conversationId was provided
    if (fullResponse && conversationId) {
      const userMessage = new Message({
        conversationId,
        role: 'user',
        content: `Quick Action: ${action}\nLanguage: ${language}`
      });
      await userMessage.save();

      const aiMessage = new Message({
        conversationId,
        role: 'model',
        content: fullResponse
      });
      await aiMessage.save();
      await Conversation.findByIdAndUpdate(conversationId, { updatedAt: Date.now() });
    }

  } catch (err) {
    console.error('Error in quick action stream:', err);
    if (!res.headersSent) {
      res.removeHeader('Transfer-Encoding');
      res.status(500).json({ error: 'Server error during quick action', details: err.message });
    } else {
      res.write(JSON.stringify({ type: 'error', data: '\n\n[Error: Connection interrupted. Please try again later.]' }) + '\n');
      res.end();
    }
  }
});

module.exports = router;

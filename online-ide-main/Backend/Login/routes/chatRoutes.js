const express = require('express');
const { verifyAuth } = require('../middlewares/auth');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { GoogleGenAI } = require('@google/genai');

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
    const { conversationId, content } = req.body;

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

    // Format for Gemini
    const contents = history.map(msg => ({
      role: msg.role === 'model' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));

    // Setup streaming headers
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    if (!process.env.GOOGLE_API_KEY) {
       res.write("Error: AI API key not configured on server.");
       return res.end();
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY });
    let fullResponse = '';

    const stream = await ai.models.generateContentStream({
      model: 'gemini-flash-latest',
      contents: contents,
      config: {
        systemInstruction: "You are an intelligent personal AI coding assistant embedded within an online IDE. Be accurate and helpful. Clearly explain answers. Format technical answers properly. Put code inside fenced code blocks. Maintain conversation context.",
      }
    });

    for await (const chunk of stream) {
      if (chunk.text) {
         res.write(chunk.text);
         fullResponse += chunk.text;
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
      res.status(500).json({ error: 'Server error during chat stream' });
    } else {
      res.write('\n\n[Error: Connection interrupted. Please try again later.]');
      res.end();
    }
  }
});

// 7. Fast Reply / Quick Action
router.post('/quick-action', verifyAuth, async (req, res) => {
  try {
    const { action, language, code, output, error, conversationId, projectId } = req.body;

    if (!action || !language) {
      return res.status(400).json({ error: 'Action and language are required' });
    }

    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    if (!process.env.GOOGLE_API_KEY) {
       res.write(JSON.stringify({ type: 'error', data: "Error: AI API key not configured on server." }) + '\n');
       return res.end();
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY });
    
    let prompt = `You are an expert AI coding assistant. You are helping a user with their ${language} code.\n\n`;
    prompt += `CURRENT CODE:\n\`\`\`${language}\n${code || '(empty)'}\n\`\`\`\n\n`;
    
    if (output) prompt += `RECENT OUTPUT:\n\`\`\`\n${output}\n\`\`\`\n\n`;
    if (error) prompt += `ERROR:\n\`\`\`\n${error}\n\`\`\`\n\n`;

    switch (action) {
      case 'EXPLAIN_CODE':
        prompt += "ACTION: Explain what the current code does. Describe main components, functions, and logic. Keep it concise.";
        break;
      case 'FIND_BUG':
        prompt += "ACTION: Find any bugs in the code (syntax, logic, runtime risks, edge cases). Return: Bug found, Why, and Suggested fix. DO NOT output the full fixed code, just explain the bug and the suggested fix.";
        break;
      case 'FIX_CODE':
        prompt += "ACTION: The code has a problem or error. Identify the problem, explain the solution, and then output the CORRECTED CODE in a single markdown code block. ONLY output the corrected code in the code block, so the user can easily apply it.";
        break;
      case 'OPTIMIZE':
        prompt += "ACTION: Analyze the code for time/space complexity and inefficiencies. Output the optimized code in a markdown code block, followed by an explanation of the improvements.";
        break;
      case 'REFACTOR':
        prompt += "ACTION: Refactor the code to improve naming, structure, readability, and best practices. Output the refactored code in a markdown code block, followed by an explanation.";
        break;
      case 'GENERATE_TESTS':
        prompt += `ACTION: Generate appropriate tests for this ${language} code. Cover normal cases, edge cases, and invalid inputs. Output the test code in a markdown code block.`;
        break;
      case 'ADD_COMMENTS':
        prompt += "ACTION: Add useful comments to the code to explain complex logic. Do not comment obvious lines. Output the fully commented code in a markdown code block.";
        break;
      case 'EXPLAIN_ERROR':
        prompt += "ACTION: Explain the error provided in the context. What does it mean? Where did it occur? Why did it happen? How to fix it? Provide a corrected example.";
        break;
      case 'CONVERT_CODE':
        prompt += `ACTION: Convert the provided code to ${language}. Preserve functionality, input/output, algorithm, and error handling. Output the converted code in a markdown code block.`;
        break;
      case 'COMPLETE_CODE':
        prompt += "ACTION: The code might be incomplete. Complete the code. Output the fully completed code in a markdown code block. If it is already complete, just say 'No completion necessary'.";
        break;
      case 'DOCUMENT_CODE':
        prompt += "ACTION: Generate comprehensive documentation for the code including description, usage, parameters, and examples. Format as Markdown.";
        break;
      case 'SECURITY_CHECK':
        prompt += "ACTION: Inspect the code for common security vulnerabilities (injection, hardcoded secrets, etc). Return Severity, Problem, and Recommendation. Do not claim it is completely secure.";
        break;
      default:
        prompt += `ACTION: ${action}. Respond appropriately.`;
    }

    const stream = await ai.models.generateContentStream({
      model: 'gemini-flash-latest',
      contents: prompt,
      config: {
        systemInstruction: "You are an intelligent personal AI coding assistant embedded within an online IDE. Be accurate, concise, and helpful. Format technical answers properly using Markdown.",
      }
    });

    let fullResponse = '';
    let inCodeBlock = false;

    for await (const chunk of stream) {
      if (chunk.text) {
        // Stream chunk as analysis type (frontend will parse markdown for code blocks)
        res.write(JSON.stringify({ type: 'chunk', data: chunk.text }) + '\n');
        fullResponse += chunk.text;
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
      res.status(500).json({ error: 'Server error during quick action' });
    } else {
      res.write(JSON.stringify({ type: 'error', data: '\n\n[Error: Connection interrupted. Please try again later.]' }) + '\n');
      res.end();
    }
  }
});

module.exports = router;

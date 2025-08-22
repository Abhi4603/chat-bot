
require('dotenv').config(); // Load environment variables from .env file
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const mongoose = require('mongoose');
const OpenAI = require('openai');

const app = express();
const port = 5000;

// --- Middleware ---
app.use(cors());
app.use(bodyParser.json());

// --- MongoDB Connection ---
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
}).then(() => {
    console.log("MongoDB connected successfully!");
}).catch(err => {
    console.error("MongoDB connection error:", err);
});

// --- MongoDB Schema and Model ---
const messageSchema = new mongoose.Schema({
    text: String,
    sender: { type: String, enum: ['user', 'bot'] },
    timestamp: { type: Date, default: Date.now }
});

const Message = mongoose.model('Message', messageSchema);

// --- OpenAI API Configuration ---
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

// --- The NEW "Brain" of the Chatbot using OpenAI ---
async function getOpenAIResponse(chatHistory) {
    // Format the history for the OpenAI API
    const messages = chatHistory.map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.text,
    }));

    // Add a system prompt to define the bot's personality
    const systemPrompt = {
        role: 'system',
        content: "You are a helpful and friendly assistant. Keep your responses concise and clear."
    };

    try {
        const completion = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [systemPrompt, ...messages], // Combine system prompt with history
        });

        return completion.choices[0].message.content.trim();
    } catch (error) {
        console.error("Error calling OpenAI API:", error);
        return "I'm sorry, I'm having trouble thinking right now. Please try again in a moment.";
    }
}

// --- API Endpoints ---

// Endpoint to get chat history
app.get('/api/history', async (req, res) => {
    try {
        const history = await Message.find().sort({ timestamp: 1 });
        res.json(history);
    } catch (error) {
        console.error("Error fetching history:", error);
        res.status(500).json({ error: "Failed to fetch chat history" });
    }
});

// Endpoint for the chatbot
app.post('/api/chat', async (req, res) => {
    try {
        const { message } = req.body;
        if (!message) {
            return res.status(400).json({ error: "Message is required" });
        }

        // 1. Save user's message to the database
        const userMessage = new Message({ text: message, sender: 'user' });
        await userMessage.save();

        // 2. Get the entire chat history to provide context to OpenAI
        const chatHistory = await Message.find().sort({ timestamp: 1 });

        // 3. Get the bot's response from OpenAI
        const botResponseText = await getOpenAIResponse(chatHistory);

        // 4. Save bot's response to the database
        const botMessage = new Message({ text: botResponseText, sender: 'bot' });
        await botMessage.save();

        // 5. Send the bot's response back to the client
        res.json({ reply: botResponseText });

    } catch (error) {
        console.error("Error in /api/chat:", error);
        res.status(500).json({ error: "Server error" });
    }
});


// --- Start the server ---
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");

const app = express();
app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Creates one ongoing chat session for the server
let chat = ai.chats.create({
  model: "gemini-3.5-flash-lite",
  config: {
    systemInstruction:
      "You are the Hub AI Assistant inside a personal Web Hub dashboard. Be friendly, clear, and concise. Keep most answers to 2–4 short sentences unless the user asks for more detail.",
  },
});

app.post("/chat", async (req, res) => {
  try {
    const userMessage = req.body.message;
    if (!userMessage) {
      return res.status(400).json({ error: "No message provided" });
    }

    const response = await chat.sendMessage({
      message: userMessage,
    });

    res.json({ reply: response.text });
  } catch (err) {
    console.error("Error:", err);
    res.status(500).json({ error: "Something went wrong talking to Gemini." });
  }
});
app.post("/reset", (req, res) => {
  chat = ai.chats.create({
    model: "gemini-3.5-flash-lite",
    config: {
      systemInstruction:
        "You are the Hub AI Assistant inside a personal Web Hub dashboard. Be friendly, clear, and concise. Keep most answers to 2–4 short sentences unless the user asks for more detail.",
    },
  });
  res.json({ status: "ok" });
});
app.post("/api/enhance-image", async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Missing prompt" });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `Rewrite this image prompt into one concise, highly photorealistic photography prompt (under 60 words). Include natural lighting, camera perspective, realistic textures, and natural human anatomy (clear eyes, hands, and posture) if a person is mentioned. Return ONLY the rewritten prompt text, nothing else.\n\nOriginal prompt: ${prompt}`,
    });

    const refinedPrompt = (response.text || prompt).trim();
    const seed = Math.floor(Math.random() * 1000000);
    const enhancedUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(refinedPrompt)}?model=flux&width=1024&height=1024&seed=${seed}&enhance=false&nologo=true`;

    return res.json({ image: enhancedUrl, refinedPrompt });
  } catch (err) {
    console.error("Enhance error:", err);
    return res.status(500).json({ error: err.message || "Enhancement failed" });
  }
});
app.listen(3000, () => {
  console.log("AI Server is running on http://localhost:3000");
});
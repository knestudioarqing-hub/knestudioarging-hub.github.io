import { GoogleGenAI, Content, Part } from "@google/genai";
import { ChatMessage } from '../types';

// Initialize the Gemini API client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Using the fast and cost-effective Flash model
const MODEL_NAME = 'gemini-2.5-flash';

/**
 * Streams a response from Gemini based on the conversation history.
 */
export const streamGeminiResponse = async function* (
  history: ChatMessage[],
  newMessage: string,
  newImage?: string
) {
  // 1. Format history for the API
  const contents: Content[] = history.map((msg) => {
    const parts: Part[] = [];
    
    // Add image if present in history
    if (msg.image) {
      parts.push({
        inlineData: {
          mimeType: 'image/jpeg', // Assuming JPEG for simplicity, ideally detect mime
          data: msg.image,
        },
      });
    }
    
    // Add text
    parts.push({ text: msg.content });

    return {
      role: msg.role,
      parts: parts,
    };
  });

  // 2. Add the current new message
  const currentParts: Part[] = [];
  if (newImage) {
    currentParts.push({
      inlineData: {
        mimeType: 'image/jpeg', // Simple assumption for demo
        data: newImage,
      },
    });
  }
  currentParts.push({ text: newMessage });

  contents.push({
    role: 'user',
    parts: currentParts,
  });

  try {
    // 3. Call the API with streaming
    const responseStream = await ai.models.generateContentStream({
      model: MODEL_NAME,
      contents: contents,
      config: {
        // Optional: Tuning for a chat-like experience
        temperature: 0.7,
      },
    });

    // 4. Yield chunks as they arrive
    for await (const chunk of responseStream) {
        if (chunk.text) {
            yield chunk.text;
        }
    }
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};


import { GoogleGenAI, Type } from "@google/genai";
import { GeminiResponse } from "../types";

export const analyzeReel = async (base64Video: string, mimeType: string): Promise<GeminiResponse> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Interpret this Instagram Reel for a "Knowledge Library".
    You have the direct visual and audio data. 
    1. Watch the video fully.
    2. Transcribe key spoken words.
    3. Extract: Summary, To-Dos, Facts, Resources, and a Category.
    
    Respond strictly in valid JSON.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: { parts: [{ text: prompt }, { inlineData: { data: base64Video, mimeType: mimeType } }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            todos: { type: Type.ARRAY, items: { type: Type.STRING } },
            resources: { type: Type.ARRAY, items: { type: Type.STRING } },
            takeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
            category: { type: Type.STRING }
          },
          required: ["summary", "todos", "resources", "takeaways", "category"]
        }
      }
    });

    const jsonStr = response.text?.trim() || '{}';
    return JSON.parse(jsonStr) as GeminiResponse;
  } catch (error: any) {
    console.error("Vision Analysis Error:", error);
    throw new Error("Vision analysis failed. Ensure the file is a valid video under 100MB.");
  }
};

export const analyzeReelByUrl = async (url: string): Promise<GeminiResponse> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-3-pro-preview";
  
  const prompt = `
    Analyze this Instagram URL: ${url}
    
    CONTEXT: Instagram aggressively blocks search bots from seeing full captions.
    INSTRUCTIONS:
    1. Search for:
       - "${url} full caption"
       - "${url} transcript"
       - "Instagram Reel ID description ${url.split('/').pop()}"
    
    2. Try to find the user profile and the text they shared.
    
    3. If search returns NO metadata about the video content:
       Return a JSON with the summary: "Search results for this specific link were inconclusive. This happens because Instagram's protection hides metadata from search bots. To interpret this Reel, please download the video and use the 'Reliable Vision' upload method instead!"
       Set other fields to empty.
    
    Otherwise, extract a full library entry (Summary, Todos, Insights).
    Respond strictly in valid JSON.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: { parts: [{ text: prompt }] },
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            todos: { type: Type.ARRAY, items: { type: Type.STRING } },
            resources: { type: Type.ARRAY, items: { type: Type.STRING } },
            takeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
            category: { type: Type.STRING }
          },
          required: ["summary", "todos", "resources", "takeaways", "category"]
        }
      }
    });

    const jsonStr = response.text?.trim() || '';
    if (!jsonStr.startsWith('{')) throw new Error("Link blocked by Instagram.");

    const json = JSON.parse(jsonStr) as GeminiResponse;
    const groundingSources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.map((chunk: any) => chunk.web)
      .filter((web: any) => web && web.uri)
      .map((web: any) => ({ title: web.title || web.uri, uri: web.uri }));

    return { ...json, groundingSources };
  } catch (error: any) {
    throw new Error("Instagram's protection blocked search bots. Please use 'Reliable Vision' mode!");
  }
};

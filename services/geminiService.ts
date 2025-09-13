
import { GoogleGenAI, Type } from "@google/genai";
import { GeminiResponse } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    console.error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

const schema = {
  type: Type.OBJECT,
  properties: {
    documentType: {
      type: Type.STRING,
      description: "Identify if the document is for 'Import' or 'Export'. If it's unclear, use 'Unknown'.",
      enum: ['Import', 'Export', 'Unknown']
    },
    fields: {
      type: Type.ARRAY,
      description: "An array of all key-value pairs found in the document.",
      items: {
        type: Type.OBJECT,
        properties: {
          key: {
            type: Type.STRING,
            description: "The name or label of the field (e.g., 'shipping bill no', 'importer_name_std'). Use the original English field name if available. If a label is in Vietnamese, provide a concise English translation for the key.",
          },
          value: {
            type: Type.STRING,
            description: "The corresponding value for the field.",
          },
        },
        required: ["key", "value"],
      },
    },
  },
  required: ["documentType", "fields"],
};


export const extractDataFromImages = async (base64Images: string[]): Promise<GeminiResponse> => {
    try {
        const imageParts = base64Images.map(img => ({
            inlineData: {
                mimeType: 'image/png',
                data: img,
            }
        }));

        const prompt = "You are a highly accurate data extraction tool specializing in Vietnamese customs documents. Analyze the following document pages. First, determine if this is an 'Import' or 'Export' declaration based on the title and content. Then, extract every single field and its corresponding value presented in the document. For keys, use the provided English labels (e.g., 'importer_name_std', 'hs_desc_en'). If a label is in Vietnamese, provide a concise English translation for the key. Present the final result strictly in the requested JSON format. Do not omit any fields.";

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: prompt }, ...imageParts] },
            config: {
                responseMimeType: "application/json",
                responseSchema: schema,
            },
        });

        const jsonText = response.text.trim();
        const parsedData: GeminiResponse = JSON.parse(jsonText);
        return parsedData;

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("Failed to extract data from document. The AI model could not process the request.");
    }
};

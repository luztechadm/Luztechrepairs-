import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export const geminiService = {
  async generateTechnicalThumbnail(brand: string, model: string, category: string): Promise<string | null> {
    try {
      const prompt = `A professional, high-resolution technical schematic or 3D visualization of a ${brand} ${model} ${category} module/system. 
      The style should be clean, technical, and futuristic, appropriate for an automotive diagnostics software. 
      Isometric view, dark background with blue and cyan technical lines. Product photography style but with overlay diagrams. No text in the image.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: prompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1"
          }
        }
      });

      if (!response.candidates?.[0]?.content?.parts) return null;

      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      return null;
    } catch (error) {
      console.error('Error generating thumbnail:', error);
      return null;
    }
  },

  async suggestBetterThumbnailUrl(brand: string, model: string, category: string): Promise<string | null> {
    try {
      const prompt = `Search for a high-quality, high-resolution direct image URL for an automotive technical diagram or photo of a ${brand} ${model} (${category}). 
      Return only the URL of the most relevant and high-quality image you can find. 
      If you can't find a direct high-res URL, return 'NULL'.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          toolConfig: { includeServerSideToolInvocations: true }
        }
      });

      const text = response.text || '';
      const urlMatch = text.match(/https?:\/\/[^\s)]+/);
      return urlMatch ? urlMatch[0] : null;
    } catch (error) {
      console.error('Error fetching better thumbnail:', error);
      return null;
    }
  },

  async suggestTags(title: string, brand: string, model: string, category: string): Promise<string[]> {
    try {
      const prompt = `Based on the following automotive document, suggest 5 relevant technical tags (uppercase, short):
      Title: ${title}
      Brand: ${brand}
      Model: ${model}
      Category: ${category}
      Return as a comma-separated list.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });

      const text = response.text || '';
      return text.split(',').map(tag => tag.trim().toUpperCase()).filter(tag => tag.length > 0);
    } catch (error) {
      console.error('Error suggesting tags:', error);
      return [];
    }
  }
};

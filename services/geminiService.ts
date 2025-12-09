
import { GoogleGenAI, Type } from "@google/genai";
import { AssetAnalysis, ComplianceResult, LayoutDraft, UploadedAsset } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to convert base64 to correct format if needed
const cleanBase64 = (b64: string) => b64.replace(/^data:image\/\w+;base64,/, "");

export const analyzeAssetWithGemini = async (base64Image: string): Promise<AssetAnalysis> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/png",
              data: cleanBase64(base64Image),
            },
          },
          {
            text: "Analyze this retail asset. Extract dominant hex colors, identify the product type, determine the mood, and give 2 short design suggestions. Return strict JSON.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            dominantColors: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            productType: { type: Type.STRING },
            mood: { type: Type.STRING },
            suggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
        },
      },
    });

    const text = response.text || "{}";
    // Clean potential markdown code blocks
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const json = JSON.parse(cleanText);
    // Defensive return
    return {
        dominantColors: Array.isArray(json.dominantColors) ? json.dominantColors : [],
        productType: json.productType || 'Unknown',
        mood: json.mood || 'Neutral',
        suggestions: Array.isArray(json.suggestions) ? json.suggestions : []
    };
  } catch (error) {
    console.error("Asset analysis failed:", error);
    throw error;
  }
};

export const generateCreativeComponent = async (prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [
            { text: prompt }
        ]
      },
      config: {}
    });

    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    throw new Error("No image generated");
  } catch (error) {
    console.error("Component generation failed:", error);
    throw error;
  }
};

export const checkComplianceWithGemini = async (
  creativeImageBase64: string,
  rules: string
): Promise<ComplianceResult> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/png",
              data: cleanBase64(creativeImageBase64),
            },
          },
          {
            text: `You are a strict Retail Compliance Officer. Review this creative image against the following rules:\n\n${rules}\n\nProvide a JSON report with a PASS/FAIL/WARNING status, a score from 0-100, a list of specific violations, and suggestions for improvement.`,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                status: { type: Type.STRING, enum: ["PASS", "FAIL", "WARNING"] },
                score: { type: Type.INTEGER },
                violations: { type: Type.ARRAY, items: { type: Type.STRING } },
                suggestions: { type: Type.ARRAY, items: { type: Type.STRING } }
            }
        }
      },
    });

    const text = response.text || "{}";
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const json = JSON.parse(cleanText);
    // Defensive return
    return {
        status: json.status || 'WARNING',
        score: typeof json.score === 'number' ? json.score : 0,
        violations: Array.isArray(json.violations) ? json.violations : [],
        suggestions: Array.isArray(json.suggestions) ? json.suggestions : []
    };
  } catch (error) {
    console.error("Compliance check failed:", error);
    return {
      status: 'FAIL',
      score: 0,
      violations: ['System error during compliance check.'],
      suggestions: ['Please try again.']
    };
  }
};

export const generateLayoutDrafts = async (
    assets: UploadedAsset[],
    rules: string,
    width: number,
    height: number
): Promise<LayoutDraft[]> => {
    try {
        const assetContext = assets.map(a => 
            `Asset ID: "${a.id}", Name: "${a.name}", Colors: [${a.analysis?.dominantColors?.join(', ') || 'unknown'}]`
        ).join('\n');

        const prompt = `
        You are an expert Retail Graphic Designer. 
        Create 4 distinct layout drafts for a marketing creative.
        
        Canvas Dimensions: ${width}x${height} pixels.
        
        Assets Available:
        ${assetContext}
        
        Retailer/Brand Guidelines (Compliance Rules):
        ${rules || "No specific rules provided, follow standard retail best practices."}
        
        Instructions:
        1. Create 4 different layout styles (e.g., "Minimalist", "Sale Heavy", "Brand Focused", "Lifestyle").
        2. Use the provided Asset IDs for images. 
        3. Generate catchy marketing copy (Headline, CTA) as text elements.
        4. Position elements (x, y, width, height) to create a professional composition.
        5. Ensure text has high contrast.
        6. Return strictly valid JSON.
        `;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: prompt }] },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        drafts: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    id: { type: Type.STRING },
                                    name: { type: Type.STRING },
                                    elements: {
                                        type: Type.ARRAY,
                                        items: {
                                            type: Type.OBJECT,
                                            properties: {
                                                type: { type: Type.STRING, enum: ["image", "text", "shape"] },
                                                assetId: { type: Type.STRING, description: "ID of asset if image" },
                                                text: { type: Type.STRING, description: "Content if text" },
                                                x: { type: Type.NUMBER },
                                                y: { type: Type.NUMBER },
                                                width: { type: Type.NUMBER },
                                                height: { type: Type.NUMBER },
                                                color: { type: Type.STRING },
                                                fontSize: { type: Type.NUMBER },
                                                fontWeight: { type: Type.STRING },
                                                zIndex: { type: Type.NUMBER }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        });
        
        const text = response.text || "{}";
        const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const json = JSON.parse(cleanText);
        
        const drafts = Array.isArray(json.drafts) ? json.drafts : [];
        
        // Defensive mapping to ensure elements array exists
        return drafts.map((d: any) => ({
            id: d.id || crypto.randomUUID(),
            name: d.name || 'Untitled Draft',
            elements: Array.isArray(d.elements) ? d.elements : []
        }));

    } catch (e) {
        console.error("Layout generation failed", e);
        throw e;
    }
}

import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface TimetableSlot {
  title: string;
  startTime: string;
  endTime: string;
  dayOfWeek: number;
  date?: string;
  type: 'immovable' | 'moveable';
  color: string;
  category: string;
}

export async function extractTimetableFromImage(base64Image: string): Promise<TimetableSlot[]> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Extract the timetable information from this image. 
    Return a JSON array of objects with the following properties:
    - title: The name of the task or event.
    - startTime: The start time in HH:mm format (24h).
    - endTime: The end time in HH:mm format (24h).
    - dayOfWeek: The day of the week as an integer (0 for Sunday, 1 for Monday, ..., 6 for Saturday).
    - type: Always set to 'immovable'.
    - category: A category for the task (e.g., 'Work', 'Study', 'Class').
    - color: A hex color code that represents the category (e.g., #ef4444 for Work, #3b82f6 for Class).

    Be precise with times. If a block is 30 minutes, ensure the start and end times reflect that.
    If the image contains multiple days, extract all of them.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "image/png",
              data: base64Image.split(',')[1] || base64Image
            }
          }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            startTime: { type: Type.STRING },
            endTime: { type: Type.STRING },
            dayOfWeek: { type: Type.INTEGER },
            type: { type: Type.STRING },
            category: { type: Type.STRING },
            color: { type: Type.STRING }
          },
          required: ["title", "startTime", "endTime", "dayOfWeek", "type", "category", "color"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Failed to parse AI response", e);
    return [];
  }
}

export async function getSchedulingSuggestions(currentSlots: TimetableSlot[], sharedSlots: (TimetableSlot & { username: string })[], goal: string): Promise<string> {
  const model = "gemini-3.1-pro-preview";
  
  const prompt = `
    You are an expert scheduler. 
    Current User Slots: ${JSON.stringify(currentSlots)}
    Shared Slots from Linked Users: ${JSON.stringify(sharedSlots)}
    User Goal: ${goal}

    Provide suggestions on:
    1. When the user should perform their moveable tasks (breaks, lunch, etc.) to optimize their day.
    2. Potential meeting times between the user and their linked friends based on common free slots.
    3. If necessary, suggest moving moveable slots to make room for important meetings.
    
    Use human-friendly language. Keep it concise and actionable.
    Format the output in Markdown.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [{ parts: [{ text: prompt }] }]
  });

  return response.text || "No suggestions available at this time.";
}

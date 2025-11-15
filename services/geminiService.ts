
import { GoogleGenAI, Type } from "@google/genai";
import { type Timestamp, type ProcessedVideo, type Source } from "../types";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const transcriptionModel = 'gemini-2.5-pro';
const ragModel = 'gemini-2.5-pro';

export const transcribeVideo = async (videoBase64: string, mimeType: string): Promise<Timestamp[]> => {
  const prompt = `
    You are an expert video analysis AI system. Your task is to transcribe the audio from the provided video with extreme accuracy and create a detailed, time-stamped transcript.

    Process the video sequentially from beginning to end. It is critical that you maintain a consistent and accurate timeline throughout the entire duration. Do not guess timestamps or allow the timeline to drift, especially on longer videos.

    The output must be a valid JSON array of objects. Each object represents a sentence or a significant phrase and must contain:
    - "text": The transcribed sentence.
    - "start": The start time in seconds (as a number).
    - "end": The end time in seconds (as a number).

    Ensure your response contains ONLY the JSON array, with no additional text or explanations.
  `;

  const videoPart = {
    inlineData: {
      data: videoBase64,
      mimeType: mimeType,
    },
  };

  try {
    const response = await ai.models.generateContent({
      model: transcriptionModel,
      contents: { parts: [videoPart, { text: prompt }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              start: { type: Type.NUMBER },
              end: { type: Type.NUMBER },
            },
            required: ["text", "start", "end"],
          },
        },
      },
    });

    const parsedJson = JSON.parse(response.text);
    if (!Array.isArray(parsedJson)) {
        throw new Error("Gemini API did not return a valid array for transcription.");
    }
    return parsedJson as Timestamp[];

  } catch (error) {
    console.error("Error calling Gemini API for transcription:", error);
    throw new Error("Failed to get transcription from Gemini API.");
  }
};


export const answerFromContext = async (question: string, videos: ProcessedVideo[]): Promise<{answer: string, sources: Source[]}> => {

  const context = videos.map(video => 
    `---
Video ID: ${video.id}
Video Name: ${video.name}
Transcript:
${video.transcript.map((ts, index) => 
    `[${index}] "${ts.text}" (start: ${ts.start}, end: ${ts.end})`
).join('\n')}
---`
  ).join('\n\n');

  const prompt = `
    You are a helpful AI assistant that answers questions based ONLY on the provided context from video transcripts.
    Do not use any external knowledge. If the answer is not in the context, state that clearly.
    Your task is to:
    1. Provide a concise answer to the user's question.
    2. Identify the exact sentences from the transcripts that support your answer.

    Return your response as a single JSON object with two keys: "answer" and "sources".
    - "answer": A string containing your natural language response.
    - "sources": An array of objects. Each object represents a source sentence and must have these keys: "videoId", "text", "start", and "end". 
      - For "videoId", use the ID from the context.
      - For "text", "start", and "end", use the exact values from the corresponding sentence in the context.

    USER QUESTION:
    ${question}

    CONTEXT:
    ${context}
  `;

  try {
    const response = await ai.models.generateContent({
      model: ragModel,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: { type: Type.STRING },
            sources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  videoId: { type: Type.STRING },
                  text: { type: Type.STRING },
                  start: { type: Type.NUMBER },
                  end: { type: Type.NUMBER },
                },
                required: ["videoId", "text", "start", "end"],
              }
            }
          },
          required: ["answer", "sources"],
        }
      }
    });

    return JSON.parse(response.text);

  } catch (error) {
    console.error("Error calling Gemini API for RAG:", error);
    throw new Error("Failed to get answer from Gemini API.");
  }
};
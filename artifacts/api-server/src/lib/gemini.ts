import { GoogleGenerativeAI } from "@google/generative-ai";

export function coerce(data: Record<string, unknown>): Record<string, unknown> {
  if (typeof data.overallScore === "string") data.overallScore = parseFloat(data.overallScore);
  if (typeof data.difficulty === "string") data.difficulty = parseFloat(data.difficulty);
  if (typeof data.wouldTakeAgain === "string") data.wouldTakeAgain = parseFloat(data.wouldTakeAgain);
  return data;
}

export function parseResponse(text: string): Record<string, unknown> {
  const cleaned = text
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();
  const data = JSON.parse(cleaned) as Record<string, unknown>;
  return coerce(data);
}

export async function callGemini(
  apiKey: string,
  prompt: string,
): Promise<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
  const result = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    tools: [{ googleSearch: {} }],
  } as Parameters<typeof model.generateContent>[0]);
  return result.response.text();
}

export interface ValidationResult {
  valid: boolean;
  issues: string[];
}

export function validate(data: Record<string, unknown>): ValidationResult {
  const issues: string[] = [];
  if (typeof data.overallScore !== "number" || isNaN(data.overallScore as number))
    issues.push(`overallScore must be a number, got ${JSON.stringify(data.overallScore)}`);
  if (typeof data.difficulty !== "number" || isNaN(data.difficulty as number))
    issues.push(`difficulty must be a number, got ${JSON.stringify(data.difficulty)}`);
  if (typeof data.wouldTakeAgain !== "number" || isNaN(data.wouldTakeAgain as number))
    issues.push(`wouldTakeAgain must be a number, got ${JSON.stringify(data.wouldTakeAgain)}`);
  if (!Array.isArray(data.topQuotes) || (data.topQuotes as unknown[]).length !== 3 || (data.topQuotes as unknown[]).some((q) => !q))
    issues.push(`topQuotes must be an array of exactly 3 non-empty strings, got ${JSON.stringify(data.topQuotes)}`);
  if (!Array.isArray(data.tags) || (data.tags as unknown[]).length !== 5)
    issues.push(`tags must be an array of exactly 5 strings`);
  if (!Array.isArray(data.pros) || (data.pros as unknown[]).length !== 3)
    issues.push(`pros must be an array of exactly 3 strings`);
  if (!Array.isArray(data.cons) || (data.cons as unknown[]).length !== 3)
    issues.push(`cons must be an array of exactly 3 strings`);
  if (!data.studyStrategy || typeof data.studyStrategy !== "string")
    issues.push(`studyStrategy must be a non-empty string`);
  return { valid: issues.length === 0, issues };
}

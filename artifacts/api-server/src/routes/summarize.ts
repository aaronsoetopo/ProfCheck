import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { SummarizeProfessorBody } from "@workspace/api-zod";
import { fetchRmpProfessor } from "./search-professor";

const router = Router();

function buildGeminiPrompt(professorName: string, university: string): string {
  return (
    `Search for site:ratemyprofessors.com ${professorName} ${university}, plus Reddit, plus any student forum. ` +
    `If the university name is partial or informal (like "Cal Poly" instead of "California Polytechnic State University"), try multiple variations of the university name in the search. ` +
    `Synthesize all reviews you find and return ONLY a valid JSON object with NO markdown, no code fences, just raw JSON. ` +
    `The JSON must have EXACTLY these fields with EXACTLY these types — do not deviate:\n` +
    `- overallScore: a JSON number (e.g. 3.8), NOT a string — never wrap in quotes\n` +
    `- difficulty: a JSON number (e.g. 2.5), NOT a string\n` +
    `- wouldTakeAgain: a JSON integer (e.g. 72), NOT a string\n` +
    `- tags: an array of EXACTLY 5 non-empty strings\n` +
    `- pros: an array of EXACTLY 3 non-empty strings\n` +
    `- cons: an array of EXACTLY 3 non-empty strings\n` +
    `- studyStrategy: a single non-empty paragraph string of actionable advice for students\n` +
    `- topQuotes: an array of EXACTLY 3 non-empty paraphrased student quote strings — this field is REQUIRED and must never be empty or omitted\n` +
    `If data is truly insufficient to fill a field, use a reasonable placeholder. Only set noDataFound: true if the professor cannot be found at all.`
  );
}

function buildRetryPrompt(original: string, issues: string[]): string {
  return (
    `Your previous response had these validation issues:\n${issues.map((i) => `- ${i}`).join("\n")}\n\n` +
    `Please try again. Return ONLY raw JSON — no markdown, no code fences. ` +
    `Original request: ${original}`
  );
}

interface ValidationResult {
  valid: boolean;
  issues: string[];
}

function validate(data: Record<string, unknown>): ValidationResult {
  const issues: string[] = [];

  if (typeof data.overallScore !== "number" || isNaN(data.overallScore as number)) {
    issues.push(`overallScore must be a number, got ${JSON.stringify(data.overallScore)}`);
  }
  if (typeof data.difficulty !== "number" || isNaN(data.difficulty as number)) {
    issues.push(`difficulty must be a number, got ${JSON.stringify(data.difficulty)}`);
  }
  if (typeof data.wouldTakeAgain !== "number" || isNaN(data.wouldTakeAgain as number)) {
    issues.push(`wouldTakeAgain must be a number, got ${JSON.stringify(data.wouldTakeAgain)}`);
  }
  if (!Array.isArray(data.topQuotes) || (data.topQuotes as unknown[]).length !== 3 || (data.topQuotes as unknown[]).some((q) => !q)) {
    issues.push(`topQuotes must be an array of exactly 3 non-empty strings, got ${JSON.stringify(data.topQuotes)}`);
  }
  if (!Array.isArray(data.tags) || (data.tags as unknown[]).length !== 5) {
    issues.push(`tags must be an array of exactly 5 strings, got length ${Array.isArray(data.tags) ? (data.tags as unknown[]).length : "not an array"}`);
  }
  if (!Array.isArray(data.pros) || (data.pros as unknown[]).length !== 3) {
    issues.push(`pros must be an array of exactly 3 strings`);
  }
  if (!Array.isArray(data.cons) || (data.cons as unknown[]).length !== 3) {
    issues.push(`cons must be an array of exactly 3 strings`);
  }
  if (!data.studyStrategy || typeof data.studyStrategy !== "string") {
    issues.push(`studyStrategy must be a non-empty string`);
  }

  return { valid: issues.length === 0, issues };
}

function coerce(data: Record<string, unknown>): Record<string, unknown> {
  if (typeof data.overallScore === "string") data.overallScore = parseFloat(data.overallScore);
  if (typeof data.difficulty === "string") data.difficulty = parseFloat(data.difficulty);
  if (typeof data.wouldTakeAgain === "string") data.wouldTakeAgain = parseFloat(data.wouldTakeAgain);
  return data;
}

function parseResponse(text: string): Record<string, unknown> {
  const cleaned = text
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();
  const data = JSON.parse(cleaned) as Record<string, unknown>;
  return coerce(data);
}

async function callGemini(
  model: ReturnType<InstanceType<typeof GoogleGenerativeAI>["getGenerativeModel"]>,
  prompt: string,
): Promise<string> {
  const result = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    tools: [{ googleSearch: {} }],
  } as Parameters<typeof model.generateContent>[0]);
  return result.response.text();
}

async function summarizeWithGemini(
  professorName: string,
  university: string,
  apiKey: string,
  rmpNode: Record<string, unknown> | null,
  log: { warn: (obj: object, msg: string) => void },
): Promise<Record<string, unknown>> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  const basePrompt = buildGeminiPrompt(professorName, university);
  const prompt = rmpNode
    ? `Here is data already retrieved from Rate My Professors for ${professorName} at ${university}:\n${JSON.stringify(rmpNode, null, 2)}\n\nUse this data as your primary source. Also search for additional context: ${basePrompt}`
    : basePrompt;

  // First attempt
  const text1 = await callGemini(model, prompt);
  let data = parseResponse(text1);
  const check1 = validate(data);

  if (check1.valid) return data;

  // Retry once with validation feedback
  log.warn({ issues: check1.issues }, "Gemini response failed validation, retrying");
  const retryPrompt = buildRetryPrompt(basePrompt, check1.issues);
  const text2 = await callGemini(model, retryPrompt);
  data = parseResponse(text2);

  return data;
}

router.post("/summarize", async (req, res) => {
  const parsed = SummarizeProfessorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { professorName, university } = parsed.data;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    req.log.error("GEMINI_API_KEY is not set");
    res.status(500).json({ error: "Server configuration error: GEMINI_API_KEY not set" });
    return;
  }

  let rmpNode: Record<string, unknown> | null = null;
  try {
    rmpNode = await fetchRmpProfessor(professorName, university);
    req.log.info({ found: !!rmpNode }, "RMP lookup complete");
  } catch (err) {
    req.log.warn({ err }, "RMP lookup failed, falling back to Gemini");
  }

  try {
    const data = await summarizeWithGemini(professorName, university, apiKey, rmpNode, req.log);
    res.json(data);
  } catch (err) {
    if (err instanceof SyntaxError) {
      req.log.error({ err }, "Failed to parse Gemini response as JSON");
      res.status(500).json({ error: "Failed to parse AI response" });
    } else {
      req.log.error({ err }, "Gemini API error");
      res.status(500).json({ error: "Failed to fetch professor summary" });
    }
  }
});

export default router;

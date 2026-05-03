import { Router } from "express";
import { SummarizeProfessorBody } from "@workspace/api-zod";
import { fetchRmpProfessor } from "./search-professor";
import { callGemini, parseResponse, validate, ValidationResult } from "../lib/gemini";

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

async function summarizeWithGemini(
  professorName: string,
  university: string,
  apiKey: string,
  rmpNode: Record<string, unknown> | null,
  log: { warn: (obj: object, msg: string) => void },
): Promise<Record<string, unknown>> {
  const basePrompt = buildGeminiPrompt(professorName, university);
  const prompt = rmpNode
    ? `Here is data already retrieved from Rate My Professors for ${professorName} at ${university}:\n${JSON.stringify(rmpNode, null, 2)}\n\nUse this data as your primary source. Also search for additional context: ${basePrompt}`
    : basePrompt;

  const text1 = await callGemini(apiKey, prompt);
  let data = parseResponse(text1);
  const check1: ValidationResult = validate(data);

  if (check1.valid) return data;

  log.warn({ issues: check1.issues }, "Gemini response failed validation, retrying");
  const text2 = await callGemini(apiKey, buildRetryPrompt(basePrompt, check1.issues));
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

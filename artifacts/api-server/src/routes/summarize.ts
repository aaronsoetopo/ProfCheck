import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { SummarizeProfessorBody } from "@workspace/api-zod";
import { fetchRmpProfessor } from "./search-professor";

const router = Router();

function buildGeminiPrompt(professorName: string, university: string): string {
  return (
    `Search for site:ratemyprofessors.com ${professorName} ${university}, plus Reddit, plus any student forum. ` +
    `If the university name is partial or informal (like "Cal Poly" instead of "California Polytechnic State University"), try multiple variations of the university name in the search. ` +
    `Synthesize all reviews you find and return ONLY a valid JSON object with NO markdown, no code fences, just raw JSON with these exact fields: ` +
    `overallScore (number 1.0–5.0), difficulty (number 1.0–5.0), wouldTakeAgain (integer 0–100), ` +
    `tags (array of exactly 5 short strings), pros (array of exactly 3 strings), cons (array of exactly 3 strings), ` +
    `studyStrategy (one paragraph string of actionable advice for students), ` +
    `topQuotes (array of exactly 3 paraphrased student quotes). ` +
    `If data is insufficient, set noDataFound: true. `
  );
}

function parseAndCoerce(text: string): Record<string, unknown> {
  const cleaned = text
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();

  const data = JSON.parse(cleaned) as Record<string, unknown>;

  if (typeof data.overallScore === "string") data.overallScore = parseFloat(data.overallScore);
  if (typeof data.difficulty === "string") data.difficulty = parseFloat(data.difficulty);
  if (typeof data.wouldTakeAgain === "string") data.wouldTakeAgain = parseFloat(data.wouldTakeAgain);

  return data;
}

async function summarizeWithGemini(
  professorName: string,
  university: string,
  apiKey: string,
  rmpNode: Record<string, unknown> | null,
): Promise<Record<string, unknown>> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  let prompt = buildGeminiPrompt(professorName, university);

  if (rmpNode) {
    const rmpContext = JSON.stringify(rmpNode, null, 2);
    prompt =
      `Here is data already retrieved from Rate My Professors for ${professorName} at ${university}:\n${rmpContext}\n\n` +
      `Use this data as your primary source. Also search for additional context: ` +
      buildGeminiPrompt(professorName, university);
  }

  const result = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    tools: [{ googleSearch: {} }],
  } as Parameters<typeof model.generateContent>[0]);

  return parseAndCoerce(result.response.text());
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
    const data = await summarizeWithGemini(professorName, university, apiKey, rmpNode);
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

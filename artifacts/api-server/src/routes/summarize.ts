import { Router } from "express";
import { SummarizeProfessorBody } from "@workspace/api-zod";
import { callGemini, parseResponse, validate, coerce } from "../lib/gemini";

const router = Router();

function buildPrompt(professorName: string, university: string): string {
  const uniShort = university.split(/\s+/).slice(0, 2).join(" ");
  return (
    `Search site:ratemyprofessors.com for ${professorName} at ${university}. ` +
    `Also search Reddit r/${uniShort} and any student forums. ` +
    `Extract real rating numbers if visible in search results. ` +
    `Return ONLY raw JSON (no markdown) with: overallScore (1-5), difficulty (1-5), ` +
    `wouldTakeAgainPercent (0-100), numRatings (integer), tags (array of 5), ` +
    `pros (array of 3), cons (array of 3), studyStrategy (string), ` +
    `topQuotes (array of 3). If no data found set noDataFound: true.`
  );
}

function buildRetryPrompt(original: string, issues: string[]): string {
  return (
    `Your previous response had these issues:\n${issues.map((i) => `- ${i}`).join("\n")}\n\n` +
    `Try again. Return ONLY raw JSON — no markdown, no code fences.\n` +
    `Original request: ${original}`
  );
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

  const prompt = buildPrompt(professorName, university);

  try {
    // First attempt
    const text1 = await callGemini(apiKey, prompt);
    let data = parseResponse(text1);
    coerce(data);
    const check1 = validate(data);

    if (!check1.valid) {
      req.log.warn({ issues: check1.issues }, "Gemini response failed validation, retrying");
      const text2 = await callGemini(apiKey, buildRetryPrompt(prompt, check1.issues));
      data = parseResponse(text2);
      coerce(data);
    }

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

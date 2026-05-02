import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { SummarizeProfessorBody } from "@workspace/api-zod";

const router = Router();

const apiKey = process.env.GEMINI_API_KEY;

const SYSTEM_PROMPT = `You are an expert professor review aggregator. When given a professor's name and university, search for and synthesize reviews from RateMyProfessors, Reddit, university forums, and any other relevant sources.

Return ONLY a valid JSON object (no markdown, no code blocks) with exactly these fields:
{
  "overallScore": <number 1-5, one decimal place>,
  "difficulty": <number 1-5, one decimal place>,
  "wouldTakeAgain": <integer 0-100, percentage>,
  "tags": [<5 short descriptive tags, e.g. "Clear grader", "Heavy workload">],
  "pros": [<3 specific positive aspects students mention>],
  "cons": [<3 specific negative aspects students mention>],
  "studyStrategy": "<one paragraph of actionable study advice based on how this professor teaches and grades>",
  "topQuotes": [<3 representative short quotes that students have said about this professor, paraphrased if needed>]
}

Base your response on real information found through Google Search. If you cannot find enough information, make reasonable estimates based on what you do find and note this in the studyStrategy field. Always return valid JSON.`;

router.post("/summarize", async (req, res) => {
  const parsed = SummarizeProfessorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { professorName, university } = parsed.data;

  if (!apiKey) {
    req.log.error("GEMINI_API_KEY is not set");
    res.status(500).json({ error: "Server configuration error: GEMINI_API_KEY not set" });
    return;
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      tools: [{ googleSearch: {} }],
    } as Parameters<typeof genAI.getGenerativeModel>[0]);

    const prompt = `Find and summarize student reviews for Professor ${professorName} at ${university}. Search for their ratings on RateMyProfessors, Reddit, and other student review sites. ${SYSTEM_PROMPT}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    // Strip markdown code blocks if present
    const cleaned = text
      .replace(/```json\n?/g, "")
      .replace(/```\n?/g, "")
      .trim();

    let data: unknown;
    try {
      data = JSON.parse(cleaned);
    } catch {
      req.log.error({ text }, "Failed to parse Gemini response as JSON");
      res.status(500).json({ error: "Failed to parse AI response" });
      return;
    }

    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Gemini API error");
    res.status(500).json({ error: "Failed to fetch professor summary" });
  }
});

export default router;

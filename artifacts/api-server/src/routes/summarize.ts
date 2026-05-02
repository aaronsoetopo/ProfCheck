import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { SummarizeProfessorBody } from "@workspace/api-zod";

const router = Router();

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

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = `Search the web for student reviews of professor ${professorName} at ${university} on Rate My Professor, Reddit, and any student forums. Synthesize all reviews and return ONLY a valid JSON object with NO markdown, no code fences, just raw JSON with these exact fields: overallScore (number 1.0–5.0), difficulty (number 1.0–5.0), wouldTakeAgain (integer 0–100), tags (array of exactly 5 short strings), pros (array of exactly 3 strings), cons (array of exactly 3 strings), studyStrategy (one paragraph string of actionable advice for students), topQuotes (array of exactly 3 paraphrased student quotes). If data is insufficient, set noDataFound: true. `;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      tools: [{ googleSearch: {} }],
    } as Parameters<typeof model.generateContent>[0]);

    const text = result.response.text();

    const cleaned = text
      .replace(/```json\n?/g, "")
      .replace(/```\n?/g, "")
      .trim();

    let data: Record<string, unknown>;
    try {
      data = JSON.parse(cleaned) as Record<string, unknown>;
    } catch {
      req.log.error({ text }, "Failed to parse Gemini response as JSON");
      res.status(500).json({ error: "Failed to parse AI response" });
      return;
    }

    if (typeof data.overallScore === "string") {
      data.overallScore = parseFloat(data.overallScore);
    }
    if (typeof data.difficulty === "string") {
      data.difficulty = parseFloat(data.difficulty);
    }
    if (typeof data.wouldTakeAgain === "string") {
      data.wouldTakeAgain = parseFloat(data.wouldTakeAgain);
    }

    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Gemini API error");
    res.status(500).json({ error: "Failed to fetch professor summary" });
  }
});

export default router;

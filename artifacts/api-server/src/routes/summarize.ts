import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { SummarizeProfessorBody } from "@workspace/api-zod";
import { fetchRmpData } from "./search-professor";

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

  // Try to get real RMP data first
  let rmpContext = "";
  try {
    const rmpData = await fetchRmpData(professorName, university);
    if (rmpData) {
      req.log.info({ numRatings: rmpData.stats.numRatings }, "Using real RMP data as context");
      const comments = rmpData.ratings
        .map((r) => r.comment)
        .filter(Boolean)
        .slice(0, 15)
        .join("\n- ");
      rmpContext =
        `\n\nHere is REAL data fetched directly from Rate My Professors for ${professorName} at ${university}:\n` +
        `Overall Rating: ${rmpData.stats.avgRating}\n` +
        `Difficulty: ${rmpData.stats.avgDifficulty}\n` +
        `Would Take Again: ${rmpData.stats.wouldTakeAgainPercent}%\n` +
        `Number of Ratings: ${rmpData.stats.numRatings}\n` +
        `Department: ${rmpData.stats.department}\n` +
        `\nActual student comments:\n- ${comments}\n\n` +
        `Use this real data for the numeric fields. Synthesize the comments for tags, pros, cons, studyStrategy, and topQuotes.`;
    }
  } catch (err) {
    req.log.warn({ err }, "RMP lookup failed, proceeding with web search only");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: "gemini-2.0-flash",
    tools: [{ googleSearch: {} }],
  } as Parameters<typeof genAI.getGenerativeModel>[0]);

  const prompt = `
    Search the web for student reviews of professor "${professorName}" 
    at "${university}". Search these sources in order:
    1. site:ratemyprofessors.com "${professorName}" "${university}"
    2. Reddit reviews of "${professorName}" professor
    3. Any student forum or course review site
    ${rmpContext}
    Based on all reviews found, return ONLY a raw JSON object 
    with NO markdown, no backticks, no explanation. Just JSON:
    {
      "professorName": string,
      "university": string,
      "overallScore": number (1.0-5.0),
      "difficulty": number (1.0-5.0),
      "wouldTakeAgainPercent": number (0-100),
      "numRatings": number,
      "tags": [exactly 5 short strings],
      "pros": [exactly 3 strings],
      "cons": [exactly 3 strings],
      "studyStrategy": string (2-3 sentences of advice),
      "topQuotes": [exactly 3 paraphrased student quotes],
      "noDataFound": boolean (true only if zero reviews found)
    }
  `;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    const clean = text
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const jsonMatch = clean.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON found in response");
    const data = JSON.parse(jsonMatch[0]) as unknown;
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Gemini error");
    res.status(500).json({ error: "Failed to summarize professor." });
  }
});

export default router;

import { Router } from "express";
import { ApifyClient } from "apify-client";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router = Router();

async function geminiGoogleSearchFallback(
  professorName: string,
  university: string,
  apiKey: string,
): Promise<Record<string, unknown>> {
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

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const clean = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const jsonMatch = clean.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("No JSON found in Gemini response");
  return JSON.parse(jsonMatch[0]) as Record<string, unknown>;
}

router.post("/search-professor", async (req, res) => {
  const { professorName, university } = req.body as {
    professorName?: string;
    university?: string;
  };

  if (!professorName || !university) {
    res.status(400).json({ error: "professorName and university are required" });
    return;
  }

  const apifyToken = process.env.APIFY_TOKEN;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (!apifyToken) {
    req.log.error("APIFY_TOKEN is not set");
    res.status(500).json({ error: "Server configuration error: APIFY_TOKEN not set" });
    return;
  }

  try {
    const client = new ApifyClient({ token: apifyToken });

    const startUrl = `https://www.ratemyprofessors.com/search/professors/?q=${encodeURIComponent(`${professorName} ${university}`)}`;
    req.log.info({ startUrl }, "Starting Apify scraper");

    const run = await client.actor("parseforge/rate-my-professors-scraper").call({
      startUrl,
    });

    const { items } = await client.dataset(run.defaultDatasetId).listItems();
    req.log.info({ count: items.length }, "Apify scraper finished");

    if (items.length === 0) {
      req.log.warn("Apify returned no results, falling back to Gemini");
      if (!geminiKey) {
        res.status(404).json({ error: "No results found and GEMINI_API_KEY not set for fallback" });
        return;
      }
      const fallback = await geminiGoogleSearchFallback(professorName, university, geminiKey);
      res.json({ source: "gemini", ...fallback });
      return;
    }

    res.json({ source: "apify", ...items[0] });
  } catch (err) {
    req.log.error({ err }, "Apify scraper error, falling back to Gemini");
    if (!geminiKey) {
      res.status(500).json({ error: "Apify failed and GEMINI_API_KEY not set for fallback" });
      return;
    }
    try {
      const fallback = await geminiGoogleSearchFallback(professorName, university, geminiKey);
      res.json({ source: "gemini", ...fallback });
    } catch (geminiErr) {
      req.log.error({ err: geminiErr }, "Gemini fallback also failed");
      res.status(500).json({ error: "Both Apify and Gemini fallback failed" });
    }
  }
});

export default router;

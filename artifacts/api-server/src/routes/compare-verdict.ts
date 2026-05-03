import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router = Router();

const MODELS = ["gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-2.5-flash"];

async function callGemini(apiKey: string, prompt: string): Promise<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  let lastErr: unknown;
  for (const modelName of MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      lastErr = err;
      const status = (err as { status?: number }).status;
      if (status === 429 || status === 503) continue;
      throw err;
    }
  }
  throw lastErr;
}

function extractJson(text: string): Record<string, unknown> {
  const clean = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const match = clean.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("No JSON found in response");
  return JSON.parse(match[0]) as Record<string, unknown>;
}

router.post("/compare-verdict", async (req, res) => {
  const { prof1, prof2, courseCode } = req.body as {
    prof1: Record<string, unknown>;
    prof2: Record<string, unknown>;
    courseCode?: string;
  };

  if (!prof1 || !prof2) {
    res.status(400).json({ error: "prof1 and prof2 are required" });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "GEMINI_API_KEY not set" });
    return;
  }

  const courseLabel = courseCode ? courseCode : "the same course";

  const prompt = `A student is deciding between two professors for ${courseLabel}. Here is the data:

Professor 1: ${JSON.stringify(prof1, null, 2)}

Professor 2: ${JSON.stringify(prof2, null, 2)}

Based on real student reviews, give a detailed recommendation in this exact JSON format (no markdown, no backticks):
{
  "winner": "<full name of recommended professor>",
  "confidence": "<one of: Strong | Moderate | Slight edge>",
  "headline": "<one punchy sentence like 'Take Prof Smith — easier grader, better for engineers'>",
  "reasons": ["<reason 1 why winner is better>", "<reason 2>", "<reason 3>"],
  "whenToPickLoser": "<one specific scenario where the other professor is actually the better choice>",
  "forEngineers": "<specific advice for STEM students choosing between them>",
  "finalVerdict": "<2-3 sentence summary a student would actually find useful>"
}`;

  try {
    req.log.info({ courseCode }, "Generating rich compare verdict");
    const text = await callGemini(apiKey, prompt);
    const data = extractJson(text);
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Compare verdict Gemini call failed");
    res.status(500).json({ error: "Failed to generate verdict" });
  }
});

export default router;

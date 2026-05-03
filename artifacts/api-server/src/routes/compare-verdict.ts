import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router = Router();

// gemini-2.0-flash-lite has limit:0 on this key — excluded
// gemini-2.5-flash is the fallback (20 req/day free tier but accessible)
const MODELS = ["gemini-2.0-flash", "gemini-2.5-flash"];

function isRateLimitError(err: unknown): boolean {
  const e = err as { status?: number; statusCode?: number; message?: string };
  const code = e.status ?? e.statusCode;
  if (code === 429 || code === 503) return true;
  const msg = typeof e.message === "string" ? e.message : "";
  return (
    msg.includes("429") ||
    msg.includes("quota") ||
    msg.includes("rate limit") ||
    msg.includes("Too Many Requests")
  );
}

async function callGeminiOnce(apiKey: string, prompt: string): Promise<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  let lastErr: unknown;
  for (const modelName of MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      lastErr = err;
      if (isRateLimitError(err)) {
        await new Promise((r) => setTimeout(r, 2000));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

// Single retry with 30s backoff if all models are rate-limited
async function callGemini(apiKey: string, prompt: string): Promise<string> {
  try {
    return await callGeminiOnce(apiKey, prompt);
  } catch (err) {
    if (isRateLimitError(err)) {
      console.log("compare-verdict: all models rate-limited, waiting 30s before retry...");
      await new Promise((r) => setTimeout(r, 30000));
      return callGeminiOnce(apiKey, prompt);
    }
    throw err;
  }
}

router.post("/compare-verdict", async (req, res) => {
  console.log("compare-verdict called with:", JSON.stringify(req.body).slice(0, 300));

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

  // Stagger away from the main summarize calls
  await new Promise((resolve) => setTimeout(resolve, 5000));

  const fmt = (p: Record<string, unknown>) => {
    const wta = typeof p.wouldTakeAgain === "number" ? `${Math.round(p.wouldTakeAgain)}%` : "N/A";
    const pros = Array.isArray(p.pros) ? (p.pros as string[]).join("; ") : String(p.pros ?? "");
    const cons = Array.isArray(p.cons) ? (p.cons as string[]).join("; ") : String(p.cons ?? "");
    return `${p.professorName ?? "Unknown"}, rating ${p.overallScore}/5, difficulty ${p.difficulty}/5, would take again ${wta}, pros: ${pros}, cons: ${cons}`;
  };

  const prompt = `Compare these two professors for a student choosing between them.
Professor 1: ${fmt(prof1)}
Professor 2: ${fmt(prof2)}
Course: ${courseCode ?? "general"}.

Return ONLY a JSON object, no markdown, no explanation:
{
  "winner": "string (full name of recommended professor)",
  "confidence": "string (Strong or Moderate or Slight edge)",
  "headline": "string (one punchy sentence)",
  "reasons": ["string", "string", "string"],
  "whenToPickLoser": "string",
  "forEngineers": "string",
  "finalVerdict": "string (2-3 sentences)"
}`;

  try {
    req.log.info({ courseCode }, "Generating compare verdict");

    const text = await callGemini(apiKey, prompt);
    console.log("Raw Gemini response (compare-verdict):", text.slice(0, 500));

    const clean = text.replace(/```json/gi, "").replace(/```/g, "").trim();
    const jsonMatch = clean.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("No JSON object found in compare-verdict response. Full text:", text);
      res.status(500).json({ error: "No JSON in response" });
      return;
    }
    const data = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
    res.json(data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("Compare verdict Gemini FAILED:", msg.slice(0, 300));
    req.log.error({ err }, "Compare verdict Gemini call failed");
    res.status(500).json({ error: "Failed to generate verdict", detail: msg.slice(0, 200) });
  }
});

export default router;

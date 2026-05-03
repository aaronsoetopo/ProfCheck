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

router.post("/verdict", async (req, res) => {
  const { prof1, prof2 } = req.body as {
    prof1: Record<string, unknown>;
    prof2: Record<string, unknown>;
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

  const fmt = (p: Record<string, unknown>) => {
    const wta =
      typeof p.wouldTakeAgain === "number"
        ? `${Math.round(p.wouldTakeAgain)}%`
        : "N/A";
    return (
      `${p.professorName ?? "Unknown"} at ${p.university ?? "Unknown"}:\n` +
      `  Overall Rating: ${p.overallScore}/5.0\n` +
      `  Difficulty: ${p.difficulty}/5.0\n` +
      `  Would Take Again: ${wta}\n` +
      `  Pros: ${(p.pros as string[])?.join("; ") ?? ""}\n` +
      `  Cons: ${(p.cons as string[])?.join("; ") ?? ""}\n` +
      `  Study tip: ${p.studyStrategy ?? ""}`
    );
  };

  const prompt = `You are advising a university student who must choose between two professors.

Professor 1:
${fmt(prof1)}

Professor 2:
${fmt(prof2)}

Write one focused paragraph (4–6 sentences) recommending which professor to choose and why. Be direct and specific — mention both names, cite actual numbers (ratings, difficulty, would-take-again %) and explain which type of student benefits most from each. Do not hedge excessively. End with a clear final recommendation.`;

  try {
    req.log.info("Generating verdict for professor comparison");
    const text = await callGemini(apiKey, prompt);
    res.json({ verdict: text.trim() });
  } catch (err) {
    req.log.error({ err }, "Verdict Gemini call failed");
    res.status(500).json({ error: "Failed to generate verdict" });
  }
});

export default router;

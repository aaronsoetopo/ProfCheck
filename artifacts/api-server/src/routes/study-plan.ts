import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router = Router();

// Use search-grounded models to get Reddit + RMP data
const SEARCH_MODELS = ["gemini-2.0-flash", "gemini-2.0-flash-lite"];
// Fallback plain models if search fails
const PLAIN_MODELS = ["gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-2.5-flash"];

async function callGemini(
  apiKey: string,
  prompt: string,
  models: string[],
  useSearch: boolean,
): Promise<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  let lastErr: unknown;
  for (const modelName of models) {
    try {
      const opts: Parameters<typeof genAI.getGenerativeModel>[0] = { model: modelName };
      if (useSearch) {
        (opts as unknown as Record<string, unknown>).tools = [{ googleSearch: {} }];
      }
      const model = genAI.getGenerativeModel(opts);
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

router.post("/study-plan", async (req, res) => {
  const { professorSummary, courseCode } = req.body as {
    professorSummary: Record<string, unknown>;
    courseCode?: string;
  };

  if (!professorSummary) {
    res.status(400).json({ error: "professorSummary is required" });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "GEMINI_API_KEY not set" });
    return;
  }

  const profName = (professorSummary.professorName as string | undefined) ?? "this professor";
  const university = (professorSummary.university as string | undefined) ?? "";
  const courseLabel = courseCode ?? "their course";

  const prompt = `Based on reviews of professor ${profName}${university ? ` at ${university}` : ""} from ratemyprofessors.com and Reddit, create a personalized study strategy for a student taking ${courseLabel}. Search for Reddit posts like "${profName} ${university} tips", "${profName} how to pass", "${courseCode ? `${courseCode} ${university} study guide` : `${profName} study guide`}".

Here is the professor's review data for context:
${JSON.stringify(professorSummary, null, 2)}

Return ONLY raw JSON (no markdown, no backticks):
{
  "weeklyPlan": "<what to do each week — e.g. 'Read ahead 1 chapter, attend every office hour, form a study group of 3'>",
  "examStrategy": "<how past students prepared for exams based on reviews — what to focus on>",
  "resourceTips": ["<specific resource 1 past students recommend>", "<resource 2>", "<resource 3>"],
  "doThis": ["<top thing 1 students say you MUST do to succeed>", "<thing 2>", "<thing 3>"],
  "avoidThis": ["<mistake 1 past students made in this class>", "<mistake 2>", "<mistake 3>"],
  "timeCommitment": "<realistic hours per week based on reviews, e.g. '8-10 hrs/week outside class'>",
  "redditInsights": ["<direct insight sourced from a Reddit thread about this professor>", "<insight 2>"]
}`;

  try {
    req.log.info({ profName, courseCode }, "Generating study plan");
    let text: string;
    try {
      text = await callGemini(apiKey, prompt, SEARCH_MODELS, true);
    } catch {
      // Search grounding failed — try plain synthesis using existing data
      req.log.warn("Search grounding unavailable for study plan, falling back to plain synthesis");
      text = await callGemini(apiKey, prompt, PLAIN_MODELS, false);
    }
    const data = extractJson(text);
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Study plan Gemini call failed");
    res.status(500).json({ error: "Failed to generate study plan" });
  }
});

export default router;

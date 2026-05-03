import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router = Router();

// gemini-2.0-flash-lite has limit:0 on this key — excluded
// gemini-2.5-flash is the fallback (20 req/day free tier but accessible)
const MODELS = ["gemini-2.0-flash", "gemini-2.5-flash"];

interface StudentProfile {
  goal?: string;
  learningStyle?: string[];
  concern?: string;
  major?: string;
}

function buildProfileContext(profile?: StudentProfile | null): { context: string; adviceField: string } {
  if (!profile) return { context: "", adviceField: '  "personalizedAdvice": null' };
  const { goal, learningStyle, concern, major } = profile;
  if (!goal && !concern && !major && !(learningStyle?.length)) {
    return { context: "", adviceField: '  "personalizedAdvice": null' };
  }

  const lines: string[] = [];
  if (goal) lines.push(`- Goal: ${goal}`);
  if (learningStyle?.length) lines.push(`- Learning style: ${learningStyle.join(", ")}`);
  if (concern) lines.push(`- Concern level: ${concern}`);
  if (major) lines.push(`- Major/Field: ${major}`);

  const starter = goal ? `Based on your goal to ${goal}` : "Based on your profile";

  const context = `\nStudent profile — tailor ALL advice for this specific student:
${lines.join("\n")}
- If goal is easy A/GPA, focus on grading patterns, assignment weights, and curve
- If goal is learning deeply, prioritise engagement strategies and deeper resources
- If concern is very worried, add strong encouragement and concrete must-do survival tips
- If major matches the subject, suggest advanced resources
- If learning style includes hands-on, emphasise project work and office hours
`;

  const adviceField = `  "personalizedAdvice": "2-3 sentences written directly to this student starting with '${starter}...'"`;

  return { context, adviceField };
}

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
      console.log("study-plan: all models rate-limited, waiting 30s before retry...");
      await new Promise((r) => setTimeout(r, 30000));
      return callGeminiOnce(apiKey, prompt);
    }
    throw err;
  }
}

router.post("/study-plan", async (req, res) => {
  console.log("study-plan called with:", JSON.stringify(req.body).slice(0, 300));

  const { professorSummary, courseCode, studentProfile } = req.body as {
    professorSummary: Record<string, unknown>;
    courseCode?: string;
    studentProfile?: StudentProfile;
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

  const { context: profileContext, adviceField } = buildProfileContext(studentProfile);

  // Stagger away from the main summarize call
  await new Promise((resolve) => setTimeout(resolve, 3000));

  const prompt = `You are a study advisor. Based on what you know about professor ${profName}${university ? ` at ${university}` : ""} teaching ${courseLabel}, give study advice drawing on typical student reviews from ratemyprofessors.com and Reddit.
${profileContext}
Return ONLY a JSON object, no markdown, no explanation:
{
  "weeklyPlan": "string",
  "examStrategy": "string",
  "resourceTips": ["string", "string", "string"],
  "doThis": ["string", "string", "string"],
  "avoidThis": ["string", "string", "string"],
  "timeCommitment": "string",
  "redditInsights": ["string", "string"],
${adviceField}
}`;

  try {
    req.log.info({ profName, courseCode }, "Generating study plan");

    const text = await callGemini(apiKey, prompt);
    console.log("Raw Gemini response (study-plan):", text.slice(0, 500));

    const clean = text.replace(/```json/gi, "").replace(/```/g, "").trim();
    const jsonMatch = clean.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("No JSON object found in study-plan response. Full text:", text);
      res.status(500).json({ error: "No JSON in response" });
      return;
    }
    const data = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
    if (!studentProfile) data.personalizedAdvice = null;
    res.json(data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("Study plan Gemini FAILED:", msg.slice(0, 300));
    req.log.error({ err }, "Study plan Gemini call failed");
    res.status(500).json({ error: "Failed to generate study plan", detail: msg.slice(0, 200) });
  }
});

export default router;

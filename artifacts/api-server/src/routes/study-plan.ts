import { Router } from "express";
import Groq from "groq-sdk";

const router = Router();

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

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "GROQ_API_KEY not set" });
    return;
  }

  const groq = new Groq({ apiKey });

  const profName = (professorSummary.professorName as string | undefined) ?? "this professor";
  const university = (professorSummary.university as string | undefined) ?? "";
  const courseLabel = courseCode ?? "their course";

  const { context: profileContext, adviceField } = buildProfileContext(studentProfile);

  // Stagger away from the main summarize call
  await new Promise((resolve) => setTimeout(resolve, 2000));

  const prompt = `Here is the professor data:
${JSON.stringify(professorSummary, null, 2)}

Here is the student profile:
${JSON.stringify(studentProfile ?? {}, null, 2)}

You are a study advisor. Based on what students say about professor ${profName}${university ? ` at ${university}` : ""} teaching ${courseLabel}, generate a practical study strategy plan.
${profileContext}
Return ONLY a JSON object:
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

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content:
            "You are a helpful study advisor. Always respond with ONLY raw valid JSON. No markdown, no backticks, no explanation. Just the JSON object.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1500,
      response_format: { type: "json_object" },
    });

    const raw = completion.choices[0].message.content ?? "";
    console.log("Raw Groq response (study-plan):", raw.slice(0, 500));

    let data: Record<string, unknown>;
    try {
      data = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) {
        res.status(500).json({ error: "No JSON found in Groq response" });
        return;
      }
      data = JSON.parse(match[0]) as Record<string, unknown>;
    }

    if (!studentProfile) data.personalizedAdvice = null;
    res.json(data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("Study plan Groq FAILED:", msg.slice(0, 300));
    req.log.error({ err }, "Study plan Groq call failed");
    res.status(500).json({ error: "Failed to generate study plan", detail: msg.slice(0, 200) });
  }
});

export default router;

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

  const context = `\nStudent profile — tailor the verdict and ALL advice for this specific student:
${lines.join("\n")}
- If goal is easy A/GPA, weight grading leniency, curve, and assessment difficulty heavily
- If goal is learning deeply, weight teaching quality, clarity, and depth of material
- If concern is very worried, make the recommendation extra clear and add must-do survival tips
- If major matches the subject, factor in deeper intellectual engagement
- If learning style includes hands-on, emphasise which professor has better lab/project reviews
`;

  const adviceField = `  "personalizedAdvice": "2-3 sentences written directly to this student starting with '${starter}...', explaining which professor is specifically better for their situation"`;

  return { context, adviceField };
}

router.post("/compare-verdict", async (req, res) => {
  console.log("compare-verdict called with:", JSON.stringify(req.body).slice(0, 300));

  const { prof1, prof2, courseCode, studentProfile } = req.body as {
    prof1: Record<string, unknown>;
    prof2: Record<string, unknown>;
    courseCode?: string;
    studentProfile?: StudentProfile;
  };

  if (!prof1 || !prof2) {
    res.status(400).json({ error: "prof1 and prof2 are required" });
    return;
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "GROQ_API_KEY not set" });
    return;
  }

  const groq = new Groq({ apiKey });

  const { context: profileContext, adviceField } = buildProfileContext(studentProfile);

  // Stagger away from the main summarize calls
  await new Promise((resolve) => setTimeout(resolve, 2000));

  const prompt = `Here is the data for two professors a student is choosing between:

Professor 1:
${JSON.stringify(prof1, null, 2)}

Professor 2:
${JSON.stringify(prof2, null, 2)}

Course: ${courseCode ?? "general"}
${profileContext}
Compare these two professors and provide a clear recommendation. Return ONLY a JSON object:
{
  "winner": "string (full name of recommended professor)",
  "confidence": "string (Strong or Moderate or Slight edge)",
  "headline": "string (one punchy sentence summarising the verdict)",
  "reasons": ["string", "string", "string"],
  "whenToPickLoser": "string (when you'd choose the other professor instead)",
  "forEngineers": "string (specific advice if the student is in a technical field)",
  "finalVerdict": "string (2-3 sentences)",
${adviceField}
}`;

  try {
    req.log.info({ courseCode }, "Generating compare verdict");

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content:
            "You are a helpful professor comparison analyst. Always respond with ONLY raw valid JSON. No markdown, no backticks, no explanation. Just the JSON object.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1500,
      response_format: { type: "json_object" },
    });

    const raw = completion.choices[0].message.content ?? "";
    console.log("Raw Groq response (compare-verdict):", raw.slice(0, 500));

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
    console.error("Compare verdict Groq FAILED:", msg.slice(0, 300));
    req.log.error({ err }, "Compare verdict Groq call failed");
    res.status(500).json({ error: "Failed to generate verdict", detail: msg.slice(0, 200) });
  }
});

export default router;

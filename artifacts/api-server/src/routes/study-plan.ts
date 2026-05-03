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

  function buildFallbackPlan(): Record<string, unknown> {
    const score = (professorSummary.overallScore as number | undefined) ?? 0;
    const difficulty = (professorSummary.difficulty as number | undefined) ?? 3;
    const wouldTakeAgain = (professorSummary.wouldTakeAgain as number | null | undefined);
    const tags = (professorSummary.tags as string[] | undefined) ?? [];
    const pros = (professorSummary.pros as string[] | undefined) ?? [];
    const cons = (professorSummary.cons as string[] | undefined) ?? [];
    const studyStrategy = (professorSummary.studyStrategy as string | undefined) ?? "";

    const difficultyLabel = difficulty >= 4 ? "high" : difficulty >= 3 ? "moderate" : "manageable";
    const ratingLabel = score >= 4 ? "well-rated" : score >= 3 ? "mixed reviews" : "challenging";

    const doThis: string[] = [];
    const avoidThis: string[] = [];

    if (pros.length > 0) doThis.push(`Take advantage of what students praise: ${pros[0].replace(/\.\.\.$/, "")}`);
    if (cons.length > 0) avoidThis.push(`Students warn: ${cons[0].replace(/\.\.\.$/, "")}`);

    if (difficulty >= 4) {
      doThis.push("Start assignments early — this professor has a high difficulty rating");
      avoidThis.push("Don't fall behind — difficulty is rated high and catching up is hard");
    } else {
      doThis.push("Stay consistent with weekly review to keep up with the material");
      avoidThis.push("Don't skip class — attendance often affects participation grades");
    }

    if (tags.some((t) => /group|project/i.test(t))) {
      doThis.push("Engage actively in group work — it's a key part of this course");
    } else {
      doThis.push("Visit office hours — professors with high ratings are usually approachable");
    }

    if (tags.some((t) => /homework|assignment/i.test(t))) {
      avoidThis.push("Don't leave homework to the last minute — workload is reported as heavy");
    } else {
      avoidThis.push("Don't rely on last-minute cramming — study consistently throughout the semester");
    }

    return {
      weeklyPlan: studyStrategy || `${profName} is ${ratingLabel} with ${difficultyLabel} difficulty. Plan to review material weekly and keep up with assigned readings.`,
      examStrategy: difficulty >= 4
        ? "Start studying at least 2 weeks before exams. Use past assignments to identify key topics. Form a study group if possible."
        : "Review your notes after each class. Revisit practice problems 1 week before exams and focus on any concepts that felt unclear.",
      resourceTips: [
        "Use the professor's office hours or email for clarification on tricky topics",
        `Check Rate My Professors for course-specific tips (${profName} has ${(professorSummary.numRatings as number | undefined) ?? "multiple"} reviews)`,
        courseLabel !== "their course"
          ? `Search Reddit for "${profName} ${courseLabel}" for student strategies`
          : `Search Reddit for "${profName}" at ${(professorSummary.university as string | undefined) ?? "their university"}`,
      ],
      doThis: doThis.slice(0, 3),
      avoidThis: avoidThis.slice(0, 3),
      timeCommitment: difficulty >= 4
        ? "Expect 8–12 hours per week including class time — this is a demanding course"
        : difficulty >= 3
          ? "Plan for 5–8 hours per week including class time"
          : "Typically 3–5 hours per week — manageable if you stay consistent",
      redditInsights: [
        `Students rate ${profName} ${score}/5.0 overall${wouldTakeAgain != null ? ` and ${Math.round(wouldTakeAgain)}% would take them again` : ""}`,
        `AI-generated insights are temporarily unavailable — the above is based directly on Rate My Professors data`,
      ],
      personalizedAdvice: null,
    };
  }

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
        res.json(buildFallbackPlan());
        return;
      }
      data = JSON.parse(match[0]) as Record<string, unknown>;
    }

    if (!studentProfile) data.personalizedAdvice = null;
    res.json(data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    req.log.warn({ err }, "Study plan Groq unavailable, returning data-driven fallback");
    // Return a graceful fallback instead of a 500 error
    res.json(buildFallbackPlan());
  }
});

export default router;

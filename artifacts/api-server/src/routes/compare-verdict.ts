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

  function buildFallbackVerdict(): Record<string, unknown> {
    const name1 = (prof1.professorName as string | undefined) ?? "Professor 1";
    const name2 = (prof2.professorName as string | undefined) ?? "Professor 2";
    const score1 = (prof1.overallScore as number | undefined) ?? 0;
    const score2 = (prof2.overallScore as number | undefined) ?? 0;
    const diff1 = (prof1.difficulty as number | undefined) ?? 3;
    const diff2 = (prof2.difficulty as number | undefined) ?? 3;
    const wta1 = (prof1.wouldTakeAgain as number | null | undefined) ?? null;
    const wta2 = (prof2.wouldTakeAgain as number | null | undefined) ?? null;
    const ratings1 = (prof1.numRatings as number | undefined) ?? 0;
    const ratings2 = (prof2.numRatings as number | undefined) ?? 0;

    // Score each professor on a simple composite: rating (weighted 50%) + ease (inverted diff, 30%) + would-take-again (20%)
    const ease1 = (5 - diff1) / 5;
    const ease2 = (5 - diff2) / 5;
    const wta1Norm = wta1 != null ? wta1 / 100 : 0.5;
    const wta2Norm = wta2 != null ? wta2 / 100 : 0.5;
    const composite1 = (score1 / 5) * 0.5 + ease1 * 0.3 + wta1Norm * 0.2;
    const composite2 = (score2 / 5) * 0.5 + ease2 * 0.3 + wta2Norm * 0.2;

    const winner = composite1 >= composite2 ? name1 : name2;
    const loser = composite1 >= composite2 ? name2 : name1;
    const winnerScore = composite1 >= composite2 ? score1 : score2;
    const loserScore = composite1 >= composite2 ? score2 : score1;
    const winnerDiff = composite1 >= composite2 ? diff1 : diff2;
    const loserDiff = composite1 >= composite2 ? diff2 : diff1;
    const margin = Math.abs(composite1 - composite2);
    const confidence = margin > 0.12 ? "Strong" : margin > 0.05 ? "Moderate" : "Slight edge";

    const reasons: string[] = [];
    if (winnerScore > loserScore + 0.2) {
      reasons.push(`Higher overall rating (${winnerScore.toFixed(1)} vs ${loserScore.toFixed(1)}/5.0)`);
    } else if (winnerScore >= loserScore) {
      reasons.push(`Comparable overall ratings — ${winner} edges slightly at ${winnerScore.toFixed(1)}/5.0`);
    }
    if (winnerDiff < loserDiff - 0.3) {
      reasons.push(`Lower difficulty rating (${winnerDiff.toFixed(1)} vs ${loserDiff.toFixed(1)}/5) — easier to manage`);
    }
    const winnerWta = composite1 >= composite2 ? wta1 : wta2;
    const loserWta = composite1 >= composite2 ? wta2 : wta1;
    if (winnerWta != null && loserWta != null && winnerWta > loserWta + 10) {
      reasons.push(`More students would take ${winner} again (${Math.round(winnerWta)}% vs ${Math.round(loserWta)}%)`);
    }
    const winnerRatings = composite1 >= composite2 ? ratings1 : ratings2;
    const loserRatings = composite1 >= composite2 ? ratings2 : ratings1;
    if (winnerRatings > loserRatings * 1.5 && winnerRatings > 20) {
      reasons.push(`More reviews available (${winnerRatings} vs ${loserRatings}) — more reliable data`);
    }
    while (reasons.length < 3) {
      reasons.push(`Based on Rate My Professors data — AI comparison temporarily unavailable`);
    }

    return {
      winner,
      confidence,
      headline: `${winner} comes out ahead based on student ratings and difficulty data.`,
      reasons: reasons.slice(0, 3),
      whenToPickLoser: `Choose ${loser} if their teaching style or course schedule works better for you — the data is close enough that personal fit matters.`,
      forEngineers: `Both professors teach in an academic setting. Check which one has more reviews for your specific course code for the most relevant insight.`,
      finalVerdict: `Based on Rate My Professors data, ${winner} (${winnerScore.toFixed(1)}/5.0) has the edge over ${loser} (${loserScore.toFixed(1)}/5.0). ${confidence === "Strong" ? "This is a fairly clear recommendation." : "It's close — both are reasonable choices."} AI-powered analysis will be available once the daily quota resets.`,
      personalizedAdvice: null,
    };
  }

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
        res.json(buildFallbackVerdict());
        return;
      }
      data = JSON.parse(match[0]) as Record<string, unknown>;
    }

    if (!studentProfile) data.personalizedAdvice = null;
    res.json(data);
  } catch (err) {
    req.log.warn({ err }, "Compare verdict Groq unavailable, returning data-driven fallback");
    res.json(buildFallbackVerdict());
  }
});

export default router;

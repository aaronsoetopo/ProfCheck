import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { SummarizeProfessorBody } from "@workspace/api-zod";
import { fetchRmpData } from "./search-professor";

const router = Router();

const SEARCH_MODELS = ["gemini-2.0-flash", "gemini-2.0-flash-lite"];
const SYNTHESIS_MODELS = ["gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-2.5-flash"];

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

  const context = `\nStudent profile to tailor advice for:
${lines.join("\n")}
Customise ALL advice for this specific student:
- If goal is easy A/GPA, weight grading leniency and curve heavily in the analysis
- If goal is learning deeply, weight teaching quality and clarity
- If concern is very worried, add extra encouragement and must-do survival tips
- If major matches the course subject, assume higher baseline knowledge
- If learning style includes hands-on, emphasise lab/project feedback from past students
`;

  const adviceField = `  "personalizedAdvice": "2-3 sentences written directly to this student, starting with '${starter}...'"`;

  return { context, adviceField };
}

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

function buildRmpOnlyResponse(
  teacher: {
    firstName: string;
    lastName: string;
    avgRating: number;
    avgDifficulty: number;
    wouldTakeAgainPercent: number;
    numRatings: number;
    department: string;
    teacherRatingTags: { tagName: string; tagCount: number }[];
    school: { name: string };
  },
  ratings: Record<string, unknown>[],
): Record<string, unknown> {
  const tags = teacher.teacherRatingTags
    .sort((a, b) => b.tagCount - a.tagCount)
    .slice(0, 5)
    .map((t) => t.tagName);

  const comments = ratings
    .map((r) => r.comment as string)
    .filter((c) => c && c.length > 20)
    .slice(0, 10);

  const positiveComments = ratings
    .filter((r) => typeof r.helpfulRating === "number" && (r.helpfulRating as number) >= 4)
    .map((r) => r.comment as string)
    .filter(Boolean);
  const negativeComments = ratings
    .filter((r) => typeof r.helpfulRating === "number" && (r.helpfulRating as number) <= 2)
    .map((r) => r.comment as string)
    .filter(Boolean);

  const topQuotes = comments.slice(0, 3).map((c) => (c.length > 140 ? c.slice(0, 137) + "..." : c));
  const pros = positiveComments.slice(0, 3).map((c) => (c.length > 100 ? c.slice(0, 97) + "..." : c));
  const cons = negativeComments.slice(0, 3).map((c) => (c.length > 100 ? c.slice(0, 97) + "..." : c));

  while (pros.length < 3) pros.push("Limited feedback in this category");
  while (cons.length < 3) cons.push("Limited feedback in this category");
  while (topQuotes.length < 3) topQuotes.push("No additional quotes available");
  while (tags.length < 5) tags.push("Reviewed");

  return {
    professorName: `${teacher.firstName} ${teacher.lastName}`,
    university: teacher.school.name,
    overallScore: teacher.avgRating,
    difficulty: teacher.avgDifficulty,
    wouldTakeAgain: teacher.wouldTakeAgainPercent === -1 ? null : teacher.wouldTakeAgainPercent,
    numRatings: teacher.numRatings,
    tags: tags.slice(0, 5),
    pros,
    cons,
    studyStrategy: `${teacher.firstName} ${teacher.lastName} has a ${teacher.avgRating}/5.0 overall rating from ${teacher.numRatings} reviews on Rate My Professors, teaching ${teacher.department} at ${teacher.school.name}. Difficulty is rated ${teacher.avgDifficulty}/5.0.${teacher.wouldTakeAgainPercent !== -1 ? ` ${teacher.wouldTakeAgainPercent.toFixed(0)}% of students would take this professor again.` : ""}`,
    topQuotes,
    noDataFound: false,
    personalizedAdvice: null,
    courseSpecificRating: null,
    courseSpecificTips: null,
    shouldTakeCourse: null,
  };
}

router.post("/summarize", async (req, res) => {
  const parsed = SummarizeProfessorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { professorName, university, courseCode } = parsed.data as {
    professorName: string;
    university: string;
    courseCode?: string;
  };

  const studentProfile = (req.body as { studentProfile?: StudentProfile }).studentProfile;
  const { context: profileContext, adviceField } = buildProfileContext(studentProfile);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    req.log.error("GEMINI_API_KEY is not set");
    res.status(500).json({ error: "Server configuration error: GEMINI_API_KEY not set" });
    return;
  }

  // Step 1: Try to get real RMP data
  let rmpResult: Awaited<ReturnType<typeof fetchRmpData>> = null;
  try {
    rmpResult = await fetchRmpData(professorName, university);
    if (rmpResult) {
      req.log.info(
        { numRatings: rmpResult.teacher.numRatings, school: rmpResult.teacher.school.name },
        "Real RMP data found",
      );
    }
  } catch (err) {
    req.log.warn({ err }, "RMP lookup failed, will use Gemini web search");
  }

  // Step 2a: We have RMP data — synthesize with Gemini
  if (rmpResult) {
    const { teacher, ratings } = rmpResult;
    const comments = ratings.map((r) => r.comment).filter(Boolean).slice(0, 15).join("\n- ");
    const wouldTakeAgain = teacher.wouldTakeAgainPercent === -1 ? null : teacher.wouldTakeAgainPercent;

    const courseFilter = courseCode
      ? ratings.filter((r) => {
          const c = (r.comment as string | null) ?? "";
          const cl = (r.class as string | null) ?? "";
          return c.toLowerCase().includes(courseCode.toLowerCase()) || cl.toLowerCase().includes(courseCode.toLowerCase());
        })
      : [];
    const courseComments = courseFilter.map((r) => r.comment as string).filter(Boolean).slice(0, 8).join("\n- ");

    const rmpContext =
      `REAL Rate My Professors data for ${teacher.firstName} ${teacher.lastName} at ${teacher.school.name}:\n` +
      `Overall Rating: ${teacher.avgRating}/5.0\n` +
      `Difficulty: ${teacher.avgDifficulty}/5.0\n` +
      `Would Take Again: ${wouldTakeAgain === null ? "N/A" : wouldTakeAgain + "%"}\n` +
      `Number of Ratings: ${teacher.numRatings}\n` +
      `Department: ${teacher.department}\n` +
      `Top Tags: ${teacher.teacherRatingTags.map((t) => t.tagName).join(", ")}\n` +
      `\nAll student comments:\n- ${comments}` +
      (courseCode && courseComments
        ? `\n\nComments mentioning ${courseCode}:\n- ${courseComments}`
        : "");

    const courseJsonFields = courseCode
      ? `  "courseSpecificRating": <number 1.0-5.0 based on course-specific reviews, or null if no course-specific data>,
  "courseSpecificTips": [exactly 3 specific tips for students taking ${courseCode} with this professor],
  "shouldTakeCourse": {
    "verdict": "<one of: Highly Recommended | Recommended | Neutral | Avoid | Depends on your goals>",
    "reason": "<2-3 sentences explaining the verdict based on student reviews for ${courseCode}>",
    "bestFor": "<who this course+professor combo is best for, e.g. 'Students who want deep understanding over easy grades'>",
    "watchOut": "<biggest single warning from past students about ${courseCode} with this professor>"
  }`
      : `  "courseSpecificRating": null,
  "courseSpecificTips": null,
  "shouldTakeCourse": null`;

    const prompt = `You have real Rate My Professors data below. Return ONLY a raw JSON object with NO markdown, no backticks.
Use EXACTLY the numeric values provided — do not invent different numbers.
Synthesize the student comments into tags, pros, cons, studyStrategy, and topQuotes.
${courseCode ? `\nThe student is asking specifically about course ${courseCode}. Analyze course-specific comments carefully for the course fields.` : ""}
${profileContext}

${rmpContext}

Return exactly this JSON (fill in all string/array fields):
{
  "professorName": "${teacher.firstName} ${teacher.lastName}",
  "university": "${teacher.school.name}",
  "overallScore": ${teacher.avgRating},
  "difficulty": ${teacher.avgDifficulty},
  "wouldTakeAgain": ${wouldTakeAgain},
  "numRatings": ${teacher.numRatings},
  "tags": [exactly 5 short tag strings synthesized from the comments],
  "pros": [exactly 3 concise factual bullet points about teaching strengths — describe patterns and behaviours, e.g. 'Curves exams when class average is low', 'Posts slides before class', 'Explains concepts multiple ways until students understand' — NOT direct student quotes],
  "cons": [exactly 3 concise factual bullet points about drawbacks or watch-outs — describe patterns, e.g. 'Moves through material very fast', 'Cold-calls students frequently', 'Homework is graded very strictly' — NOT direct student quotes],
  "studyStrategy": "2-3 sentences of practical study advice based on how students describe this professor",
  "topQuotes": [exactly 3 direct or lightly paraphrased student quotes],
  "noDataFound": false,
${adviceField},
${courseJsonFields}
}
`;

    try {
      const text = await callGemini(apiKey, prompt, SYNTHESIS_MODELS, false);
      const data = extractJson(text);
      data.overallScore = teacher.avgRating;
      data.difficulty = teacher.avgDifficulty;
      data.wouldTakeAgain = wouldTakeAgain;
      data.numRatings = teacher.numRatings;
      data.noDataFound = false;
      if (!courseCode) {
        data.courseSpecificRating = null;
        data.courseSpecificTips = null;
        data.shouldTakeCourse = null;
      }
      if (!studentProfile) data.personalizedAdvice = null;
      res.json(data);
      return;
    } catch (err) {
      req.log.warn({ err }, "Gemini unavailable, returning RMP-only response");
      res.json(buildRmpOnlyResponse(teacher, ratings));
      return;
    }
  }

  // Step 2b: No RMP data — use Gemini with web search grounding
  const courseSearch = courseCode
    ? `Also search Reddit and student forums for "${professorName} ${courseCode} ${university} review". If reviews mention ${courseCode} specifically, prioritize those.`
    : "";

  const courseJsonSearch = courseCode
    ? `  "courseSpecificRating": number (1.0-5.0 for ${courseCode} specifically, null if no data),
  "courseSpecificTips": [exactly 3 tips for ${courseCode} with this professor],
  "shouldTakeCourse": {
    "verdict": "Highly Recommended | Recommended | Neutral | Avoid | Depends on your goals",
    "reason": "2-3 sentences based on reviews for ${courseCode}",
    "bestFor": "who this course+professor combo is best for",
    "watchOut": "biggest warning from past students"
  }`
    : `  "courseSpecificRating": null,
  "courseSpecificTips": null,
  "shouldTakeCourse": null`;

  const prompt = `Search ratemyprofessors.com for professor "${professorName}" at "${university}"${courseCode ? `. If reviews mention the course ${courseCode} specifically, prioritize those reviews.` : ""}.
${courseSearch}
${profileContext}
Look at site:ratemyprofessors.com, Reddit, and any student forums.
Return ONLY a raw JSON object with NO markdown, no backticks, no explanation:
{
  "professorName": string,
  "university": string,
  "overallScore": number (1.0-5.0),
  "difficulty": number (1.0-5.0),
  "wouldTakeAgain": number (0-100) or null,
  "numRatings": number,
  "tags": [exactly 5 short strings],
  "pros": [exactly 3 concise factual bullet points about teaching strengths and patterns — NOT direct student quotes],
  "cons": [exactly 3 concise factual bullet points about drawbacks and watch-outs — NOT direct student quotes],
  "studyStrategy": "2-3 sentence study tip",
  "topQuotes": [exactly 3 paraphrased student quotes],
  "noDataFound": boolean (true only if zero reviews exist),
${adviceField},
${courseJsonSearch}
}
`;

  try {
    const text = await callGemini(apiKey, prompt, SEARCH_MODELS, true);
    const data = extractJson(text);
    if (!courseCode) {
      data.courseSpecificRating = null;
      data.courseSpecificTips = null;
      data.shouldTakeCourse = null;
    }
    if (!studentProfile) data.personalizedAdvice = null;
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "All Gemini models failed");
    res.status(500).json({ error: "Failed to summarize professor. Please try again in a moment." });
  }
});

export default router;

import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { SummarizeProfessorBody } from "@workspace/api-zod";
import { fetchRmpData } from "./search-professor";

const router = Router();

// Models that support Google Search grounding (Gemini 2.x only)
const SEARCH_MODELS = ["gemini-2.0-flash", "gemini-2.0-flash-lite"];
// Models for plain text generation (no web search needed)
const SYNTHESIS_MODELS = ["gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-2.5-flash"];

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
        (opts as Record<string, unknown>).tools = [{ googleSearch: {} }];
      }
      const model = genAI.getGenerativeModel(opts);
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      lastErr = err;
      const status = (err as { status?: number }).status;
      if (status === 429 || status === 503) {
        continue; // rate-limited — try next model
      }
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

// Build a response purely from RMP data when Gemini is unavailable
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

  const topQuotes = comments.slice(0, 3).map((c) =>
    c.length > 140 ? c.slice(0, 137) + "..." : c,
  );
  const pros = positiveComments.slice(0, 3).map((c) =>
    c.length > 100 ? c.slice(0, 97) + "..." : c,
  );
  const cons = negativeComments.slice(0, 3).map((c) =>
    c.length > 100 ? c.slice(0, 97) + "..." : c,
  );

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
  };
}

router.post("/summarize", async (req, res) => {
  const parsed = SummarizeProfessorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { professorName, university } = parsed.data;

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

  // Step 2a: We have RMP data — try Gemini to synthesize prose, fall back to RMP-only response
  if (rmpResult) {
    const { teacher, ratings } = rmpResult;
    const comments = ratings
      .map((r) => r.comment)
      .filter(Boolean)
      .slice(0, 15)
      .join("\n- ");

    const wouldTakeAgain = teacher.wouldTakeAgainPercent === -1 ? null : teacher.wouldTakeAgainPercent;

    const rmpContext =
      `REAL Rate My Professors data for ${teacher.firstName} ${teacher.lastName} at ${teacher.school.name}:\n` +
      `Overall Rating: ${teacher.avgRating}/5.0\n` +
      `Difficulty: ${teacher.avgDifficulty}/5.0\n` +
      `Would Take Again: ${wouldTakeAgain === null ? "N/A" : wouldTakeAgain + "%"}\n` +
      `Number of Ratings: ${teacher.numRatings}\n` +
      `Department: ${teacher.department}\n` +
      `Top Tags: ${teacher.teacherRatingTags.map((t) => t.tagName).join(", ")}\n` +
      `\nStudent comments:\n- ${comments}`;

    const prompt = `
You have real Rate My Professors data below. Return ONLY a raw JSON object with NO markdown, no backticks.
Use EXACTLY the numeric values provided — do not invent different numbers.
Synthesize the student comments into tags, pros, cons, studyStrategy, and topQuotes.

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
  "pros": [exactly 3 specific pros students mention],
  "cons": [exactly 3 specific cons students mention],
  "studyStrategy": "2-3 sentences of practical study advice based on how students describe this professor",
  "topQuotes": [exactly 3 direct or lightly paraphrased student quotes],
  "noDataFound": false
}
`;

    try {
      const text = await callGemini(apiKey, prompt, SYNTHESIS_MODELS, false);
      const data = extractJson(text);
      // Always pin numeric fields to verified RMP values
      data.overallScore = teacher.avgRating;
      data.difficulty = teacher.avgDifficulty;
      data.wouldTakeAgain = wouldTakeAgain;
      data.numRatings = teacher.numRatings;
      data.noDataFound = false;
      res.json(data);
      return;
    } catch (err) {
      req.log.warn({ err }, "Gemini unavailable, returning RMP-only response");
      res.json(buildRmpOnlyResponse(teacher, ratings));
      return;
    }
  }

  // Step 2b: No RMP data — use Gemini with web search grounding
  const prompt = `
Search the web for student reviews of professor "${professorName}" at "${university}".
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
  "pros": [exactly 3 strings],
  "cons": [exactly 3 strings],
  "studyStrategy": "2-3 sentence study tip",
  "topQuotes": [exactly 3 paraphrased student quotes],
  "noDataFound": boolean (true only if zero reviews exist)
}
`;

  try {
    const text = await callGemini(apiKey, prompt, SEARCH_MODELS, true);
    const data = extractJson(text);
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "All Gemini models failed");
    res.status(500).json({ error: "Failed to summarize professor. Please try again in a moment." });
  }
});

export default router;

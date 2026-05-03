import { Router } from "express";
import Groq from "groq-sdk";
import { SummarizeProfessorBody } from "@workspace/api-zod";
import { fetchRmpData } from "./search-professor";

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

async function callGroq(groq: Groq, userPrompt: string): Promise<Record<string, unknown>> {
  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      {
        role: "system",
        content:
          "You are a helpful professor review analyst. Always respond with ONLY raw valid JSON. No markdown, no backticks, no explanation. Just the JSON object.",
      },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.7,
    max_tokens: 2500,
    response_format: { type: "json_object" },
  });

  const raw = completion.choices[0].message.content ?? "";
  console.log("Raw Groq response (summarize):", raw.slice(0, 500));

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON found in Groq response");
    data = JSON.parse(match[0]) as Record<string, unknown>;
  }
  return data;
}

function getRatingQuality(r: Record<string, unknown>): number | null {
  const qr = r.qualityRating ?? r.helpfulRating;
  return typeof qr === "number" ? qr : null;
}

function computeRatingBreakdown(ratings: Record<string, unknown>[]) {
  const bucketed = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: ratings.filter((r) => {
      const qr = getRatingQuality(r);
      return qr !== null && Math.round(qr) === star;
    }).length,
  }));
  const total = bucketed.reduce((sum, b) => sum + b.count, 0);
  if (total === 0) return { fiveStars: 0, fourStars: 0, threeStars: 0, twoStars: 0, oneStar: 0 };
  const pct = (n: number) => Math.round((n / total) * 100);
  return {
    fiveStars: pct(bucketed[0].count),
    fourStars: pct(bucketed[1].count),
    threeStars: pct(bucketed[2].count),
    twoStars: pct(bucketed[3].count),
    oneStar: pct(bucketed[4].count),
  };
}

// Keywords to derive tags from review text when RMP tags are generic
const TAG_PATTERNS: { tag: string; keywords: string[] }[] = [
  { tag: "Clear Explanations", keywords: ["clear", "explains well", "easy to understand", "straightforward"] },
  { tag: "Tough Grader", keywords: ["tough grader", "hard grader", "strict", "harsh", "curved", "difficult grader"] },
  { tag: "Lots of Homework", keywords: ["homework", "assignments", "a lot of work", "heavy workload"] },
  { tag: "Attendance Mandatory", keywords: ["attendance", "must attend", "takes attendance", "participation"] },
  { tag: "Extra Credit", keywords: ["extra credit", "bonus"] },
  { tag: "Test Heavy", keywords: ["tests", "exams", "quizzes", "midterms", "finals"] },
  { tag: "Group Projects", keywords: ["group project", "group work", "team project"] },
  { tag: "Inspirational", keywords: ["inspiring", "passionate", "enthusiastic", "motivating"] },
  { tag: "Helpful Outside Class", keywords: ["office hours", "available", "approachable", "responds to email"] },
  { tag: "Caring", keywords: ["caring", "kind", "supportive", "understanding", "nice professor"] },
  { tag: "Lecture Heavy", keywords: ["lectures", "lecture notes", "slides", "powerpoint"] },
  { tag: "Skip if Possible", keywords: ["avoid", "skip", "wouldn't recommend", "do not take"] },
];

function deriveTagsFromComments(comments: string[]): string[] {
  const allText = comments.join(" ").toLowerCase();
  const found: string[] = [];
  for (const { tag, keywords } of TAG_PATTERNS) {
    if (keywords.some((kw) => allText.includes(kw))) {
      found.push(tag);
      if (found.length >= 5) break;
    }
  }
  return found;
}

const COMPLAINT_PATTERNS: { label: string; keywords: string[] }[] = [
  { label: "Harsh Grader",        keywords: ["harsh grader", "hard grader", "tough grader", "strict grader", "unfair grade", "grades harshly"] },
  { label: "Unclear Teaching",    keywords: ["doesn't explain", "hard to understand", "confusing", "unclear", "doesn't make sense", "lost in class"] },
  { label: "Hard Exams",          keywords: ["hard exam", "difficult exam", "brutal exam", "impossible test", "unfair test", "hard test", "hard midterm", "hard final"] },
  { label: "Dismissive Attitude", keywords: ["rude", "condescending", "dismissive", "laugh at", "makes you feel dumb", "embarrass", "unhelpful attitude"] },
  { label: "Heavy Workload",      keywords: ["too much homework", "a lot of work", "heavy workload", "tons of assignments", "too many assignments"] },
  { label: "Boring Lectures",     keywords: ["boring", "monotone", "dull lecture", "reads off slides", "put me to sleep"] },
  { label: "Poor Communication",  keywords: ["doesn't respond", "hard to reach", "never replies", "unavailable", "no office hours"] },
  { label: "Disorganized",        keywords: ["disorganized", "unorganized", "unprepared", "all over the place", "no structure"] },
  { label: "Strict Attendance",   keywords: ["attendance mandatory", "penalizes absence", "marks you down", "strict about attendance"] },
  { label: "Curve Dependent",     keywords: ["fails everyone", "class average low", "no curve", "everyone fails", "brutal curve"] },
  { label: "Slow Feedback",       keywords: ["late grades", "doesn't return", "slow grader", "takes forever to grade", "no feedback"] },
];

function classifyComplaint(comment: string): string {
  if (!comment || comment.length < 5) return "Negative Review";
  const lower = comment.toLowerCase();
  for (const { label, keywords } of COMPLAINT_PATTERNS) {
    if (keywords.some((kw) => lower.includes(kw))) return label;
  }
  // Fallback: detect broad sentiment categories
  if (/rude|mean|horrible|awful|terrible|worst/.test(lower)) return "Poor Attitude";
  if (/hard|difficult|tough|brutal|impossible/.test(lower)) return "Very Difficult";
  if (/boring|dull|monotone|sleep/.test(lower)) return "Unengaging";
  if (/unfair|bias|arbitrary|inconsistent/.test(lower)) return "Unfair Grading";
  return "Low Rating";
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
  // Filter out generic "Reviewed" placeholder tags from RMP
  const realTags = teacher.teacherRatingTags
    .filter((t) => t.tagName && t.tagName.toLowerCase() !== "reviewed")
    .sort((a, b) => b.tagCount - a.tagCount)
    .slice(0, 5)
    .map((t) => t.tagName);

  const allComments = ratings
    .map((r) => r.comment as string)
    .filter((c) => c && c.length > 20);

  // If RMP didn't give us real tags, derive them from review text
  const tags = realTags.length >= 2
    ? realTags
    : deriveTagsFromComments(allComments);

  const goodReviews = ratings.filter((r) => { const qr = getRatingQuality(r); return qr !== null && qr >= 4; });
  const badReviews = ratings.filter((r) => { const qr = getRatingQuality(r); return qr !== null && qr <= 2; });

  const positiveComments = goodReviews.map((r) => r.comment as string).filter(Boolean);
  const negativeComments = badReviews.map((r) => r.comment as string).filter(Boolean);

  const topQuotes = allComments.slice(0, 3).map((c) => (c.length > 140 ? c.slice(0, 137) + "..." : c));
  const pros = positiveComments.slice(0, 3).map((c) => (c.length > 120 ? c.slice(0, 117) + "..." : c));
  const cons = negativeComments.slice(0, 3).map((c) => (c.length > 120 ? c.slice(0, 117) + "..." : c));

  while (pros.length < 3) pros.push("Limited feedback in this category");
  while (cons.length < 3) cons.push("Limited feedback in this category");
  while (topQuotes.length < 3) topQuotes.push("No additional quotes available");

  const positiveVoices = goodReviews.slice(0, 3).map((r) => ({
    quote: ((r.comment as string) || "").slice(0, 200),
    rating: Math.round(getRatingQuality(r) ?? 5),
    grade: (r.grade as string | null) || null,
    courseCode: (r.class as string | null) || null,
    sentiment: "positive",
  }));
  const negativeVoices = badReviews.slice(0, 3).map((r) => ({
    quote: ((r.comment as string) || "").slice(0, 200),
    rating: Math.round(getRatingQuality(r) ?? 1),
    grade: (r.grade as string | null) || null,
    courseCode: (r.class as string | null) || null,
    sentiment: "negative",
    mainComplaint: classifyComplaint((r.comment as string) || ""),
  }));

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
    positiveVoices,
    negativeVoices,
    ratingBreakdown: computeRatingBreakdown(ratings),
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

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    req.log.error("GROQ_API_KEY is not set");
    res.status(500).json({ error: "Server configuration error: GROQ_API_KEY not set" });
    return;
  }

  const groq = new Groq({ apiKey });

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
    req.log.warn({ err }, "RMP lookup failed");
  }

  // Step 2a: We have RMP data — synthesize with Groq
  if (rmpResult) {
    const { teacher, ratings } = rmpResult;

    // Split reviews by quality rating
    const goodReviews = ratings.filter((r) => { const qr = getRatingQuality(r); return qr !== null && qr >= 4; });
    const badReviews = ratings.filter((r) => { const qr = getRatingQuality(r); return qr !== null && qr <= 2; });

    const topPositiveReviews = goodReviews.slice(0, 4).map((r) => ({
      comment: (r.comment as string) || "",
      qualityRating: getRatingQuality(r) ?? 5,
      difficultyRating: r.difficultyRating ?? null,
      grade: (r.grade as string | null) ?? null,
      class: (r.class as string | null) ?? null,
      thumbsUp: r.thumbsUpTotal ?? 0,
      thumbsDown: r.thumbsDownTotal ?? 0,
      date: (r.date as string | null) ?? null,
    }));

    const topNegativeReviews = badReviews.slice(0, 4).map((r) => ({
      comment: (r.comment as string) || "",
      qualityRating: getRatingQuality(r) ?? 1,
      difficultyRating: r.difficultyRating ?? null,
      grade: (r.grade as string | null) ?? null,
      class: (r.class as string | null) ?? null,
      thumbsUp: r.thumbsUpTotal ?? 0,
      thumbsDown: r.thumbsDownTotal ?? 0,
      date: (r.date as string | null) ?? null,
    }));

    const wouldTakeAgain = teacher.wouldTakeAgainPercent === -1 ? null : teacher.wouldTakeAgainPercent;

    const courseFilter = courseCode
      ? ratings.filter((r) => {
          const c = (r.comment as string | null) ?? "";
          const cl = (r.class as string | null) ?? "";
          return c.toLowerCase().includes(courseCode.toLowerCase()) || cl.toLowerCase().includes(courseCode.toLowerCase());
        })
      : [];
    const courseComments = courseFilter.map((r) => r.comment as string).filter(Boolean).slice(0, 8).join("\n- ");

    const positiveBlock = topPositiveReviews.length > 0
      ? topPositiveReviews.map((r) => `Rating: ${r.qualityRating}/5 | Difficulty: ${r.difficultyRating ?? "?"}/5 | Grade: ${r.grade || "N/A"} | Class: ${r.class || "N/A"} | ${r.comment}`).join("\n")
      : "No positive reviews available.";

    const negativeBlock = topNegativeReviews.length > 0
      ? topNegativeReviews.map((r) => `Rating: ${r.qualityRating}/5 | Difficulty: ${r.difficultyRating ?? "?"}/5 | Grade: ${r.grade || "N/A"} | Class: ${r.class || "N/A"} | ${r.comment}`).join("\n")
      : "No negative reviews available.";

    const rmpContext =
      `Here is real data scraped from Rate My Professor for ${teacher.firstName} ${teacher.lastName} at ${teacher.school.name}:\n` +
      `Overall Rating: ${teacher.avgRating}/5.0\n` +
      `Difficulty: ${teacher.avgDifficulty}/5.0\n` +
      `Would Take Again: ${wouldTakeAgain === null ? "N/A" : wouldTakeAgain + "%"}\n` +
      `Number of Ratings: ${teacher.numRatings}\n` +
      `Department: ${teacher.department}\n` +
      `Top Tags: ${teacher.teacherRatingTags.map((t) => t.tagName).join(", ")}\n` +
      `\nPOSITIVE REVIEWS (rating 4-5):\n${positiveBlock}` +
      `\n\nNEGATIVE REVIEWS (rating 1-2):\n${negativeBlock}` +
      (courseCode && courseComments
        ? `\n\nReviews mentioning ${courseCode}:\n- ${courseComments}`
        : "");

    const courseJsonFields = courseCode
      ? `  "courseSpecificRating": <number 1.0-5.0 based on course-specific reviews, or null if no course-specific data>,
  "courseSpecificTips": [exactly 3 specific tips for students taking ${courseCode} with this professor],
  "shouldTakeCourse": {
    "verdict": "<one of: Highly Recommended | Recommended | Neutral | Avoid | Depends on your goals>",
    "reason": "<2-3 sentences explaining the verdict based on student reviews for ${courseCode}>",
    "bestFor": "<who this course+professor combo is best for>",
    "watchOut": "<biggest single warning from past students about ${courseCode} with this professor>"
  }`
      : `  "courseSpecificRating": null,
  "courseSpecificTips": null,
  "shouldTakeCourse": null`;

    const ratingBreakdown = computeRatingBreakdown(ratings);

    const prompt = `${rmpContext}

Based on ALL of these real reviews, generate the following JSON.
Use EXACTLY the numeric values provided for overallScore, difficulty, wouldTakeAgain, numRatings — do not invent different numbers.
For the cons and watchOutFor fields, specifically draw from the negative reviews.
${courseCode ? `\nThe student is asking specifically about course ${courseCode}. Analyze course-specific reviews carefully.` : ""}
${profileContext}

Return exactly this JSON (no extra fields, no markdown):
{
  "professorName": "${teacher.firstName} ${teacher.lastName}",
  "university": "${teacher.school.name}",
  "overallScore": ${teacher.avgRating},
  "difficulty": ${teacher.avgDifficulty},
  "wouldTakeAgain": ${wouldTakeAgain},
  "numRatings": ${teacher.numRatings},
  "tags": [exactly 5 short tag strings synthesized from the reviews],
  "pros": [exactly 3 concise factual bullet points about teaching strengths — describe patterns and behaviours, NOT direct student quotes],
  "cons": [exactly 3 concise factual bullet points about drawbacks — draw from negative reviews, describe patterns, NOT direct quotes],
  "studyStrategy": "2-3 sentences of practical study advice based on how students describe this professor",
  "topQuotes": [exactly 3 direct or lightly paraphrased student quotes — mix positive and negative],
  "positiveVoices": [
    exactly 3 objects from the positive reviews:
    { "quote": "lightly paraphrased quote (max 180 chars)", "rating": <number 4-5>, "grade": <string or null>, "courseCode": <string or null>, "sentiment": "positive" }
  ],
  "negativeVoices": [
    exactly 3 objects from the negative reviews (or fewer if < 3 negative reviews exist):
    { "quote": "lightly paraphrased quote (max 180 chars)", "rating": <number 1-2>, "grade": <string or null>, "courseCode": <string or null>, "sentiment": "negative", "mainComplaint": "<one short phrase e.g. 'Harsh grader', 'Exams dont match lectures', 'Unavailable outside class'>" }
  ],
  "ratingBreakdown": {
    "fiveStars": ${ratingBreakdown.fiveStars},
    "fourStars": ${ratingBreakdown.fourStars},
    "threeStars": ${ratingBreakdown.threeStars},
    "twoStars": ${ratingBreakdown.twoStars},
    "oneStar": ${ratingBreakdown.oneStar}
  },
  "noDataFound": false,
${adviceField},
${courseJsonFields}
}`;

    try {
      const data = await callGroq(groq, prompt);
      data.overallScore = teacher.avgRating;
      data.difficulty = teacher.avgDifficulty;
      data.wouldTakeAgain = wouldTakeAgain;
      data.numRatings = teacher.numRatings;
      data.noDataFound = false;
      // Ensure ratingBreakdown is always present with correct values
      data.ratingBreakdown = ratingBreakdown;
      if (!courseCode) {
        data.courseSpecificRating = null;
        data.courseSpecificTips = null;
        data.shouldTakeCourse = null;
      }
      if (!studentProfile) data.personalizedAdvice = null;
      res.json(data);
      return;
    } catch (err) {
      req.log.warn({ err }, "Groq unavailable, returning RMP-only response");
      res.json(buildRmpOnlyResponse(teacher, ratings));
      return;
    }
  }

  // Step 2b: No RMP data — ask Groq to reason from training knowledge
  const courseJsonSearch = courseCode
    ? `  "courseSpecificRating": <number 1.0-5.0 for ${courseCode} specifically, or null if no data>,
  "courseSpecificTips": [exactly 3 tips for ${courseCode} with this professor],
  "shouldTakeCourse": {
    "verdict": "Highly Recommended | Recommended | Neutral | Avoid | Depends on your goals",
    "reason": "2-3 sentences based on available data for ${courseCode}",
    "bestFor": "who this course+professor combo is best for",
    "watchOut": "biggest warning from past students"
  }`
    : `  "courseSpecificRating": null,
  "courseSpecificTips": null,
  "shouldTakeCourse": null`;

  const prompt = `Provide a professor summary for "${professorName}" at "${university}"${courseCode ? ` for course ${courseCode}` : ""} based on any knowledge you have from Rate My Professors data, Reddit, and student forums.
${profileContext}
Return ONLY a raw JSON object:
{
  "professorName": "${professorName}",
  "university": "${university}",
  "overallScore": <number 1.0-5.0 or null>,
  "difficulty": <number 1.0-5.0 or null>,
  "wouldTakeAgain": <number 0-100 or null>,
  "numRatings": <number or 0>,
  "tags": [exactly 5 short strings],
  "pros": [exactly 3 concise factual bullet points about teaching strengths — NOT direct student quotes],
  "cons": [exactly 3 concise factual bullet points about drawbacks — NOT direct student quotes],
  "studyStrategy": "2-3 sentence study tip",
  "topQuotes": [exactly 3 paraphrased student quotes — mix positive and negative],
  "positiveVoices": [
    up to 3 objects: { "quote": "paraphrased positive review (max 180 chars)", "rating": 4 or 5, "grade": null, "courseCode": null, "sentiment": "positive" }
  ],
  "negativeVoices": [
    up to 3 objects: { "quote": "paraphrased negative review (max 180 chars)", "rating": 1 or 2, "grade": null, "courseCode": null, "sentiment": "negative", "mainComplaint": "short complaint phrase" }
  ],
  "ratingBreakdown": { "fiveStars": <pct>, "fourStars": <pct>, "threeStars": <pct>, "twoStars": <pct>, "oneStar": <pct> },
  "noDataFound": <true only if you have zero information about this professor>,
${adviceField},
${courseJsonSearch}
}`;

  try {
    const data = await callGroq(groq, prompt);
    if (!courseCode) {
      data.courseSpecificRating = null;
      data.courseSpecificTips = null;
      data.shouldTakeCourse = null;
    }
    if (!studentProfile) data.personalizedAdvice = null;
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Groq call failed for summarize");
    res.status(500).json({ error: "Failed to summarize professor. Please try again in a moment." });
  }
});

export default router;

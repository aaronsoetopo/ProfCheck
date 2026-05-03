import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router = Router();

const RMP_URL = "https://www.ratemyprofessors.com/graphql";

const RMP_HEADERS = {
  Authorization: "Basic dGVzdDp0ZXN0",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/87.0.4280.88 Safari/537.36",
  "Content-Type": "application/json",
};

async function rmpPost(body: object): Promise<unknown> {
  const res = await fetch(RMP_URL, {
    method: "POST",
    headers: RMP_HEADERS,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`RMP HTTP ${res.status}`);
  return res.json();
}

// Step 1: Find a school by name — returns { id, legacyId, name } or null
async function searchSchool(universityName: string) {
  const data = (await rmpPost({
    query:
      "query NewSearchSchoolsQuery($query: SchoolSearchQuery!) {newSearch {schools(query: $query) {edges {node {id legacyId name city state}}}}}",
    variables: { query: { text: universityName } },
  })) as { data?: { newSearch?: { schools?: { edges?: { node: { id: string; legacyId: number; name: string; city: string; state: string } }[] } } } };
  const edges = data?.data?.newSearch?.schools?.edges ?? [];
  return edges.length > 0 ? edges[0].node : null;
}

// Step 2: Find a teacher by name within a school — returns { id, legacyId, firstName, lastName } or null
async function searchTeacher(professorName: string, schoolGraphqlId: string) {
  const data = (await rmpPost({
    query:
      "query NewSearchTeachersQuery($query: TeacherSearchQuery!) {newSearch {teachers(query: $query) {edges {node {id legacyId firstName lastName school {name id} department}}}}}",
    variables: { query: { text: professorName, schoolID: schoolGraphqlId } },
  })) as { data?: { newSearch?: { teachers?: { edges?: { node: { id: string; legacyId: number; firstName: string; lastName: string; school: { name: string; id: string }; department: string } }[] } } } };
  const edges = data?.data?.newSearch?.teachers?.edges ?? [];
  return edges.length > 0 ? edges[0].node : null;
}

// Step 3: Get full professor stats using legacyId (mirrors Nobelz professor.py)
async function getProfessorStats(legacyId: number) {
  const encodedId = Buffer.from(`Teacher-${legacyId}`).toString("base64");
  const data = (await rmpPost({
    query:
      "query RatingsListQuery($id: ID!) {node(id: $id) {... on Teacher {school {id name} courseCodes {courseName courseCount} firstName lastName numRatings avgDifficulty avgRating department wouldTakeAgainPercent}}}",
    variables: { id: encodedId },
  })) as { data?: { node?: Record<string, unknown> } };
  return data?.data?.node ?? null;
}

// Step 4: Get individual ratings/comments (mirrors Nobelz ratingsquery.json)
async function getProfessorRatings(legacyId: number, count: number) {
  const encodedId = Buffer.from(`Teacher-${legacyId}`).toString("base64");
  const data = (await rmpPost({
    query:
      "query RatingsListQuery($count: Int! $id: ID! $courseFilter: String $cursor: String) {node(id: $id) {... on Teacher {ratings(first: $count, after: $cursor, courseFilter: $courseFilter) {edges {node {comment date class helpfulRating difficultyRating attendanceMandatory wouldTakeAgain grade ratingTags thumbsUpTotal thumbsDownTotal}}}}}}",
    variables: { id: encodedId, count: Math.min(count, 20) },
  })) as { data?: { node?: { ratings?: { edges?: { node: Record<string, unknown> }[] } } } };
  return data?.data?.node?.ratings?.edges?.map((e) => e.node) ?? [];
}

export async function fetchRmpData(
  professorName: string,
  university: string,
): Promise<{ stats: Record<string, unknown>; ratings: Record<string, unknown>[] } | null> {
  const school = await searchSchool(university);
  if (!school) return null;

  const teacher = await searchTeacher(professorName, school.id);
  if (!teacher) return null;

  const stats = await getProfessorStats(teacher.legacyId);
  if (!stats || (stats.numRatings as number) === 0) return null;

  const ratings = await getProfessorRatings(teacher.legacyId, (stats.numRatings as number));

  return { stats, ratings };
}

async function geminiGoogleSearchFallback(
  professorName: string,
  university: string,
  apiKey: string,
): Promise<Record<string, unknown>> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: "gemini-2.0-flash",
    tools: [{ googleSearch: {} }],
  } as Parameters<typeof genAI.getGenerativeModel>[0]);

  const prompt = `
    Search the web for student reviews of professor "${professorName}" 
    at "${university}". Search these sources in order:
    1. site:ratemyprofessors.com "${professorName}" "${university}"
    2. Reddit reviews of "${professorName}" professor
    3. Any student forum or course review site

    Based on all reviews found, return ONLY a raw JSON object 
    with NO markdown, no backticks, no explanation. Just JSON:
    {
      "professorName": string,
      "university": string,
      "overallScore": number (1.0-5.0),
      "difficulty": number (1.0-5.0),
      "wouldTakeAgainPercent": number (0-100),
      "numRatings": number,
      "tags": [exactly 5 short strings],
      "pros": [exactly 3 strings],
      "cons": [exactly 3 strings],
      "studyStrategy": string (2-3 sentences of advice),
      "topQuotes": [exactly 3 paraphrased student quotes],
      "noDataFound": boolean (true only if zero reviews found)
    }
  `;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const clean = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const jsonMatch = clean.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("No JSON found in Gemini response");
  return JSON.parse(jsonMatch[0]) as Record<string, unknown>;
}

router.post("/search-professor", async (req, res) => {
  const { professorName, university } = req.body as {
    professorName?: string;
    university?: string;
  };

  if (!professorName || !university) {
    res.status(400).json({ error: "professorName and university are required" });
    return;
  }

  const geminiKey = process.env.GEMINI_API_KEY;

  try {
    req.log.info({ professorName, university }, "Searching RMP via GraphQL");
    const rmpData = await fetchRmpData(professorName, university);

    if (!rmpData) throw new Error("Professor not found on RMP");

    req.log.info({ numRatings: rmpData.stats.numRatings }, "RMP data fetched");
    res.json({ source: "rmp", ...rmpData.stats, ratings: rmpData.ratings });
  } catch (err) {
    req.log.warn({ err }, "RMP GraphQL lookup failed, falling back to Gemini");

    if (!geminiKey) {
      res.status(500).json({ error: "RMP lookup failed and GEMINI_API_KEY not set" });
      return;
    }

    try {
      const fallback = await geminiGoogleSearchFallback(professorName, university, geminiKey);
      res.json({ source: "gemini", ...fallback });
    } catch (geminiErr) {
      req.log.error({ err: geminiErr }, "Gemini fallback also failed");
      res.status(500).json({ error: "Both RMP and Gemini fallback failed" });
    }
  }
});

export default router;

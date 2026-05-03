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

type TeacherNode = {
  id: string;
  legacyId: number;
  firstName: string;
  lastName: string;
  department: string;
  avgRating: number;
  avgDifficulty: number;
  wouldTakeAgainPercent: number;
  numRatings: number;
  teacherRatingTags: { tagName: string; tagCount: number }[];
  school: { id: string; name: string };
};

// Search teachers by name — returns up to 20 results with full rating fields
async function searchTeachers(text: string): Promise<TeacherNode[]> {
  const data = (await rmpPost({
    query: `query NewSearchTeachersQuery($query: TeacherSearchQuery!) {
      newSearch {
        teachers(query: $query) {
          edges {
            node {
              id legacyId firstName lastName department
              avgRating avgDifficulty wouldTakeAgainPercent numRatings
              teacherRatingTags { tagName tagCount }
              school { id name }
            }
          }
        }
      }
    }`,
    variables: { query: { text } },
  })) as {
    data?: { newSearch?: { teachers?: { edges?: { node: TeacherNode }[] } } };
  };
  return data?.data?.newSearch?.teachers?.edges?.map((e) => e.node) ?? [];
}

// Fetch individual student comments using the teacher's GraphQL id
async function fetchRatings(teacherId: string, count: number): Promise<Record<string, unknown>[]> {
  const data = (await rmpPost({
    query: `query RatingsListQuery($count: Int! $id: ID!) {
      node(id: $id) {
        ... on Teacher {
          ratings(first: $count) {
            edges {
              node { comment date class helpfulRating difficultyRating wouldTakeAgain grade ratingTags }
            }
          }
        }
      }
    }`,
    variables: { id: teacherId, count: Math.min(count, 20) },
  })) as {
    data?: { node?: { ratings?: { edges?: { node: Record<string, unknown> }[] } } };
  };
  return data?.data?.node?.ratings?.edges?.map((e) => e.node) ?? [];
}

function schoolMatches(schoolName: string, university: string): boolean {
  const s = schoolName.toLowerCase();
  const u = university.toLowerCase().trim();

  // Direct substring match (handles "MIT", "UCLA", full names, etc.)
  if (s.includes(u)) return true;

  // Acronym/abbreviation check: skip articles/prepositions when forming initials
  // e.g. "Massachusetts Institute of Technology" -> skip "of" -> "MIT"
  const STOP_WORDS = new Set(["of", "the", "and", "at", "in", "a", "an", "for", "de"]);
  if (u.length <= 7 && /^[a-z]+$/.test(u)) {
    const acronym = schoolName
      .split(/\s+/)
      .filter((w) => !STOP_WORDS.has(w.toLowerCase()))
      .map((w) => w[0]?.toLowerCase() ?? "")
      .join("");
    if (acronym === u || acronym.startsWith(u)) return true;
  }

  // Word overlap: any word ≥ 3 chars from university input appears in school name
  const words = u.split(/\s+/).filter((w) => w.length >= 3);
  return words.some((w) => s.includes(w));
}

export async function fetchRmpData(
  professorName: string,
  university: string,
): Promise<{ teacher: TeacherNode; ratings: Record<string, unknown>[] } | null> {
  // First try: search by professor name only, filter by school client-side
  let teachers = await searchTeachers(professorName);

  let match = teachers.find((t) => schoolMatches(t.school.name, university));

  // Second try: search with combined name + university for more targeted results
  if (!match) {
    teachers = await searchTeachers(`${professorName} ${university}`);
    match = teachers.find((t) => schoolMatches(t.school.name, university));
  }

  // No match found at this university — don't return a result from the wrong school
  if (!match || match.numRatings === 0) return null;

  const ratings = await fetchRatings(match.id, match.numRatings);
  return { teacher: match, ratings };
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
    Search the web for student reviews of professor "${professorName}" at "${university}".
    Search site:ratemyprofessors.com, Reddit, and any student forums.
    Return ONLY a raw JSON object with NO markdown, no backticks:
    {
      "professorName": string, "university": string,
      "overallScore": number (1.0-5.0), "difficulty": number (1.0-5.0),
      "wouldTakeAgainPercent": number (0-100), "numRatings": number,
      "tags": [exactly 5 short strings], "pros": [exactly 3 strings],
      "cons": [exactly 3 strings], "studyStrategy": string,
      "topQuotes": [exactly 3 paraphrased student quotes],
      "noDataFound": boolean
    }
  `;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const clean = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const jsonMatch = clean.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("No JSON found in Gemini response");
  return JSON.parse(jsonMatch[0]) as Record<string, unknown>;
}

router.get("/autocomplete", async (req, res) => {
  const q = ((req.query.q as string) ?? "").trim();
  if (q.length < 2) { res.json([]); return; }
  try {
    const teachers = await searchTeachers(q);
    res.json(
      teachers.slice(0, 8).map((t) => ({
        name: `${t.firstName} ${t.lastName}`,
        school: t.school.name,
        rating: t.avgRating,
        numRatings: t.numRatings,
      })),
    );
  } catch {
    res.json([]);
  }
});

router.post("/search-professor", async (req, res) => {
  const { professorName, university } = req.body as {
    professorName?: string;
    university?: string;
  };

  if (!professorName || !university) {
    res.status(400).json({ error: "professorName and university are required" });
    return;
  }

  try {
    req.log.info({ professorName, university }, "Searching RMP GraphQL");
    const rmpData = await fetchRmpData(professorName, university);
    if (!rmpData) throw new Error("Professor not found on RMP");

    req.log.info({ numRatings: rmpData.teacher.numRatings, school: rmpData.teacher.school.name }, "RMP match found");
    res.json({ source: "rmp", ...rmpData.teacher, ratings: rmpData.ratings });
  } catch (err) {
    req.log.warn({ err }, "RMP lookup failed, falling back to Gemini");
    const geminiKey = process.env.GEMINI_API_KEY;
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

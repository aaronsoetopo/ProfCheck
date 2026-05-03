import { Router } from "express";
import { callGemini, parseResponse } from "../lib/gemini";

const router = Router();

const RMP_GRAPHQL_URL = "https://www.ratemyprofessors.com/graphql";

const RMP_HEADERS = {
  "Content-Type": "application/json",
  Authorization: "Basic dGVzdDp0ZXN0",
  "User-Agent": "Mozilla/5.0",
  Referer: "https://www.ratemyprofessors.com/",
  Origin: "https://www.ratemyprofessors.com",
};

type RmpNode = Record<string, unknown>;

function buildQuery(text: string) {
  return {
    query: `
      query {
        newSearch {
          teachers(query: { text: "${text}" }, first: 5) {
            edges {
              node {
                id
                firstName
                lastName
                avgRating
                avgDifficulty
                wouldTakeAgainPercent
                numRatings
                school { name }
                teacherRatingTags { tagName tagCount }
                ratings(first: 8) {
                  edges {
                    node { comment qualityRating difficultyRatingRounded }
                  }
                }
              }
            }
          }
        }
      }
    `,
  };
}

function schoolContainsUniversity(schoolName: string, university: string): boolean {
  const schoolLower = schoolName.toLowerCase();
  const words = university.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  return words.some((word) => schoolLower.includes(word));
}

export async function fetchRmpProfessor(
  professorName: string,
  university: string,
): Promise<RmpNode | null> {
  const searchText = `${professorName} ${university}`;
  console.log(`[RMP] Fetching: "${searchText}"`);

  const response = await fetch(RMP_GRAPHQL_URL, {
    method: "POST",
    headers: RMP_HEADERS,
    body: JSON.stringify(buildQuery(searchText)),
  });

  console.log(`[RMP] HTTP status: ${response.status}`);

  if (!response.ok) {
    const body = await response.text();
    console.log(`[RMP] Error body: ${body}`);
    throw new Error(`RMP responded with ${response.status}`);
  }

  const json = (await response.json()) as {
    data?: {
      newSearch?: {
        teachers?: { edges?: { node: RmpNode }[] };
      };
    };
    errors?: { message: string }[];
  };

  console.log(`[RMP] GraphQL errors: ${JSON.stringify(json.errors ?? [])}`);

  if (json.errors?.length) {
    throw new Error(`RMP GraphQL errors: ${json.errors.map((e) => e.message).join(", ")}`);
  }

  const edges = json?.data?.newSearch?.teachers?.edges ?? [];
  console.log(`[RMP] Found ${edges.length} result(s)`);

  if (edges.length === 0) return null;

  // Try to find a node whose school name matches the university input
  const matched = edges.find((e) => {
    const school = (e.node.school as { name?: string } | null)?.name ?? "";
    const match = schoolContainsUniversity(school, university);
    console.log(`[RMP] Checking school "${school}" against "${university}": ${match}`);
    return match;
  });

  const best = matched ?? edges[0];
  console.log(`[RMP] Selected: ${JSON.stringify({ firstName: best.node.firstName, lastName: best.node.lastName, school: best.node.school, numRatings: best.node.numRatings })}`);

  const numRatings = typeof best.node.numRatings === "number" ? best.node.numRatings : 0;
  if (numRatings === 0) {
    console.log(`[RMP] numRatings is 0, will fall back`);
    return null;
  }

  return best.node;
}

async function geminiFallback(
  professorName: string,
  university: string,
  apiKey: string,
): Promise<RmpNode> {
  console.log(`[Gemini] Falling back to Gemini for "${professorName}" at "${university}"`);
  const prompt =
    `Search ratemyprofessors.com and Reddit for reviews of professor ${professorName} at ${university}. ` +
    `Return JSON with: overallScore, difficulty, wouldTakeAgainPercent, tags (5 items), pros (3 items), cons (3 items), studyStrategy, topQuotes (3 items).`;
  const text = await callGemini(apiKey, prompt);
  console.log(`[Gemini] Raw response: ${text.slice(0, 300)}`);
  return parseResponse(text);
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

  const apiKey = process.env.GEMINI_API_KEY;

  let rmpNode: RmpNode | null = null;
  let rmpFailed = false;

  try {
    rmpNode = await fetchRmpProfessor(professorName, university);
  } catch (err) {
    console.log(`[RMP] GraphQL call failed: ${String(err)}`);
    rmpFailed = true;
  }

  // Fall back to Gemini if RMP failed, returned nothing, or numRatings === 0
  if (!rmpNode) {
    console.log(`[RMP] No usable result (failed=${rmpFailed}), triggering Gemini fallback`);
    if (!apiKey) {
      req.log.error("GEMINI_API_KEY is not set");
      res.status(500).json({ error: "No RMP data and GEMINI_API_KEY not set" });
      return;
    }
    try {
      const geminiData = await geminiFallback(professorName, university, apiKey);
      res.json({ source: "gemini", ...geminiData });
      return;
    } catch (err) {
      req.log.error({ err }, "Gemini fallback failed");
      res.status(500).json({ error: "Search failed: both RMP and Gemini are unavailable" });
      return;
    }
  }

  console.log(`[RMP] Returning RMP node`);
  res.json({ source: "rmp", ...rmpNode });
});

export default router;

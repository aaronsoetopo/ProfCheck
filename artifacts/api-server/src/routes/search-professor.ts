import { Router } from "express";

const router = Router();

const RMP_GRAPHQL_URL = "https://www.ratemyprofessors.com/graphql";

const STRIP_SUFFIXES = [
  "university",
  "college",
  "institute",
  "institution",
  "school",
  "of technology",
  "of science",
  "of arts",
];

function fuzzyUniversityTokens(university: string): string[] {
  const base = university.trim();
  const lower = base.toLowerCase();

  // Build a stripped version with common suffixes removed
  let stripped = lower;
  for (const suffix of STRIP_SUFFIXES) {
    stripped = stripped.replace(new RegExp(`\\b${suffix}\\b`, "g"), "").trim();
  }
  // Remove trailing commas, dashes, whitespace
  stripped = stripped.replace(/[,\-]+$/, "").trim();

  const variants = new Set<string>();
  variants.add(base);
  if (stripped && stripped !== lower) {
    variants.add(stripped);
  }

  // Also add first two significant words as a short form (e.g. "Cal Poly")
  const words = stripped.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    variants.add(words.slice(0, 2).join(" "));
  }

  return [...variants];
}

function schoolMatches(schoolName: string, university: string): boolean {
  const schoolLower = schoolName.toLowerCase();
  const tokens = fuzzyUniversityTokens(university);
  return tokens.some((token) => schoolLower.includes(token.toLowerCase()));
}

const buildQuery = (professorName: string, schoolName: string) => ({
  query: `
    query {
      newSearch {
        teachers(query: { text: "${professorName}", schoolName: "${schoolName}" }) {
          edges {
            node {
              firstName
              lastName
              school { name }
              avgRating
              avgDifficulty
              wouldTakeAgainPercent
              numRatings
              teacherRatingTags { tagName tagCount }
              ratings(first: 10) {
                edges {
                  node {
                    comment
                    qualityRating
                    difficultyRatingRounded
                    class
                  }
                }
              }
            }
          }
        }
      }
    }
  `,
});

const RMP_HEADERS = {
  "Content-Type": "application/json",
  Authorization: "Basic dGVzdDp0ZXN0",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Origin: "https://www.ratemyprofessors.com",
  Referer: "https://www.ratemyprofessors.com/",
  Accept: "application/json",
  "Accept-Language": "en-US,en;q=0.9",
};

type RmpNode = Record<string, unknown>;

async function queryRmp(professorName: string, schoolName: string): Promise<RmpNode[]> {
  const response = await fetch(RMP_GRAPHQL_URL, {
    method: "POST",
    headers: RMP_HEADERS,
    body: JSON.stringify(buildQuery(professorName, schoolName)),
  });

  if (!response.ok) {
    throw new Error(`RMP responded with ${response.status}: ${await response.text()}`);
  }

  const json = (await response.json()) as {
    data?: {
      newSearch?: {
        teachers?: { edges?: { node: RmpNode }[] };
      };
    };
    errors?: { message: string }[];
  };

  if (json.errors?.length) {
    throw new Error(`RMP GraphQL errors: ${json.errors.map((e) => e.message).join(", ")}`);
  }

  return json?.data?.newSearch?.teachers?.edges?.map((e) => e.node) ?? [];
}

export async function fetchRmpProfessor(
  professorName: string,
  university: string,
): Promise<RmpNode | null> {
  const searchVariants = fuzzyUniversityTokens(university);

  let allNodes: RmpNode[] = [];

  // Try each university variant, stop as soon as we get results
  for (const variant of searchVariants) {
    try {
      const nodes = await queryRmp(professorName, variant);
      if (nodes.length > 0) {
        allNodes = nodes;
        break;
      }
    } catch {
      // Try next variant
    }
  }

  if (allNodes.length === 0) return null;

  // Prefer a node whose school name contains the university input
  const matched = allNodes.find((node) => {
    const school = (node.school as { name?: string } | null)?.name ?? "";
    return schoolMatches(school, university);
  });

  const best = matched ?? allNodes[0];
  const numRatings = typeof best.numRatings === "number" ? best.numRatings : 0;
  if (numRatings === 0) return null;

  return best;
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

  try {
    const node = await fetchRmpProfessor(professorName, university);
    if (!node) {
      res.status(404).json({ error: "Professor not found on Rate My Professors" });
      return;
    }
    res.json(node);
  } catch (err) {
    req.log.error({ err }, "RMP GraphQL error");
    res.status(500).json({ error: "Failed to query Rate My Professors" });
  }
});

export default router;

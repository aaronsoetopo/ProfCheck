import { Router } from "express";

const router = Router();

const RMP_GRAPHQL_URL = "https://www.ratemyprofessors.com/graphql";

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

export async function fetchRmpProfessor(
  professorName: string,
  university: string,
): Promise<Record<string, unknown> | null> {
  const response = await fetch(RMP_GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic dGVzdDp0ZXN0",
      Origin: "https://www.ratemyprofessors.com",
      Referer: "https://www.ratemyprofessors.com/",
    },
    body: JSON.stringify(buildQuery(professorName, university)),
  });

  if (!response.ok) {
    throw new Error(`RMP responded with ${response.status}`);
  }

  const json = (await response.json()) as {
    data?: {
      newSearch?: {
        teachers?: {
          edges?: { node: Record<string, unknown> }[];
        };
      };
    };
  };

  const edges = json?.data?.newSearch?.teachers?.edges ?? [];
  if (edges.length === 0) return null;

  const node = edges[0].node;
  const numRatings = typeof node.numRatings === "number" ? node.numRatings : 0;
  if (numRatings === 0) return null;

  return node;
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

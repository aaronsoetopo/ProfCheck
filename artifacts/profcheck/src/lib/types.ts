import type { ProfessorSummary } from "@workspace/api-client-react";

export interface StudentProfile {
  goals: string[];
  learningStyle: string[];
  concern: string;
  major: string;
}

export const EMPTY_PROFILE: StudentProfile = { goals: [], learningStyle: [], concern: "", major: "" };

export const GOALS = [
  "I want an easy A / high GPA",
  "I want to actually learn the material deeply",
  "I'm a first-time student in this subject",
  "I'm an advanced student / taken similar courses",
  "I'm balancing heavy workload (job, other hard classes)",
];

export const LEARNING_STYLES = [
  "I learn best from lectures",
  "I prefer hands-on projects and labs",
  "I need lots of feedback on my work",
  "I study better solo",
  "I prefer group work and discussion",
];

export const CONCERNS = [
  "Just exploring options",
  "Somewhat concerned about passing",
  "Very worried — this is a required course I must pass",
  "This course affects my GPA significantly",
];

export interface StudentVoice {
  quote: string;
  rating: number;
  grade?: string | null;
  courseCode?: string | null;
  sentiment: "positive" | "negative";
}

export interface NegativeVoice extends StudentVoice {
  mainComplaint?: string | null;
}

export interface RatingBreakdown {
  fiveStars: number;
  fourStars: number;
  threeStars: number;
  twoStars: number;
  oneStar: number;
}

export type ProfData = ProfessorSummary & {
  professorName?: string;
  university?: string;
  numRatings?: number;
  noDataFound?: boolean;
  personalizedAdvice?: string | null;
  courseSpecificRating?: number | null;
  courseSpecificTips?: string[] | null;
  studyStrategy?: string;
  shouldTakeCourse?: {
    verdict: string;
    reason: string;
    bestFor: string;
    watchOut: string;
  } | null;
  positiveVoices?: StudentVoice[] | null;
  negativeVoices?: NegativeVoice[] | null;
  ratingBreakdown?: RatingBreakdown | null;
};

export interface ProfQuery {
  name: string;
  uni: string;
  course?: string;
}

export function profilePayload(p: StudentProfile): Record<string, unknown> | undefined {
  const goals = p.goals ?? [];
  const styles = p.learningStyle ?? [];
  if (!goals.length && !p.concern && !p.major && !styles.length) return undefined;
  return {
    goal: goals.length ? goals.join(", ") : undefined,
    learningStyle: styles.length ? styles : undefined,
    concern: p.concern || undefined,
    major: p.major || undefined,
  };
}

export function isNoData(data: { noDataFound?: boolean; overallScore?: number | null } | undefined): boolean {
  if (!data) return false;
  return data.noDataFound === true || data.overallScore == null || data.overallScore === 0;
}

export const STATUS_MESSAGES = [
  "Searching Rate My Professors…",
  "Scanning Reddit threads…",
  "Reading student reviews…",
  "Analyzing sentiment…",
  "Building your summary…",
];

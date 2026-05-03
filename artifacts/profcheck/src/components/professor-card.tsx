import { useEffect, useState } from "react";
import { CheckCircle, XCircle, Lightbulb, Quote, Hash, ThumbsUp, ThumbsDown, Minus, AlertTriangle, Target, Sparkles } from "lucide-react";
import type { ProfessorSummary } from "@workspace/api-client-react";

const R = 72;
const CX = 100;
const CY = 100;
const CIRCUMFERENCE = 2 * Math.PI * R;
const TRACK_RATIO = 0.75;
const TRACK_LEN = CIRCUMFERENCE * TRACK_RATIO;
const GAP_LEN = CIRCUMFERENCE - TRACK_LEN;

function scoreColor(score: number): string {
  if (score >= 4) return "#22c55e";
  if (score >= 3) return "#f59e0b";
  return "#ef4444";
}

function ScoreDial({ score }: { score: number }) {
  const [animated, setAnimated] = useState(false);
  const fillLen = (score / 5) * TRACK_LEN;
  const targetOffset = TRACK_LEN - fillLen;

  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimated(true));
    return () => cancelAnimationFrame(id);
  }, [score]);

  const color = scoreColor(score);

  return (
    <div className="relative flex items-center justify-center w-[120px] h-[120px] sm:w-[160px] sm:h-[160px]">
      <svg viewBox="0 0 200 200" width="100%" height="100%">
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="#e2e8f0" strokeWidth={14}
          strokeDasharray={`${TRACK_LEN} ${GAP_LEN}`} strokeLinecap="round"
          transform={`rotate(-225, ${CX}, ${CY})`} />
        <circle cx={CX} cy={CY} r={R} fill="none" stroke={color} strokeWidth={14}
          strokeDasharray={`${TRACK_LEN} ${GAP_LEN}`}
          strokeDashoffset={animated ? targetOffset : TRACK_LEN}
          strokeLinecap="round" transform={`rotate(-225, ${CX}, ${CY})`}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(.4,0,.2,1)" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-serif font-bold leading-none text-[28px] sm:text-[38px]" style={{ color }}>
          {score.toFixed(1)}
        </span>
        <span className="text-[10px] sm:text-xs font-medium text-muted-foreground mt-0.5">out of 5</span>
      </div>
    </div>
  );
}

function MetricPill({ label, value, color = "default" }: {
  label: string;
  value: string;
  color?: "default" | "amber" | "blue" | "green" | "purple";
}) {
  const colorMap = {
    default: "bg-slate-100 text-slate-800",
    amber: "bg-amber-50 text-amber-800 border border-amber-200",
    blue: "bg-blue-50 text-blue-800 border border-blue-200",
    green: "bg-green-50 text-green-800 border border-green-200",
    purple: "bg-purple-50 text-purple-800 border border-purple-200",
  };
  return (
    <div className={`flex flex-col items-center px-3 sm:px-5 py-2 sm:py-3 rounded-2xl ${colorMap[color]}`}>
      <span className="text-base sm:text-xl font-bold leading-none">{value}</span>
      <span className="text-[10px] sm:text-xs font-medium mt-1 opacity-70 uppercase tracking-wide">{label}</span>
    </div>
  );
}

const VERDICT_CONFIG: Record<string, { icon: React.ReactNode; classes: string }> = {
  "Highly Recommended": { icon: <ThumbsUp className="w-4 h-4" />, classes: "bg-green-100 text-green-800 border-green-300" },
  "Recommended": { icon: <ThumbsUp className="w-4 h-4" />, classes: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  "Neutral": { icon: <Minus className="w-4 h-4" />, classes: "bg-slate-100 text-slate-700 border-slate-300" },
  "Avoid": { icon: <ThumbsDown className="w-4 h-4" />, classes: "bg-red-100 text-red-800 border-red-300" },
  "Depends on your goals": { icon: <Minus className="w-4 h-4" />, classes: "bg-amber-100 text-amber-800 border-amber-300" },
};

interface ProfessorCardProps {
  data: ProfessorSummary & {
    professorName?: string;
    university?: string;
    numRatings?: number;
    noDataFound?: boolean;
    personalizedAdvice?: string | null;
    courseSpecificRating?: number | null;
    courseSpecificTips?: string[] | null;
    shouldTakeCourse?: {
      verdict: string;
      reason: string;
      bestFor: string;
      watchOut: string;
    } | null;
  };
}

export default function ProfessorCard({ data }: ProfessorCardProps) {
  const hasCourseData = !!(
    data.courseSpecificRating != null ||
    (data.courseSpecificTips && data.courseSpecificTips.length > 0) ||
    data.shouldTakeCourse
  );
  const verdictCfg = data.shouldTakeCourse
    ? (VERDICT_CONFIG[data.shouldTakeCourse.verdict] ?? VERDICT_CONFIG["Neutral"])
    : null;

  return (
    <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto">
      {/* Personalized advice */}
      {data.personalizedAdvice && (
        <div className="rounded-2xl border-2 border-violet-200 bg-gradient-to-br from-violet-50 to-purple-50 p-4 sm:p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-violet-600 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-widest text-violet-700">✦ Personalized for you</span>
          </div>
          <p className="text-sm text-violet-900/85 leading-relaxed">{data.personalizedAdvice}</p>
        </div>
      )}

      {/* Header */}
      {(data.professorName || data.university) && (
        <div className="text-center pb-1 sm:pb-2">
          {data.professorName && (
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-foreground leading-tight">
              {data.professorName}
            </h2>
          )}
          {data.university && (
            <p className="text-muted-foreground text-sm sm:text-base mt-1">{data.university}</p>
          )}
        </div>
      )}

      {/* Score + Metrics row */}
      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8 bg-card border rounded-2xl p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col items-center gap-1 sm:gap-2 shrink-0">
          <ScoreDial score={data.overallScore} />
          <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Overall Rating
          </span>
        </div>

        <div className="hidden sm:block w-px h-32 bg-border" />

        <div className="flex-1 w-full space-y-3 sm:space-y-5">
          <div className="flex flex-wrap gap-2 sm:gap-3 justify-center sm:justify-start">
            <MetricPill label="Difficulty" value={`${data.difficulty.toFixed(1)}/5`} color="amber" />
            <MetricPill
              label="Would Take Again"
              value={data.wouldTakeAgain != null ? `${Math.round(data.wouldTakeAgain)}%` : "N/A"}
              color="blue"
            />
            <MetricPill
              label="Total Reviews"
              value={data.numRatings != null ? data.numRatings.toString() : `${data.tags.length} tags`}
            />
            {data.courseSpecificRating != null && (
              <MetricPill
                label="Course Rating"
                value={`${data.courseSpecificRating.toFixed(1)}/5`}
                color="purple"
              />
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {data.tags.map((tag: string, i: number) => (
              <span key={i} className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-semibold bg-secondary/15 text-secondary-foreground border border-secondary/30">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* shouldTakeCourse verdict card */}
      {data.shouldTakeCourse && verdictCfg && (
        <div className="rounded-2xl border-2 bg-card p-4 sm:p-5 space-y-4 shadow-sm" style={{ borderColor: "currentColor" }}>
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border font-semibold text-sm ${verdictCfg.classes}`}>
            {verdictCfg.icon}
            {data.shouldTakeCourse.verdict}
          </div>

          <p className="text-foreground/80 text-sm leading-relaxed">{data.shouldTakeCourse.reason}</p>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="flex gap-2.5 items-start">
              <Target className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">Best For</p>
                <p className="text-sm text-foreground/80">{data.shouldTakeCourse.bestFor}</p>
              </div>
            </div>
            <div className="flex gap-2.5 items-start">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">Watch Out</p>
                <p className="text-sm text-foreground/80">{data.shouldTakeCourse.watchOut}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Course-specific tips */}
      {data.courseSpecificTips && data.courseSpecificTips.length > 0 && (
        <div className="rounded-2xl border border-purple-200 bg-purple-50 p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-3">
            <Hash className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 shrink-0" />
            <h3 className="font-semibold text-purple-900 text-xs sm:text-sm uppercase tracking-wider">
              Course-Specific Tips
            </h3>
          </div>
          <ul className="space-y-2 sm:space-y-3">
            {data.courseSpecificTips.map((tip, i) => (
              <li key={i} className="flex gap-2 sm:gap-3 items-start">
                <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-purple-500 shrink-0 mt-0.5" />
                <span className="text-purple-900/80 text-xs sm:text-sm leading-relaxed">{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Pros & Cons */}
      <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="bg-green-50 border border-green-100 rounded-2xl p-4 sm:p-5">
          <h3 className="font-semibold text-green-800 text-xs sm:text-sm uppercase tracking-wider mb-3 sm:mb-4">
            The Good
          </h3>
          <ul className="space-y-2 sm:space-y-3">
            {data.pros.map((pro, i) => (
              <li key={i} className="flex gap-2 sm:gap-3 items-start">
                <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-500 shrink-0 mt-0.5" />
                <span className="text-green-900/80 text-xs sm:text-sm leading-relaxed">{pro}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-red-50 border border-red-100 rounded-2xl p-4 sm:p-5">
          <h3 className="font-semibold text-red-800 text-xs sm:text-sm uppercase tracking-wider mb-3 sm:mb-4">
            Watch Out For
          </h3>
          <ul className="space-y-2 sm:space-y-3">
            {data.cons.map((con, i) => (
              <li key={i} className="flex gap-2 sm:gap-3 items-start">
                <XCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-500 shrink-0 mt-0.5" />
                <span className="text-red-900/80 text-xs sm:text-sm leading-relaxed">{con}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Study Strategy */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-2 sm:mb-3">
          <Lightbulb className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 shrink-0" />
          <h3 className="font-semibold text-amber-900 text-xs sm:text-sm uppercase tracking-wider">
            How to Succeed
          </h3>
        </div>
        <p className="text-amber-950/80 text-sm leading-relaxed">{data.studyStrategy}</p>
      </div>

      {/* Quote cards */}
      <div>
        <div className="flex items-center gap-2 mb-3 sm:mb-4">
          <Quote className="w-4 h-4 sm:w-5 sm:h-5 text-primary/40" />
          <h3 className="font-serif text-lg sm:text-xl font-bold text-foreground">Student Voices</h3>
        </div>
        <div className="grid sm:grid-cols-3 gap-3 sm:gap-4">
          {data.topQuotes.map((quote, i) => (
            <div
              key={i}
              className="relative rounded-2xl p-4 sm:p-5 bg-card border border-border shadow-sm overflow-hidden"
              style={{
                backgroundImage: "repeating-linear-gradient(transparent, transparent 27px, #e8e8e8 27px, #e8e8e8 28px)",
                backgroundPositionY: "36px",
              }}
            >
              <div className="absolute left-10 top-0 bottom-0 w-px bg-red-200" />
              <Quote className="w-6 h-6 sm:w-8 sm:h-8 text-primary/10 absolute top-3 right-3" />
              <p className="relative text-xs sm:text-sm leading-7 text-foreground/75 italic pl-4 font-medium">
                "{quote}"
              </p>
              <div className="absolute left-4 top-5 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-muted border border-border" />
              <div className="absolute left-4 top-14 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-muted border border-border" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

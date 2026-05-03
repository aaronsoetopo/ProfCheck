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
  if (score >= 4) return "#00D4AA";
  if (score >= 3) return "#F59E0B";
  return "#FF6B6B";
}

function scoreTopBorder(score: number): string {
  if (score >= 4) return "border-t-emerald-500";
  if (score >= 3) return "border-t-amber-500";
  return "border-t-red-500";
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
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={14}
          strokeDasharray={`${TRACK_LEN} ${GAP_LEN}`} strokeLinecap="round"
          transform={`rotate(-225, ${CX}, ${CY})`} />
        <circle cx={CX} cy={CY} r={R} fill="none" stroke={color} strokeWidth={14}
          strokeDasharray={`${TRACK_LEN} ${GAP_LEN}`}
          strokeDashoffset={animated ? targetOffset : TRACK_LEN}
          strokeLinecap="round" transform={`rotate(-225, ${CX}, ${CY})`}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(.4,0,.2,1)", filter: `drop-shadow(0 0 8px ${color}88)` }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-bold leading-none text-[28px] sm:text-[38px]" style={{ color }}>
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
    default: "bg-white/5 text-foreground border border-white/10",
    amber: "bg-amber-500/15 text-amber-300 border border-amber-500/30",
    blue: "bg-blue-500/15 text-blue-300 border border-blue-500/30",
    green: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
    purple: "bg-violet-500/15 text-violet-300 border border-violet-500/30",
  };
  return (
    <div className={`flex flex-col items-center px-3 sm:px-5 py-2 sm:py-3 rounded-2xl ${colorMap[color]}`}>
      <span className="text-base sm:text-xl font-bold leading-none">{value}</span>
      <span className="text-[10px] sm:text-xs font-medium mt-1 opacity-70 uppercase tracking-wide">{label}</span>
    </div>
  );
}

const VERDICT_CONFIG: Record<string, { icon: React.ReactNode; classes: string }> = {
  "Highly Recommended": { icon: <ThumbsUp className="w-4 h-4" />, classes: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
  "Recommended":        { icon: <ThumbsUp className="w-4 h-4" />, classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  "Neutral":            { icon: <Minus className="w-4 h-4" />,    classes: "bg-white/10 text-foreground/70 border-white/20" },
  "Avoid":              { icon: <ThumbsDown className="w-4 h-4" />, classes: "bg-red-500/20 text-red-300 border-red-500/40" },
  "Depends on your goals": { icon: <Minus className="w-4 h-4" />, classes: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
};

const QUOTE_ACCENTS = [
  { border: "border-l-violet-500", icon: "text-violet-400" },
  { border: "border-l-teal-500",   icon: "text-teal-400" },
  { border: "border-l-blue-500",   icon: "text-blue-400" },
];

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
  const verdictCfg = data.shouldTakeCourse
    ? (VERDICT_CONFIG[data.shouldTakeCourse.verdict] ?? VERDICT_CONFIG["Neutral"])
    : null;

  const topBorder = scoreTopBorder(data.overallScore);

  return (
    <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto">
      {/* Personalized advice */}
      {data.personalizedAdvice && (
        <div className="rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4 sm:p-5"
          style={{ boxShadow: "0 0 24px rgba(108,99,255,0.12)" }}>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-violet-400 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-widest text-violet-400">✦ Personalized for you</span>
          </div>
          <p className="text-sm text-violet-200/85 leading-relaxed">{data.personalizedAdvice}</p>
        </div>
      )}

      {/* Header */}
      {(data.professorName || data.university) && (
        <div className="text-center pb-1 sm:pb-2">
          {data.professorName && (
            <h2 className="font-bold text-2xl sm:text-3xl text-foreground leading-tight">
              {data.professorName}
            </h2>
          )}
          {data.university && (
            <p className="text-muted-foreground text-sm sm:text-base mt-1">{data.university}</p>
          )}
        </div>
      )}

      {/* Score + Metrics row */}
      <div className={`flex flex-col sm:flex-row items-center gap-4 sm:gap-8 bg-card border border-t-4 ${topBorder} border-border rounded-2xl p-4 sm:p-6`}
        style={{ boxShadow: "0 4px 24px rgba(0,0,0,0.35)" }}>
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
          </div>

          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {data.tags.map((tag: string, i: number) => (
              <span key={i} className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-semibold bg-white/5 text-foreground/70 border border-white/10">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* shouldTakeCourse verdict card */}
      {data.shouldTakeCourse && verdictCfg && (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4">
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border font-semibold text-sm ${verdictCfg.classes}`}>
            {verdictCfg.icon}
            {data.shouldTakeCourse.verdict}
          </div>

          <p className="text-foreground/75 text-sm leading-relaxed">{data.shouldTakeCourse.reason}</p>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="flex gap-2.5 items-start">
              <Target className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">Best For</p>
                <p className="text-sm text-foreground/75">{data.shouldTakeCourse.bestFor}</p>
              </div>
            </div>
            <div className="flex gap-2.5 items-start">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">Watch Out</p>
                <p className="text-sm text-foreground/75">{data.shouldTakeCourse.watchOut}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Course-specific tips */}
      {data.courseSpecificTips && data.courseSpecificTips.length > 0 && (
        <div className="rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-3">
            <Hash className="w-4 h-4 sm:w-5 sm:h-5 text-violet-400 shrink-0" />
            <h3 className="font-semibold text-violet-300 text-xs sm:text-sm uppercase tracking-wider">
              Course-Specific Tips
            </h3>
          </div>
          <ul className="space-y-2 sm:space-y-3">
            {data.courseSpecificTips.map((tip, i) => (
              <li key={i} className="flex gap-2 sm:gap-3 items-start">
                <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-violet-400 shrink-0 mt-0.5" />
                <span className="text-violet-200/80 text-xs sm:text-sm leading-relaxed">{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Pros & Cons */}
      <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl p-4 sm:p-5">
          <h3 className="font-semibold text-emerald-400 text-xs sm:text-sm uppercase tracking-wider mb-3 sm:mb-4">
            The Good
          </h3>
          <ul className="space-y-2.5">
            {data.pros.map((pro, i) => (
              <li key={i} className="flex gap-2.5 items-start">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span className="text-emerald-200/85 text-sm leading-snug">{pro}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-red-500/10 border border-red-500/25 rounded-2xl p-4 sm:p-5">
          <h3 className="font-semibold text-red-400 text-xs sm:text-sm uppercase tracking-wider mb-3 sm:mb-4">
            Watch Out For
          </h3>
          <ul className="space-y-2.5">
            {data.cons.map((con, i) => (
              <li key={i} className="flex gap-2.5 items-start">
                <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span className="text-red-200/85 text-sm leading-snug">{con}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Study Strategy */}
      <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-2 sm:mb-3">
          <Lightbulb className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
          <h3 className="font-semibold text-amber-400 text-xs sm:text-sm uppercase tracking-wider">
            How to Succeed
          </h3>
        </div>
        <p className="text-amber-200/80 text-sm leading-relaxed">{data.studyStrategy}</p>
      </div>

      {/* Student Voices */}
      <div>
        <div className="flex items-center gap-2 mb-3 sm:mb-4">
          <Quote className="w-4 h-4 sm:w-5 sm:h-5 text-primary/50" />
          <h3 className="font-bold text-lg sm:text-xl text-foreground">Student Voices</h3>
        </div>
        <div className="grid sm:grid-cols-3 gap-3 sm:gap-4">
          {data.topQuotes.map((quote, i) => {
            const accent = QUOTE_ACCENTS[i % QUOTE_ACCENTS.length];
            return (
              <div
                key={i}
                className={`rounded-2xl bg-card border border-border border-l-4 ${accent.border} p-4 sm:p-5 flex flex-col gap-3`}
                style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.3)" }}
              >
                <Quote className={`w-5 h-5 ${accent.icon} shrink-0 opacity-70`} />
                <p className="text-sm sm:text-[15px] leading-relaxed text-foreground/75 flex-1">
                  {quote}
                </p>
                <div className="flex items-center gap-1 mt-auto">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <svg key={star} className={`w-3 h-3 ${star <= 4 ? "text-amber-400" : "text-white/10"} fill-current`} viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                  <span className="text-[10px] text-muted-foreground ml-1 uppercase tracking-wide font-medium">Student review</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

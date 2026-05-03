import { useEffect, useState } from "react";
import { CheckCircle, XCircle, Lightbulb, Quote } from "lucide-react";
import type { ProfessorSummary } from "@workspace/api-client-react";

const R = 72;
const CX = 100;
const CY = 100;
const CIRCUMFERENCE = 2 * Math.PI * R;
const TRACK_RATIO = 0.75; // 270° arc
const TRACK_LEN = CIRCUMFERENCE * TRACK_RATIO;
const GAP_LEN = CIRCUMFERENCE - TRACK_LEN;

function scoreColor(score: number): string {
  if (score >= 4) return "#22c55e"; // green
  if (score >= 3) return "#f59e0b"; // amber
  return "#ef4444"; // red
}

function ScoreDial({ score }: { score: number }) {
  const [animated, setAnimated] = useState(false);
  const fillLen = (score / 5) * TRACK_LEN;
  // dashoffset: TRACK_LEN = empty, 0 = full track filled
  const targetOffset = TRACK_LEN - fillLen;

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setAnimated(true);
    });
    return () => cancelAnimationFrame(id);
  }, [score]);

  const color = scoreColor(score);

  return (
    <div className="relative flex items-center justify-center" style={{ width: 160, height: 160 }}>
      <svg viewBox="0 0 200 200" width={160} height={160}>
        {/* Track arc */}
        <circle
          cx={CX}
          cy={CY}
          r={R}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={14}
          strokeDasharray={`${TRACK_LEN} ${GAP_LEN}`}
          strokeLinecap="round"
          transform={`rotate(-225, ${CX}, ${CY})`}
        />
        {/* Fill arc */}
        <circle
          cx={CX}
          cy={CY}
          r={R}
          fill="none"
          stroke={color}
          strokeWidth={14}
          strokeDasharray={`${TRACK_LEN} ${GAP_LEN}`}
          strokeDashoffset={animated ? targetOffset : TRACK_LEN}
          strokeLinecap="round"
          transform={`rotate(-225, ${CX}, ${CY})`}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(.4,0,.2,1)" }}
        />
      </svg>
      {/* Center label */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="font-serif font-bold leading-none"
          style={{ fontSize: 38, color }}
        >
          {score.toFixed(1)}
        </span>
        <span className="text-xs font-medium text-muted-foreground mt-0.5">out of 5</span>
      </div>
    </div>
  );
}

function MetricPill({
  label,
  value,
  color = "default",
}: {
  label: string;
  value: string;
  color?: "default" | "amber" | "blue";
}) {
  const colorMap = {
    default: "bg-slate-100 text-slate-800",
    amber: "bg-amber-50 text-amber-800 border border-amber-200",
    blue: "bg-blue-50 text-blue-800 border border-blue-200",
  };
  return (
    <div className={`flex flex-col items-center px-5 py-3 rounded-2xl ${colorMap[color]}`}>
      <span className="text-xl font-bold leading-none">{value}</span>
      <span className="text-xs font-medium mt-1 opacity-70 uppercase tracking-wide">{label}</span>
    </div>
  );
}

interface ProfessorCardProps {
  data: ProfessorSummary & {
    professorName?: string;
    university?: string;
    numRatings?: number;
    noDataFound?: boolean;
  };
}

export default function ProfessorCard({ data }: ProfessorCardProps) {
  return (
    <div className="space-y-6 max-w-4xl mx-auto"
    >
      {/* Header */}
      {(data.professorName || data.university) && (
        <div className="text-center pb-2">
          {data.professorName && (
            <h2 className="font-serif text-3xl font-bold text-foreground">{data.professorName}</h2>
          )}
          {data.university && (
            <p className="text-muted-foreground text-base mt-1">{data.university}</p>
          )}
        </div>
      )}

      {/* Score + Metrics row */}
      <div className="flex flex-col sm:flex-row items-center gap-8 bg-card border rounded-2xl p-6 shadow-sm">
        {/* Dial */}
        <div className="flex flex-col items-center gap-2 shrink-0">
          <ScoreDial score={data.overallScore} />
          <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Overall Rating
          </span>
        </div>

        {/* Divider */}
        <div className="hidden sm:block w-px h-32 bg-border" />

        {/* Metrics + Tags */}
        <div className="flex-1 space-y-5">
          {/* Pill badges */}
          <div className="flex flex-wrap gap-3 justify-center sm:justify-start">
            <MetricPill
              label="Difficulty"
              value={`${data.difficulty.toFixed(1)}/5`}
              color="amber"
            />
            <MetricPill
              label="Would Take Again"
              value={
                data.wouldTakeAgain != null ? `${Math.round(data.wouldTakeAgain)}%` : "N/A"
              }
              color="blue"
            />
            <MetricPill
              label="Total Reviews"
              value={data.numRatings != null ? data.numRatings.toString() : `${data.tags.length} tags`}
            />
          </div>

          {/* Tag cloud */}
          <div className="flex flex-wrap gap-2">
            {data.tags.map((tag: string, i: number) => (
              <span
                key={i}
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-secondary/15 text-secondary-foreground border border-secondary/30"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Pros & Cons */}
      <div className="grid sm:grid-cols-2 gap-4">
        {/* Pros */}
        <div className="bg-green-50 border border-green-100 rounded-2xl p-5">
          <h3 className="font-semibold text-green-800 text-sm uppercase tracking-wider mb-4">
            The Good
          </h3>
          <ul className="space-y-3">
            {data.pros.map((pro, i) => (
              <li key={i} className="flex gap-3 items-start">
                <CheckCircle className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                <span className="text-green-900/80 text-sm leading-relaxed">{pro}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Cons */}
        <div className="bg-red-50 border border-red-100 rounded-2xl p-5">
          <h3 className="font-semibold text-red-800 text-sm uppercase tracking-wider mb-4">
            Watch Out For
          </h3>
          <ul className="space-y-3">
            {data.cons.map((con, i) => (
              <li key={i} className="flex gap-3 items-start">
                <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <span className="text-red-900/80 text-sm leading-relaxed">{con}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Study Strategy */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb className="w-5 h-5 text-amber-600" />
          <h3 className="font-semibold text-amber-900 text-sm uppercase tracking-wider">
            How to Succeed
          </h3>
        </div>
        <p className="text-amber-950/80 leading-relaxed">{data.studyStrategy}</p>
      </div>

      {/* Quote cards */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Quote className="w-5 h-5 text-primary/40" />
          <h3 className="font-serif text-xl font-bold text-foreground">Student Voices</h3>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {data.topQuotes.map((quote, i) => (
            <div
              key={i}
              className="relative rounded-2xl p-5 bg-card border border-border shadow-sm overflow-hidden"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(transparent, transparent 27px, #e8e8e8 27px, #e8e8e8 28px)",
                backgroundPositionY: "36px",
              }}
            >
              {/* Red margin line */}
              <div className="absolute left-10 top-0 bottom-0 w-px bg-red-200" />
              <Quote
                className="w-8 h-8 text-primary/10 absolute top-3 right-3"
              />
              <p className="relative text-sm leading-7 text-foreground/75 italic pl-4 font-medium">
                "{quote}"
              </p>
              {/* Hole-punch circles */}
              <div className="absolute left-4 top-5 w-2.5 h-2.5 rounded-full bg-muted border border-border" />
              <div className="absolute left-4 top-14 w-2.5 h-2.5 rounded-full bg-muted border border-border" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

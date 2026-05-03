import { useEffect } from "react";
import {
  ArrowLeft, ArrowRight, Minus, Scale, Loader2, AlertCircle,
  Trophy, Zap, FlaskConical, Users, ChevronRight,
} from "lucide-react";
import { useGetCompareVerdict } from "@workspace/api-client-react";
import type { ProfessorSummary, CompareVerdictResponse } from "@workspace/api-client-react";
import ProfessorCard from "./professor-card";
import StudyPlanSection from "./study-plan-section";

type Prof = ProfessorSummary & {
  professorName?: string;
  university?: string;
  numRatings?: number;
  noDataFound?: boolean;
  courseSpecificRating?: number | null;
  courseSpecificTips?: string[] | null;
  shouldTakeCourse?: {
    verdict: string;
    reason: string;
    bestFor: string;
    watchOut: string;
  } | null;
};

interface StudentProfile {
  goal?: string;
  learningStyle?: string[];
  concern?: string;
  major?: string;
}

interface CompareViewProps {
  prof1: Prof;
  prof2: Prof;
  courseCode?: string;
  studentProfile?: StudentProfile;
}

interface MetricRowProps {
  label: string;
  a: number;
  b: number;
  higherWins: boolean;
  format?: (v: number) => string;
}

function MetricRow({ label, a, b, higherWins, format }: MetricRowProps) {
  const fmt = format ?? ((v: number) => v.toFixed(1));
  const aWins = higherWins ? a > b : a < b;
  const bWins = higherWins ? b > a : b < a;
  const tie = !aWins && !bWins;

  return (
    <div className="flex items-center gap-2 sm:gap-3 py-2.5 sm:py-3 border-b border-border/60 last:border-0">
      <div className="w-12 sm:w-20 text-right shrink-0">
        <span className={`text-base sm:text-lg font-bold tabular-nums ${aWins ? "text-green-600" : "text-foreground/60"}`}>
          {fmt(a)}
        </span>
      </div>
      <div className="flex-1 flex flex-col items-center gap-0.5 min-w-0">
        <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wide sm:tracking-widest text-muted-foreground text-center leading-tight">
          {label}
        </span>
        {tie
          ? <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
          : aWins
            ? <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-500" />
            : <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-500" />}
      </div>
      <div className="w-12 sm:w-20 text-left shrink-0">
        <span className={`text-base sm:text-lg font-bold tabular-nums ${bWins ? "text-green-600" : "text-foreground/60"}`}>
          {fmt(b)}
        </span>
      </div>
    </div>
  );
}

const CONFIDENCE_STYLES: Record<string, string> = {
  "Strong":      "bg-green-100 text-green-800 border-green-300",
  "Moderate":    "bg-yellow-100 text-yellow-800 border-yellow-300",
  "Slight edge": "bg-slate-100 text-slate-700 border-slate-300",
};

function VerdictCard({ data, name1, name2 }: { data: CompareVerdictResponse; name1: string; name2: string }) {
  const loserName = data.winner === name1 ? name2 : name1;
  const confStyle = CONFIDENCE_STYLES[data.confidence] ?? CONFIDENCE_STYLES["Moderate"];

  return (
    <div className="rounded-2xl border-2 border-primary/20 bg-gradient-to-br from-slate-50 to-slate-100/60 shadow-md overflow-hidden">
      {/* Winner banner */}
      <div className="bg-primary px-5 sm:px-8 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
        <div className="flex items-center gap-3 shrink-0">
          <Trophy className="w-6 h-6 sm:w-8 sm:h-8 text-amber-300 shrink-0" />
          <div>
            <p className="text-primary-foreground/70 text-[10px] sm:text-xs uppercase tracking-widest font-semibold">
              Recommended
            </p>
            <h3 className="font-serif font-bold text-2xl sm:text-3xl text-primary-foreground leading-tight">
              {data.winner}
            </h3>
          </div>
        </div>
        <div className="sm:ml-auto">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-bold border ${confStyle}`}>
            <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            {data.confidence} recommendation
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
        {/* Headline */}
        <p className="font-serif text-base sm:text-lg font-semibold text-foreground leading-snug border-l-4 border-primary/40 pl-3 sm:pl-4">
          {data.headline}
        </p>

        {/* Why the winner wins */}
        <div>
          <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2 sm:mb-3">
            Why {data.winner.split(" ").at(-1)} wins
          </h4>
          <ul className="space-y-2">
            {data.reasons.map((reason, i) => (
              <li key={i} className="flex gap-2.5 items-start">
                <ChevronRight className="w-4 h-4 text-primary/60 shrink-0 mt-0.5" />
                <span className="text-sm text-foreground/80 leading-relaxed">{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Secondary details grid */}
        <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
          {/* When to pick the loser */}
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 sm:p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 shrink-0" />
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-amber-700">
                When to pick {loserName.split(" ").at(-1)} instead
              </p>
            </div>
            <p className="text-xs sm:text-sm text-amber-900/80 leading-relaxed">{data.whenToPickLoser}</p>
          </div>

          {/* For STEM students */}
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 sm:p-4">
            <div className="flex items-center gap-2 mb-2">
              <FlaskConical className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 shrink-0" />
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-blue-700">
                STEM / Engineers
              </p>
            </div>
            <p className="text-xs sm:text-sm text-blue-900/80 leading-relaxed">{data.forEngineers}</p>
          </div>
        </div>

        {/* Final verdict */}
        <div className="rounded-xl bg-card border border-border p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-2">
            <Scale className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground shrink-0" />
            <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted-foreground">
              The Bottom Line
            </p>
          </div>
          <p className="text-sm text-foreground/80 leading-relaxed">{data.finalVerdict}</p>
        </div>
      </div>
    </div>
  );
}

export default function CompareView({ prof1, prof2, courseCode, studentProfile }: CompareViewProps) {
  const verdict = useGetCompareVerdict();

  useEffect(() => {
    // 2s delay to let the summarize calls clear the rate-limit window first
    const timer = setTimeout(() => {
      verdict.mutate({ data: { prof1, prof2, courseCode, studentProfile: studentProfile ?? undefined } });
    }, 2000);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (verdict.isError) {
      const err = verdict.error as { data?: unknown; message?: string } | null;
      console.error("compare-verdict API error:", err?.data ?? err?.message ?? err);
    }
  }, [verdict.isError, verdict.error]);

  const name1 = prof1.professorName ?? "Professor A";
  const name2 = prof2.professorName ?? "Professor B";

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto">
      {/* Quick-glance metric bar */}
      <div className="rounded-2xl border bg-card shadow-sm p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3 sm:mb-4 gap-2">
          <h2 className="font-serif text-base sm:text-xl font-bold text-foreground truncate max-w-[38%]">
            {name1}
          </h2>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0 px-1">
            <Scale className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-muted-foreground">vs</span>
          </div>
          <h2 className="font-serif text-base sm:text-xl font-bold text-foreground truncate max-w-[38%] text-right">
            {name2}
          </h2>
        </div>
        <div className="divide-y divide-border/60">
          <MetricRow label="Overall Rating" a={prof1.overallScore} b={prof2.overallScore} higherWins />
          <MetricRow label="Difficulty (lower = easier)" a={prof1.difficulty} b={prof2.difficulty} higherWins={false} />
          <MetricRow
            label="Would Take Again"
            a={prof1.wouldTakeAgain ?? 0}
            b={prof2.wouldTakeAgain ?? 0}
            higherWins
            format={(v) => `${Math.round(v)}%`}
          />
        </div>
      </div>

      {/* Professor cards — keyed to name so React never reuses stale state */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="min-w-0 space-y-4 sm:space-y-6">
          <ProfessorCard key={name1} data={prof1} />
          <StudyPlanSection key={`plan-${name1}`} summary={prof1} courseCode={courseCode} studentProfile={studentProfile} />
        </div>
        <div className="min-w-0 space-y-4 sm:space-y-6">
          <ProfessorCard key={name2} data={prof2} />
          <StudyPlanSection key={`plan-${name2}`} summary={prof2} courseCode={courseCode} studentProfile={studentProfile} />
        </div>
      </div>

      {/* Rich AI verdict */}
      {verdict.isPending && (
        <div className="rounded-2xl border bg-card p-6 sm:p-8 flex items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin shrink-0" />
          <span className="text-sm font-medium">Consulting the AI advisor…</span>
        </div>
      )}

      {verdict.isError && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 flex items-center gap-3 text-destructive">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm">Couldn't generate a verdict. Try refreshing.</span>
        </div>
      )}

      {verdict.isSuccess && verdict.data && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <VerdictCard data={verdict.data} name1={name1} name2={name2} />
        </div>
      )}
    </div>
  );
}

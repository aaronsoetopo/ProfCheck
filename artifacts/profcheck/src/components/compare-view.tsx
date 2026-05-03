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
        <span className={`text-base sm:text-lg font-bold tabular-nums ${aWins ? "text-emerald-400" : "text-foreground/40"}`}>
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
            ? <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
            : <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />}
      </div>
      <div className="w-12 sm:w-20 text-left shrink-0">
        <span className={`text-base sm:text-lg font-bold tabular-nums ${bWins ? "text-emerald-400" : "text-foreground/40"}`}>
          {fmt(b)}
        </span>
      </div>
    </div>
  );
}

const CONFIDENCE_STYLES: Record<string, string> = {
  "Strong":      "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  "Moderate":    "bg-amber-500/20 text-amber-300 border-amber-500/40",
  "Slight edge": "bg-white/10 text-foreground/70 border-white/20",
};

function VerdictCard({ data, name1, name2 }: { data: CompareVerdictResponse; name1: string; name2: string }) {
  const loserName = data.winner === name1 ? name2 : name1;
  const confStyle = CONFIDENCE_STYLES[data.confidence] ?? CONFIDENCE_STYLES["Moderate"];

  return (
    <div className="rounded-2xl border border-violet-500/30 overflow-hidden"
      style={{ background: "linear-gradient(135deg, #1A1A2E 0%, #16162A 100%)", boxShadow: "0 0 40px rgba(108,99,255,0.15)" }}>
      {/* Winner banner */}
      <div className="px-5 sm:px-8 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6"
        style={{ background: "linear-gradient(90deg, rgba(108,99,255,0.35) 0%, rgba(108,99,255,0.15) 100%)", borderBottom: "1px solid rgba(108,99,255,0.25)" }}>
        <div className="flex items-center gap-3 shrink-0">
          <Trophy className="w-6 h-6 sm:w-8 sm:h-8 text-amber-400 shrink-0" style={{ filter: "drop-shadow(0 0 8px rgba(251,191,36,0.6))" }} />
          <div>
            <p className="text-foreground/50 text-[10px] sm:text-xs uppercase tracking-widest font-semibold">
              Recommended
            </p>
            <h3 className="font-bold text-2xl sm:text-3xl text-foreground leading-tight">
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
        <p className="font-semibold text-base sm:text-lg text-foreground leading-snug border-l-4 border-violet-500/60 pl-3 sm:pl-4">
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
                <ChevronRight className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
                <span className="text-sm text-foreground/75 leading-relaxed">{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Secondary details grid */}
        <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
          {/* When to pick the loser */}
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 sm:p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-amber-400">
                When to pick {loserName.split(" ").at(-1)} instead
              </p>
            </div>
            <p className="text-xs sm:text-sm text-amber-200/75 leading-relaxed">{data.whenToPickLoser}</p>
          </div>

          {/* For STEM students */}
          <div className="rounded-xl border border-blue-500/25 bg-blue-500/10 p-3 sm:p-4">
            <div className="flex items-center gap-2 mb-2">
              <FlaskConical className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-400 shrink-0" />
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-blue-400">
                STEM / Engineers
              </p>
            </div>
            <p className="text-xs sm:text-sm text-blue-200/75 leading-relaxed">{data.forEngineers}</p>
          </div>
        </div>

        {/* Final verdict */}
        <div className="rounded-xl bg-white/5 border border-white/10 p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-2">
            <Scale className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground shrink-0" />
            <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted-foreground">
              The Bottom Line
            </p>
          </div>
          <p className="text-sm text-foreground/75 leading-relaxed">{data.finalVerdict}</p>
        </div>
      </div>
    </div>
  );
}

export default function CompareView({ prof1, prof2, courseCode, studentProfile }: CompareViewProps) {
  const verdict = useGetCompareVerdict();

  useEffect(() => {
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
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5" style={{ boxShadow: "0 4px 24px rgba(0,0,0,0.35)" }}>
        <div className="flex items-center justify-between mb-3 sm:mb-4 gap-2">
          <h2 className="font-bold text-base sm:text-xl text-foreground truncate max-w-[38%]">
            {name1}
          </h2>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0 px-1">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted-foreground bg-white/5 border border-white/10 px-2 py-0.5 rounded-full">
              vs
            </span>
          </div>
          <h2 className="font-bold text-base sm:text-xl text-foreground truncate max-w-[38%] text-right">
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

      {/* Professor cards */}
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
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 flex items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin shrink-0 text-primary" />
          <span className="text-sm font-medium">Consulting the AI advisor…</span>
        </div>
      )}

      {verdict.isError && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-5 flex items-center gap-3 text-destructive">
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

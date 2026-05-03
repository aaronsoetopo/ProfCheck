import { useEffect } from "react";
import { ArrowLeft, ArrowRight, Minus, Scale, Loader2, AlertCircle } from "lucide-react";
import { useGetVerdict } from "@workspace/api-client-react";
import type { ProfessorSummary } from "@workspace/api-client-react";
import ProfessorCard from "./professor-card";

type Prof = ProfessorSummary & {
  professorName?: string;
  university?: string;
  numRatings?: number;
  noDataFound?: boolean;
};

interface CompareViewProps {
  prof1: Prof;
  prof2: Prof;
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
      {/* A value */}
      <div className="w-12 sm:w-20 text-right shrink-0">
        <span className={`text-base sm:text-lg font-bold tabular-nums ${aWins ? "text-green-600" : "text-foreground/60"}`}>
          {fmt(a)}
        </span>
      </div>

      {/* Arrow + label */}
      <div className="flex-1 flex flex-col items-center gap-0.5 min-w-0">
        <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wide sm:tracking-widest text-muted-foreground text-center leading-tight">
          {label}
        </span>
        {tie ? (
          <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
        ) : aWins ? (
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-500" />
        ) : (
          <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-500" />
        )}
      </div>

      {/* B value */}
      <div className="w-12 sm:w-20 text-left shrink-0">
        <span className={`text-base sm:text-lg font-bold tabular-nums ${bWins ? "text-green-600" : "text-foreground/60"}`}>
          {fmt(b)}
        </span>
      </div>
    </div>
  );
}

export default function CompareView({ prof1, prof2 }: CompareViewProps) {
  const verdict = useGetVerdict();

  useEffect(() => {
    verdict.mutate({ data: { prof1, prof2 } });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const name1 = prof1.professorName ?? "Professor A";
  const name2 = prof2.professorName ?? "Professor B";

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto">
      {/* Compare header bar */}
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

        {/* Metric rows */}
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

      {/* Stacked cards — side-by-side on lg+ */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="min-w-0">
          <ProfessorCard data={prof1} />
        </div>
        <div className="min-w-0">
          <ProfessorCard data={prof2} />
        </div>
      </div>

      {/* Verdict */}
      <div className="rounded-2xl border-2 border-secondary/40 bg-gradient-to-br from-amber-50 to-amber-100/50 p-4 sm:p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-3 sm:mb-4">
          <Scale className="w-4 h-4 sm:w-5 sm:h-5 text-secondary shrink-0" />
          <h3 className="font-serif text-lg sm:text-xl font-bold text-foreground">The Verdict</h3>
        </div>

        {verdict.isPending && (
          <div className="flex items-center gap-3 text-muted-foreground">
            <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin shrink-0" />
            <span className="text-sm font-medium">Consulting the AI advisor…</span>
          </div>
        )}

        {verdict.isError && (
          <div className="flex items-center gap-3 text-destructive">
            <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span className="text-sm">Couldn't generate a verdict. Try refreshing.</span>
          </div>
        )}

        {verdict.isSuccess && verdict.data?.verdict && (
          <p className="text-foreground/80 leading-relaxed text-sm sm:text-[0.97rem]">
            {verdict.data.verdict}
          </p>
        )}
      </div>
    </div>
  );
}

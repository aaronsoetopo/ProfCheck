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
    <div className="flex items-center gap-3 py-3 border-b border-border/60 last:border-0">
      {/* A value */}
      <div className="w-20 text-right">
        <span
          className={`text-lg font-bold tabular-nums ${aWins ? "text-green-600" : "text-foreground/60"}`}
        >
          {fmt(a)}
        </span>
      </div>

      {/* Arrow + label */}
      <div className="flex-1 flex flex-col items-center gap-0.5">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          {label}
        </span>
        {tie ? (
          <Minus className="w-4 h-4 text-muted-foreground" />
        ) : aWins ? (
          <ArrowLeft className="w-4 h-4 text-green-500" />
        ) : (
          <ArrowRight className="w-4 h-4 text-green-500" />
        )}
      </div>

      {/* B value */}
      <div className="w-20 text-left">
        <span
          className={`text-lg font-bold tabular-nums ${bWins ? "text-green-600" : "text-foreground/60"}`}
        >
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
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Compare header bar */}
      <div className="rounded-2xl border bg-card shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif text-xl font-bold text-foreground truncate max-w-[40%]">
            {name1}
          </h2>
          <div className="flex items-center gap-2 shrink-0">
            <Scale className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">vs</span>
          </div>
          <h2 className="font-serif text-xl font-bold text-foreground truncate max-w-[40%] text-right">
            {name2}
          </h2>
        </div>

        {/* Metric rows */}
        <div className="divide-y divide-border/60">
          <MetricRow
            label="Overall Rating"
            a={prof1.overallScore}
            b={prof2.overallScore}
            higherWins
          />
          <MetricRow
            label="Difficulty (lower = easier)"
            a={prof1.difficulty}
            b={prof2.difficulty}
            higherWins={false}
          />
          <MetricRow
            label="Would Take Again"
            a={prof1.wouldTakeAgain ?? 0}
            b={prof2.wouldTakeAgain ?? 0}
            higherWins
            format={(v) => `${Math.round(v)}%`}
          />
        </div>
      </div>

      {/* Side-by-side cards */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="min-w-0">
          <ProfessorCard data={prof1} />
        </div>
        <div className="min-w-0">
          <ProfessorCard data={prof2} />
        </div>
      </div>

      {/* Verdict */}
      <div className="rounded-2xl border-2 border-secondary/40 bg-gradient-to-br from-amber-50 to-amber-100/50 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Scale className="w-5 h-5 text-secondary" />
          <h3 className="font-serif text-xl font-bold text-foreground">The Verdict</h3>
        </div>

        {verdict.isPending && (
          <div className="flex items-center gap-3 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm font-medium">Consulting the AI advisor…</span>
          </div>
        )}

        {verdict.isError && (
          <div className="flex items-center gap-3 text-destructive">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="text-sm">Couldn't generate a verdict. Try refreshing.</span>
          </div>
        )}

        {verdict.isSuccess && verdict.data?.verdict && (
          <p className="text-foreground/80 leading-relaxed text-[0.97rem]">
            {verdict.data.verdict}
          </p>
        )}
      </div>
    </div>
  );
}

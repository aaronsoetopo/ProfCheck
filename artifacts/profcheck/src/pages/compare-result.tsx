import { useState, useEffect, useRef } from "react";
import { useSearch, useLocation } from "wouter";
import { useGetCompareVerdict, useSummarizeProfessor, useGetStudyPlan } from "@workspace/api-client-react";
import type { CompareVerdictResponse, StudyPlanResponse } from "@workspace/api-client-react";
import {
  Trophy, Zap, ChevronRight, Users, FlaskConical, Scale, ArrowLeft as AL,
  ArrowRight as AR, Minus, Loader2, AlertCircle, BookMarked, MessageSquare,
  Calendar, CheckCircle2, XCircle, Copy, Check, Clock,
} from "lucide-react";
import Navbar from "@/components/navbar";
import ProfessorCard from "@/components/professor-card";
import { useStore } from "@/lib/store";
import type { ProfData } from "@/lib/types";
import { profilePayload } from "@/lib/types";

// ─── Verdict Tab ──────────────────────────────────────────────────────────────

const CONFIDENCE_STYLES: Record<string, string> = {
  "Strong":      "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  "Moderate":    "bg-amber-500/20 text-amber-300 border-amber-500/40",
  "Slight edge": "bg-white/10 text-foreground/70 border-white/20",
};

function VerdictTab({ prof1, prof2, courseCode, studentProfile }: {
  prof1: ProfData; prof2: ProfData; courseCode?: string; studentProfile?: Record<string, unknown>;
}) {
  const verdict = useGetCompareVerdict();
  const fired = useRef(false);

  useEffect(() => {
    if (!fired.current) {
      fired.current = true;
      setTimeout(() => {
        verdict.mutate({ data: { prof1: prof1 as never, prof2: prof2 as never, courseCode, studentProfile: studentProfile as never } });
      }, 800);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const name1 = prof1.professorName ?? "Professor A";
  const name2 = prof2.professorName ?? "Professor B";

  if (verdict.isPending) return (
    <div className="py-16 flex flex-col items-center gap-4 text-muted-foreground page-enter">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      <p className="text-sm font-medium">Consulting the AI advisor…</p>
    </div>
  );

  if (verdict.isError) return (
    <div className="py-12 rounded-2xl border border-destructive/30 bg-destructive/10 p-5 flex items-center gap-3 text-destructive page-enter">
      <AlertCircle className="w-5 h-5 shrink-0" />
      <span className="text-sm">Couldn't generate a verdict. Try refreshing.</span>
    </div>
  );

  if (!verdict.data) return null;
  const d = verdict.data as CompareVerdictResponse;
  const loserName = d.winner === name1 ? name2 : name1;
  const confStyle = CONFIDENCE_STYLES[d.confidence] ?? CONFIDENCE_STYLES["Moderate"];

  return (
    <div className="space-y-4 page-enter">
      {/* Winner */}
      <div className="text-center py-6">
        <Trophy className="w-10 h-10 text-amber-400 mx-auto mb-3" style={{ filter: "drop-shadow(0 0 10px rgba(251,191,36,0.6))" }} />
        <p className="text-foreground/50 text-xs uppercase tracking-widest font-semibold mb-1">Recommended</p>
        <h2 className="font-bold text-3xl sm:text-4xl text-foreground mb-3">{d.winner}</h2>
        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold border ${confStyle}`}>
          <Zap className="w-3.5 h-3.5" />
          {d.confidence} recommendation
        </span>
      </div>

      {/* Headline */}
      <div className="rounded-2xl border border-violet-500/30 bg-violet-500/10 p-5">
        <p className="font-semibold text-base text-foreground leading-snug border-l-4 border-violet-500/60 pl-4">
          {d.headline}
        </p>
      </div>

      {/* Reasons */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">
          Why {d.winner.split(" ").at(-1)} wins
        </h4>
        <ul className="space-y-2">
          {d.reasons.map((reason, i) => (
            <li key={i} className="flex gap-2.5 items-start">
              <ChevronRight className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
              <span className="text-sm text-foreground/75 leading-relaxed">{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* When to pick loser / STEM */}
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-4">
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-4 h-4 text-amber-400 shrink-0" />
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">When to pick {loserName.split(" ").at(-1)} instead</p>
          </div>
          <p className="text-sm text-amber-200/75 leading-relaxed">{d.whenToPickLoser}</p>
        </div>
        <div className="rounded-xl border border-blue-500/25 bg-blue-500/10 p-4">
          <div className="flex items-center gap-2 mb-2">
            <FlaskConical className="w-4 h-4 text-blue-400 shrink-0" />
            <p className="text-xs font-bold uppercase tracking-widest text-blue-400">STEM / Engineers</p>
          </div>
          <p className="text-sm text-blue-200/75 leading-relaxed">{d.forEngineers}</p>
        </div>
      </div>

      {/* Bottom line */}
      <div className="rounded-xl bg-white/5 border border-white/10 p-4">
        <div className="flex items-center gap-2 mb-2">
          <Scale className="w-4 h-4 text-muted-foreground" />
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">The Bottom Line</p>
        </div>
        <p className="text-sm text-foreground/75 leading-relaxed">{d.finalVerdict}</p>
      </div>
    </div>
  );
}

// ─── Side by Side Tab ─────────────────────────────────────────────────────────

function MetricRow({ label, a, b, higherWins, format }: {
  label: string; a: number; b: number; higherWins: boolean; format?: (v: number) => string;
}) {
  const fmt = format ?? ((v: number) => v.toFixed(1));
  const aWins = higherWins ? a > b : a < b;
  const bWins = higherWins ? b > a : b < a;
  const tie = !aWins && !bWins;
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-border/60 last:border-0">
      <span className={`w-20 text-right text-lg font-bold tabular-nums shrink-0 ${aWins ? "text-emerald-400" : "text-foreground/40"}`}>{fmt(a)}</span>
      <div className="flex-1 flex flex-col items-center gap-0.5 min-w-0">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground text-center">{label}</span>
        {tie ? <Minus className="w-4 h-4 text-muted-foreground" /> : aWins ? <AL className="w-4 h-4 text-emerald-400" /> : <AR className="w-4 h-4 text-emerald-400" />}
      </div>
      <span className={`w-20 text-left text-lg font-bold tabular-nums shrink-0 ${bWins ? "text-emerald-400" : "text-foreground/40"}`}>{fmt(b)}</span>
    </div>
  );
}

function SideBySideTab({ prof1, prof2 }: { prof1: ProfData; prof2: ProfData; courseCode?: string; }) {
  return (
    <div className="space-y-6 page-enter">
      {/* Metric comparison bar */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3 gap-2">
          <h2 className="font-bold text-base text-foreground truncate max-w-[40%]">{prof1.professorName ?? "Prof A"}</h2>
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground bg-white/5 border border-white/10 px-2 py-0.5 rounded-full">vs</span>
          <h2 className="font-bold text-base text-foreground truncate max-w-[40%] text-right">{prof2.professorName ?? "Prof B"}</h2>
        </div>
        <div className="divide-y divide-border/60">
          <MetricRow label="Overall Rating" a={prof1.overallScore} b={prof2.overallScore} higherWins />
          <MetricRow label="Difficulty (lower = easier)" a={prof1.difficulty} b={prof2.difficulty} higherWins={false} />
          <MetricRow label="Would Take Again" a={prof1.wouldTakeAgain ?? 0} b={prof2.wouldTakeAgain ?? 0} higherWins format={(v) => `${Math.round(v)}%`} />
        </div>
      </div>

      {/* Two cards */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border bg-violet-500/15 text-violet-300 border-violet-500/35 inline-block mb-3">Professor A</p>
          <ProfessorCard data={prof1} />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border bg-teal-500/15 text-teal-300 border-teal-500/35 inline-block mb-3">Professor B</p>
          <ProfessorCard data={prof2} />
        </div>
      </div>
    </div>
  );
}

// ─── Compare Strategy Tab ─────────────────────────────────────────────────────

function CompareStrategyPlan({ data, courseCode, studentProfile, label, color }: {
  data: ProfData; courseCode?: string; studentProfile?: Record<string, unknown>; label: string; color: string;
}) {
  const plan = useGetStudyPlan();
  const fired = useRef(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!fired.current) {
      fired.current = true;
      plan.mutate({ data: { professorSummary: data as never, courseCode, studentProfile: studentProfile as never } });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCopy = async (p: StudyPlanResponse) => {
    const lines = [`Study Plan — ${data.professorName ?? label}`, "", `⏱ ${p.timeCommitment}`, "", p.weeklyPlan, "", p.examStrategy];
    const text = lines.join("\n");
    try { await navigator.clipboard.writeText(text); } catch { /* ignore */ }
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border inline-block" style={{ background: `${color}15`, color, borderColor: `${color}35` }}>
          {label}
        </p>
        {plan.isSuccess && plan.data && (
          <button type="button" onClick={() => handleCopy(plan.data!)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-border bg-white/5 hover:bg-white/10 transition-colors">
            {copied ? <><Check className="w-3 h-3 text-emerald-400" />Copied!</> : <><Copy className="w-3 h-3 text-muted-foreground" />Copy</>}
          </button>
        )}
      </div>
      {plan.isPending && <div className="py-10 flex items-center justify-center gap-3 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin text-primary" /><span className="text-sm">Generating plan…</span></div>}
      {plan.isError && <div className="py-6 text-sm text-destructive flex items-center gap-2"><AlertCircle className="w-4 h-4" />Couldn't generate plan.</div>}
      {plan.isSuccess && plan.data && (() => {
        const p = plan.data!;
        return (
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: "#252533" }}>
              <Clock className="w-4 h-4 text-violet-400" />
              <span className="text-sm font-semibold text-foreground/80">{p.timeCommitment}</span>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <div className="flex items-center gap-1.5 mb-2"><Calendar className="w-3.5 h-3.5 text-muted-foreground" /><p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Weekly Plan</p></div>
              <p className="text-sm text-foreground/75 leading-relaxed">{p.weeklyPlan}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 mb-2">✓ Do</p>
                <ul className="space-y-1.5">
                  {p.doThis.slice(0, 3).map((item, i) => <li key={i} className="flex gap-1.5 items-start"><CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" /><span className="text-xs text-emerald-200/80">{item}</span></li>)}
                </ul>
              </div>
              <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-red-400 mb-2">✗ Avoid</p>
                <ul className="space-y-1.5">
                  {p.avoidThis.slice(0, 3).map((item, i) => <li key={i} className="flex gap-1.5 items-start"><XCircle className="w-3 h-3 text-red-400 shrink-0 mt-0.5" /><span className="text-xs text-red-200/80">{item}</span></li>)}
                </ul>
              </div>
            </div>
            <div className="rounded-xl border border-blue-500/25 bg-blue-500/10 p-3">
              <div className="flex items-center gap-1.5 mb-2"><FlaskConical className="w-3.5 h-3.5 text-blue-400" /><p className="text-[10px] font-bold uppercase tracking-widest text-blue-400">Exam Strategy</p></div>
              <p className="text-sm text-blue-200/75">{p.examStrategy}</p>
            </div>
            <div className="rounded-xl border border-border p-3" style={{ background: "#252533" }}>
              <div className="flex items-center gap-1.5 mb-2"><BookMarked className="w-3.5 h-3.5 text-violet-400/70" /><p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Resources</p></div>
              <ul className="space-y-1">
                {p.resourceTips.map((tip, i) => <li key={i} className="text-xs text-foreground/70 flex gap-1.5"><span className="text-muted-foreground shrink-0">•</span>{tip}</li>)}
              </ul>
            </div>
            {p.redditInsights && p.redditInsights.length > 0 && (
              <div className="pl-3 py-2 border-l-4 rounded-r-xl text-xs" style={{ borderLeftColor: "#FF4500", background: "rgba(255,69,0,0.08)", color: "rgba(255,180,150,0.85)" }}>
                <div className="flex items-center gap-1.5 mb-1"><MessageSquare className="w-3 h-3 text-[#FF4500]" /><span className="font-bold uppercase tracking-widest text-[10px]">Reddit</span></div>
                {p.redditInsights.slice(0, 1).map((ins, i) => <p key={i}>{ins}</p>)}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}

function CompareStrategyTab({ prof1, prof2, courseCode, studentProfile }: {
  prof1: ProfData; prof2: ProfData; courseCode?: string; studentProfile?: Record<string, unknown>;
}) {
  return (
    <div className="grid lg:grid-cols-2 gap-6 page-enter">
      <CompareStrategyPlan data={prof1} courseCode={courseCode} studentProfile={studentProfile} label="Professor A" color="#8B83FF" />
      <CompareStrategyPlan data={prof2} courseCode={courseCode} studentProfile={studentProfile} label="Professor B" color="#00D4AA" />
    </div>
  );
}

// ─── Compare Result Page ──────────────────────────────────────────────────────

type CmpTab = "verdict" | "side-by-side" | "strategy";

const CMP_TABS: { key: CmpTab; label: string }[] = [
  { key: "verdict", label: "⚖ Verdict" },
  { key: "side-by-side", label: "📊 Side by Side" },
  { key: "strategy", label: "📚 Strategy" },
];

export default function CompareResult() {
  const searchString = useSearch();
  const [, navigate] = useLocation();
  const store = useStore();
  const [activeTab, setActiveTab] = useState<CmpTab>("verdict");

  const sp = new URLSearchParams(searchString);
  const urlName1 = sp.get("name1") ?? "";
  const urlUni1 = sp.get("uni1") ?? "";
  const urlName2 = sp.get("name2") ?? "";
  const urlUni2 = sp.get("uni2") ?? "";
  const urlCourse = sp.get("course") ?? undefined;

  const summarize1 = useSummarizeProfessor();
  const summarize2 = useSummarizeProfessor();

  const storeMatches =
    store.compareData &&
    store.compareQuery &&
    store.compareQuery.name1.toLowerCase() === urlName1.toLowerCase() &&
    store.compareQuery.name2.toLowerCase() === urlName2.toLowerCase();

  useEffect(() => {
    if (!storeMatches && urlName1 && urlUni1 && urlName2 && urlUni2) {
      summarize1.mutate({ data: { professorName: urlName1, university: urlUni1, courseCode: urlCourse } });
      summarize2.mutate({ data: { professorName: urlName2, university: urlUni2, courseCode: urlCourse } });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (summarize1.isSuccess && summarize2.isSuccess && summarize1.data && summarize2.data) {
      store.setCompareResult(
        { prof1: summarize1.data as never, prof2: summarize2.data as never, course: urlCourse },
        { name1: urlName1, uni1: urlUni1, name2: urlName2, uni2: urlUni2, course: urlCourse }
      );
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summarize1.isSuccess, summarize2.isSuccess]);

  const prof1 = storeMatches ? store.compareData!.prof1 as ProfData : summarize1.data as ProfData | null;
  const prof2 = storeMatches ? store.compareData!.prof2 as ProfData : summarize2.data as ProfData | null;
  const courseCode = urlCourse ?? store.compareQuery?.course;
  const studentProfile = profilePayload(store.studentProfile);

  const isPending = !storeMatches && (summarize1.isPending || summarize2.isPending);
  const isError = !storeMatches && (summarize1.isError || summarize2.isError);
  const bothReady = prof1 && prof2;

  return (
    <div className="min-h-screen bg-background">
      <Navbar showBackButton />

      <div className="pt-[60px]">
        {isPending && (
          <div className="container mx-auto max-w-3xl px-4 py-20 flex flex-col items-center gap-4 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm font-medium">Comparing both professors…</p>
          </div>
        )}

        {isError && (
          <div className="container mx-auto max-w-2xl px-4 py-16">
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 flex items-center gap-4">
              <AlertCircle className="w-7 h-7 text-destructive shrink-0" />
              <div>
                <p className="font-semibold text-destructive">Compare failed</p>
                <p className="text-sm text-destructive/80 mt-0.5">One or both searches failed. Check the names and try again.</p>
                <button type="button" onClick={() => navigate("/compare")} className="mt-2 text-sm text-destructive underline font-medium">
                  ← Back to compare
                </button>
              </div>
            </div>
          </div>
        )}

        {bothReady && (
          <>
            {/* Header */}
            <div className="border-b border-border" style={{ background: "hsl(var(--card))" }}>
              <div className="container mx-auto max-w-5xl px-4 py-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-1">Comparing</p>
                    <h1 className="font-bold text-xl sm:text-2xl text-foreground">
                      {prof1.professorName ?? urlName1}{" "}
                      <span className="text-muted-foreground font-normal">vs</span>{" "}
                      {prof2.professorName ?? urlName2}
                    </h1>
                  </div>
                </div>
              </div>

              {/* Tab bar */}
              <div style={{ borderTop: "1px solid hsl(var(--border))", background: "#0F0F13" }}>
                <div className="container mx-auto max-w-5xl px-4">
                  <div className="flex">
                    {CMP_TABS.map(({ key, label }) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveTab(key)}
                        className={`px-4 sm:px-6 py-3 text-sm font-medium transition-colors border-b-2 ${
                          activeTab === key ? "text-foreground font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
                        }`}
                        style={activeTab === key ? { borderBottomColor: "#6C63FF" } : { borderBottomColor: "transparent" }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Tab content */}
            <div className="container mx-auto max-w-5xl px-4 py-8">
              {activeTab === "verdict" && (
                <div className="max-w-2xl mx-auto">
                  <VerdictTab prof1={prof1} prof2={prof2} courseCode={courseCode} studentProfile={studentProfile} />
                </div>
              )}
              {activeTab === "side-by-side" && <SideBySideTab prof1={prof1} prof2={prof2} courseCode={courseCode} />}
              {activeTab === "strategy" && <CompareStrategyTab prof1={prof1} prof2={prof2} courseCode={courseCode} studentProfile={studentProfile} />}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

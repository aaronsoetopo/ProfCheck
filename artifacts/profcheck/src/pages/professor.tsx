import { useState, useEffect, useRef } from "react";
import { useSearch, useLocation, Link } from "wouter";
import { useSummarizeProfessor, useGetStudyPlan } from "@workspace/api-client-react";
import type { StudyPlanResponse } from "@workspace/api-client-react";
import {
  CheckCircle, XCircle, Target, AlertTriangle, Sparkles, Quote, ThumbsUp,
  ThumbsDown, Minus, Loader2, AlertCircle, Calendar, FlaskConical, BookMarked,
  MessageSquare, Copy, Check, Clock, BookOpen, CheckCircle2, Share2,
} from "lucide-react";
import Navbar from "@/components/navbar";
import NoDataState from "@/components/no-data-state";
import ProfessorCardSkeleton from "@/components/professor-card-skeleton";
import { useStore } from "@/lib/store";
import { profilePayload, isNoData } from "@/lib/types";
import type { ProfData, StudentVoice, NegativeVoice, RatingBreakdown } from "@/lib/types";

// ─── Score Dial (header) ─────────────────────────────────────────────────────

const R2 = 44, CX2 = 55, CY2 = 55;
const CIRC2 = 2 * Math.PI * R2;
const TRACK2 = CIRC2 * 0.75;
const GAP2 = CIRC2 - TRACK2;

function scoreColor(s: number) {
  if (s >= 4) return "#00D4AA";
  if (s >= 3) return "#F5A623";
  return "#FF6B6B";
}

function scoreLabel(s: number): { text: string; color: string } {
  if (s >= 4.5) return { text: "Excellent", color: "#00D4AA" };
  if (s >= 3.5) return { text: "Good", color: "#6EE7B7" };
  if (s >= 2.5) return { text: "Mixed", color: "#F5A623" };
  return { text: "Poor", color: "#FF6B6B" };
}

function ScoreDial({ score }: { score: number }) {
  const [animated, setAnimated] = useState(false);
  const fillLen = (score / 5) * TRACK2;
  const targetOffset = TRACK2 - fillLen;
  useEffect(() => { const id = requestAnimationFrame(() => setAnimated(true)); return () => cancelAnimationFrame(id); }, [score]);
  const color = scoreColor(score);
  return (
    <div className="relative flex items-center justify-center" style={{ width: 110, height: 110 }}>
      <svg viewBox="0 0 110 110" width={110} height={110}>
        <circle cx={CX2} cy={CY2} r={R2} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={8}
          strokeDasharray={`${TRACK2} ${GAP2}`} strokeLinecap="round" transform={`rotate(-225,${CX2},${CY2})`} />
        <circle cx={CX2} cy={CY2} r={R2} fill="none" stroke={color} strokeWidth={8}
          strokeDasharray={`${TRACK2} ${GAP2}`}
          strokeDashoffset={animated ? targetOffset : TRACK2}
          strokeLinecap="round" transform={`rotate(-225,${CX2},${CY2})`}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(.4,0,.2,1)", filter: `drop-shadow(0 0 8px ${color}99)` }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-extrabold leading-none" style={{ color, fontSize: 36 }}>{score.toFixed(1)}</span>
        <span className="text-[10px] mt-0.5" style={{ color: "#9B9BB4" }}>out of 5</span>
      </div>
    </div>
  );
}

// ─── Star Row ─────────────────────────────────────────────────────────────────

function StarRow({ rating, positive }: { rating: number; positive: boolean }) {
  const filled = positive ? "text-amber-400" : "text-red-400";
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} className={`w-3 h-3 ${star <= rating ? filled : "text-white/10"} fill-current`} viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
      <span className="text-[10px] text-muted-foreground ml-1 tabular-nums">{rating}/5</span>
    </div>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

const VERDICT_CONFIG: Record<string, { icon: React.ReactNode; classes: string }> = {
  "Highly Recommended": { icon: <ThumbsUp className="w-4 h-4" />, classes: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
  "Recommended":        { icon: <ThumbsUp className="w-4 h-4" />, classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  "Neutral":            { icon: <Minus className="w-4 h-4" />,    classes: "bg-white/10 text-foreground/70 border-white/20" },
  "Avoid":              { icon: <ThumbsDown className="w-4 h-4" />, classes: "bg-red-500/20 text-red-300 border-red-500/40" },
  "Depends on your goals": { icon: <Minus className="w-4 h-4" />, classes: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
};

function OverviewTab({ data, courseCode, onGoReviews, onGoStrategy }: {
  data: ProfData;
  courseCode?: string;
  onGoReviews: () => void;
  onGoStrategy: () => void;
}) {
  const verdictCfg = data.shouldTakeCourse
    ? (VERDICT_CONFIG[data.shouldTakeCourse.verdict] ?? VERDICT_CONFIG["Neutral"])
    : null;

  const difficultyColor = data.difficulty <= 2.5 ? "#00D4AA" : data.difficulty <= 3.5 ? "#F5A623" : "#FF6B6B";
  const wouldTakeColor = (data.wouldTakeAgain ?? 0) >= 70 ? "#00D4AA" : (data.wouldTakeAgain ?? 0) >= 40 ? "#F5A623" : "#FF6B6B";

  return (
    <div className="flex flex-col gap-5 page-enter">
      {/* A — Metrics row */}
      <div className="grid grid-cols-3 gap-3">
        {/* Difficulty */}
        <div className="rounded-2xl p-4 text-center" style={{ background: "#252533", borderRadius: 14 }}>
          <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: "#9B9BB4" }}>Difficulty</p>
          <p className="font-bold leading-none mb-1" style={{ fontSize: 28, color: difficultyColor }}>
            {data.difficulty != null ? data.difficulty.toFixed(1) : "—"}<span className="text-base font-normal" style={{ color: "#9B9BB4" }}>/5</span>
          </p>
        </div>
        {/* Would Take Again */}
        <div className="rounded-2xl p-4 text-center" style={{ background: "#252533", borderRadius: 14 }}>
          <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: "#9B9BB4" }}>Would Take Again</p>
          <p className="font-bold leading-none mb-1" style={{ fontSize: 28, color: wouldTakeColor }}>
            {data.wouldTakeAgain != null ? `${Math.round(data.wouldTakeAgain)}%` : "N/A"}
          </p>
        </div>
        {/* Total Reviews */}
        <div className="rounded-2xl p-4 text-center" style={{ background: "#252533", borderRadius: 14 }}>
          <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: "#9B9BB4" }}>Total Reviews</p>
          <p className="font-bold leading-none mb-1" style={{ fontSize: 28, color: "#FFFFFF" }}>
            {data.numRatings != null ? data.numRatings : "—"}
          </p>
          <p className="text-[10px]" style={{ color: "#9B9BB4" }}>on Rate My Professor</p>
        </div>
      </div>

      {/* B — Tags */}
      {data.tags && data.tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {data.tags.map((tag: string, i: number) => (
            <span key={i} style={{
              background: "rgba(108,99,255,0.15)",
              color: "#6C63FF",
              border: "1px solid rgba(108,99,255,0.3)",
              borderRadius: 20,
              padding: "6px 14px",
              fontSize: 12,
              fontWeight: 500,
              whiteSpace: "nowrap",
            }}>{tag}</span>
          ))}
        </div>
      )}

      {/* C — Pros / Cons */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-2xl p-5" style={{ background: "rgba(0,212,170,0.08)", border: "1px solid rgba(0,212,170,0.25)", borderLeft: "4px solid #00D4AA" }}>
          <h3 className="font-semibold text-xs uppercase tracking-wider mb-3" style={{ color: "#00D4AA" }}>The Good</h3>
          <ul className="space-y-2.5">
            {data.pros.map((pro, i) => (
              <li key={i} className="flex gap-2 items-start">
                <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#00D4AA" }} />
                <span className="text-sm leading-snug" style={{ color: "rgba(187,240,220,0.85)" }}>{pro}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl p-5" style={{ background: "rgba(255,107,107,0.08)", border: "1px solid rgba(255,107,107,0.25)", borderLeft: "4px solid #FF6B6B" }}>
          <h3 className="font-semibold text-xs uppercase tracking-wider mb-3" style={{ color: "#FF6B6B" }}>Watch Out For</h3>
          <ul className="space-y-2.5">
            {data.cons.map((con, i) => (
              <li key={i} className="flex gap-2 items-start">
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#FF6B6B" }} />
                <span className="text-sm leading-snug" style={{ color: "rgba(255,200,200,0.85)" }}>{con}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* D — Should you take this course? */}
      {courseCode && data.shouldTakeCourse && verdictCfg && (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border font-semibold text-sm ${verdictCfg.classes}`}>
            {verdictCfg.icon}
            {data.shouldTakeCourse.verdict}
          </div>
          <p className="text-foreground/75 text-sm leading-relaxed">{data.shouldTakeCourse.reason}</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="flex gap-2 items-start">
              <Target className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">Best For</p>
                <p className="text-sm text-foreground/75">{data.shouldTakeCourse.bestFor}</p>
              </div>
            </div>
            <div className="flex gap-2 items-start">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">Watch Out</p>
                <p className="text-sm text-foreground/75">{data.shouldTakeCourse.watchOut}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* E — Personalized advice */}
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

      {/* CTA buttons */}
      <div className="flex gap-3 flex-wrap pt-1">
        <button
          type="button"
          onClick={onGoReviews}
          className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-sm font-semibold border border-border bg-card hover:bg-white/8 transition-colors text-foreground/80 flex items-center justify-center gap-2"
        >
          <Quote className="w-4 h-4" />
          Read Student Reviews →
        </button>
        <button
          type="button"
          onClick={onGoStrategy}
          className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all"
          style={{ background: "linear-gradient(135deg, #6C63FF, #8B5CF6)", boxShadow: "0 0 16px rgba(108,99,255,0.3)" }}
        >
          <BookOpen className="w-4 h-4" />
          Get Study Strategy →
        </button>
      </div>
    </div>
  );
}

// ─── Reviews Tab ──────────────────────────────────────────────────────────────

type VoiceTab2 = "all" | "positive" | "negative";

function ReviewsTab({ data }: { data: ProfData }) {
  const [voiceTab, setVoiceTab] = useState<VoiceTab2>("all");

  const positiveVoices = (data.positiveVoices ?? []) as StudentVoice[];
  const negativeVoices = (data.negativeVoices ?? []) as NegativeVoice[];
  const breakdown = data.ratingBreakdown as RatingBreakdown | null | undefined;

  const displayedVoices =
    voiceTab === "positive" ? positiveVoices :
    voiceTab === "negative" ? negativeVoices :
    [...positiveVoices, ...negativeVoices];

  const topComplaints = negativeVoices
    .map((v) => v.mainComplaint)
    .filter((c): c is string => !!c)
    .slice(0, 3);

  const totalRated = (data.numRatings ?? 0);
  const highPct = breakdown ? Math.round((breakdown.fiveStars + breakdown.fourStars) / 2) : null;

  const legacyVoices = (data as { studentVoices?: { quote: string; sentiment?: string }[] }).studentVoices ?? [];
  const hasAnyVoices = positiveVoices.length > 0 || negativeVoices.length > 0 || legacyVoices.length > 0;

  return (
    <div className="space-y-5 page-enter">
      {/* Rating distribution */}
      {breakdown && (
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">Rating Distribution</p>
          {highPct !== null && (
            <p className="text-sm font-semibold text-foreground mb-4">
              {highPct}% of students rated 4–5 stars
              {totalRated > 0 && <span className="text-muted-foreground font-normal"> · {totalRated} total reviews</span>}
            </p>
          )}
          <div className="space-y-2.5">
            {[
              { stars: 5, pct: breakdown.fiveStars, color: "#00D4AA" },
              { stars: 4, pct: breakdown.fourStars, color: "#00D4AA" },
              { stars: 3, pct: breakdown.threeStars, color: "#F5A623" },
              { stars: 2, pct: breakdown.twoStars, color: "#FF6B6B" },
              { stars: 1, pct: breakdown.oneStar, color: "#FF6B6B" },
            ].map(({ stars, pct, color }) => (
              <div key={stars} className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-5 shrink-0 text-right">{stars}★</span>
                <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color, boxShadow: pct > 20 ? `0 0 6px ${color}55` : "none", transition: "width 0.7s ease" }} />
                </div>
                <span className="text-xs text-muted-foreground w-9 shrink-0 text-right tabular-nums">{pct}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab switcher */}
      {(positiveVoices.length > 0 || negativeVoices.length > 0) && (
        <div className="flex items-center gap-2 flex-wrap">
          {([
            { key: "all", label: "All", count: positiveVoices.length + negativeVoices.length },
            { key: "positive", label: "😊 Positive", count: positiveVoices.length },
            { key: "negative", label: "😤 Negative", count: negativeVoices.length },
          ] as { key: VoiceTab2; label: string; count: number }[]).map(({ key, label, count }) => (
            <button
              key={key}
              type="button"
              onClick={() => setVoiceTab(key)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                voiceTab === key ? "bg-primary/20 text-primary border-primary/40" : "bg-white/5 text-foreground/60 border-white/10 hover:bg-white/10"
              }`}
            >
              {label} <span className="ml-1 opacity-60">({count})</span>
            </button>
          ))}
        </div>
      )}

      {/* Voice cards grid */}
      {hasAnyVoices ? (
        <div className="grid sm:grid-cols-2 gap-3">
          {displayedVoices.length > 0 ? displayedVoices.map((voice, i) =>
            voice.sentiment === "positive" ? (
              <div key={i} className="rounded-2xl border border-l-4 p-4 flex flex-col gap-3"
                style={{ background: "rgba(0,212,170,0.05)", borderColor: "rgba(0,212,170,0.25)", borderLeftColor: "#00D4AA" }}>
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <StarRow rating={voice.rating} positive />
                  <div className="flex gap-1.5 flex-wrap">
                    {voice.grade && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Got a {voice.grade}</span>}
                    {voice.courseCode && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/15 text-violet-300 border border-violet-500/25">{voice.courseCode}</span>}
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-foreground/80 flex-1">{voice.quote}</p>
              </div>
            ) : (
              <div key={i} className="rounded-2xl border border-l-4 p-4 flex flex-col gap-3"
                style={{ background: "rgba(255,107,107,0.05)", borderColor: "rgba(255,107,107,0.22)", borderLeftColor: "#FF6B6B" }}>
                {(voice as NegativeVoice).mainComplaint && (
                  <span className="self-start px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/30">
                    ⚠ {(voice as NegativeVoice).mainComplaint}
                  </span>
                )}
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <StarRow rating={voice.rating} positive={false} />
                  <div className="flex gap-1.5 flex-wrap">
                    {voice.grade && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/30">Got a {voice.grade}</span>}
                    {voice.courseCode && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/15 text-violet-300 border border-violet-500/25">{voice.courseCode}</span>}
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-foreground/75 flex-1">{voice.quote}</p>
              </div>
            )
          ) : (
            <div className="sm:col-span-2 text-center py-8 text-muted-foreground text-sm">
              No {voiceTab} reviews available.
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground text-sm">No student reviews available for this professor.</div>
      )}

      {/* What hurt the rating */}
      {(voiceTab === "all" || voiceTab === "negative") && topComplaints.length > 0 && (
        <div className="rounded-xl p-4 border" style={{ background: "rgba(255,107,107,0.05)", borderColor: "rgba(255,107,107,0.2)" }}>
          <p className="text-xs font-bold uppercase tracking-widest text-red-400 mb-3">⚠ What Hurt the Rating</p>
          <ul className="space-y-1.5">
            {topComplaints.map((c, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-red-300/80">
                <span className="w-1.5 h-1.5 rounded-full bg-red-400/60 shrink-0" />
                {c}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── Strategy Tab ─────────────────────────────────────────────────────────────

function formatPlan(plan: StudyPlanResponse, profName: string, courseCode?: string): string {
  const lines: string[] = [];
  const hdr = courseCode ? `Study Plan — ${profName} / ${courseCode}` : `Study Plan — ${profName}`;
  lines.push(hdr, "=".repeat(hdr.length), "");
  lines.push(`⏱ ${plan.timeCommitment}`, "");
  lines.push("📅 Weekly Plan", plan.weeklyPlan, "");
  lines.push("📝 Exam Strategy", plan.examStrategy, "");
  lines.push("✅ Must Do"); plan.doThis.forEach((d, i) => lines.push(`  ${i + 1}. ${d}`));
  lines.push("", "❌ Avoid"); plan.avoidThis.forEach((d, i) => lines.push(`  ${i + 1}. ${d}`));
  lines.push("", "📚 Resources"); plan.resourceTips.forEach((d, i) => lines.push(`  ${i + 1}. ${d}`));
  if (plan.redditInsights?.length) { lines.push("", "💬 Reddit"); plan.redditInsights.forEach((d) => lines.push(`  • ${d}`)); }
  return lines.join("\n");
}

function StrategyTab({ data, courseCode, studentProfile }: {
  data: ProfData;
  courseCode?: string;
  studentProfile?: Record<string, unknown>;
}) {
  const studyPlan = useGetStudyPlan();
  const fired = useRef(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!fired.current) {
      fired.current = true;
      studyPlan.mutate({ data: { professorSummary: data as never, courseCode, studentProfile: studentProfile as never } });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const profName = data.professorName ?? "this professor";

  const handleCopy = async () => {
    if (!studyPlan.data) return;
    const text = formatPlan(studyPlan.data, profName, courseCode);
    try { await navigator.clipboard.writeText(text); } catch {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el); el.select(); document.execCommand("copy"); document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (studyPlan.isPending) {
    return (
      <div className="py-16 flex flex-col items-center gap-4 text-muted-foreground page-enter">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm font-medium">Building your personalized study plan…</p>
      </div>
    );
  }

  if (studyPlan.isError) {
    return (
      <div className="py-12 flex flex-col items-center gap-3 text-destructive page-enter">
        <AlertCircle className="w-7 h-7" />
        <p className="text-sm">Couldn't generate a study plan.{" "}
          <button type="button" className="underline font-medium"
            onClick={() => studyPlan.mutate({ data: { professorSummary: data as never, courseCode, studentProfile: studentProfile as never } })}>
            Try again
          </button>
        </p>
      </div>
    );
  }

  if (!studyPlan.data) return null;
  const plan = studyPlan.data;

  return (
    <div className="space-y-5 page-enter">
      {/* Time commitment badge */}
      <div className="text-center">
        <div className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold"
          style={{ background: "#252533", color: "#8B83FF" }}>
          <Clock className="w-4 h-4" />
          ⏱ {plan.timeCommitment}
        </div>
      </div>

      {/* Weekly Plan */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-4 h-4 text-violet-400 shrink-0" />
          <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">📅 Weekly Approach</h4>
        </div>
        <p className="text-sm leading-relaxed text-foreground/80">{plan.weeklyPlan}</p>
      </div>

      {/* Do This / Avoid */}
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4">
          <h4 className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-3">✅ Do This</h4>
          <ul className="space-y-2">
            {plan.doThis.map((item, i) => (
              <li key={i} className="flex gap-2 items-start">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span className="text-sm text-emerald-200/85 leading-snug">{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-red-500/25 bg-red-500/10 p-4">
          <h4 className="text-xs font-bold uppercase tracking-widest text-red-400 mb-3">❌ Avoid This</h4>
          <ul className="space-y-2">
            {plan.avoidThis.map((item, i) => (
              <li key={i} className="flex gap-2 items-start">
                <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span className="text-sm text-red-200/85 leading-snug">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Exam Strategy */}
      <div className="rounded-2xl border border-blue-500/25 bg-blue-500/10 p-5">
        <div className="flex items-center gap-2 mb-3">
          <FlaskConical className="w-4 h-4 text-blue-400 shrink-0" />
          <h4 className="text-xs font-bold uppercase tracking-widest text-blue-400">📝 Exam Strategy</h4>
        </div>
        <p className="text-sm leading-relaxed text-blue-200/80">{plan.examStrategy}</p>
      </div>

      {/* Resources */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">📚 Recommended Resources</p>
        <div className="grid sm:grid-cols-3 gap-3">
          {plan.resourceTips.map((tip, i) => (
            <div key={i} className="rounded-xl border border-border p-3 flex gap-2.5 items-start" style={{ background: "#252533" }}>
              <BookMarked className="w-4 h-4 text-violet-400/70 shrink-0 mt-0.5" />
              <p className="text-xs text-foreground/75 leading-relaxed">{tip}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Reddit Insights */}
      {plan.redditInsights && plan.redditInsights.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#FF4500]" />
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">From Reddit</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {plan.redditInsights.slice(0, 2).map((ins, i) => (
              <div key={i} className="pl-4 py-3 border-l-4 rounded-r-xl text-sm leading-relaxed flex items-start gap-2"
                style={{ borderLeftColor: "#FF4500", background: "rgba(255,69,0,0.08)", color: "rgba(255,180,150,0.85)" }}>
                <span className="text-[#FF4500] text-xs font-bold shrink-0 mt-0.5">↑</span>
                {ins}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Copy button */}
      <div className="pt-1">
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border border-border bg-card hover:bg-white/8 transition-colors"
        >
          {copied
            ? <><Check className="w-4 h-4 text-emerald-400" /><span className="text-emerald-400">Copied!</span></>
            : <><Copy className="w-4 h-4 text-muted-foreground" /><span className="text-foreground/70">Copy Full Study Plan</span></>}
        </button>
      </div>
    </div>
  );
}

// ─── Professor Page ───────────────────────────────────────────────────────────

type TabKey = "overview" | "reviews" | "strategy";

const TABS: { key: TabKey; label: string }[] = [
  { key: "overview", label: "📋 Overview" },
  { key: "reviews", label: "💬 Reviews" },
  { key: "strategy", label: "📚 Strategy" },
];

export default function ProfessorPage() {
  const searchString = useSearch();
  const [, navigate] = useLocation();
  const store = useStore();
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [copied, setCopied] = useState(false);

  const sp = new URLSearchParams(searchString);
  const urlName = sp.get("name") ?? "";
  const urlUni = sp.get("uni") ?? "";
  const urlCourse = sp.get("course") ?? undefined;

  const summarize = useSummarizeProfessor();

  const storeMatches =
    store.professorData &&
    store.professorQuery &&
    store.professorQuery.name.toLowerCase() === urlName.toLowerCase() &&
    store.professorQuery.uni.toLowerCase() === urlUni.toLowerCase();

  const data = storeMatches ? (store.professorData as ProfData) : null;

  useEffect(() => {
    if (!storeMatches && urlName && urlUni) {
      summarize.mutate({ data: { professorName: urlName, university: urlUni, courseCode: urlCourse } });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (summarize.isSuccess && summarize.data) {
      store.setProfessorResult(summarize.data as never, { name: urlName, uni: urlUni, course: urlCourse });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summarize.isSuccess, summarize.data]);

  const displayData = data ?? (summarize.isSuccess ? summarize.data as ProfData : null);

  const isPending = !storeMatches && summarize.isPending;
  const isError = !storeMatches && summarize.isError;

  const studentProfile = store.studentProfile;
  const profPayload = profilePayload(studentProfile);

  const courseCode = urlCourse ?? store.professorQuery?.course;

  const handleShare = async () => {
    try { await navigator.clipboard.writeText(window.location.href); } catch { /* ignore */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar showBackButton />

      {/* Loading state */}
      {isPending && (
        <div className="pt-20">
          <div className="container mx-auto max-w-3xl px-4 py-12">
            <ProfessorCardSkeleton />
          </div>
        </div>
      )}

      {/* Error state */}
      {isError && (
        <div className="pt-20 container mx-auto max-w-2xl px-4 py-12">
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 flex items-center gap-4">
            <AlertCircle className="w-7 h-7 text-destructive shrink-0" />
            <div>
              <p className="font-semibold text-destructive">Search failed</p>
              <p className="text-sm text-destructive/80 mt-0.5">
                {(summarize.error as { data?: { error?: string } } | null)?.data?.error ?? "Couldn't find data. Check the name and try again."}
              </p>
              <button type="button" onClick={() => navigate("/")}
                className="mt-2 text-sm text-destructive underline font-medium">
                ← Try a new search
              </button>
            </div>
          </div>
        </div>
      )}

      {/* No data state */}
      {displayData && isNoData(displayData) && (
        <div className="pt-20 container mx-auto max-w-2xl px-4 py-12">
          <NoDataState
            professorName={urlName}
            university={urlUni}
            onTryAgain={() => navigate("/")}
            onRetryGroq={() => summarize.mutate({ data: { professorName: urlName, university: urlUni, courseCode: urlCourse } })}
            onSearch={(n, u) => {
              const qs = new URLSearchParams({ name: n, uni: u });
              store.setProfessorResult(null as never, { name: n, uni: u });
              navigate(`/professor?${qs.toString()}`);
            }}
          />
        </div>
      )}

      {/* Full professor layout */}
      {displayData && !isNoData(displayData) && (
        <>
          {/* ─── Professor header (static, below fixed navbar) ─── */}
          <div style={{ paddingTop: 60 }}>
            <div style={{
              background: "#1A1A24",
              borderBottom: "1px solid rgba(255,255,255,0.08)",
              padding: "32px 40px 24px",
            }}>
              <div className="container mx-auto max-w-4xl flex items-center justify-between gap-6 flex-wrap">
                {/* Left: name + university */}
                <div className="flex-1 min-w-0">
                  <h1 style={{ fontSize: 32, fontWeight: 800, color: "#FFFFFF", marginBottom: 6, lineHeight: 1.1 }}>
                    {displayData.professorName ?? urlName}
                  </h1>
                  <p style={{ fontSize: 15, color: "#9B9BB4" }}>{displayData.university ?? urlUni}</p>
                </div>
                {/* Right: dial + rating label + share */}
                <div className="flex items-center gap-4 shrink-0">
                  <div className="flex flex-col items-center gap-2">
                    <ScoreDial score={displayData.overallScore} />
                    <span style={{
                      fontSize: 12, fontWeight: 700, letterSpacing: "0.08em",
                      color: scoreLabel(displayData.overallScore).color,
                      textTransform: "uppercase",
                    }}>
                      {scoreLabel(displayData.overallScore).text}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="p-2 rounded-lg border border-border hover:bg-white/5 transition-colors"
                    title="Share"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4 text-muted-foreground" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ─── Sticky tab bar (sticks at top of viewport below navbar) ─── */}
          <div
            className="sticky z-40 border-b border-border"
            style={{ top: 60, background: "#0F0F13" }}
          >
            <div className="container mx-auto max-w-4xl px-10">
              <div className="flex">
                {TABS.map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`px-4 sm:px-6 py-3 text-sm font-medium transition-colors border-b-2 ${
                      activeTab === key
                        ? "text-foreground font-semibold"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                    style={activeTab === key ? { borderBottomColor: "#6C63FF" } : { borderBottomColor: "transparent" }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ─── Tab content ─── */}
          <div className="mx-auto px-6 pb-16" style={{ maxWidth: 900, paddingTop: 32 }}>
            {activeTab === "overview" && (
              <OverviewTab
                data={displayData}
                courseCode={courseCode}
                onGoReviews={() => setActiveTab("reviews")}
                onGoStrategy={() => setActiveTab("strategy")}
              />
            )}
            {activeTab === "reviews" && <ReviewsTab data={displayData} />}
            {activeTab === "strategy" && (
              <StrategyTab
                data={displayData}
                courseCode={courseCode}
                studentProfile={profPayload}
              />
            )}
          </div>
        </>
      )}

      {/* Empty state — no URL params */}
      {!isPending && !isError && !displayData && (
        <div className="pt-20 container mx-auto max-w-2xl px-4 py-20 text-center">
          <p className="text-muted-foreground mb-4">No professor data found.</p>
          <Link href="/" className="text-primary underline font-medium">← Search for a professor</Link>
        </div>
      )}
    </div>
  );
}

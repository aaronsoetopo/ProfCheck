import { useEffect, useState } from "react";
import {
  BookOpen, ChevronDown, ChevronUp, CheckCircle2, XCircle,
  Clock, BookMarked, FlaskConical, Loader2, AlertCircle,
  Calendar, MessageSquare, Copy, Check,
} from "lucide-react";
import { useGetStudyPlan } from "@workspace/api-client-react";
import type { ProfessorSummary, StudyPlanResponse } from "@workspace/api-client-react";

interface StudentProfile {
  goal?: string;
  learningStyle?: string[];
  concern?: string;
  major?: string;
}

interface StudyPlanSectionProps {
  summary: ProfessorSummary & {
    professorName?: string;
    university?: string;
    numRatings?: number;
    noDataFound?: boolean;
  };
  courseCode?: string;
  studentProfile?: StudentProfile;
}

function formatPlanAsText(plan: StudyPlanResponse, profName: string, courseCode?: string): string {
  const lines: string[] = [];
  const header = courseCode
    ? `Study Strategy Plan — ${profName} / ${courseCode}`
    : `Study Strategy Plan — ${profName}`;
  lines.push(header);
  lines.push("=".repeat(header.length));
  lines.push("");
  lines.push(`⏱ Time Commitment: ${plan.timeCommitment}`);
  lines.push("");
  lines.push("📅 Weekly Plan");
  lines.push(plan.weeklyPlan);
  lines.push("");
  lines.push("📝 Exam Strategy");
  lines.push(plan.examStrategy);
  lines.push("");
  lines.push("✅ Must Do");
  plan.doThis.forEach((item, i) => lines.push(`  ${i + 1}. ${item}`));
  lines.push("");
  lines.push("❌ Avoid These");
  plan.avoidThis.forEach((item, i) => lines.push(`  ${i + 1}. ${item}`));
  lines.push("");
  lines.push("📚 Recommended Resources");
  plan.resourceTips.forEach((tip, i) => lines.push(`  ${i + 1}. ${tip}`));
  if (plan.redditInsights?.length) {
    lines.push("");
    lines.push("💬 From Reddit");
    plan.redditInsights.forEach((ins) => lines.push(`  • ${ins}`));
  }
  return lines.join("\n");
}

function ListItem({ text, color }: { text: string; color: "green" | "red" | "default" }) {
  const iconMap = {
    green: <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />,
    red: <XCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />,
    default: <BookMarked className="w-4 h-4 text-primary/50 shrink-0 mt-0.5" />,
  };
  const textMap = {
    green: "text-green-900/85",
    red: "text-red-900/85",
    default: "text-foreground/80",
  };
  return (
    <li className="flex gap-2.5 items-start">
      {iconMap[color]}
      <span className={`text-sm leading-relaxed ${textMap[color]}`}>{text}</span>
    </li>
  );
}

function PlanContent({ plan }: { plan: StudyPlanResponse }) {
  return (
    <div className="space-y-4 sm:space-y-5 pt-4 sm:pt-5 border-t border-border/50">
      {/* Time commitment badge */}
      <div className="flex items-center gap-2">
        <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Time commitment:</span>
        <span className="text-sm font-bold text-foreground">{plan.timeCommitment}</span>
      </div>

      {/* Weekly plan + Exam strategy */}
      <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-2 sm:mb-3">
            <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary/60 shrink-0" />
            <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Weekly Plan
            </h4>
          </div>
          <p className="text-sm leading-relaxed text-foreground/80">{plan.weeklyPlan}</p>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-2 sm:mb-3">
            <FlaskConical className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 shrink-0" />
            <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-blue-700">
              Exam Strategy
            </h4>
          </div>
          <p className="text-sm leading-relaxed text-blue-900/80">{plan.examStrategy}</p>
        </div>
      </div>

      {/* Do this / Avoid this */}
      <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 sm:p-4">
          <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-green-700 mb-2 sm:mb-3">
            ✓ Must Do
          </h4>
          <ul className="space-y-2">
            {plan.doThis.map((item, i) => (
              <ListItem key={i} text={item} color="green" />
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50 p-3 sm:p-4">
          <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-red-700 mb-2 sm:mb-3">
            ✗ Avoid These
          </h4>
          <ul className="space-y-2">
            {plan.avoidThis.map((item, i) => (
              <ListItem key={i} text={item} color="red" />
            ))}
          </ul>
        </div>
      </div>

      {/* Resources */}
      <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
        <div className="flex items-center gap-2 mb-2 sm:mb-3">
          <BookMarked className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary/60 shrink-0" />
          <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted-foreground">
            Recommended Resources
          </h4>
        </div>
        <ul className="space-y-2">
          {plan.resourceTips.map((tip, i) => (
            <ListItem key={i} text={tip} color="default" />
          ))}
        </ul>
      </div>

      {/* Reddit insights */}
      {plan.redditInsights && plan.redditInsights.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FF4500] shrink-0" />
            <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted-foreground">
              From Reddit
            </h4>
          </div>
          <div className="space-y-2">
            {plan.redditInsights.map((insight, i) => (
              <div
                key={i}
                className="pl-3 sm:pl-4 py-2 sm:py-2.5 border-l-4 rounded-r-xl bg-orange-50 text-sm text-orange-900/85 leading-relaxed"
                style={{ borderLeftColor: "#FF4500" }}
              >
                {insight}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudyPlanSection({ summary, courseCode, studentProfile }: StudyPlanSectionProps) {
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const studyPlan = useGetStudyPlan();

  const profName = summary.professorName ?? "this professor";
  const courseLabel = courseCode ? ` for ${courseCode}` : "";

  useEffect(() => {
    studyPlan.mutate({
      data: { professorSummary: summary, courseCode, studentProfile: studentProfile ?? undefined },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (studyPlan.isError) {
      const err = studyPlan.error as { data?: unknown; message?: string } | null;
      console.error("study-plan API error:", err?.data ?? err?.message ?? err);
    }
  }, [studyPlan.isError, studyPlan.error]);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!studyPlan.data) return;
    const text = formatPlanAsText(studyPlan.data, profName, courseCode);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
      {/* Header — toggle + copy button */}
      <div className="flex items-center gap-2 px-4 sm:px-6 py-3 sm:py-4">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex-1 flex items-center gap-2.5 hover:opacity-80 transition-opacity text-left min-w-0"
        >
          <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-primary shrink-0" />
          <div className="min-w-0">
            <span className="font-serif font-bold text-base sm:text-lg text-foreground leading-tight">
              📚 Your Study Strategy Plan
            </span>
            {!open && (
              <p className="text-xs text-muted-foreground mt-0.5 hidden sm:block truncate">
                Personalized for {profName}{courseLabel}
              </p>
            )}
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {/* Copy button — only when plan is ready */}
          {studyPlan.isSuccess && studyPlan.data && (
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-border bg-muted/60 hover:bg-muted transition-colors"
            >
              {copied
                ? <><Check className="w-3.5 h-3.5 text-green-600" /><span className="hidden sm:inline text-green-700">Copied!</span></>
                : <><Copy className="w-3.5 h-3.5 text-muted-foreground" /><span className="hidden sm:inline">Copy Plan</span></>}
            </button>
          )}

          {/* Spinner while loading */}
          {studyPlan.isPending && (
            <Loader2 className="w-3.5 h-3.5 text-muted-foreground animate-spin" />
          )}

          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="p-1 rounded hover:bg-muted/50 transition-colors"
            aria-label={open ? "Collapse" : "Expand"}
          >
            {open
              ? <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
              : <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />}
          </button>
        </div>
      </div>

      {/* Body — collapsible */}
      {open && (
        <div className="px-4 sm:px-6 pb-4 sm:pb-6">
          {studyPlan.isPending && (
            <div className="flex items-center gap-3 py-6 text-muted-foreground border-t border-border/50 pt-5">
              <Loader2 className="w-5 h-5 animate-spin shrink-0" />
              <div>
                <p className="text-sm font-medium">
                  Building your personalized study plan from Reddit &amp; RMP…
                </p>
                <p className="text-xs mt-0.5 opacity-70">This takes a few seconds</p>
              </div>
            </div>
          )}

          {studyPlan.isError && (
            <div className="flex items-center gap-3 py-5 text-destructive border-t border-border/50 pt-5">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p className="text-sm">
                Couldn't generate a study plan.{" "}
                <button
                  type="button"
                  className="underline underline-offset-2 font-medium"
                  onClick={() =>
                    studyPlan.mutate({ data: { professorSummary: summary, courseCode, studentProfile: studentProfile ?? undefined } })
                  }
                >
                  Try again
                </button>
              </p>
            </div>
          )}

          {studyPlan.isSuccess && studyPlan.data && (
            <PlanContent plan={studyPlan.data} />
          )}
        </div>
      )}
    </div>
  );
}

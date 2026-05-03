import { useState, useEffect, useRef } from "react";
import { useSearch } from "wouter";
import { useSummarizeProfessor } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  BookOpen,
  AlertCircle,
  User,
  School,
  ArrowRight,
  Scale,
  X,
  Share2,
  Check,
  Hash,
  ArrowLeftRight,
  Loader2,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Star,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ProfessorCard from "@/components/professor-card";
import ProfessorCardSkeleton from "@/components/professor-card-skeleton";
import CompareView from "@/components/compare-view";
import NoDataState from "@/components/no-data-state";
import StudyPlanSection from "@/components/study-plan-section";

// ─── Student Profile ──────────────────────────────────────────────────────────

interface StudentProfile {
  goals: string[];
  learningStyle: string[];
  concern: string;
  major: string;
}

const EMPTY_PROFILE: StudentProfile = { goals: [], learningStyle: [], concern: "", major: "" };

const GOALS = [
  "I want an easy A / high GPA",
  "I want to actually learn the material deeply",
  "I'm a first-time student in this subject",
  "I'm an advanced student / taken similar courses",
  "I'm balancing heavy workload (job, other hard classes)",
];

const LEARNING_STYLES = [
  "I learn best from lectures",
  "I prefer hands-on projects and labs",
  "I need lots of feedback on my work",
  "I study better solo",
  "I prefer group work and discussion",
];

const CONCERNS = [
  "Just exploring options",
  "Somewhat concerned about passing",
  "Very worried — this is a required course I must pass",
  "This course affects my GPA significantly",
];

function StudentProfilePanel({
  profile,
  onChange,
}: {
  profile: StudentProfile;
  onChange: (p: StudentProfile) => void;
}) {
  const [open, setOpen] = useState(false);
  const hasAnyValue =
    (profile.goals ?? []).length > 0 || (profile.learningStyle ?? []).length > 0 || profile.concern || profile.major;

  return (
    <div className="rounded-xl border border-border bg-card/60 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-violet-400 shrink-0" />
          <span className="text-sm font-medium text-foreground">Personalize my results</span>
          {hasAnyValue && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-violet-500/20 text-violet-300 text-[10px] font-bold uppercase tracking-wide border border-violet-500/30">
              ✦ Active
            </span>
          )}
        </div>
        {open
          ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
          : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
      </button>

      {open && (
        <div className="border-t border-border/60 px-4 pb-5 pt-4 space-y-5">
          {/* 1 · Student Type */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2.5">
              1 · Student Type — pick all that apply
            </p>
            <div className="space-y-2">
              {GOALS.map((goal) => (
                <label key={goal} className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="checkbox"
                    value={goal}
                    checked={profile.goals.includes(goal)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...profile.goals, goal]
                        : profile.goals.filter((g) => g !== goal);
                      onChange({ ...profile, goals: next });
                    }}
                    className="accent-violet-500 w-4 h-4 shrink-0"
                  />
                  <span className="text-sm text-foreground/60 group-hover:text-foreground transition-colors leading-snug">
                    {goal}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* 2 · Learning Style */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2.5">
              2 · Learning Style — pick all that apply
            </p>
            <div className="space-y-2">
              {LEARNING_STYLES.map((style) => (
                <label key={style} className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="checkbox"
                    value={style}
                    checked={profile.learningStyle.includes(style)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...profile.learningStyle, style]
                        : profile.learningStyle.filter((s) => s !== style);
                      onChange({ ...profile, learningStyle: next });
                    }}
                    className="accent-violet-500 w-4 h-4 shrink-0"
                  />
                  <span className="text-sm text-foreground/60 group-hover:text-foreground transition-colors leading-snug">
                    {style}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* 3 · Concern Level */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
              3 · Concern Level
            </p>
            <select
              value={profile.concern}
              onChange={(e) => onChange({ ...profile, concern: e.target.value })}
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0"
            >
              <option value="">Select your concern level…</option>
              {CONCERNS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* 4 · Major */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
              4 · Major / Field — optional
            </p>
            <Input
              type="text"
              placeholder="e.g. Electrical Engineering, Pre-med, Business"
              value={profile.major}
              onChange={(e) => onChange({ ...profile, major: e.target.value })}
              className="h-9 text-sm"
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Professor Autocomplete ───────────────────────────────────────────────────

interface AutocompleteSuggestion {
  name: string;
  school: string;
  rating: number;
  numRatings: number;
}

function ProfessorAutocomplete({
  value,
  onChange,
  onSelect,
  placeholder,
  required,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  onSelect: (name: string, school: string) => void;
  placeholder: string;
  required?: boolean;
  className?: string;
}) {
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchSuggestions = (q: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (q.trim().length < 2) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/autocomplete?q=${encodeURIComponent(q.trim())}`);
        if (res.ok) {
          const data = (await res.json()) as AutocompleteSuggestion[];
          setSuggestions(data);
          setOpen(data.length > 0);
        }
      } catch {
        // silent — just no suggestions
      } finally {
        setLoading(false);
      }
    }, 320);
  };

  useEffect(() => {
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={containerRef} className={`relative ${className ?? ""}`}>
      <User className="absolute left-3 top-3 w-4 h-4 text-muted-foreground z-10 pointer-events-none" />
      <input
        type="text"
        placeholder={placeholder}
        required={required}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          fetchSuggestions(e.target.value);
        }}
        onFocus={() => { if (suggestions.length > 0) setOpen(true); }}
        autoComplete="off"
        className="flex h-11 w-full rounded-md border border-input bg-background pl-9 pr-8 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      />
      {loading && (
        <Loader2 className="absolute right-3 top-3 w-4 h-4 animate-spin text-muted-foreground pointer-events-none" />
      )}

      {open && suggestions.length > 0 && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
          style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.5)" }}>
          {suggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              onMouseDown={() => {
                onSelect(s.name, s.school);
                setOpen(false);
                setSuggestions([]);
              }}
              className="w-full text-left px-4 py-2.5 hover:bg-white/5 transition-colors flex items-center justify-between gap-3 border-b border-border/40 last:border-0"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{s.name}</p>
                <p className="text-xs text-muted-foreground truncate">{s.school}</p>
              </div>
              {s.rating > 0 && (
                <div className="flex items-center gap-1 shrink-0">
                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                  <span className="text-xs font-bold text-foreground/60">{s.rating.toFixed(1)}</span>
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isNoData(data: { noDataFound?: boolean; overallScore?: number | null } | undefined) {
  if (!data) return false;
  return data.noDataFound === true || data.overallScore == null || data.overallScore === 0;
}

function profilePayload(p: StudentProfile): Record<string, unknown> | undefined {
  const goals = p.goals ?? [];
  const styles = p.learningStyle ?? [];
  if (!goals.length && !p.concern && !p.major && !styles.length) return undefined;
  return {
    goal: goals.length ? goals.join(", ") : undefined,
    learningStyle: styles.length ? styles : undefined,
    concern: p.concern || undefined,
    major: p.major || undefined,
  };
}

const STATUS_MESSAGES = [
  "Searching Rate My Professors…",
  "Scanning Reddit threads…",
  "Reading student reviews…",
  "Analyzing sentiment…",
  "Building your summary…",
];

function useCyclingStatus(active: boolean) {
  const [idx, setIdx] = useState(0);
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (active) {
      setIdx(0);
      ref.current = setInterval(() => setIdx((i) => (i + 1) % STATUS_MESSAGES.length), 2000);
    } else {
      if (ref.current) { clearInterval(ref.current); ref.current = null; }
    }
    return () => { if (ref.current) clearInterval(ref.current); };
  }, [active]);
  return idx;
}

function updateUrl(params: Record<string, string | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) sp.set(k, v);
  }
  const qs = sp.toString();
  window.history.replaceState(null, "", qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
}

// ─── Single-mode search row ───────────────────────────────────────────────────

interface SingleSearchRowProps {
  professorName: string;
  university: string;
  courseCode: string;
  onProfessorChange: (v: string) => void;
  onUniversityChange: (v: string) => void;
  onCourseCodeChange: (v: string) => void;
  onSelectSuggestion: (name: string, school: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isPending: boolean;
}

function SingleSearchRow({
  professorName, university, courseCode,
  onProfessorChange, onUniversityChange, onCourseCodeChange,
  onSelectSuggestion, onSubmit, isPending,
}: SingleSearchRowProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-2.5">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <ProfessorAutocomplete
          value={professorName}
          onChange={onProfessorChange}
          onSelect={onSelectSuggestion}
          placeholder="Professor Name"
          required
          className="flex-1"
        />
        <div className="relative flex-1">
          <School className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
          <Input type="text" placeholder="University (e.g. MIT, Stanford)" className="pl-10 h-11 text-sm"
            value={university} onChange={(e) => onUniversityChange(e.target.value)} required />
        </div>
        <Button type="submit" className="h-11 px-6 text-base font-semibold" disabled={isPending}
          style={{ background: "linear-gradient(135deg, #6C63FF, #8B5CF6)", boxShadow: isPending ? "none" : "0 0 20px rgba(108,99,255,0.4)" }}>
          {isPending
            ? <Loader2 className="w-5 h-5 animate-spin" />
            : <> Search <ArrowRight className="ml-2 w-4 h-4" /> </>}
        </Button>
      </div>
      <div className="relative">
        <Hash className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Course code — optional (e.g. MATH 192)"
          className="pl-9 h-10 text-sm placeholder:text-muted-foreground/60"
          value={courseCode}
          onChange={(e) => onCourseCodeChange(e.target.value)}
        />
      </div>
    </form>
  );
}

// ─── Compare-mode form ────────────────────────────────────────────────────────

interface CompareFormProps {
  name1: string; uni1: string;
  name2: string; uni2: string;
  courseCode: string;
  onName1Change: (v: string) => void; onUni1Change: (v: string) => void;
  onName2Change: (v: string) => void; onUni2Change: (v: string) => void;
  onCourseChange: (v: string) => void;
  onSelectProf1: (name: string, school: string) => void;
  onSelectProf2: (name: string, school: string) => void;
  onSwap: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isPending: boolean;
}

function CompareForm({
  name1, uni1, name2, uni2, courseCode,
  onName1Change, onUni1Change, onName2Change, onUni2Change,
  onCourseChange, onSelectProf1, onSelectProf2, onSwap, onSubmit, isPending,
}: CompareFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {/* Shared course code */}
      <div className="relative">
        <Hash className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Course code — optional (e.g. MATH 192)"
          className="pl-9 h-10 text-sm w-full"
          value={courseCode}
          onChange={(e) => onCourseChange(e.target.value)}
        />
      </div>

      {/* Two professor rows + swap */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 sm:gap-2 items-start">
        {/* Prof A */}
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border bg-violet-500/15 text-violet-300 border-violet-500/35 inline-block">
            Professor A
          </span>
          <ProfessorAutocomplete
            value={name1}
            onChange={onName1Change}
            onSelect={onSelectProf1}
            placeholder="Professor name"
            required
          />
          <div className="relative">
            <School className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input type="text" placeholder="University" className="pl-9 h-11"
              value={uni1} onChange={(e) => onUni1Change(e.target.value)} required />
          </div>
        </div>

        {/* Swap */}
        <div className="flex sm:flex-col items-center justify-center sm:pt-10 gap-2">
          <button
            type="button"
            onClick={onSwap}
            title="Swap professors"
            className="p-2 rounded-full border border-border bg-card hover:bg-white/10 transition-colors shrink-0"
          >
            <ArrowLeftRight className="w-4 h-4 text-muted-foreground" />
          </button>
          <span className="text-xs text-muted-foreground font-semibold uppercase tracking-widest sm:hidden">vs</span>
          <div className="hidden sm:block text-xs text-muted-foreground font-semibold uppercase tracking-widest">vs</div>
        </div>

        {/* Prof B */}
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border bg-teal-500/15 text-teal-300 border-teal-500/35 inline-block">
            Professor B
          </span>
          <ProfessorAutocomplete
            value={name2}
            onChange={onName2Change}
            onSelect={onSelectProf2}
            placeholder="Professor name"
            required
          />
          <div className="relative">
            <School className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input type="text" placeholder="University" className="pl-9 h-11"
              value={uni2} onChange={(e) => onUni2Change(e.target.value)} required />
          </div>
        </div>
      </div>

      {/* Compare Both button */}
      <div className="pt-1">
        <Button type="submit" className="w-full sm:w-auto h-12 px-8 text-base font-semibold" disabled={isPending}
          style={{ background: "linear-gradient(135deg, #6C63FF, #8B5CF6)", boxShadow: isPending ? "none" : "0 0 20px rgba(108,99,255,0.4)" }}>
          {isPending ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Comparing both professors…</>
          ) : (
            <><Scale className="w-4 h-4 mr-2" /> Compare Both <ArrowRight className="w-4 h-4 ml-2" /></>
          )}
        </Button>
      </div>
    </form>
  );
}

// ─── Home ─────────────────────────────────────────────────────────────────────

export default function Home() {
  const searchString = useSearch();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [compareMode, setCompareMode] = useState(false);

  const [studentProfile, setStudentProfile] = useState<StudentProfile>(EMPTY_PROFILE);

  const [name1, setName1] = useState("");
  const [uni1, setUni1] = useState("");
  const [course1, setCourse1] = useState("");
  const [searched1, setSearched1] = useState(false);

  const [cmpName1, setCmpName1] = useState("");
  const [cmpUni1, setCmpUni1] = useState("");
  const [cmpName2, setCmpName2] = useState("");
  const [cmpUni2, setCmpUni2] = useState("");
  const [sharedCourse, setSharedCourse] = useState("");
  const [comparedBoth, setComparedBoth] = useState(false);

  const summarize1 = useSummarizeProfessor();
  const summarize2 = useSummarizeProfessor();

  const statusIdx1 = useCyclingStatus(summarize1.isPending);

  useEffect(() => {
    const sp = new URLSearchParams(searchString);
    const n1 = sp.get("name") ?? "";
    const u1 = sp.get("uni") ?? "";
    const c = sp.get("course") ?? "";
    const n2 = sp.get("name2") ?? "";
    const u2 = sp.get("uni2") ?? "";
    const compare = sp.get("compare") === "1";

    if (compare) {
      setCompareMode(true);
      setCmpName1(n1); setCmpUni1(u1);
      setCmpName2(n2); setCmpUni2(u2);
      setSharedCourse(c);
      if (n1 && u1 && n2 && u2) {
        setComparedBoth(true);
        summarize1.mutate({ data: { professorName: n1, university: u1, courseCode: c || undefined } });
        summarize2.mutate({ data: { professorName: n2, university: u2, courseCode: c || undefined } });
      }
    } else if (n1 && u1) {
      setName1(n1); setUni1(u1); setCourse1(c);
      setSearched1(true);
      summarize1.mutate({ data: { professorName: n1, university: u1, courseCode: c || undefined } });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSingleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name1.trim() || !uni1.trim()) return;
    setSearched1(true);
    summarize1.mutate({
      data: {
        professorName: name1,
        university: uni1,
        courseCode: course1 || undefined,
        studentProfile: profilePayload(studentProfile) as never,
      },
    });
    updateUrl({ name: name1, uni: uni1, course: course1 || undefined });
  };

  const handleCompareBoth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmpName1.trim() || !cmpUni1.trim() || !cmpName2.trim() || !cmpUni2.trim()) return;
    const profile = profilePayload(studentProfile) as never;
    summarize1.mutate({ data: { professorName: cmpName1, university: cmpUni1, courseCode: sharedCourse || undefined, studentProfile: profile } });
    summarize2.mutate({ data: { professorName: cmpName2, university: cmpUni2, courseCode: sharedCourse || undefined, studentProfile: profile } });
    setComparedBoth(true);
    updateUrl({ compare: "1", name: cmpName1, uni: cmpUni1, name2: cmpName2, uni2: cmpUni2, course: sharedCourse || undefined });
  };

  const handleSwap = () => {
    setCmpName1(cmpName2); setCmpUni1(cmpUni2);
    setCmpName2(cmpName1); setCmpUni2(cmpUni1);
  };

  const handleToggleCompare = () => {
    setCompareMode((prev) => {
      if (prev) {
        setComparedBoth(false);
        summarize1.reset();
        summarize2.reset();
        updateUrl(searched1 ? { name: name1, uni: uni1, course: course1 || undefined } : {});
      } else {
        summarize1.reset();
        summarize2.reset();
      }
      return !prev;
    });
  };

  const triggerSingleSearch = (name: string, uni: string) => {
    setName1(name); setUni1(uni); setCourse1("");
    setSearched1(true);
    summarize1.mutate({ data: { professorName: name, university: uni, studentProfile: profilePayload(studentProfile) as never } });
    updateUrl({ name, uni });
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      const el = document.createElement("textarea");
      el.value = window.location.href;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopied(true);
    toast({ title: "Link copied!", description: "Share this URL to show the same professor." });
    setTimeout(() => setCopied(false), 2000);
  };

  const eitherPending = summarize1.isPending || summarize2.isPending;
  const bothReady = compareMode && comparedBoth && summarize1.isSuccess && summarize1.data && summarize2.isSuccess && summarize2.data;
  const showShare = (searched1 && !compareMode && (summarize1.isSuccess || summarize1.isError))
    || (compareMode && comparedBoth && (summarize1.isSuccess || summarize1.isError));

  return (
    <div className="min-h-screen bg-background">
      {/* Header / Navbar */}
      <header className="border-b border-border sticky top-0 z-40"
        style={{ background: "rgba(15,15,19,0.85)", backdropFilter: "blur(12px)" }}>
        <div className="container mx-auto max-w-6xl px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #6C63FF, #00D4AA)" }}>
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-foreground">ProfCheck</span>
          </div>
          <div className="flex items-center gap-2">
            {showShare && (
              <Button variant="outline" size="sm" className="gap-1.5 px-2.5 sm:px-3 border-border bg-transparent hover:bg-white/5" onClick={handleShare}>
                {copied
                  ? <><Check className="w-4 h-4 text-emerald-400" /><span className="hidden sm:inline text-emerald-400">Copied!</span></>
                  : <><Share2 className="w-4 h-4" /><span className="hidden sm:inline">Share</span></>}
              </Button>
            )}
            <Button
              variant={compareMode ? "default" : "outline"}
              size="sm"
              className={`gap-1.5 px-2.5 sm:px-3 transition-all border-border ${compareMode ? "" : "bg-transparent hover:bg-white/5"}`}
              style={compareMode ? { background: "linear-gradient(135deg, #6C63FF, #8B5CF6)", border: "none" } : {}}
              onClick={handleToggleCompare}
            >
              <Scale className="w-4 h-4" />
              <span className="hidden sm:inline">{compareMode ? "Compare Mode" : "Compare Profs"}</span>
              {compareMode && <X className="w-3.5 h-3.5 opacity-70" />}
            </Button>
          </div>
        </div>
      </header>

      <main className={`container mx-auto px-4 py-8 md:py-12 ${compareMode ? "max-w-6xl" : "max-w-5xl"}`}>

        {/* ── Compare mode ── */}
        {compareMode ? (
          <div className="space-y-8">
            <div className="text-center">
              <h1 className="font-bold text-3xl sm:text-4xl text-foreground mb-2">
                Compare Professors
              </h1>
              <p className="text-muted-foreground text-base">
                Enter both professors below and we'll analyse them at the same time.
              </p>
            </div>

            <div className="mx-auto max-w-3xl space-y-3">
              <CompareForm
                name1={cmpName1} uni1={cmpUni1}
                name2={cmpName2} uni2={cmpUni2}
                courseCode={sharedCourse}
                onName1Change={setCmpName1} onUni1Change={setCmpUni1}
                onName2Change={setCmpName2} onUni2Change={setCmpUni2}
                onCourseChange={setSharedCourse}
                onSelectProf1={(name, school) => { setCmpName1(name); if (!cmpUni1) setCmpUni1(school); }}
                onSelectProf2={(name, school) => { setCmpName2(name); if (!cmpUni2) setCmpUni2(school); }}
                onSwap={handleSwap}
                onSubmit={handleCompareBoth}
                isPending={eitherPending}
              />
              <StudentProfilePanel profile={studentProfile} onChange={setStudentProfile} />
            </div>

            {/* Loading state */}
            {comparedBoth && eitherPending && (
              <div className="space-y-4 animate-in fade-in duration-500">
                <p className="text-center text-sm font-medium text-muted-foreground flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  Comparing both professors at once…
                </p>
                <div className="grid lg:grid-cols-2 gap-6">
                  <ProfessorCardSkeleton />
                  <ProfessorCardSkeleton />
                </div>
              </div>
            )}

            {/* Error states */}
            {comparedBoth && !eitherPending && (
              <div className="space-y-3">
                {[
                  { s: summarize1, label: "Professor A" },
                  { s: summarize2, label: "Professor B" },
                ].map(({ s, label }) =>
                  s.isError ? (
                    <Card key={label} className="border-destructive/40 bg-destructive/10 max-w-2xl mx-auto">
                      <CardContent className="flex items-center gap-4 py-6">
                        <AlertCircle className="w-7 h-7 text-destructive shrink-0" />
                        <div>
                          <h3 className="font-semibold text-destructive">{label} search failed</h3>
                          <p className="text-destructive/80 text-sm mt-1">
                            {s.error?.data?.error ?? "Couldn't find data. Check the name and try again."}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  ) : null
                )}
              </div>
            )}

            {/* Results */}
            {comparedBoth && !eitherPending && (summarize1.isSuccess || summarize2.isSuccess) && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
                {summarize1.isSuccess && summarize1.data && isNoData(summarize1.data) && (
                  <NoDataState onSearch={triggerSingleSearch} />
                )}
                {summarize2.isSuccess && summarize2.data && isNoData(summarize2.data) && (
                  <NoDataState onSearch={() => {}} />
                )}
                {bothReady && (
                  <CompareView
                    prof1={summarize1.data!}
                    prof2={summarize2.data!}
                    courseCode={sharedCourse || undefined}
                    studentProfile={profilePayload(studentProfile) as never}
                  />
                )}
              </div>
            )}
          </div>

        ) : (
          /* ── Single mode ── */
          <div className="mx-auto max-w-2xl space-y-8">
            <div className="text-center">
              <h1 className="font-bold text-3xl sm:text-4xl md:text-5xl mb-4 leading-tight"
                style={{
                  background: "linear-gradient(135deg, #ffffff 30%, #6C63FF 70%, #00D4AA 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}>
                Honest intel. <br /> Better registration.
              </h1>
              <p className="text-muted-foreground mb-6 sm:mb-8 text-base sm:text-lg">
                Search for a professor to get an AI-powered summary of real student reviews. No fluff, just facts.
              </p>
            </div>

            <div className="space-y-3">
              <SingleSearchRow
                professorName={name1} university={uni1} courseCode={course1}
                onProfessorChange={setName1} onUniversityChange={setUni1} onCourseCodeChange={setCourse1}
                onSelectSuggestion={(name, school) => { setName1(name); if (!uni1) setUni1(school); }}
                onSubmit={handleSingleSearch} isPending={summarize1.isPending}
              />
              <StudentProfilePanel profile={studentProfile} onChange={setStudentProfile} />
            </div>

            {/* Cycling status */}
            <div className="h-6 flex items-center justify-center">
              {summarize1.isPending && (
                <p key={statusIdx1} className="text-sm text-muted-foreground font-medium animate-in fade-in duration-500">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary mr-2 animate-pulse" />
                  {STATUS_MESSAGES[statusIdx1]}
                </p>
              )}
            </div>

            {/* Single results */}
            {searched1 && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-4 sm:space-y-6">
                {summarize1.isPending && <ProfessorCardSkeleton />}
                {summarize1.isError && (
                  <Card className="border-destructive/40 bg-destructive/10">
                    <CardContent className="flex items-center gap-4 py-8">
                      <AlertCircle className="w-8 h-8 text-destructive shrink-0" />
                      <div>
                        <h3 className="font-semibold text-destructive text-lg">Search failed</h3>
                        <p className="text-destructive/80 mt-1">
                          {summarize1.error?.data?.error ?? "We couldn't find enough data. Try another name or check spelling."}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}
                {summarize1.isSuccess && summarize1.data && (
                  isNoData(summarize1.data)
                    ? <NoDataState onSearch={triggerSingleSearch} />
                    : <>
                        <ProfessorCard data={summarize1.data} />
                        <StudyPlanSection
                          summary={summarize1.data}
                          courseCode={course1 || undefined}
                          studentProfile={profilePayload(studentProfile) as never}
                        />
                      </>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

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
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ProfessorCard from "@/components/professor-card";
import ProfessorCardSkeleton from "@/components/professor-card-skeleton";
import CompareView from "@/components/compare-view";
import NoDataState from "@/components/no-data-state";
import StudyPlanSection from "@/components/study-plan-section";

// ─── Student Profile ──────────────────────────────────────────────────────────

interface StudentProfile {
  goal: string;
  learningStyle: string[];
  concern: string;
  major: string;
}

const EMPTY_PROFILE: StudentProfile = { goal: "", learningStyle: [], concern: "", major: "" };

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
    profile.goal || profile.learningStyle.length > 0 || profile.concern || profile.major;

  return (
    <div className="rounded-xl border border-border bg-card/50 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-violet-600 shrink-0" />
          <span className="text-sm font-medium text-foreground">Personalize my results</span>
          {hasAnyValue && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-violet-100 text-violet-700 text-[10px] font-bold uppercase tracking-wide">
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
              1 · Student Type
            </p>
            <div className="space-y-2">
              {GOALS.map((goal) => (
                <label key={goal} className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="radio"
                    name="studentGoal"
                    value={goal}
                    checked={profile.goal === goal}
                    onChange={() => onChange({ ...profile, goal })}
                    className="accent-violet-600 w-4 h-4 shrink-0"
                  />
                  <span className="text-sm text-foreground/75 group-hover:text-foreground transition-colors leading-snug">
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
                    className="accent-violet-600 w-4 h-4 shrink-0"
                  />
                  <span className="text-sm text-foreground/75 group-hover:text-foreground transition-colors leading-snug">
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
                <option key={c} value={c}>
                  {c}
                </option>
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

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isNoData(data: { noDataFound?: boolean; overallScore?: number | null } | undefined) {
  if (!data) return false;
  return data.noDataFound === true || data.overallScore == null || data.overallScore === 0;
}

function profilePayload(p: StudentProfile): StudentProfile | undefined {
  if (!p.goal && !p.concern && !p.major && !p.learningStyle.length) return undefined;
  return p;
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
  onSubmit: (e: React.FormEvent) => void;
  isPending: boolean;
}

function SingleSearchRow({
  professorName, university, courseCode,
  onProfessorChange, onUniversityChange, onCourseCodeChange,
  onSubmit, isPending,
}: SingleSearchRowProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-2.5">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <User className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
          <Input type="text" placeholder="Professor Name" className="pl-10 h-12 text-base"
            value={professorName} onChange={(e) => onProfessorChange(e.target.value)} required />
        </div>
        <div className="relative flex-1">
          <School className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
          <Input type="text" placeholder="University (e.g. MIT, Stanford)" className="pl-10 h-12 text-base"
            value={university} onChange={(e) => onUniversityChange(e.target.value)} required />
        </div>
        <Button type="submit" className="h-12 px-6 text-base" disabled={isPending}>
          {isPending
            ? <Loader2 className="w-5 h-5 animate-spin" />
            : <> Search <ArrowRight className="ml-2 w-4 h-4" /> </>}
        </Button>
      </div>
      <div className="relative max-w-xs">
        <Hash className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="e.g. MATH 101, CS 50 — optional"
          className="pl-9 h-10 text-sm text-muted-foreground placeholder:text-muted-foreground/60"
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
  onSwap: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isPending: boolean;
}

function CompareForm({
  name1, uni1, name2, uni2, courseCode,
  onName1Change, onUni1Change, onName2Change, onUni2Change,
  onCourseChange, onSwap, onSubmit, isPending,
}: CompareFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {/* Shared course code */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-xs">
          <Hash className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Shared course code — optional (e.g. MATH 101)"
            className="pl-9 h-10 text-sm"
            value={courseCode}
            onChange={(e) => onCourseChange(e.target.value)}
          />
        </div>
      </div>

      {/* Two professor rows + swap */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 sm:gap-2 items-start">
        {/* Prof A */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border bg-blue-50 text-blue-700 border-blue-200">
              Professor A
            </span>
          </div>
          <div className="relative">
            <User className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input type="text" placeholder="Professor name" className="pl-9 h-11"
              value={name1} onChange={(e) => onName1Change(e.target.value)} required />
          </div>
          <div className="relative">
            <School className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input type="text" placeholder="University" className="pl-9 h-11"
              value={uni1} onChange={(e) => onUni1Change(e.target.value)} required />
          </div>
        </div>

        {/* Swap */}
        <div className="flex sm:flex-col items-center justify-center sm:pt-8 gap-2">
          <button
            type="button"
            onClick={onSwap}
            title="Swap professors"
            className="p-2 rounded-full border border-border bg-card hover:bg-muted transition-colors shrink-0"
          >
            <ArrowLeftRight className="w-4 h-4 text-muted-foreground" />
          </button>
          <span className="text-xs text-muted-foreground font-semibold uppercase tracking-widest sm:hidden">vs</span>
          <div className="hidden sm:block text-xs text-muted-foreground font-semibold uppercase tracking-widest">vs</div>
        </div>

        {/* Prof B */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border bg-orange-50 text-orange-700 border-orange-200">
              Professor B
            </span>
          </div>
          <div className="relative">
            <User className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input type="text" placeholder="Professor name" className="pl-9 h-11"
              value={name2} onChange={(e) => onName2Change(e.target.value)} required />
          </div>
          <div className="relative">
            <School className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input type="text" placeholder="University" className="pl-9 h-11"
              value={uni2} onChange={(e) => onUni2Change(e.target.value)} required />
          </div>
        </div>
      </div>

      {/* Single Compare Both button */}
      <div className="pt-1">
        <Button type="submit" className="w-full sm:w-auto h-12 px-8 text-base font-semibold" disabled={isPending}>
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

  // Student profile — shared between single & compare mode
  const [studentProfile, setStudentProfile] = useState<StudentProfile>(EMPTY_PROFILE);

  // Single-mode state
  const [name1, setName1] = useState("");
  const [uni1, setUni1] = useState("");
  const [course1, setCourse1] = useState("");
  const [searched1, setSearched1] = useState(false);

  // Compare-mode state
  const [cmpName1, setCmpName1] = useState("");
  const [cmpUni1, setCmpUni1] = useState("");
  const [cmpName2, setCmpName2] = useState("");
  const [cmpUni2, setCmpUni2] = useState("");
  const [sharedCourse, setSharedCourse] = useState("");
  const [comparedBoth, setComparedBoth] = useState(false);

  const summarize1 = useSummarizeProfessor();
  const summarize2 = useSummarizeProfessor();

  const statusIdx1 = useCyclingStatus(summarize1.isPending);

  // Auto-trigger from URL params on first load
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

  // ── Handlers ──

  const handleSingleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name1.trim() || !uni1.trim()) return;
    setSearched1(true);
    summarize1.mutate({
      data: {
        professorName: name1,
        university: uni1,
        courseCode: course1 || undefined,
        studentProfile: profilePayload(studentProfile),
      },
    });
    updateUrl({ name: name1, uni: uni1, course: course1 || undefined });
  };

  const handleCompareBoth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmpName1.trim() || !cmpUni1.trim() || !cmpName2.trim() || !cmpUni2.trim()) return;
    const profile = profilePayload(studentProfile);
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
    summarize1.mutate({ data: { professorName: name, university: uni, studentProfile: profilePayload(studentProfile) } });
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
      <header className="border-b bg-card">
        <div className="container mx-auto max-w-6xl px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-primary" />
            <span className="font-serif font-bold text-xl tracking-tight">ProfCheck</span>
          </div>
          <div className="flex items-center gap-2">
            {showShare && (
              <Button variant="outline" size="sm" className="gap-1.5 px-2.5 sm:px-3" onClick={handleShare}>
                {copied
                  ? <><Check className="w-4 h-4 text-green-600" /><span className="hidden sm:inline">Copied!</span></>
                  : <><Share2 className="w-4 h-4" /><span className="hidden sm:inline">Share</span></>}
              </Button>
            )}
            <Button
              variant={compareMode ? "default" : "outline"}
              size="sm"
              className={`gap-1.5 px-2.5 sm:px-3 transition-all ${compareMode ? "bg-primary text-primary-foreground" : ""}`}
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
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-foreground mb-2">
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
                  <Loader2 className="w-4 h-4 animate-spin" />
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
                    <Card key={label} className="border-destructive bg-destructive/5 max-w-2xl mx-auto">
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

            {/* Side-by-side cards */}
            {comparedBoth && !eitherPending && (summarize1.isSuccess || summarize2.isSuccess) && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="grid lg:grid-cols-2 gap-6">
                  <div>
                    {summarize1.isSuccess && summarize1.data && (
                      isNoData(summarize1.data)
                        ? <NoDataState onSearch={triggerSingleSearch} />
                        : <ProfessorCard data={summarize1.data} />
                    )}
                  </div>
                  <div>
                    {summarize2.isSuccess && summarize2.data && (
                      isNoData(summarize2.data)
                        ? <NoDataState onSearch={() => {}} />
                        : <ProfessorCard data={summarize2.data} />
                    )}
                  </div>
                </div>

                {bothReady && (
                  <CompareView
                    prof1={summarize1.data!}
                    prof2={summarize2.data!}
                    courseCode={sharedCourse || undefined}
                    studentProfile={profilePayload(studentProfile)}
                  />
                )}
              </div>
            )}
          </div>

        ) : (
          /* ── Single mode ── */
          <div className="mx-auto max-w-2xl space-y-8">
            <div className="text-center">
              <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold mb-4 text-foreground">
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
                  <Card className="border-destructive bg-destructive/5">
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
                          studentProfile={profilePayload(studentProfile)}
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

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
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ProfessorCard from "@/components/professor-card";
import ProfessorCardSkeleton from "@/components/professor-card-skeleton";
import CompareView from "@/components/compare-view";
import NoDataState from "@/components/no-data-state";
import StudyPlanSection from "@/components/study-plan-section";

function isNoData(data: { noDataFound?: boolean; overallScore?: number | null } | undefined) {
  if (!data) return false;
  return data.noDataFound === true || data.overallScore == null || data.overallScore === 0;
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

interface SearchRowProps {
  professorName: string;
  university: string;
  courseCode: string;
  onProfessorChange: (v: string) => void;
  onUniversityChange: (v: string) => void;
  onCourseCodeChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isPending: boolean;
  label: string;
  accentClass?: string;
}

function SearchRow({
  professorName, university, courseCode,
  onProfessorChange, onUniversityChange, onCourseCodeChange,
  onSubmit, isPending, label, accentClass,
}: SearchRowProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-2.5">
      {/* Row 1: label + name + university + button */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="shrink-0 hidden sm:flex items-center">
          <span className={`text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${accentClass ?? "bg-primary/10 text-primary border-primary/20"}`}>
            {label}
          </span>
        </div>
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
            ? <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
            : <> Search <ArrowRight className="ml-2 w-4 h-4" /> </>}
        </Button>
      </div>

      {/* Row 2: course code (optional) */}
      <div className="flex sm:pl-[calc(theme(spacing.2)+theme(spacing.10)+theme(spacing.2.5)+theme(spacing.2.5))]">
        <div className="relative flex-1 max-w-xs">
          <Hash className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="e.g. MATH 101, CS 50 — optional"
            className="pl-9 h-10 text-sm text-muted-foreground placeholder:text-muted-foreground/60"
            value={courseCode}
            onChange={(e) => onCourseCodeChange(e.target.value)}
          />
        </div>
      </div>
    </form>
  );
}

export default function Home() {
  const searchString = useSearch();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [compareMode, setCompareMode] = useState(false);

  const [name1, setName1] = useState("");
  const [uni1, setUni1] = useState("");
  const [course1, setCourse1] = useState("");
  const [searched1, setSearched1] = useState(false);

  const [name2, setName2] = useState("");
  const [uni2, setUni2] = useState("");
  const [course2, setCourse2] = useState("");
  const [searched2, setSearched2] = useState(false);

  const summarize1 = useSummarizeProfessor();
  const summarize2 = useSummarizeProfessor();

  const statusIdx1 = useCyclingStatus(summarize1.isPending);
  const statusIdx2 = useCyclingStatus(summarize2.isPending);

  // Auto-trigger from URL params on first load
  useEffect(() => {
    const sp = new URLSearchParams(searchString);
    const n1 = sp.get("name") ?? "";
    const u1 = sp.get("uni") ?? "";
    const c1 = sp.get("course") ?? "";
    const n2 = sp.get("name2") ?? "";
    const u2 = sp.get("uni2") ?? "";
    const c2 = sp.get("course2") ?? "";
    const compare = sp.get("compare") === "1";

    if (n1 && u1) {
      setName1(n1); setUni1(u1); setCourse1(c1);
      setSearched1(true);
      summarize1.mutate({ data: { professorName: n1, university: u1, courseCode: c1 || undefined } });
    }
    if (compare && n2 && u2) {
      setCompareMode(true);
      setName2(n2); setUni2(u2); setCourse2(c2);
      setSearched2(true);
      summarize2.mutate({ data: { professorName: n2, university: u2, courseCode: c2 || undefined } });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch1 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name1.trim() || !uni1.trim()) return;
    setSearched1(true);
    summarize1.mutate({ data: { professorName: name1, university: uni1, courseCode: course1 || undefined } });
    updateUrl(
      compareMode
        ? { name: name1, uni: uni1, course: course1 || undefined, compare: "1", name2: name2 || undefined, uni2: uni2 || undefined, course2: course2 || undefined }
        : { name: name1, uni: uni1, course: course1 || undefined }
    );
  };

  const handleSearch2 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name2.trim() || !uni2.trim()) return;
    setSearched2(true);
    summarize2.mutate({ data: { professorName: name2, university: uni2, courseCode: course2 || undefined } });
    updateUrl({ name: name1, uni: uni1, course: course1 || undefined, compare: "1", name2, uni2, course2: course2 || undefined });
  };

  const handleToggleCompare = () => {
    setCompareMode((prev) => {
      if (prev) {
        setName2(""); setUni2(""); setCourse2(""); setSearched2(false); summarize2.reset();
        updateUrl(searched1 ? { name: name1, uni: uni1, course: course1 || undefined } : {});
      } else {
        if (searched1) updateUrl({ name: name1, uni: uni1, course: course1 || undefined, compare: "1" });
      }
      return !prev;
    });
  };

  const triggerSearch1 = (name: string, uni: string) => {
    setName1(name); setUni1(uni); setCourse1("");
    setSearched1(true);
    summarize1.mutate({ data: { professorName: name, university: uni } });
    updateUrl(compareMode ? { name, uni, compare: "1", name2: name2 || undefined, uni2: uni2 || undefined } : { name, uni });
  };

  const triggerSearch2 = (name: string, uni: string) => {
    setName2(name); setUni2(uni); setCourse2("");
    setSearched2(true);
    summarize2.mutate({ data: { professorName: name, university: uni } });
    updateUrl({ name: name1, uni: uni1, compare: "1", name2: name, uni2: uni });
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

  const bothReady =
    compareMode && summarize1.isSuccess && summarize1.data && summarize2.isSuccess && summarize2.data;
  const eitherPending = summarize1.isPending || summarize2.isPending;
  const showShare = searched1 && (summarize1.isSuccess || summarize1.isError);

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
        <div className={`mx-auto mb-8 ${compareMode ? "max-w-4xl" : "max-w-2xl"}`}>
          {!compareMode && (
            <>
              <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-center mb-4 text-foreground">
                Honest intel. <br /> Better registration.
              </h1>
              <p className="text-muted-foreground text-center mb-6 sm:mb-8 text-base sm:text-lg">
                Search for a professor to get an AI-powered summary of real student reviews. No fluff, just facts.
              </p>
            </>
          )}
          {compareMode && (
            <div className="text-center mb-6">
              <h1 className="font-serif text-3xl font-bold text-foreground mb-2">Compare Professors</h1>
              <p className="text-muted-foreground">Search two professors to get a side-by-side breakdown and AI verdict.</p>
            </div>
          )}

          <div className={`space-y-3 ${compareMode ? "divide-y divide-border pt-1" : ""}`}>
            <SearchRow
              professorName={name1} university={uni1} courseCode={course1}
              onProfessorChange={setName1} onUniversityChange={setUni1} onCourseCodeChange={setCourse1}
              onSubmit={handleSearch1} isPending={summarize1.isPending}
              label="Prof 1" accentClass="bg-blue-50 text-blue-700 border-blue-200"
            />
            {compareMode && (
              <div className="pt-3">
                <SearchRow
                  professorName={name2} university={uni2} courseCode={course2}
                  onProfessorChange={setName2} onUniversityChange={setUni2} onCourseCodeChange={setCourse2}
                  onSubmit={handleSearch2} isPending={summarize2.isPending}
                  label="Prof 2" accentClass="bg-orange-50 text-orange-700 border-orange-200"
                />
              </div>
            )}
          </div>

          <div className="h-8 mt-4 flex flex-col items-center justify-center gap-1">
            {summarize1.isPending && (
              <p key={`s1-${statusIdx1}`} className="text-sm text-muted-foreground font-medium animate-in fade-in duration-500">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-500 mr-2 animate-pulse" />
                {compareMode ? "Prof 1: " : ""}{STATUS_MESSAGES[statusIdx1]}
              </p>
            )}
            {compareMode && summarize2.isPending && (
              <p key={`s2-${statusIdx2}`} className="text-sm text-muted-foreground font-medium animate-in fade-in duration-500">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-orange-500 mr-2 animate-pulse" />
                Prof 2: {STATUS_MESSAGES[statusIdx2]}
              </p>
            )}
          </div>
        </div>

        {/* Results */}
        {compareMode ? (
          <div className="space-y-6">
            {(summarize1.isPending || summarize2.isPending) && !bothReady && (
              <div className="grid lg:grid-cols-2 gap-6 animate-in fade-in duration-500">
                {(searched1 || searched2) && (
                  <>
                    <div>
                      {summarize1.isPending || (searched1 && !summarize1.data)
                        ? <ProfessorCardSkeleton />
                        : summarize1.isSuccess && summarize1.data
                          ? isNoData(summarize1.data) ? <NoDataState onSearch={triggerSearch1} /> : <ProfessorCard data={summarize1.data} />
                          : null}
                    </div>
                    <div>
                      {summarize2.isPending
                        ? <ProfessorCardSkeleton />
                        : summarize2.isSuccess && summarize2.data
                          ? isNoData(summarize2.data) ? <NoDataState onSearch={triggerSearch2} /> : <ProfessorCard data={summarize2.data} />
                          : searched2 ? null : (
                            <div className="flex h-full min-h-64 items-center justify-center rounded-2xl border-2 border-dashed border-border text-muted-foreground text-sm">
                              Search a second professor above
                            </div>
                          )}
                    </div>
                  </>
                )}
              </div>
            )}

            {[{ s: summarize1, label: "Professor 1" }, { s: summarize2, label: "Professor 2" }].map(({ s, label }) =>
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

            {bothReady && !eitherPending && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <CompareView
                  prof1={summarize1.data!}
                  prof2={summarize2.data!}
                  courseCode={course1 || course2 || undefined}
                />
              </div>
            )}

            {!summarize2.isPending && !searched2 && summarize1.isSuccess && !bothReady && (
              <div className="flex items-center justify-center rounded-2xl border-2 border-dashed border-border py-12 text-muted-foreground text-sm">
                Search a second professor above to compare
              </div>
            )}
          </div>
        ) : (
          searched1 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              {summarize1.isPending && <ProfessorCardSkeleton />}
              {summarize1.isError && (
                <Card className="border-destructive bg-destructive/5 max-w-2xl mx-auto">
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
                  ? <NoDataState onSearch={triggerSearch1} />
                  : (
                    <div className="space-y-4 sm:space-y-6">
                      <ProfessorCard data={summarize1.data} />
                      <StudyPlanSection summary={summarize1.data} courseCode={course1 || undefined} />
                    </div>
                  )
              )}
            </div>
          )
        )}
      </main>
    </div>
  );
}

import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useSummarizeProfessor } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Scale, ArrowRight, ArrowLeftRight, School, Hash, Loader2, AlertCircle } from "lucide-react";
import Navbar from "@/components/navbar";
import ProfessorAutocomplete from "@/components/professor-autocomplete";
import StudentProfilePanel from "@/components/student-profile-panel";
import { useStore } from "@/lib/store";
import { EMPTY_PROFILE, profilePayload } from "@/lib/types";
import type { StudentProfile } from "@/lib/types";

export default function Compare() {
  const [, navigate] = useLocation();
  const store = useStore();

  const [name1, setName1] = useState("");
  const [uni1, setUni1] = useState("");
  const [name2, setName2] = useState("");
  const [uni2, setUni2] = useState("");
  const [course, setCourse] = useState("");
  const [studentProfile, setStudentProfile] = useState<StudentProfile>(EMPTY_PROFILE);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const summarize1 = useSummarizeProfessor();
  const summarize2 = useSummarizeProfessor();

  useEffect(() => {
    if (!submitted) return;
    if (
      summarize1.isSuccess && summarize1.data &&
      summarize2.isSuccess && summarize2.data
    ) {
      const profPayload = profilePayload(studentProfile);
      store.setCompareResult(
        { prof1: summarize1.data as never, prof2: summarize2.data as never, course: course || undefined },
        { name1, uni1, name2, uni2, course: course || undefined }
      );
      store.setStudentProfile(studentProfile);
      const qs = new URLSearchParams({ name1, uni1, name2, uni2 });
      if (course) qs.set("course", course);
      void profPayload;
      navigate(`/compare/result?${qs.toString()}`);
    }
    if (summarize1.isError || summarize2.isError) {
      setError("One or both professor searches failed. Check the names and try again.");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted, summarize1.isSuccess, summarize2.isSuccess, summarize1.isError, summarize2.isError]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name1.trim() || !uni1.trim() || !name2.trim() || !uni2.trim()) return;
    setError(null);
    setSubmitted(true);
    const profile = profilePayload(studentProfile) as never;
    summarize1.mutate({ data: { professorName: name1.trim(), university: uni1.trim(), courseCode: course.trim() || undefined, studentProfile: profile } });
    summarize2.mutate({ data: { professorName: name2.trim(), university: uni2.trim(), courseCode: course.trim() || undefined, studentProfile: profile } });
  };

  const isPending = summarize1.isPending || summarize2.isPending;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto max-w-3xl px-4 pt-28 pb-16">
        <div className="page-enter">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 mb-4 px-4 py-2 rounded-full border border-primary/30 bg-primary/10 text-primary text-sm font-semibold">
              <Scale className="w-4 h-4" />
              Compare Mode
            </div>
            <h1 className="font-bold text-3xl sm:text-4xl text-foreground mb-3">Compare Two Professors</h1>
            <p className="text-muted-foreground">Enter both professors below and we'll analyze them at the same time.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Shared course */}
            <div className="relative">
              <Hash className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Course code — optional (e.g. MATH 192)"
                className="pl-9 h-10 text-sm w-full"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
              />
            </div>

            {/* Two professor rows */}
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-4 sm:gap-3 items-start">
              {/* Prof A */}
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border bg-violet-500/15 text-violet-300 border-violet-500/35 inline-block">
                  Professor A
                </span>
                <ProfessorAutocomplete
                  value={name1}
                  onChange={setName1}
                  onSelect={(n, s) => { setName1(n); setUni1(s); }}
                  onSearchAnyway={() => {}}
                  placeholder="Professor name"
                  required
                  university={uni1}
                />
                <div className="relative">
                  <School className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input type="text" placeholder="University" className="pl-9 h-11"
                    value={uni1} onChange={(e) => setUni1(e.target.value)} required />
                </div>
              </div>

              {/* Swap */}
              <div className="flex sm:flex-col items-center justify-center sm:pt-10 gap-2">
                <button
                  type="button"
                  onClick={() => { const [n, u] = [name1, uni1]; setName1(name2); setUni1(uni2); setName2(n); setUni2(u); }}
                  className="p-2 rounded-full border border-border bg-card hover:bg-white/10 transition-colors shrink-0"
                  title="Swap professors"
                >
                  <ArrowLeftRight className="w-4 h-4 text-muted-foreground" />
                </button>
                <div className="text-xs text-muted-foreground font-semibold uppercase tracking-widest">vs</div>
              </div>

              {/* Prof B */}
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border bg-teal-500/15 text-teal-300 border-teal-500/35 inline-block">
                  Professor B
                </span>
                <ProfessorAutocomplete
                  value={name2}
                  onChange={setName2}
                  onSelect={(n, s) => { setName2(n); setUni2(s); }}
                  onSearchAnyway={() => {}}
                  placeholder="Professor name"
                  required
                  university={uni2}
                />
                <div className="relative">
                  <School className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input type="text" placeholder="University" className="pl-9 h-11"
                    value={uni2} onChange={(e) => setUni2(e.target.value)} required />
                </div>
              </div>
            </div>

            <StudentProfilePanel profile={studentProfile} onChange={setStudentProfile} />

            <Button
              type="submit"
              className="w-full sm:w-auto h-12 px-8 text-base font-semibold"
              disabled={isPending}
              style={{ background: "linear-gradient(135deg, #6C63FF, #8B5CF6)", boxShadow: isPending ? "none" : "0 0 20px rgba(108,99,255,0.4)" }}
            >
              {isPending
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Comparing both professors…</>
                : <><Scale className="w-4 h-4 mr-2" /> Compare Both <ArrowRight className="w-4 h-4 ml-2" /></>}
            </Button>
          </form>

          {error && (
            <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex items-center gap-3 text-destructive text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              {error}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

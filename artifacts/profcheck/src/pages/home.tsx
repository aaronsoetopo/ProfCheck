import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useSummarizeProfessor } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  School, ArrowRight, Hash, Loader2, AlertCircle,
} from "lucide-react";
import Navbar from "@/components/navbar";
import ProfessorAutocomplete from "@/components/professor-autocomplete";
import StudentProfilePanel from "@/components/student-profile-panel";
import { useStore } from "@/lib/store";
import { EMPTY_PROFILE, STATUS_MESSAGES, profilePayload } from "@/lib/types";
import type { StudentProfile } from "@/lib/types";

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

const FEATURE_CARDS = [
  {
    icon: "📊",
    title: "Real RMP Data",
    desc: "Pulls live ratings and reviews directly from Rate My Professors so you always have the latest intel.",
  },
  {
    icon: "🎯",
    title: "Personalized Strategy",
    desc: "Tell us your goals and learning style — get advice tailored to you, not just generic summaries.",
  },
  {
    icon: "⚖",
    title: "Side-by-Side Compare",
    desc: "Can't decide between two profs? Compare them head-to-head and get an AI verdict on who wins.",
  },
];

export default function Home() {
  const [, navigate] = useLocation();
  const store = useStore();

  const [name, setName] = useState("");
  const [uni, setUni] = useState("");
  const [course, setCourse] = useState("");
  const [studentProfile, setStudentProfile] = useState<StudentProfile>(EMPTY_PROFILE);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const summarize = useSummarizeProfessor();
  const statusIdx = useCyclingStatus(summarize.isPending);

  useEffect(() => {
    if (summarize.isSuccess && summarize.data) {
      store.setProfessorResult(summarize.data as never, { name, uni, course: course || undefined });
      store.setStudentProfile(studentProfile);
      const qs = new URLSearchParams({ name, uni });
      if (course) qs.set("course", course);
      navigate(`/professor?${qs.toString()}`);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summarize.isSuccess, summarize.data]);

  useEffect(() => {
    if (summarize.isError) {
      const err = summarize.error as { data?: { error?: string }; message?: string } | null;
      setSubmitError(err?.data?.error ?? err?.message ?? "Search failed. Please check the name and try again.");
    }
  }, [summarize.isError, summarize.error]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !uni.trim()) return;
    setSubmitError(null);
    summarize.mutate({
      data: {
        professorName: name.trim(),
        university: uni.trim(),
        courseCode: course.trim() || undefined,
        studentProfile: profilePayload(studentProfile) as never,
      },
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto max-w-2xl px-4 pt-28 pb-16">
        <div className="page-enter">
          {/* Hero */}
          <div className="text-center mb-10">
            <h1
              className="font-bold text-4xl sm:text-5xl mb-4 leading-tight"
              style={{
                background: "linear-gradient(135deg, var(--hero-text-start, #ffffff) 30%, #6C63FF 70%, #00D4AA 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Honest intel.<br />Better registration.
            </h1>
            <p className="text-muted-foreground text-base sm:text-lg">
              Search for a professor to get an AI-powered summary of real student reviews.
              No fluff, just facts.
            </p>
          </div>

          {/* Search form */}
          <div className="space-y-3">
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <ProfessorAutocomplete
                  value={name}
                  onChange={setName}
                  onSelect={(n, s) => { setName(n); setUni(s); }}
                  onSearchAnyway={handleSubmit as unknown as () => void}
                  placeholder="Professor Name"
                  required
                  className="flex-1"
                  university={uni}
                />
                <div className="relative flex-1">
                  <School className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="University (e.g. MIT, Stanford)"
                    className="pl-10 h-11 text-sm"
                    value={uni}
                    onChange={(e) => setUni(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  className="h-11 px-6 text-base font-semibold shrink-0"
                  disabled={summarize.isPending}
                  style={{
                    background: "linear-gradient(135deg, #6C63FF, #8B5CF6)",
                    boxShadow: summarize.isPending ? "none" : "0 0 20px rgba(108,99,255,0.4)",
                  }}
                >
                  {summarize.isPending
                    ? <Loader2 className="w-5 h-5 animate-spin" />
                    : <><span>Search</span><ArrowRight className="ml-2 w-4 h-4" /></>}
                </Button>
              </div>
              <div className="relative">
                <Hash className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Course code — optional (e.g. MATH 192)"
                  className="pl-9 h-10 text-sm placeholder:text-muted-foreground/60"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                />
              </div>
            </form>

            <StudentProfilePanel profile={studentProfile} onChange={setStudentProfile} />
          </div>

          {/* Status / Error */}
          <div className="h-8 flex items-center justify-center mt-4">
            {summarize.isPending && (
              <p key={statusIdx} className="text-sm text-muted-foreground font-medium animate-in fade-in duration-500 flex items-center gap-2">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                {STATUS_MESSAGES[statusIdx]}
              </p>
            )}
            {submitError && !summarize.isPending && (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {submitError}
              </div>
            )}
          </div>

          {/* Feature cards */}
          {!summarize.isPending && (
            <div className="grid sm:grid-cols-3 gap-4 mt-8">
              {FEATURE_CARDS.map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl p-6 flex flex-col gap-3 border border-border"
                  style={{ background: "#1A1A24", borderRadius: 16 }}
                >
                  <span style={{ fontSize: 32 }}>{card.icon}</span>
                  <p className="font-bold text-[15px] text-foreground leading-tight">{card.title}</p>
                  <p className="text-[13px] text-muted-foreground leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

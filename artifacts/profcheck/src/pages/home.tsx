import { useState } from "react";
import { useSummarizeProfessor } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Search, BookOpen, AlertCircle, Quote, ThumbsUp, ThumbsDown, User, School, ArrowRight } from "lucide-react";
import type { ProfessorSummary } from "@workspace/api-client-react/src/generated/api.schemas";

export default function Home() {
  const [professorName, setProfessorName] = useState("");
  const [university, setUniversity] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  const summarize = useSummarizeProfessor();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!professorName.trim() || !university.trim()) return;

    setHasSearched(true);
    summarize.mutate({ data: { professorName, university } });
  };

  const getScoreColor = (score: number) => {
    if (score >= 4) return "text-green-600";
    if (score >= 3) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto max-w-5xl px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-primary" />
            <span className="font-serif font-bold text-xl tracking-tight">ProfCheck</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-5xl px-4 py-8 md:py-12">
        <div className="max-w-2xl mx-auto mb-12">
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-center mb-4 text-foreground">
            Honest intel. <br /> Better registration.
          </h1>
          <p className="text-muted-foreground text-center mb-8 text-lg">
            Search for a professor to get an AI-powered, data-driven summary of student reviews. No fluff, just facts.
          </p>

          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <User className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Professor Name"
                className="pl-10 h-12 text-base"
                value={professorName}
                onChange={(e) => setProfessorName(e.target.value)}
                required
              />
            </div>
            <div className="relative flex-1">
              <School className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="University"
                className="pl-10 h-12 text-base"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="h-12 px-8 text-base" disabled={summarize.isPending}>
              {summarize.isPending ? (
                <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  Search <ArrowRight className="ml-2 w-4 h-4" />
                </>
              )}
            </Button>
          </form>
        </div>

        {hasSearched && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {summarize.isPending && (
              <div className="space-y-6 max-w-4xl mx-auto">
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="h-32 bg-muted rounded-xl animate-pulse" />
                  <div className="h-32 bg-muted rounded-xl animate-pulse md:col-span-2" />
                </div>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="h-64 bg-muted rounded-xl animate-pulse" />
                  <div className="h-64 bg-muted rounded-xl animate-pulse" />
                </div>
              </div>
            )}

            {summarize.isError && (
              <Card className="border-destructive bg-destructive/5 max-w-2xl mx-auto">
                <CardContent className="flex items-center gap-4 py-8">
                  <AlertCircle className="w-8 h-8 text-destructive" />
                  <div>
                    <h3 className="font-semibold text-destructive text-lg">Search failed</h3>
                    <p className="text-destructive/80">
                      {summarize.error?.error || "We couldn't find enough data or there was an error processing the request. Please try another professor."}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {summarize.isSuccess && summarize.data && (
              <div className="space-y-8 max-w-4xl mx-auto">
                {/* Top Stats */}
                <div className="grid md:grid-cols-3 gap-6">
                  <Card className="bg-primary text-primary-foreground">
                    <CardContent className="py-8 flex flex-col items-center justify-center text-center">
                      <div className="text-sm font-medium opacity-80 uppercase tracking-wider mb-2">Overall Rating</div>
                      <div className="text-6xl font-serif font-bold tracking-tighter">
                        {summarize.data.overallScore.toFixed(1)}
                        <span className="text-2xl opacity-60">/5</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="md:col-span-2">
                    <CardContent className="py-8 flex flex-col justify-center h-full gap-6">
                      <div className="grid grid-cols-2 gap-8">
                        <div>
                          <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">Difficulty</div>
                          <div className="flex items-center gap-3">
                            <div className="text-3xl font-bold">{summarize.data.difficulty.toFixed(1)}</div>
                            <div className="flex gap-1 flex-1">
                              {[1, 2, 3, 4, 5].map((level) => (
                                <div 
                                  key={level} 
                                  className={`h-2 flex-1 rounded-sm ${level <= Math.round(summarize.data.difficulty) ? 'bg-secondary' : 'bg-muted'}`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">Would Take Again</div>
                          <div className="flex items-baseline gap-2">
                            <div className="text-3xl font-bold">{summarize.data.wouldTakeAgain}%</div>
                            <div className="text-sm text-muted-foreground font-medium">of students</div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex flex-wrap gap-2">
                          {summarize.data.tags.map((tag, i) => (
                            <Badge key={i} variant="secondary" className="px-3 py-1 bg-muted text-foreground hover:bg-muted font-medium">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Pros and Cons */}
                <div className="grid md:grid-cols-2 gap-6">
                  <Card className="border-green-100 bg-green-50/30">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-green-800 flex items-center gap-2">
                        <ThumbsUp className="w-5 h-5" /> The Good
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-4">
                        {summarize.data.pros.map((pro, i) => (
                          <li key={i} className="flex gap-3">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-2 shrink-0" />
                            <span className="text-green-950/80 leading-relaxed">{pro}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  <Card className="border-red-100 bg-red-50/30">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-red-800 flex items-center gap-2">
                        <ThumbsDown className="w-5 h-5" /> The Bad
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-4">
                        {summarize.data.cons.map((con, i) => (
                          <li key={i} className="flex gap-3">
                            <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-2 shrink-0" />
                            <span className="text-red-950/80 leading-relaxed">{con}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </div>

                {/* Study Strategy */}
                <Card>
                  <CardHeader className="bg-muted/50 border-b">
                    <CardTitle className="font-serif">How to Succeed</CardTitle>
                    <CardDescription>Consolidated strategy from successful students</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <p className="text-lg leading-relaxed text-foreground/90">
                      {summarize.data.studyStrategy}
                    </p>
                  </CardContent>
                </Card>

                {/* Quotes */}
                <div>
                  <h3 className="font-serif text-2xl font-bold mb-6 flex items-center gap-2">
                    <Quote className="w-6 h-6 text-secondary" /> 
                    Notable Quotes
                  </h3>
                  <div className="grid md:grid-cols-3 gap-4">
                    {summarize.data.topQuotes.map((quote, i) => (
                      <Card key={i} className="bg-primary text-primary-foreground border-none">
                        <CardContent className="pt-6 pb-6 relative">
                          <Quote className="w-10 h-10 absolute top-4 left-4 text-white/10" />
                          <p className="relative z-10 text-primary-foreground/90 leading-relaxed font-medium italic">
                            "{quote}"
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

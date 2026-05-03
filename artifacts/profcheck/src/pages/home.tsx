import { useState } from "react";
import { useSummarizeProfessor } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { BookOpen, AlertCircle, User, School, ArrowRight } from "lucide-react";
import ProfessorCard from "@/components/professor-card";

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

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto max-w-5xl px-4 h-16 flex items-center">
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-primary" />
            <span className="font-serif font-bold text-xl tracking-tight">ProfCheck</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-5xl px-4 py-8 md:py-12">
        {/* Search hero */}
        <div className="max-w-2xl mx-auto mb-12">
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-center mb-4 text-foreground">
            Honest intel. <br /> Better registration.
          </h1>
          <p className="text-muted-foreground text-center mb-8 text-lg">
            Search for a professor to get an AI-powered summary of real student reviews. No fluff, just facts.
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
                placeholder="University (e.g. MIT, Stanford)"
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

        {/* Results area */}
        {hasSearched && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Loading skeleton */}
            {summarize.isPending && (
              <div className="space-y-6 max-w-4xl mx-auto">
                <div className="h-10 w-56 mx-auto bg-muted rounded-lg animate-pulse" />
                <div className="h-52 bg-muted rounded-2xl animate-pulse" />
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="h-40 bg-muted rounded-2xl animate-pulse" />
                  <div className="h-40 bg-muted rounded-2xl animate-pulse" />
                </div>
                <div className="h-28 bg-muted rounded-2xl animate-pulse" />
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="h-36 bg-muted rounded-2xl animate-pulse" />
                  <div className="h-36 bg-muted rounded-2xl animate-pulse" />
                  <div className="h-36 bg-muted rounded-2xl animate-pulse" />
                </div>
              </div>
            )}

            {/* Error */}
            {summarize.isError && (
              <Card className="border-destructive bg-destructive/5 max-w-2xl mx-auto">
                <CardContent className="flex items-center gap-4 py-8">
                  <AlertCircle className="w-8 h-8 text-destructive shrink-0" />
                  <div>
                    <h3 className="font-semibold text-destructive text-lg">Search failed</h3>
                    <p className="text-destructive/80 mt-1">
                      {summarize.error?.data?.error ||
                        "We couldn't find enough data or there was an error. Please try another professor or check the name spelling."}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Result card */}
            {summarize.isSuccess && summarize.data && (
              <ProfessorCard data={summarize.data} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}

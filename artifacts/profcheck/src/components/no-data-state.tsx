import { SearchX, Lightbulb, RotateCcw, Zap } from "lucide-react";

const SUGGESTED = [
  { name: "Michael Sandel", uni: "Harvard University" },
  { name: "Andrew Ng", uni: "Stanford University" },
  { name: "Richard Thaler", uni: "University of Chicago" },
];

interface NoDataStateProps {
  professorName?: string;
  university?: string;
  message?: string;
  onTryAgain?: () => void;
  onRetryGroq?: () => void;
  onSearch: (name: string, uni: string) => void;
}

export default function NoDataState({
  professorName,
  university,
  message,
  onTryAgain,
  onRetryGroq,
  onSearch,
}: NoDataStateProps) {
  const hasContext = professorName && university;

  if (hasContext) {
    return (
      <div
        className="max-w-2xl mx-auto rounded-[20px] p-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-500"
        style={{
          background: "rgba(255,107,107,0.05)",
          border: "1px solid rgba(255,107,107,0.2)",
        }}
      >
        <div className="text-5xl mb-5">🔍</div>
        <h2 className="font-bold text-xl text-foreground mb-3">
          Professor not found
        </h2>
        <p className="text-muted-foreground text-sm leading-relaxed mb-2 max-w-md mx-auto">
          {message ?? (
            <>
              We couldn't find <span className="text-foreground/80 font-medium">"{professorName}"</span> at{" "}
              <span className="text-foreground/80 font-medium">"{university}"</span> on Rate My Professors.
              Please check the spelling or select a professor from the dropdown suggestions.
            </>
          )}
        </p>

        <div className="inline-flex items-start gap-2 rounded-xl px-4 py-3 text-sm text-left mb-7 max-w-sm border border-amber-500/25 bg-amber-500/10 text-amber-200/80 mx-auto">
          <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>Try the dropdown — start typing in the professor name field to see RMP matches.</span>
        </div>

        <div className="flex items-center justify-center gap-3 flex-wrap">
          {onTryAgain && (
            <button
              type="button"
              onClick={onTryAgain}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border border-border bg-transparent text-foreground/70 hover:bg-white/5 hover:text-foreground transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              Try again
            </button>
          )}
          {onRetryGroq && (
            <button
              type="button"
              onClick={onRetryGroq}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
              style={{
                background: "linear-gradient(135deg, #6C63FF, #8B5CF6)",
                boxShadow: "0 0 16px rgba(108,99,255,0.35)",
              }}
            >
              <Zap className="w-4 h-4" />
              Search without RMP
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto text-center py-12 px-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-center mb-6">
        <div className="w-20 h-20 rounded-full flex items-center justify-center"
          style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
          <SearchX className="w-9 h-9 text-muted-foreground" />
        </div>
      </div>

      <h2 className="font-bold text-2xl text-foreground mb-3">
        Not enough reviews found
      </h2>

      <p className="text-muted-foreground leading-relaxed mb-2">
        We couldn't find enough student reviews for this professor.
      </p>

      <div className="inline-flex items-start gap-2 rounded-xl px-4 py-3 text-sm text-left mb-8 max-w-md border border-amber-500/25 bg-amber-500/10 text-amber-200/80">
        <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          Check spelling, try their full name, or search a professor at a larger university.
        </span>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">
          Try a popular professor
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {SUGGESTED.map(({ name, uni }) => (
            <button
              key={name}
              onClick={() => onSearch(name, uni)}
              className="group flex flex-col items-start px-4 py-2.5 rounded-xl border bg-card border-border hover:border-primary/60 hover:bg-primary/10 transition-all duration-150 text-left"
              style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.3)" }}
            >
              <span className="text-sm font-semibold leading-tight text-foreground group-hover:text-primary transition-colors">{name}</span>
              <span className="text-xs text-muted-foreground mt-0.5 transition-colors">{uni}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

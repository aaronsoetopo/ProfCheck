import { SearchX, Lightbulb } from "lucide-react";

const SUGGESTED = [
  { name: "Michael Sandel", uni: "Harvard University" },
  { name: "Andrew Ng", uni: "Stanford University" },
  { name: "Richard Thaler", uni: "University of Chicago" },
];

interface NoDataStateProps {
  onSearch: (name: string, uni: string) => void;
}

export default function NoDataState({ onSearch }: NoDataStateProps) {
  return (
    <div className="max-w-2xl mx-auto text-center py-12 px-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Icon */}
      <div className="flex justify-center mb-6">
        <div className="w-20 h-20 rounded-full flex items-center justify-center"
          style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
          <SearchX className="w-9 h-9 text-muted-foreground" />
        </div>
      </div>

      {/* Heading */}
      <h2 className="font-bold text-2xl text-foreground mb-3">
        Not enough reviews found
      </h2>

      {/* Message */}
      <p className="text-muted-foreground leading-relaxed mb-2">
        We couldn't find enough student reviews for this professor.
      </p>

      {/* Tips */}
      <div className="inline-flex items-start gap-2 rounded-xl px-4 py-3 text-sm text-left mb-8 max-w-md border border-amber-500/25 bg-amber-500/10 text-amber-200/80">
        <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          Check spelling, try their full name, or search a professor at a larger university.
        </span>
      </div>

      {/* Suggested professors */}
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
              <span className="text-xs text-muted-foreground mt-0.5 transition-colors">
                {uni}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

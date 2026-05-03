import { useState, useEffect, useRef } from "react";
import { User, Loader2, Check } from "lucide-react";

export interface AutocompleteSuggestion {
  name: string;
  school: string;
  rating: number;
  numRatings: number;
}

function ratingBadgeColor(r: number): string {
  if (r >= 4) return "#00D4AA";
  if (r >= 2.5) return "#F5A623";
  return "#FF6B6B";
}

interface ProfessorAutocompleteProps {
  value: string;
  onChange: (v: string) => void;
  onSelect: (name: string, school: string) => void;
  onSearchAnyway?: () => void;
  placeholder: string;
  required?: boolean;
  className?: string;
  university?: string;
}

export default function ProfessorAutocomplete({
  value,
  onChange,
  onSelect,
  onSearchAnyway,
  placeholder,
  required,
  className,
  university,
}: ProfessorAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [noResults, setNoResults] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchSuggestions = (q: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setConfirmed(false);
    if (q.trim().length < 2) {
      setSuggestions([]);
      setNoResults(false);
      setOpen(false);
      return;
    }
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const uniParam = university ? `&uni=${encodeURIComponent(university)}` : "";
        const res = await fetch(`/api/autocomplete?q=${encodeURIComponent(q.trim())}${uniParam}`);
        if (res.ok) {
          const data = (await res.json()) as AutocompleteSuggestion[];
          setSuggestions(data);
          setNoResults(q.trim().length >= 3 && data.length === 0);
          setOpen(true);
        }
      } catch {
        // silent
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

  const showDropdown = open && (suggestions.length > 0 || noResults);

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
        onFocus={() => { if (suggestions.length > 0 || noResults) setOpen(true); }}
        autoComplete="off"
        className={`flex h-11 w-full rounded-md border bg-background pl-9 pr-8 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors ${confirmed ? "border-emerald-500/60" : "border-input"}`}
      />
      {loading && (
        <Loader2 className="absolute right-3 top-3 w-4 h-4 animate-spin text-muted-foreground pointer-events-none" />
      )}
      {confirmed && !loading && (
        <Check className="absolute right-3 top-3 w-4 h-4 text-emerald-400 pointer-events-none" />
      )}

      {showDropdown && (
        <div
          className="absolute top-full left-0 right-0 z-50 mt-1 rounded-xl overflow-hidden overflow-y-auto"
          style={{ background: "#1A1A24", border: "1px solid rgba(255,255,255,0.1)", boxShadow: "0 8px 32px rgba(0,0,0,0.4)", maxHeight: "320px" }}
        >
          {suggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              onMouseDown={() => {
                onSelect(s.name, s.school);
                setConfirmed(true);
                setOpen(false);
                setSuggestions([]);
                setNoResults(false);
              }}
              className="w-full text-left px-4 py-3 hover:bg-white/5 transition-colors flex items-center justify-between gap-3 border-b border-white/5 last:border-0"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{s.name}</p>
                <p className="text-xs text-muted-foreground truncate">{s.school}</p>
              </div>
              <div className="flex flex-col items-end gap-0.5 shrink-0">
                {s.rating > 0 && (
                  <span className="text-xs font-bold tabular-nums" style={{ color: ratingBadgeColor(s.rating) }}>
                    ★ {s.rating.toFixed(1)}
                  </span>
                )}
                {s.numRatings > 0 && (
                  <span className="text-[10px] text-muted-foreground">({s.numRatings} ratings)</span>
                )}
              </div>
            </button>
          ))}

          {noResults && (
            <div className="px-5 py-6 text-center space-y-2">
              <div className="text-3xl">🔍</div>
              <p className="text-sm font-semibold text-foreground">No professors found</p>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-xs mx-auto">
                No results for "<span className="text-foreground/80">{value}</span>"
                {university ? <> at "<span className="text-foreground/80">{university}</span>"</> : null}.{" "}
                Try checking the spelling or search without a university.
              </p>
              {onSearchAnyway && (
                <button
                  type="button"
                  onMouseDown={() => { setOpen(false); onSearchAnyway(); }}
                  className="mt-1 text-xs font-semibold text-primary hover:underline"
                >
                  Search anyway →
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useState } from "react";
import { SlidersHorizontal, ChevronDown, ChevronUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import type { StudentProfile } from "@/lib/types";
import { GOALS, LEARNING_STYLES, CONCERNS } from "@/lib/types";

interface StudentProfilePanelProps {
  profile: StudentProfile;
  onChange: (p: StudentProfile) => void;
}

export default function StudentProfilePanel({ profile, onChange }: StudentProfilePanelProps) {
  const [open, setOpen] = useState(false);
  const hasAnyValue =
    (profile.goals ?? []).length > 0 ||
    (profile.learningStyle ?? []).length > 0 ||
    profile.concern ||
    profile.major;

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

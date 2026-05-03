import React from "react";

function Shimmer({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`rounded-lg bg-muted animate-pulse ${className ?? ""}`}
      style={style}
    />
  );
}

export default function ProfessorCardSkeleton() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center pb-2 space-y-2">
        <Shimmer className="h-9 w-64 mx-auto rounded-xl" />
        <Shimmer className="h-5 w-48 mx-auto" />
      </div>

      {/* Score + Metrics row */}
      <div className="flex flex-col sm:flex-row items-center gap-8 bg-card border rounded-2xl p-6">
        {/* Dial placeholder */}
        <div className="shrink-0 flex flex-col items-center gap-2">
          <div className="w-40 h-40 rounded-full bg-muted animate-pulse" />
          <Shimmer className="h-3 w-24" />
        </div>

        <div className="hidden sm:block w-px h-32 bg-border" />

        {/* Metrics + tags */}
        <div className="flex-1 space-y-5 w-full">
          {/* Pill badges */}
          <div className="flex flex-wrap gap-3">
            <Shimmer className="h-14 w-28 rounded-2xl" />
            <Shimmer className="h-14 w-36 rounded-2xl" />
            <Shimmer className="h-14 w-28 rounded-2xl" />
          </div>
          {/* Tag chips */}
          <div className="flex flex-wrap gap-2">
            {[80, 96, 64, 88, 72].map((w, i) => (
              <Shimmer key={i} className={`h-7 rounded-full`} style={{ width: w }} />
            ))}
          </div>
        </div>
      </div>

      {/* Pros & Cons */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-green-50 border border-green-100 rounded-2xl p-5 space-y-4">
          <Shimmer className="h-4 w-24 bg-green-200/60" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3 items-start">
              <Shimmer className="w-5 h-5 rounded-full shrink-0 mt-0.5 bg-green-200/60" />
              <div className="flex-1 space-y-1.5">
                <Shimmer className="h-3 w-full bg-green-200/60" />
                <Shimmer className="h-3 w-4/5 bg-green-200/60" />
              </div>
            </div>
          ))}
        </div>

        <div className="bg-red-50 border border-red-100 rounded-2xl p-5 space-y-4">
          <Shimmer className="h-4 w-32 bg-red-200/60" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3 items-start">
              <Shimmer className="w-5 h-5 rounded-full shrink-0 mt-0.5 bg-red-200/60" />
              <div className="flex-1 space-y-1.5">
                <Shimmer className="h-3 w-full bg-red-200/60" />
                <Shimmer className="h-3 w-3/4 bg-red-200/60" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Study strategy */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <Shimmer className="w-5 h-5 rounded bg-amber-200/70" />
          <Shimmer className="h-4 w-32 bg-amber-200/70" />
        </div>
        <Shimmer className="h-3 w-full bg-amber-200/60" />
        <Shimmer className="h-3 w-11/12 bg-amber-200/60" />
        <Shimmer className="h-3 w-4/5 bg-amber-200/60" />
      </div>

      {/* Quote cards */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Shimmer className="w-5 h-5 rounded bg-primary/10" />
          <Shimmer className="h-6 w-36 rounded-lg" />
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-2xl p-5 bg-card border border-border space-y-2"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(transparent, transparent 27px, #e8e8e8 27px, #e8e8e8 28px)",
                backgroundPositionY: "36px",
              }}
            >
              <Shimmer className="h-3 w-full" />
              <Shimmer className="h-3 w-11/12" />
              <Shimmer className="h-3 w-4/5" />
              <Shimmer className="h-3 w-full mt-4" />
              <Shimmer className="h-3 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

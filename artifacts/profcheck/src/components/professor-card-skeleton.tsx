import React from "react";

function Shimmer({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`rounded-lg animate-pulse ${className ?? ""}`}
      style={{ background: "rgba(255,255,255,0.06)", ...style }}
    />
  );
}

export default function ProfessorCardSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center pb-1 sm:pb-2 space-y-2">
        <Shimmer className="h-7 sm:h-9 w-48 sm:w-64 mx-auto rounded-xl" />
        <Shimmer className="h-4 sm:h-5 w-36 sm:w-48 mx-auto" />
      </div>

      {/* Score + Metrics row */}
      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8 bg-card border border-t-4 border-t-violet-500/40 border-border rounded-2xl p-4 sm:p-6">
        <div className="shrink-0 flex flex-col items-center gap-1 sm:gap-2">
          <div className="w-[120px] h-[120px] sm:w-40 sm:h-40 rounded-full animate-pulse" style={{ background: "rgba(255,255,255,0.06)" }} />
          <Shimmer className="h-2.5 sm:h-3 w-20 sm:w-24" />
        </div>

        <div className="hidden sm:block w-px h-32 bg-border" />

        <div className="flex-1 space-y-3 sm:space-y-5 w-full">
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <Shimmer className="h-11 sm:h-14 w-24 sm:w-28 rounded-2xl" />
            <Shimmer className="h-11 sm:h-14 w-28 sm:w-36 rounded-2xl" />
            <Shimmer className="h-11 sm:h-14 w-24 sm:w-28 rounded-2xl" />
          </div>
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {[72, 88, 60, 80, 68].map((w, i) => (
              <Shimmer key={i} className="h-6 sm:h-7 rounded-full" style={{ width: w * 0.9 }} />
            ))}
          </div>
        </div>
      </div>

      {/* Pros & Cons */}
      <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="rounded-2xl p-4 sm:p-5 space-y-3 sm:space-y-4" style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)" }}>
          <Shimmer className="h-3 sm:h-4 w-20 sm:w-24" style={{ background: "rgba(16,185,129,0.2)" }} />
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-2 sm:gap-3 items-start">
              <Shimmer className="w-4 h-4 sm:w-5 sm:h-5 rounded-full shrink-0 mt-0.5" style={{ background: "rgba(16,185,129,0.2)" }} />
              <div className="flex-1 space-y-1.5">
                <Shimmer className="h-2.5 sm:h-3 w-full" style={{ background: "rgba(16,185,129,0.15)" }} />
                <Shimmer className="h-2.5 sm:h-3 w-4/5" style={{ background: "rgba(16,185,129,0.15)" }} />
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl p-4 sm:p-5 space-y-3 sm:space-y-4" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}>
          <Shimmer className="h-3 sm:h-4 w-24 sm:w-32" style={{ background: "rgba(239,68,68,0.2)" }} />
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-2 sm:gap-3 items-start">
              <Shimmer className="w-4 h-4 sm:w-5 sm:h-5 rounded-full shrink-0 mt-0.5" style={{ background: "rgba(239,68,68,0.2)" }} />
              <div className="flex-1 space-y-1.5">
                <Shimmer className="h-2.5 sm:h-3 w-full" style={{ background: "rgba(239,68,68,0.15)" }} />
                <Shimmer className="h-2.5 sm:h-3 w-3/4" style={{ background: "rgba(239,68,68,0.15)" }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Study strategy */}
      <div className="rounded-2xl p-4 sm:p-6 space-y-2 sm:space-y-3" style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)" }}>
        <div className="flex items-center gap-2 mb-1">
          <Shimmer className="w-4 h-4 sm:w-5 sm:h-5 rounded" style={{ background: "rgba(245,158,11,0.25)" }} />
          <Shimmer className="h-3 sm:h-4 w-28 sm:w-32" style={{ background: "rgba(245,158,11,0.2)" }} />
        </div>
        <Shimmer className="h-2.5 sm:h-3 w-full" style={{ background: "rgba(245,158,11,0.15)" }} />
        <Shimmer className="h-2.5 sm:h-3 w-11/12" style={{ background: "rgba(245,158,11,0.15)" }} />
        <Shimmer className="h-2.5 sm:h-3 w-4/5" style={{ background: "rgba(245,158,11,0.15)" }} />
      </div>

      {/* Quote cards */}
      <div className="space-y-3 sm:space-y-4">
        <div className="flex items-center gap-2">
          <Shimmer className="w-4 h-4 sm:w-5 sm:h-5 rounded" />
          <Shimmer className="h-5 sm:h-6 w-28 sm:w-36 rounded-lg" />
        </div>
        <div className="grid sm:grid-cols-3 gap-3 sm:gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-2xl p-4 sm:p-5 bg-card border border-border space-y-2"
            >
              <Shimmer className="h-2.5 sm:h-3 w-full" />
              <Shimmer className="h-2.5 sm:h-3 w-11/12" />
              <Shimmer className="h-2.5 sm:h-3 w-4/5" />
              <Shimmer className="h-2.5 sm:h-3 w-full mt-3 sm:mt-4" />
              <Shimmer className="h-2.5 sm:h-3 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

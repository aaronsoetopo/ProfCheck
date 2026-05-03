import React from "react";

export default function NeonSignalSNR() {
  const data = {
    professorName: "Dr. Maria Chen",
    university: "UC Berkeley",
    overallScore: 4.2,
    difficulty: 3.7,
    wouldTakeAgain: 78,
    numRatings: 214,
    tags: ["Engaging", "Tough grader", "Helpful office hours", "Fast paced", "Curves exams"],
    pros: [
      "Posts detailed slides before every lecture",
      "Curves the final exam when class average is below 70",
      "Responds to emails within a few hours"
    ],
    cons: [
      "Covers 3-4 chapters per week — attendance is essential",
      "Problem sets are significantly harder than exam questions",
      "Partial credit is rarely given on written proofs"
    ],
    studyStrategy: "Start problem sets early — they're consistently harder than what appears on exams. Attend office hours before midterms; Dr. Chen often previews the types of questions she favors.",
    topQuotes: [
      "She genuinely wants you to succeed, but you have to put in the work. Best prof I've had for this subject.",
      "Lectures are fast. Record them if you can. You will not keep up taking notes the first time.",
      "The curve saved me. Midterm average was 58 and she bumped it 15 points. Be grateful."
    ],
    verdict: "Recommended",
    verdictConfidence: 82,
    verdictReasons: [
      "Strong overall score (4.2/5) with 78% would-take-again rate",
      "Workload is demanding but grading curves protect your GPA",
      "Support systems (office hours, slides) are consistently available"
    ],
    watchOut: "Pacing is aggressive — passive learners will fall behind fast"
  };

  const insights = [
    {
      strength: 5,
      text: "78% of students would take her again — unusually high for this difficulty tier",
      badge: "STRENGTH",
      badgeColor: "#00ff88",
    },
    {
      strength: 4,
      text: "Exam difficulty is offset by consistent curves — GPA risk is lower than difficulty score suggests",
      badge: "RISK/OFFSET",
      badgeColor: "#f59e0b",
    },
    {
      strength: 3,
      text: "Slides, office hours, and fast email response reduce the cost of falling behind",
      badge: "SUPPORT",
      badgeColor: "#00e5ff",
    }
  ];

  return (
    <div className="min-h-screen overflow-y-auto bg-[#0a0e14] text-slate-300 font-['DM_Sans',sans-serif] selection:bg-[#00e5ff]/30 flex flex-col">
      <link
        href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=JetBrains+Mono:wght@400;500;700&display=swap"
        rel="stylesheet"
      />
      <style>{`
        .font-mono { font-family: 'JetBrains Mono', monospace; }
      `}</style>

      {/* HEADER */}
      <header className="font-mono text-xs text-slate-500 tracking-widest py-4 px-8 uppercase">
        {data.professorName}  ·  {data.university}  ·  SCORE: {data.overallScore.toFixed(1)}/5
      </header>

      {/* ZONE 1 — SIGNAL */}
      <section className="bg-[#0a0e14] px-8 py-6 flex-1 w-full">
        <div className="flex items-center gap-3 mb-4">
          <div className="font-mono text-xs text-[#00e5ff] tracking-widest">▶ HIGH-SIGNAL INSIGHTS</div>
          <div className="h-[1px] bg-[#00e5ff]/20 flex-1"></div>
        </div>

        <div className="flex flex-col gap-3">
          {insights.map((insight, idx) => (
            <div key={idx} className="bg-[#0d1117] border border-[#1e2832] border-l-4 border-l-[#00ff88] px-5 py-4 flex flex-col md:flex-row gap-4 md:items-start">
              {/* LEFT: Signal Strength Indicator */}
              <div className="flex gap-1 pt-[3px] shrink-0">
                {[1, 2, 3, 4, 5].map((level) => (
                  <div
                    key={level}
                    className={`w-2 h-2 border ${level <= insight.strength ? 'bg-[#00ff88] border-[#00ff88]' : 'bg-[#1e2832] border-[#1e2832]'}`}
                  />
                ))}
              </div>
              
              {/* CENTER: Insight Text */}
              <div className="flex-1 text-sm text-white leading-relaxed">
                {insight.text}
              </div>

              {/* RIGHT: Classification Badge */}
              <div 
                className="font-mono text-[10px] px-2 py-1 border whitespace-nowrap self-start shrink-0"
                style={{ borderColor: insight.badgeColor, color: insight.badgeColor }}
              >
                {insight.badge}
              </div>
            </div>
          ))}
        </div>

        <div className="font-mono text-xs text-slate-500 mt-4 uppercase">
          ASSESSMENT: {data.verdict}  ·  CONFIDENCE: {data.verdictConfidence}%  ·  SUITABLE FOR: most student profiles
        </div>
      </section>

      {/* ZONE DIVIDER */}
      <div className="py-4 px-8 overflow-hidden whitespace-nowrap select-none">
        <div className="font-mono text-[10px] text-slate-600 flex items-center justify-center">
          ── NOISE ──────────────────────────────────────────────────────────────── RAW DATA BELOW ──
        </div>
      </div>

      {/* ZONE 2 — NOISE */}
      <section className="bg-[#060a0f] px-8 py-4 pb-12">
        <div className="font-mono text-[10px] text-slate-500 tracking-widest mb-3">▼ RAW SIGNAL DATA</div>
        
        <div className="flex flex-col gap-3 max-w-full">
          {/* Metrics */}
          <div className="font-mono text-xs border border-[#1e2832] flex text-slate-400 w-fit">
            <div className="px-3 py-1 border-r border-[#1e2832]">DIFF {data.difficulty.toFixed(1)}</div>
            <div className="px-3 py-1 border-r border-[#1e2832]">WTA {data.wouldTakeAgain}%</div>
            <div className="px-3 py-1">RATINGS {data.numRatings}</div>
          </div>

          {/* Tags */}
          <div className="font-mono text-[10px] text-slate-600 flex gap-2 overflow-x-hidden whitespace-nowrap">
            {data.tags.map(t => `[${t.toUpperCase()}]`).join(' ')}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
            {/* Pros/Cons */}
            <div className="space-y-1">
              {data.pros.map((pro, i) => (
                <div key={i} className="text-xs text-slate-500 truncate w-full"><span className="text-[#00ff88] font-mono mr-1">[+]</span>{pro}</div>
              ))}
            </div>
            <div className="space-y-1">
              {data.cons.map((con, i) => (
                <div key={i} className="text-xs text-slate-500 truncate w-full"><span className="text-rose-500 font-mono mr-1">[-]</span>{con}</div>
              ))}
            </div>
          </div>

          {/* Strategy */}
          <div className="font-mono text-[10px] text-slate-600 line-clamp-2 overflow-hidden leading-tight mt-1">
            {data.studyStrategy}
          </div>

          {/* Quotes */}
          <div className="space-y-1 mt-1">
            {data.topQuotes.map((q, i) => (
              <div key={i} className="font-mono text-[10px] text-slate-600 border-l border-[#1e2832] pl-2 truncate w-full">
                {q}
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}

import React from "react";

export function NeonSignalVerdict() {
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

  const verdictColor = data.verdict.toUpperCase() === "RECOMMENDED" ? "#00ff88" : data.verdict.toUpperCase() === "AVOID" ? "#ff003c" : "#00e5ff";

  return (
    <div className="min-h-screen overflow-y-auto bg-[#0a0e14] text-slate-300 font-['DM_Sans',sans-serif] selection:bg-[#00ff88]/30">
      <link
        href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=JetBrains+Mono:wght@400;500;700&display=swap"
        rel="stylesheet"
      />
      <style>{`
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        .border-divider { border-color: #1e2832; }
      `}</style>

      <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
        
        {/* Zone 1 — VERDICT (above fold, hero section) */}
        <section className="w-full bg-[#0d1117] border-l-4 p-6 md:p-10 shadow-[0_4px_30px_rgba(0,255,136,0.05)]" style={{ borderColor: verdictColor }}>
          <div className="font-mono text-[10px] tracking-widest text-slate-500 mb-6 uppercase">
            {data.professorName} <span className="mx-2 text-slate-700">|</span> {data.university}
          </div>

          <h1 className="text-5xl md:text-6xl font-mono font-bold tracking-tight mb-8 uppercase" style={{ color: verdictColor }}>
            {data.verdict}
          </h1>

          <div className="max-w-md mb-8">
            <div className="flex justify-between font-mono text-xs mb-2 font-bold" style={{ color: verdictColor }}>
              <span className="uppercase tracking-widest">CONFIDENCE: {data.verdictConfidence}%</span>
            </div>
            <div className="w-full bg-[#111820] h-1.5 rounded-full overflow-hidden">
              <div 
                className="h-full shadow-[0_0_8px_currentColor]" 
                style={{ width: `${data.verdictConfidence}%`, backgroundColor: verdictColor, color: `${verdictColor}40` }}
              />
            </div>
          </div>

          <div className="space-y-3 mb-8">
            {data.verdictReasons.map((reason, i) => (
              <div key={i} className="flex gap-3 text-sm font-mono text-slate-300">
                <span className="shrink-0" style={{ color: verdictColor }}>→</span>
                <span>{reason}</span>
              </div>
            ))}
          </div>

          <div className="bg-[#111820] border-l-2 border-[#f59e0b] p-4 flex gap-4 font-mono text-sm">
            <span className="text-[#f59e0b] font-bold uppercase whitespace-nowrap">WATCH OUT:</span>
            <span className="text-slate-400">{data.watchOut}</span>
          </div>
        </section>

        {/* Zone 2 — RAW DATA */}
        <div className="flex items-center justify-center py-6">
          <div className="h-px bg-[#1e2832] flex-1" />
          <h2 className="mx-4 font-mono text-[10px] tracking-widest text-slate-600 uppercase">
            ── RAW SIGNAL DATA ──
          </h2>
          <div className="h-px bg-[#1e2832] flex-1" />
        </div>

        <div className="space-y-6">
          
          {/* Compress metrics into single row */}
          <div className="border border-divider bg-[#0d1117] flex flex-wrap font-mono text-sm">
            <div className="flex-1 min-w-[100px] p-4 border-b md:border-b-0 border-r border-divider">
              <div className="text-[10px] text-slate-500 mb-1 uppercase">Score</div>
              <div className="text-xl text-[#00e5ff] font-bold">{data.overallScore.toFixed(1)}</div>
            </div>
            <div className="flex-1 min-w-[100px] p-4 border-b md:border-b-0 border-r border-divider">
              <div className="text-[10px] text-slate-500 mb-1 uppercase">Diff</div>
              <div className="text-xl text-white">{data.difficulty.toFixed(1)}</div>
            </div>
            <div className="flex-1 min-w-[100px] p-4 border-b md:border-b-0 border-r border-divider">
              <div className="text-[10px] text-slate-500 mb-1 uppercase">WTA</div>
              <div className="text-xl text-white">{data.wouldTakeAgain}%</div>
            </div>
            <div className="flex-1 min-w-[100px] p-4">
              <div className="text-[10px] text-slate-500 mb-1 uppercase">Rev</div>
              <div className="text-xl text-white">{data.numRatings}</div>
            </div>
          </div>

          {/* Keyword chips */}
          <div className="flex flex-wrap gap-2">
            {data.tags.map((tag) => (
              <div
                key={tag}
                className="px-2 py-1 text-xs font-mono border border-[#00e5ff]/20 text-[#00e5ff] bg-[#00e5ff]/5 shadow-[0_0_4px_#00e5ff10] whitespace-nowrap"
              >
                {tag}
              </div>
            ))}
          </div>

          {/* Pros/Cons */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-divider border border-divider">
            <div className="bg-[#0d1117] p-5">
              <h3 className="font-mono text-[10px] tracking-widest text-slate-500 mb-4 uppercase">Positives</h3>
              <ul className="space-y-3">
                {data.pros.map((pro, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="font-mono text-[#00ff88] mt-[2px] shrink-0">[+]</span>
                    <span className="text-slate-300 font-mono text-xs md:text-sm leading-relaxed">{pro}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-[#0d1117] p-5">
              <h3 className="font-mono text-[10px] tracking-widest text-slate-500 mb-4 uppercase">Negatives</h3>
              <ul className="space-y-3">
                {data.cons.map((con, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="font-mono text-rose-500 mt-[2px] shrink-0">[-]</span>
                    <span className="text-slate-300 font-mono text-xs md:text-sm leading-relaxed">{con}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Strategy */}
          <div className="border-l-2 border-[#00e5ff] pl-5 py-2">
            <h3 className="font-mono text-[10px] tracking-widest text-[#00e5ff] mb-2 uppercase">Strategy</h3>
            <p className="text-slate-200 text-sm font-mono leading-relaxed">
              {data.studyStrategy}
            </p>
          </div>

          {/* Quotes */}
          <div className="space-y-2">
            <h3 className="font-mono text-[10px] tracking-widest text-slate-500 mb-3 uppercase">Input Logs</h3>
            <div className="grid grid-cols-1 gap-2">
              {data.topQuotes.map((quote, i) => (
                <div
                  key={i}
                  className="bg-[#111820] border border-[#1e2832] p-4 font-mono text-xs md:text-sm text-slate-400"
                >
                  <span className="text-slate-600 mr-2">&gt;</span>
                  {quote}
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default NeonSignalVerdict;

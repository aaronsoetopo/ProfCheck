import React from "react";

export default function NeonSignal() {
  const data = {
    professorName: "Dr. Maria Chen",
    university: "UC Berkeley",
    overallScore: 4.2,
    difficulty: 3.7,
    wouldTakeAgain: 78,
    numRatings: 214,
    tags: [
      "Engaging",
      "Tough grader",
      "Helpful office hours",
      "Fast paced",
      "Curves exams",
    ],
    pros: [
      "Posts detailed slides before every lecture",
      "Curves the final exam when class average is below 70",
      "Responds to emails within a few hours",
    ],
    cons: [
      "Covers 3–4 chapters per week — attendance is essential",
      "Problem sets are significantly harder than exam questions",
      "Partial credit is rarely given on written proofs",
    ],
    studyStrategy:
      "Start problem sets early — they're consistently harder than what appears on exams. Attend office hours before midterms; Dr. Chen often previews the types of questions she favors.",
    topQuotes: [
      "She genuinely wants you to succeed, but you have to put in the work. Best prof I've had for this subject.",
      "Lectures are fast. Record them if you can. You will not keep up taking notes the first time.",
      "The curve saved me. Midterm average was 58 and she bumped it 15 points. Be grateful.",
    ],
  };

  return (
    <div className="min-h-screen overflow-y-auto bg-[#0a0e14] text-slate-300 font-['DM_Sans',sans-serif] selection:bg-[#00e5ff]/30">
      <link
        href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=JetBrains+Mono:wght@400;500;700&display=swap"
        rel="stylesheet"
      />
      <style>{`
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        .border-divider { border-color: #1e2832; }
      `}</style>

      <div className="max-w-4xl mx-auto p-6 md:p-12">
        {/* HEADER */}
        <header className="mb-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-divider pb-6">
            <div>
              <div className="font-mono text-xs tracking-widest text-slate-500 mb-2 uppercase">
                {data.university}
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
                {data.professorName}
              </h1>
            </div>

            <div className="flex flex-col items-end">
              <div className="font-mono text-xs tracking-widest text-slate-500 mb-1 uppercase">
                Overall Score
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-5xl font-bold text-[#00e5ff] tracking-tighter">
                  {data.overallScore.toFixed(1)}
                </span>
                <span className="font-mono text-xl text-slate-600">/ 5.0</span>
              </div>
              <div className="w-full bg-[#111820] h-1 mt-2">
                <div
                  className="bg-[#00e5ff] h-full shadow-[0_0_8px_#00e5ff40]"
                  style={{ width: `${(data.overallScore / 5) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT COLUMN - STATS & TAGS */}
          <div className="lg:col-span-1 space-y-8">
            {/* STATS TABLE */}
            <section>
              <h2 className="font-mono text-[10px] tracking-widest text-slate-500 mb-3 uppercase">
                Metrics
              </h2>
              <div className="border border-divider bg-[#0d1117] flex font-mono">
                <div className="flex-1 p-3 border-r border-divider">
                  <div className="text-[10px] text-slate-500 mb-1 uppercase">Diff</div>
                  <div className="text-lg text-white">{data.difficulty.toFixed(1)}</div>
                </div>
                <div className="flex-1 p-3 border-r border-divider">
                  <div className="text-[10px] text-slate-500 mb-1 uppercase">WTA</div>
                  <div className="text-lg text-white">{data.wouldTakeAgain}%</div>
                </div>
                <div className="flex-1 p-3">
                  <div className="text-[10px] text-slate-500 mb-1 uppercase">Rev</div>
                  <div className="text-lg text-white">{data.numRatings}</div>
                </div>
              </div>
            </section>

            {/* TAGS */}
            <section>
              <h2 className="font-mono text-[10px] tracking-widest text-slate-500 mb-3 uppercase">
                Keywords
              </h2>
              <div className="flex flex-wrap gap-2">
                {data.tags.map((tag) => (
                  <div
                    key={tag}
                    className="px-2 py-1 text-xs border border-[#00e5ff]/20 text-[#00e5ff] bg-[#00e5ff]/5 shadow-[0_0_4px_#00e5ff10] whitespace-nowrap"
                  >
                    {tag}
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN - ANALYSIS */}
          <div className="lg:col-span-2 space-y-8">
            {/* PROS / CONS */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6 border border-divider bg-[#0d1117] p-5">
              <div>
                <h2 className="font-mono text-[10px] tracking-widest text-slate-500 mb-4 uppercase">
                  Positives
                </h2>
                <ul className="space-y-3">
                  {data.pros.map((pro, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-relaxed">
                      <span className="font-mono text-[#00ff88] mt-[2px]">[+]</span>
                      <span className="text-slate-300">{pro}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="font-mono text-[10px] tracking-widest text-slate-500 mb-4 uppercase">
                  Negatives
                </h2>
                <ul className="space-y-3">
                  {data.cons.map((con, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-relaxed">
                      <span className="font-mono text-rose-500 mt-[2px]">[-]</span>
                      <span className="text-slate-300">{con}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* STRATEGY */}
            <section className="border-l-2 border-[#00e5ff] pl-5 py-1">
              <h2 className="font-mono text-[10px] tracking-widest text-[#00e5ff] mb-2 uppercase">
                Strategy
              </h2>
              <p className="text-slate-200 leading-relaxed text-sm md:text-base">
                {data.studyStrategy}
              </p>
            </section>

            {/* QUOTES */}
            <section>
              <h2 className="font-mono text-[10px] tracking-widest text-slate-500 mb-4 uppercase">
                Raw Input
              </h2>
              <div className="space-y-3">
                {data.topQuotes.map((quote, i) => (
                  <div
                    key={i}
                    className="bg-[#111820] border-l-2 border-[#00ff88] p-4 font-mono text-xs md:text-sm text-slate-400"
                  >
                    "{quote}"
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

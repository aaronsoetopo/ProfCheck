import React from "react";
import { Badge } from "@/components/ui/badge";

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

export function NeonSignalCockpit() {
  return (
    <div className="h-screen w-full overflow-hidden bg-[#0a0e14] flex flex-col font-mono text-slate-300 selection:bg-[#00e5ff]/30">
      <link rel="stylesheet" media="print" onLoad={(e) => { e.currentTarget.media = 'all'; }} href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap" />
      <style dangerouslySetInnerHTML={{__html: `
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
        .animate-blink { animation: blink 2s infinite; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #1e2832; border-radius: 2px; }
        ::-webkit-scrollbar-thumb:hover { background: #00e5ff; }
      `}} />

      {/* TOP BAR */}
      <div className="h-10 bg-[#0d1117] border-b border-[#1e2832] flex items-center px-4 justify-between shrink-0">
        <div className="text-xs text-[#00e5ff] tracking-widest uppercase">PROFCHECK</div>
        <div className="text-xs text-white uppercase">{data.professorName} // {data.university}</div>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-[#00ff88] animate-blink shadow-[0_0_8px_#00ff88]" />
          <span className="text-[10px] text-[#00ff88]">SIGNAL ACTIVE</span>
        </div>
      </div>

      {/* MAIN AREA */}
      <div className="flex-1 flex flex-row overflow-hidden min-h-0">
        
        {/* LEFT COLUMN */}
        <div className="w-52 border-r border-[#1e2832] bg-[#0a0e14] p-4 flex flex-col gap-6 shrink-0">
          <div>
            <div className="text-[10px] text-slate-500 tracking-widest mb-1">SCORE</div>
            <div className="text-5xl font-bold text-[#00e5ff] leading-none">{data.overallScore.toFixed(1)}</div>
          </div>

          <div className="flex flex-col gap-3">
            <div>
              <div className="flex justify-between text-[10px] mb-1">
                <span className="w-20 text-slate-400">DIFFICULTY</span>
                <span className="text-slate-300">{data.difficulty}/5</span>
              </div>
              <div className="h-1.5 bg-[#1e2832] rounded-full overflow-hidden">
                <div className="h-full bg-slate-300" style={{ width: `${(data.difficulty / 5) * 100}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] mb-1">
                <span className="w-20 text-slate-400">WTA%</span>
                <span className="text-slate-300">{data.wouldTakeAgain}%</span>
              </div>
              <div className="h-1.5 bg-[#1e2832] rounded-full overflow-hidden">
                <div className="h-full bg-[#00ff88]" style={{ width: `${data.wouldTakeAgain}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] mb-1">
                <span className="w-20 text-slate-400">REVIEWS</span>
                <span className="text-slate-300">{data.numRatings}</span>
              </div>
              <div className="h-1.5 bg-[#1e2832] rounded-full overflow-hidden">
                <div className="h-full bg-[#00e5ff]" style={{ width: `100%` }} />
              </div>
            </div>
          </div>

          <div className="mt-auto">
            <div className="border border-[#00ff88] text-[#00ff88] text-xs px-2 py-1.5 text-center uppercase shadow-[0_0_10px_rgba(0,255,136,0.1)] bg-[#00ff88]/5">
              {data.verdict}
            </div>
          </div>
        </div>

        {/* CENTER COLUMN */}
        <div className="flex-1 border-r border-[#1e2832] bg-[#0d1117] flex flex-col min-w-0">
          <div className="flex-1 p-4 border-b border-[#1e2832] overflow-y-auto">
            <div className="text-[10px] text-[#00ff88] tracking-widest mb-3 uppercase">++ POSITIVES</div>
            <div className="flex flex-col gap-2">
              {data.pros.map((pro, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
                  <span className="text-[#00ff88] shrink-0">[+]</span>
                  <span>{pro}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className="flex-1 p-4 overflow-y-auto bg-[#0a0e14]/50">
            <div className="text-[10px] text-rose-400 tracking-widest mb-3 uppercase">-- NEGATIVES</div>
            <div className="flex flex-col gap-2">
              {data.cons.map((con, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-slate-400">
                  <span className="text-rose-500 shrink-0">[-]</span>
                  <span>{con}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="w-64 bg-[#0a0e14] p-4 flex flex-col gap-6 shrink-0 overflow-y-auto">
          <div>
            <div className="text-[10px] text-slate-500 tracking-widest mb-2 uppercase">SIGNAL TAGS</div>
            <div className="flex flex-wrap gap-1.5">
              {data.tags.map((tag, i) => (
                <span key={i} className="border border-[#00e5ff]/20 text-[#00e5ff] text-[10px] px-1.5 py-0.5 bg-[#00e5ff]/5 uppercase">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="flex-1">
            <div className="text-[10px] text-[#00e5ff] tracking-widest mb-2 uppercase">STRATEGY</div>
            <div className="text-[11px] text-slate-400 leading-relaxed">
              {data.studyStrategy}
            </div>
          </div>

          <div>
            <div className="text-[10px] text-slate-500 tracking-widest mb-2 uppercase">RAW INPUT</div>
            <div className="flex flex-col gap-2">
              {data.topQuotes.map((quote, i) => (
                <div key={i} className="text-[10px] text-slate-500 border-l border-[#00ff88] pl-2 line-clamp-2 italic">
                  "{quote}"
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* BOTTOM STATUS BAR */}
      <div className="h-7 bg-[#060a0f] border-t border-[#1e2832] flex items-center px-4 justify-between shrink-0">
        <div className="text-[10px] text-slate-600 uppercase">SRC: ratemyprofessors.com</div>
        <div className="text-[10px] text-slate-600 uppercase">{data.numRatings} RATINGS ANALYZED</div>
      </div>

    </div>
  );
}

export default NeonSignalCockpit;

import React from "react";
import { Check, X, CheckCircle2, XCircle } from "lucide-react";

export function WarmCampusParchment() {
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
      "Covers 3–4 chapters per week — attendance is essential",
      "Problem sets are significantly harder than exam questions",
      "Partial credit is rarely given on written proofs"
    ],
    studyStrategy: "Start problem sets early — they're consistently harder than what appears on exams. Attend office hours before midterms; Dr. Chen often previews the types of questions she favors.",
    topQuotes: [
      "She genuinely wants you to succeed, but you have to put in the work. Best prof I've had for this subject.",
      "Lectures are fast. Record them if you can. You will not keep up taking notes the first time.",
      "The curve saved me. Midterm average was 58 and she bumped it 15 points. Be grateful."
    ]
  };

  return (
    <div className="min-h-screen overflow-y-auto" style={{ backgroundColor: "#fdf8f2" }}>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,100..900;1,9..144,100..900&family=Nunito:ital,wght@0,200..1000;1,200..1000&display=swap" rel="stylesheet" media="print" onLoad={(e) => { e.currentTarget.media = 'all'; }} />
      
      <style dangerouslySetInnerHTML={{__html: `
        .font-fraunces { font-family: "Fraunces", serif; }
        .font-nunito { font-family: "Nunito", sans-serif; }
      `}} />

      <main className="max-w-3xl mx-auto px-6 py-12 md:py-20 font-nunito text-[#4a3f35] text-base">
        
        {/* Header Section */}
        <header className="mb-12">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
            <div className="shrink-0 flex flex-col items-center justify-center w-36 h-36 rounded-full" style={{ backgroundColor: "#f6e8d5" }}>
              <div className="font-fraunces text-6xl font-bold" style={{ color: "#c1440e" }}>
                {data.overallScore}
              </div>
              <div className="text-sm font-semibold text-[#8a7b6c] mt-1 tracking-widest uppercase">
                Overall
              </div>
            </div>

            <div className="flex-1 text-center md:text-left flex flex-col justify-center pt-2">
              <h1 className="font-fraunces text-5xl md:text-6xl font-semibold mb-2 text-[#3a2f25]">
                {data.professorName}
              </h1>
              <p className="text-xl text-[#8a7b6c] mb-6 font-medium">
                {data.university}
              </p>
            </div>
          </div>
          
          <hr className="my-8" style={{ borderColor: "#e8d5c4" }} />
          
          <div className="flex flex-wrap justify-center md:justify-start gap-2">
            {data.tags.map((tag, i) => (
              <span 
                key={i} 
                className="px-4 py-1.5 rounded-full text-sm font-semibold tracking-wide"
                style={{ backgroundColor: "rgba(193, 68, 14, 0.08)", color: "#c1440e" }}
              >
                {tag}
              </span>
            ))}
          </div>
        </header>

        {/* Stats Strip */}
        <section className="mb-16">
          <div className="flex flex-col md:flex-row items-center justify-between rounded-2xl py-6 px-4 md:px-10" style={{ backgroundColor: "#f6e8d5" }}>
            <div className="flex-1 flex flex-col items-center text-center w-full">
              <div className="text-xs uppercase tracking-widest text-[#8a7b6c] mb-2 font-bold">Difficulty</div>
              <div className="font-fraunces text-4xl font-semibold text-[#3a2f25]">{data.difficulty}</div>
            </div>
            <div className="hidden md:block w-px h-16" style={{ backgroundColor: "#e8d5c4" }}></div>
            <hr className="block md:hidden w-full my-4" style={{ borderColor: "#e8d5c4" }} />
            <div className="flex-1 flex flex-col items-center text-center w-full">
              <div className="text-xs uppercase tracking-widest text-[#8a7b6c] mb-2 font-bold">Would Take Again</div>
              <div className="font-fraunces text-4xl font-semibold" style={{ color: "#c1440e" }}>{data.wouldTakeAgain}%</div>
            </div>
            <div className="hidden md:block w-px h-16" style={{ backgroundColor: "#e8d5c4" }}></div>
            <hr className="block md:hidden w-full my-4" style={{ borderColor: "#e8d5c4" }} />
            <div className="flex-1 flex flex-col items-center text-center w-full">
              <div className="text-xs uppercase tracking-widest text-[#8a7b6c] mb-2 font-bold">Total Reviews</div>
              <div className="font-fraunces text-4xl font-semibold text-[#3a2f25]">{data.numRatings}</div>
            </div>
          </div>
        </section>

        {/* Pros & Cons */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          <div className="p-8 rounded-3xl" style={{ backgroundColor: "#eef4ee", border: "1px solid #c8e0c8" }}>
            <h3 className="font-fraunces text-2xl font-semibold mb-6 flex items-center gap-3" style={{ color: "#3d5c3d" }}>
              <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: "#5a7a5a" }}>
                <Check className="w-4 h-4 text-white" />
              </div>
              The Good
            </h3>
            <ul className="space-y-4">
              {data.pros.map((pro, i) => (
                <li key={i} className="flex items-start gap-3 text-[#4a5a4a]">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" style={{ color: "#5a7a5a" }} />
                  <span className="leading-relaxed">{pro}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-8 rounded-3xl" style={{ backgroundColor: "#fdf0ec", border: "1px solid #f0c4b4" }}>
            <h3 className="font-fraunces text-2xl font-semibold mb-6 flex items-center gap-3" style={{ color: "#8a2c0a" }}>
              <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: "#c1440e" }}>
                <X className="w-4 h-4 text-white" />
              </div>
              The Challenges
            </h3>
            <ul className="space-y-4">
              {data.cons.map((con, i) => (
                <li key={i} className="flex items-start gap-3 text-[#8a2c0a]">
                  <XCircle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: "#c1440e" }} />
                  <span className="leading-relaxed">{con}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Strategy */}
        <section className="mb-16">
          <div className="text-xs font-bold uppercase tracking-widest text-[#a39485] mb-4">
            How to Succeed
          </div>
          <div className="p-8 md:p-10 rounded-r-3xl relative overflow-hidden" style={{ backgroundColor: "#fdf8f2", borderLeft: "4px solid #d4a96a" }}>
            <p className="text-lg leading-relaxed text-[#6a5a4a] font-medium">
              {data.studyStrategy}
            </p>
          </div>
        </section>

        {/* Quotes */}
        <section>
          <div className="text-xs font-bold uppercase tracking-widest text-[#a39485] mb-6">
            Student Voices
          </div>
          <div className="flex flex-col gap-6">
            {data.topQuotes.map((quote, i) => (
              <div 
                key={i} 
                className="p-8 rounded-2xl relative overflow-hidden"
                style={{ backgroundColor: "#ffffff", borderLeft: "2px solid #e8d5c4", boxShadow: "0 2px 10px rgba(0,0,0,0.02)" }}
              >
                <div className="font-fraunces text-8xl absolute -top-2 left-4" style={{ color: "rgba(193, 68, 14, 0.15)", lineHeight: 1 }}>
                  "
                </div>
                <div className="relative z-10 pl-6">
                  <p className="font-fraunces text-xl leading-relaxed text-[#4a3f35] italic mb-4">"{quote}"</p>
                  <div className="text-xs uppercase tracking-widest text-[#a39485] font-bold">— Student review</div>
                </div>
              </div>
            ))}
          </div>
        </section>

      </main>
    </div>
  );
}

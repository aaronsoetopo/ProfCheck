import React from "react";
import { Check, X, Lightbulb, MessageCircle } from "lucide-react";

export default function WarmCampus() {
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
      <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,100..900;1,9..144,100..900&family=Nunito:ital,wght@0,200..1000;1,200..1000&display=swap" rel="stylesheet" />
      
      <style dangerouslySetInnerHTML={{__html: `
        .font-fraunces { font-family: "Fraunces", serif; }
        .font-nunito { font-family: "Nunito", sans-serif; }
      `}} />

      <main className="max-w-4xl mx-auto px-6 py-12 md:py-20 font-nunito text-[#4a3f35]">
        
        {/* Header Section */}
        <header className="flex flex-col md:flex-row items-center md:items-start gap-8 mb-16">
          <div className="flex-1 text-center md:text-left">
            <h1 className="font-fraunces text-5xl md:text-6xl font-semibold mb-3 text-[#3a2f25]">
              {data.professorName}
            </h1>
            <p className="text-xl text-[#8a7b6c] mb-6">
              {data.university}
            </p>
            <div className="flex flex-wrap justify-center md:justify-start gap-2">
              {data.tags.map((tag, i) => (
                <span 
                  key={i} 
                  className="px-4 py-1.5 rounded-full text-sm font-semibold"
                  style={{ backgroundColor: "rgba(193, 68, 14, 0.1)", color: "#c1440e" }}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="shrink-0 flex flex-col items-center justify-center w-40 h-40 rounded-full" style={{ backgroundColor: "#f6e8d5" }}>
            <div className="font-fraunces text-6xl font-bold" style={{ color: "#c1440e" }}>
              {data.overallScore}
            </div>
            <div className="text-sm font-semibold text-[#8a7b6c] mt-1">
              / 5.0
            </div>
            <div className="text-xs text-[#a39485] mt-1">
              {data.numRatings} reviews
            </div>
          </div>
        </header>

        {/* Stats Row */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          <div className="flex flex-col items-center text-center p-8 rounded-3xl" style={{ backgroundColor: "#f4f1eb" }}>
            <div className="text-lg text-[#8a7b6c] mb-2 font-medium">Difficulty Level</div>
            <div className="font-fraunces text-4xl font-semibold text-[#3a2f25]">{data.difficulty} <span className="text-xl text-[#8a7b6c] font-medium">/ 5</span></div>
          </div>
          <div className="flex flex-col items-center text-center p-8 rounded-3xl" style={{ backgroundColor: "#fdf0ec" }}>
            <div className="text-lg text-[#8a7b6c] mb-2 font-medium">Would Take Again</div>
            <div className="font-fraunces text-4xl font-semibold" style={{ color: "#c1440e" }}>{data.wouldTakeAgain}%</div>
          </div>
        </section>

        {/* Pros & Cons */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
          <div className="p-8 rounded-3xl" style={{ backgroundColor: "#eef4ee" }}>
            <h3 className="font-fraunces text-2xl font-semibold mb-6 flex items-center gap-3" style={{ color: "#4a5a4a" }}>
              <div className="w-8 h-8 rounded-full flex items-center justify-center bg-white">
                <Check className="w-5 h-5" style={{ color: "#5a7a5a" }} />
              </div>
              The Good
            </h3>
            <ul className="space-y-4">
              {data.pros.map((pro, i) => (
                <li key={i} className="flex items-start gap-3 text-[#4a5a4a] text-lg">
                  <span className="shrink-0 mt-1.5 w-2 h-2 rounded-full" style={{ backgroundColor: "#5a7a5a" }}></span>
                  {pro}
                </li>
              ))}
            </ul>
          </div>

          <div className="p-8 rounded-3xl" style={{ backgroundColor: "#fdf0ec" }}>
            <h3 className="font-fraunces text-2xl font-semibold mb-6 flex items-center gap-3" style={{ color: "#a1340a" }}>
              <div className="w-8 h-8 rounded-full flex items-center justify-center bg-white">
                <X className="w-5 h-5" style={{ color: "#c1440e" }} />
              </div>
              The Not-So-Good
            </h3>
            <ul className="space-y-4">
              {data.cons.map((con, i) => (
                <li key={i} className="flex items-start gap-3 text-[#a1340a] text-lg">
                  <span className="shrink-0 mt-1.5 w-2 h-2 rounded-full" style={{ backgroundColor: "#c1440e" }}></span>
                  {con}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Strategy */}
        <section className="mb-16 p-8 md:p-10 rounded-3xl relative overflow-hidden" style={{ backgroundColor: "#f6e8d5", border: "1px solid #e8d5c4" }}>
          <div className="relative z-10">
            <h3 className="font-fraunces text-2xl font-semibold mb-4 flex items-center gap-3 text-[#5a4a3a]">
              <div className="w-10 h-10 rounded-full flex items-center justify-center bg-white/60">
                <Lightbulb className="w-5 h-5" style={{ color: "#d4a96a" }} />
              </div>
              How to Succeed
            </h3>
            <p className="text-xl leading-relaxed text-[#6a5a4a]">
              {data.studyStrategy}
            </p>
          </div>
        </section>

        {/* Quotes */}
        <section>
          <h3 className="font-fraunces text-3xl font-semibold mb-8 text-center text-[#3a2f25]">
            What Students Say
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data.topQuotes.map((quote, i) => (
              <div 
                key={i} 
                className="p-8 rounded-3xl rounded-tr-xl bg-white shadow-sm relative"
                style={{ border: "1px solid #f0e6da" }}
              >
                <MessageCircle className="w-6 h-6 mb-4 opacity-20" style={{ color: "#c1440e" }} />
                <p className="text-lg leading-relaxed text-[#5a4f45] italic">"{quote}"</p>
              </div>
            ))}
          </div>
        </section>

      </main>
    </div>
  );
}

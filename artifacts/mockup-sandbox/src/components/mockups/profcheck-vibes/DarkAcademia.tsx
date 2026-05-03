import React from "react";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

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

export function DarkAcademia() {
  return (
    <div className="min-h-screen overflow-y-auto bg-[#1c1710] text-[#e8dfc8] selection:bg-[#c5a059] selection:text-[#1c1710]">
      {/* Google Fonts */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin="anonymous"
      />
      <link
        href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap"
        rel="stylesheet"
      />

      <style dangerouslySetInnerHTML={{ __html: `
        .font-playfair { font-family: 'Playfair Display', serif; }
        .font-garamond { font-family: 'EB Garamond', serif; }
        .ornament { 
          display: flex; 
          align-items: center; 
          text-align: center; 
          color: #8c734b;
        }
        .ornament::before, .ornament::after {
          content: '';
          flex: 1;
          border-bottom: 1px solid #4a3e2e;
        }
        .ornament:not(:empty)::before { margin-right: .5em; }
        .ornament:not(:empty)::after { margin-left: .5em; }
        
        .score-circle {
          position: relative;
          display: inline-block;
          z-index: 1;
        }
        .score-circle::before {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 130%;
          height: 130%;
          border: 2px solid #c5a059;
          border-radius: 50%;
          opacity: 0.7;
          mask-image: linear-gradient(to bottom right, black 40%, transparent 60%, black 80%);
          -webkit-mask-image: linear-gradient(to bottom right, black 40%, transparent 60%, black 80%);
          z-index: -1;
        }
      `}} />

      <main className="max-w-3xl mx-auto px-6 py-16 sm:py-24 font-garamond text-lg leading-relaxed">
        
        {/* Header Section */}
        <header className="mb-12 text-center">
          <h1 className="font-playfair text-5xl sm:text-6xl text-[#c5a059] mb-3 font-medium tracking-wide">
            {data.professorName}
          </h1>
          <p className="text-xl sm:text-2xl text-[#a89b85] italic tracking-wide">
            {data.university}
          </p>
        </header>

        {/* Top Stats */}
        <section className="mb-16 flex flex-col items-center">
          <div className="mb-8">
            <span className="score-circle">
              <span className="font-playfair text-7xl font-bold text-[#e8dfc8]">{data.overallScore}</span>
            </span>
            <span className="text-xl text-[#a89b85] ml-2 font-playfair">/ 5</span>
          </div>
          
          <div className="flex flex-wrap items-center justify-center gap-4 text-[#c5a059] uppercase tracking-widest text-sm font-semibold">
            <span>Difficulty: {data.difficulty}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#8c734b]"></span>
            <span>{data.wouldTakeAgain}% Would Take Again</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#8c734b]"></span>
            <span>{data.numRatings} Ratings</span>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-3">
            {data.tags.map((tag, idx) => (
              <span key={idx} className="uppercase tracking-[0.2em] text-xs text-[#a89b85] relative group cursor-default">
                {tag}
                <span className="absolute -bottom-1 left-0 w-full h-[1px] bg-[#4a3e2e]"></span>
              </span>
            ))}
          </div>
        </section>

        <div className="ornament my-12 text-xl">❦</div>

        {/* Pros & Cons */}
        <section className="grid sm:grid-cols-2 gap-12 mb-16">
          <div>
            <h3 className="font-playfair text-2xl mb-6 text-[#c5a059] italic">Merits</h3>
            <ul className="space-y-4">
              {data.pros.map((pro, idx) => (
                <li key={idx} className="pl-4 border-l-2 border-[#6b705c] text-[#e8dfc8]">
                  {pro}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-playfair text-2xl mb-6 text-[#c5a059] italic">Critiques</h3>
            <ul className="space-y-4">
              {data.cons.map((con, idx) => (
                <li key={idx} className="pl-4 border-l-2 border-[#8a4f4f] text-[#e8dfc8]">
                  {con}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="ornament my-12 text-xl">❦</div>

        {/* Study Strategy Note */}
        <section className="mb-16">
          <div className="bg-[#f4eadd] text-[#2c241b] p-8 sm:p-10 shadow-lg relative transform rotate-1 border border-[#d1c2a5]">
            {/* Paper texture overlay */}
            <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }}></div>
            
            <h3 className="font-playfair text-xl mb-4 font-bold tracking-wider uppercase text-[#5a4a38] border-b border-[#d1c2a5] pb-2 inline-block">How to Succeed</h3>
            <p className="text-xl italic leading-relaxed text-[#3a2f24]">
              {data.studyStrategy}
            </p>
          </div>
        </section>

        {/* Quotes */}
        <section>
          <h3 className="font-playfair text-2xl mb-10 text-center text-[#c5a059] italic">Marginalia & Notes</h3>
          <div className="space-y-10">
            {data.topQuotes.map((quote, idx) => (
              <blockquote key={idx} className="relative pl-12 pr-6">
                <span className="absolute top-0 left-0 text-5xl text-[#4a3e2e] font-playfair leading-none">
                  ❝
                </span>
                <p className="italic text-xl text-[#d5cbb5]">
                  {quote}
                </p>
                <div className="mt-3 text-sm tracking-widest uppercase text-[#8c734b]">
                  — Anonymous Scholar
                </div>
              </blockquote>
            ))}
          </div>
        </section>

        <footer className="mt-24 text-center">
          <div className="ornament mb-8 text-xl">☙ ❦ ❧</div>
          <p className="text-[#a89b85] text-sm uppercase tracking-[0.3em]">ProfCheck Archives</p>
        </footer>

      </main>
    </div>
  );
}

export default DarkAcademia;

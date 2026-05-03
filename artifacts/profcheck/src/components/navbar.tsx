import { Link, useLocation } from "wouter";
import { BookOpen, Scale, ArrowLeft } from "lucide-react";
import { useTheme } from "@/lib/theme";

interface NavbarProps {
  showBackButton?: boolean;
}

export default function Navbar({ showBackButton }: NavbarProps) {
  const { theme, toggleTheme } = useTheme();
  const [location] = useLocation();

  const isProfessorPage = location.startsWith("/professor");
  const isComparePage = location.startsWith("/compare");

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 border-b border-border"
      style={{ height: 60, background: "var(--navbar-bg)", backdropFilter: "blur(12px)" }}
    >
      <div className="container mx-auto max-w-6xl px-4 h-full flex items-center justify-between gap-4">
        {/* Left — Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 shrink-0 hover:opacity-80 transition-opacity no-underline"
        >
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: "linear-gradient(135deg, #6C63FF, #00D4AA)" }}
          >
            <BookOpen className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-xl tracking-tight text-foreground">ProfCheck</span>
        </Link>

        {/* Center links — desktop only */}
        <nav className="hidden md:flex items-center gap-1">
          <Link
            href="/"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors no-underline ${
              location === "/" ? "text-foreground bg-white/8" : "text-muted-foreground hover:text-foreground hover:bg-white/5"
            }`}
          >
            Home
          </Link>
          <Link
            href="/compare"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors no-underline flex items-center gap-1.5 ${
              isComparePage ? "text-foreground bg-white/8" : "text-muted-foreground hover:text-foreground hover:bg-white/5"
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            Compare
          </Link>
        </nav>

        {/* Right — theme toggle + back button */}
        <div className="flex items-center gap-2 shrink-0">
          {(isProfessorPage || isComparePage) && showBackButton && (
            <Link
              href="/"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-muted-foreground border border-border hover:bg-white/5 hover:text-foreground transition-colors no-underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              New Search
            </Link>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl cursor-pointer border-0 transition-colors"
            style={{ background: "var(--bg-elevated)", fontSize: 16 }}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? "🌙" : "☀️"}
          </button>
        </div>
      </div>
    </header>
  );
}

import { Link } from "react-router-dom";
import { Compass, ArrowLeft } from "lucide-react";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";

export default function NotFound() {
  return (
    <div className="relative min-h-dvh flex items-center justify-center bg-paper text-ink px-4 overflow-hidden transition-colors">
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="relative text-center flex flex-col items-center gap-5 max-w-sm bg-surface border border-line rounded-2xl p-8 shadow-md">
        <Logo size="lg" />

        <span className="w-14 h-14 rounded-2xl bg-brand-soft text-brand flex items-center justify-center">
          <Compass className="w-7 h-7" strokeWidth={1.75} />
        </span>

        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">Page Not Found</h1>
          <p className="text-sm text-inkmuted mt-1.5">
            The page you are looking for doesn&apos;t exist or has been moved.
          </p>
        </div>

        <Link
          to="/"
          className="mt-1 min-h-[44px] bg-brand hover:bg-brand-dark text-white font-semibold rounded-xl px-6 py-2.5 text-sm shadow-neon-brand active:scale-[0.98] transition-all inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Go back home</span>
        </Link>
      </div>
    </div>
  );
}

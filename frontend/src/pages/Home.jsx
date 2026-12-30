import { useEffect, useState } from "react";
import { Navigate, Link, useNavigate } from "react-router-dom";
import {
  Video,
  ArrowRight,
  Loader2,
  MessageSquare,
  RefreshCw,
  User,
  Lock,
  ShieldCheck,
  Zap,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "../components/ThemeToggle";
import Logo from "../components/Logo";
import LobbyPreview from "../components/LobbyPreview";
import generateRoomCode from "../utils/generateRoomCode";

export default function Home() {
  const { user, guestLogin } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [slowWake, setSlowWake] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (!loading) {
      setSlowWake(false);
      return;
    }
    const timer = setTimeout(() => setSlowWake(true), 3000);
    return () => clearTimeout(timer);
  }, [loading]);

  if (user && !user.isGuest) return <Navigate to="/chat" />;

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter your name");
      return;
    }
    if (!roomCode.trim()) {
      setError("Please enter a room code");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await guestLogin(name.trim());
      navigate(`/room/${roomCode.trim().toUpperCase()}`);
    } catch (err) {
      setError(
        err.response?.status === 404
          ? "Server error: guest login endpoint not found"
          : err.response?.data?.message || "Unable to reach the server — please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateCode = () => {
    setRoomCode(generateRoomCode());
    setError("");
    if (!name.trim()) setName("Guest " + Math.floor(100 + Math.random() * 900));
  };

  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-paper text-ink flex flex-col justify-between relative px-4 sm:px-6 lg:px-10 py-4 sm:py-6 transition-colors duration-200">
      {/* Subtle brand ambience */}
      <div className="pointer-events-none fixed top-[-10rem] left-1/2 -translate-x-1/2 w-[42rem] h-[24rem] bg-brand/10 dark:bg-brand/15 rounded-full blur-[110px]" />

      {/* Header */}
      <header className="relative z-20 w-full max-w-6xl mx-auto flex items-center justify-between gap-3 shrink-0">
        <Logo size="md" />

        <nav className="flex items-center gap-1.5 sm:gap-2.5" aria-label="Main navigation">
          <ThemeToggle className="min-w-[40px] min-h-[40px]" />
          <Link
            to="/login"
            className="text-xs sm:text-sm font-semibold min-h-[44px] px-3.5 sm:px-4 rounded-xl text-inkmuted hover:text-ink hover:bg-muted/70 transition-colors inline-flex items-center"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className="text-xs sm:text-sm font-semibold min-h-[44px] px-4 sm:px-5 rounded-xl bg-brand hover:bg-brand-dark text-white shadow-neon-brand active:scale-[0.98] transition-all inline-flex items-center"
          >
            Sign Up
          </Link>
        </nav>
      </header>

      {/* Main Hero */}
      <main className="relative z-10 w-full max-w-6xl mx-auto flex-1 flex items-center justify-center py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center w-full">
          {/* Left copy */}
          <div className="lg:col-span-7 flex flex-col gap-4 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-brand-soft text-brand border border-brand/20 w-fit">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Private peer-to-peer WebRTC calls</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-ink leading-[1.12]">
              Video calling made{" "}
              <span className="text-brand">simple, fast, and private.</span>
            </h1>

            <p className="text-sm sm:text-base text-inkmuted leading-relaxed max-w-xl">
              Start 1:1 or group video calls for up to 6 people right in your browser — with
              adaptive layouts for phone and laptop, screen sharing, and real-time chat.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 max-w-xl">
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-surface border border-line shadow-sm">
                <span className="w-8 h-8 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </span>
                <span className="text-xs font-semibold text-ink">Up to 6 peers</span>
              </div>
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-surface border border-line shadow-sm">
                <span className="w-8 h-8 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </span>
                <span className="text-xs font-semibold text-ink">In-call chat</span>
              </div>
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-surface border border-line shadow-sm">
                <span className="w-8 h-8 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4" />
                </span>
                <span className="text-xs font-semibold text-ink">No install</span>
              </div>
            </div>
          </div>

          {/* Right Instant Join Card */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto">
            <div className="bg-surface border border-line rounded-2xl p-5 sm:p-6 shadow-lg flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-brand-gradient flex items-center justify-center text-white shadow-sm shrink-0">
                    <Video className="w-5 h-5" strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-bold text-sm sm:text-base text-ink truncate">
                      Instant Video Room
                    </h2>
                    <p className="text-xs text-inkmuted truncate">Join with a code or create one</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPreview((v) => !v)}
                  className="text-xs font-semibold min-h-[36px] px-3 rounded-lg bg-elevated hover:bg-muted text-ink border border-line transition-colors shrink-0 cursor-pointer"
                >
                  {showPreview ? "Hide" : "Preview"}
                </button>
              </div>

              {showPreview && (
                <div className="pb-3 border-b border-line animate-fade-in-up">
                  <LobbyPreview />
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="text-xs bg-danger/10 border border-danger/30 text-danger rounded-xl px-3 py-2.5 text-center font-medium"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleJoin} className="flex flex-col gap-3">
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-inkmuted pointer-events-none">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="Your Display Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={30}
                    aria-label="Your Display Name"
                    className="w-full min-h-[44px] bg-paper border border-line rounded-xl pl-10 pr-3.5 py-2.5 text-base sm:text-sm text-ink placeholder:text-inkmuted/70 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/30 transition-colors"
                  />
                </div>

                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-inkmuted pointer-events-none">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="6-Digit Room Code"
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    maxLength={20}
                    aria-label="Room Code"
                    className="w-full min-h-[44px] bg-paper border border-line rounded-xl pl-10 pr-20 py-2.5 text-base sm:text-sm text-ink uppercase tracking-wider font-mono placeholder:normal-case placeholder:font-sans placeholder:tracking-normal placeholder:text-inkmuted/70 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/30 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateCode}
                    title="Generate new random room code"
                    className="absolute right-1.5 min-h-[34px] text-xs font-semibold px-2.5 rounded-lg bg-brand-soft hover:bg-brand/20 text-brand transition-colors inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> New
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[48px] mt-1 bg-brand hover:bg-brand-dark active:scale-[0.98] text-white font-semibold text-sm sm:text-base rounded-xl py-3 shadow-neon-brand transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Joining Room…</span>
                    </>
                  ) : (
                    <>
                      <span>Join Video Call</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
                    </>
                  )}
                </button>

                {slowWake && (
                  <p className="text-xs text-inkmuted text-center animate-fade-in-up">
                    Waking up server — this can take a moment on free hosting.
                  </p>
                )}
              </form>

              <div className="flex items-center justify-between text-xs text-inkmuted bg-elevated border border-line rounded-xl px-3.5 py-2.5 min-h-[44px]">
                <span>Have an account?</span>
                <div className="flex items-center gap-2.5 font-semibold">
                  <Link to="/login" className="text-brand hover:underline py-1">
                    Log in
                  </Link>
                  <span className="text-line">&bull;</span>
                  <Link to="/register" className="text-ink hover:underline py-1">
                    Register
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto flex items-center justify-between text-xs text-inkmuted pt-4 border-t border-line shrink-0 min-h-[44px]">
        <span>&copy; {new Date().getFullYear()} Peerly</span>
        <span>Peer-to-peer WebRTC &bull; Encrypted</span>
      </footer>
    </div>
  );
}

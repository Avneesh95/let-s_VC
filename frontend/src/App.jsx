import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import { CallInviteProvider, useCallInvite } from "./context/CallInviteContext";
import IncomingCallBanner from "./components/IncomingCallBanner";

const Home = lazy(() => import("./pages/Home"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Chat = lazy(() => import("./pages/Chat"));
const GroupCall = lazy(() => import("./pages/GroupCall"));
const NotFound = lazy(() => import("./pages/NotFound"));

function RouteFallback() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-paper text-inkmuted">
      <div className="flex items-center gap-2.5 text-sm font-medium">
        <Loader2 className="w-4 h-4 animate-spin text-brand" />
        <span>Loading Peerly…</span>
      </div>
    </div>
  );
}

function PageTitleManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname === "/") document.title = "Peerly — Video Calling & Chat";
    else if (pathname === "/login") document.title = "Log in — Peerly";
    else if (pathname === "/register") document.title = "Create account — Peerly";
    else if (pathname.startsWith("/chat")) document.title = "Chats — Peerly";
    else if (pathname.startsWith("/room/")) {
      const code = pathname.split("/")[2]?.toUpperCase() || "";
      document.title = code ? `Call ${code} — Peerly` : "Video Call — Peerly";
    } else {
      document.title = "Page not found — Peerly";
    }
  }, [pathname]);
  return null;
}

function PrivateRoute({ children, requireFullAccount }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" />;
  if (requireFullAccount && user.isGuest) return <Navigate to="/" />;
  return children;
}

function CallRouteEntry() {
  const { roomCode } = useParams();
  const { activeRoomCode, startCall } = useCallInvite();
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    const normalized = String(roomCode || "").toUpperCase();
    if (!normalized || normalized === activeRoomCode) return;
    if (sessionStorage.getItem(`callEnded:${normalized}`) === "1") {
      navigate(user ? "/chat" : "/", { replace: true });
      return;
    }
    startCall(normalized);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode]);
  return null;
}

function ActiveCallOverlay() {
  const { activeRoomCode } = useCallInvite();
  if (!activeRoomCode) return null;
  return (
    <Suspense fallback={<RouteFallback />}>
      <GroupCall roomCode={activeRoomCode} />
    </Suspense>
  );
}

export default function App() {
  return (
    <SocketProvider>
      <CallInviteProvider>
        <PageTitleManager />
        <IncomingCallBanner />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/chat"
              element={
                <PrivateRoute requireFullAccount>
                  <Chat />
                </PrivateRoute>
              }
            />
            <Route path="/room/:roomCode" element={<CallRouteEntry />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        <ActiveCallOverlay />
      </CallInviteProvider>
    </SocketProvider>
  );
}

import api from "../api/axios";

// Default STUN-only fallback config used before backend TURN credentials load
// or when TURN_URLS / TURN_SECRET are not configured on the server.
const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" },
    { urls: "stun:global.stun.twilio.com:3478" },
  ],
  iceCandidatePoolSize: 10,
};

export async function fetchIceServers() {
  try {
    const { data } = await api.get("/calls/ice-servers");
    if (Array.isArray(data?.iceServers) && data.iceServers.length > 0) {
      return {
        iceServers: data.iceServers,
        iceCandidatePoolSize: data.iceCandidatePoolSize || 10,
        turnConfigured: !!data.turnConfigured,
      };
    }
  } catch {
    // Fall back gracefully to STUN-only defaults
  }
  return { ...ICE_SERVERS, turnConfigured: false };
}

export default ICE_SERVERS;

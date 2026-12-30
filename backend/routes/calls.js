const crypto = require("crypto");
const express = require("express");
const jwt = require("jsonwebtoken");
const asyncHandler = require("../middleware/asyncHandler");
const socketModule = require("../socket/socket");

const router = express.Router();

const DEFAULT_STUN_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun.cloudflare.com:3478" },
  { urls: "stun:global.stun.twilio.com:3478" },
];

// Verifies either a normal access JWT or a guest JWT (since guests can join
// video rooms and also need ICE/TURN credentials).
function protectRoomUser(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }
  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.id || decoded.purpose === "call-decline") {
      return res.status(401).json({ message: "Invalid token" });
    }
    req.userId = decoded.id;
    next();
  } catch {
    return res.status(401).json({ message: "Not authorized, token invalid" });
  }
}

function buildTurnServerConfig(userId) {
  const rawUrls = process.env.TURN_URLS;
  const secret = process.env.TURN_SECRET;
  if (!rawUrls || !secret) return null;

  const urls = rawUrls
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);
  if (!urls.length) return null;

  const ttlSeconds = Math.max(60, Number(process.env.TURN_TTL_SECONDS) || 3600);
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
  const username = `${expiresAt}:${String(userId).slice(0, 32)}`;
  const credential = crypto.createHmac("sha1", secret).update(username).digest("base64");

  return { urls, username, credential };
}

// @route  GET /api/calls/ice-servers
// @desc   Returns STUN servers plus short-lived HMAC-SHA1 TURN credentials
//         (Coturn use-auth-secret format) when TURN_URLS and TURN_SECRET are
//         configured. Falls back gracefully to STUN-only otherwise.
router.get("/ice-servers", protectRoomUser, (req, res) => {
  const turnServer = buildTurnServerConfig(req.userId);
  const iceServers = turnServer
    ? [...DEFAULT_STUN_SERVERS, turnServer]
    : [...DEFAULT_STUN_SERVERS];

  res.json({
    iceServers,
    iceCandidatePoolSize: 10,
    turnConfigured: !!turnServer,
  });
});

// @route  POST /api/calls/decline
// @desc   Relays "call declined" to the caller when the callee taps
//         Decline on a push notification with the app fully closed.
router.post(
  "/decline",
  asyncHandler(async (req, res) => {
    const { token } = req.body;
    if (!token) return res.status(400).json({ message: "token is required" });

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: "This call is no longer active" });
    }
    if (payload.purpose !== "call-decline" || !payload.roomCode || !payload.from) {
      return res.status(401).json({ message: "Invalid token" });
    }

    socketModule.relayCallDeclined(payload.from, payload.roomCode);
    res.json({ message: "Declined" });
  })
);

module.exports = router;

/**
 * Backend Security, Validation & Edge-Case Integration Tests
 * Covers TEST MATRIX sections 9 (Backend/API/DB) & 10 (Security)
 */
require("dotenv").config();
const assert = require("assert");
const http = require("http");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const mongoSanitize = require("express-mongo-sanitize");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const { io: Client } = require("../../frontend/node_modules/socket.io-client");

const User = require("../models/User");
const Message = require("../models/Message");
const FriendRequest = require("../models/FriendRequest");
const authRoutes = require("../routes/auth");
const userRoutes = require("../routes/users");
const friendRoutes = require("../routes/friends");
const messageRoutes = require("../routes/messages");
const callRoutes = require("../routes/calls");
const initSocket = require("../socket/socket");

function request(baseUrl, method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const data = body ? (typeof body === "string" ? body : JSON.stringify(body)) : null;
    const req = http.request(
      url,
      {
        method,
        headers: {
          ...(data ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data) } : {}),
          ...headers,
        },
      },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => (raw += chunk));
        res.on("end", () => {
          let parsed = raw;
          try {
            parsed = JSON.parse(raw);
          } catch {}
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        });
      }
    );
    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

async function run() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI missing");
  await mongoose.connect(process.env.MONGO_URI);

  const app = express();
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || origin === "http://localhost:5173" || origin.endsWith(".netlify.app")) {
          cb(null, true);
        } else {
          const err = new Error("Not allowed by CORS");
          err.status = 403;
          err.isOperational = true;
          cb(err);
        }
      },
      credentials: true,
    })
  );
  app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(mongoSanitize());

  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/friends", friendRoutes);
  app.use("/api/messages", messageRoutes);
  app.use("/api/calls", callRoutes);
  app.use((err, req, res, next) => {
    if (err.name === "CastError") return res.status(400).json({ message: "Invalid ID" });
    res.status(err.status || 500).json({ message: err.message || "Server error" });
  });

  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: "*" }, transports: ["polling"] });
  initSocket(io);

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const suffix = Date.now().toString().slice(-6);
  const createdIds = [];
  const sockets = [];
  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  ✓ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ FAIL: ${name}\n    -> ${err.message}`);
      failed++;
    }
  }

  try {
    console.log("Running Backend Security & Edge-Case Tests...\n");

    // Create 2 real users
    const r1 = await request(baseUrl, "POST", "/api/auth/register", {
      username: `secA_${suffix}`,
      email: `seca_${suffix}@test.com`,
      password: "Password123!",
    });
    if (r1.status !== 201) throw new Error(`Register r1 failed (${r1.status}): ${JSON.stringify(r1.body)}`);
    const r2 = await request(baseUrl, "POST", "/api/auth/register", {
      username: `secB_${suffix}`,
      email: `secb_${suffix}@test.com`,
      password: "Password123!",
    });
    const r3 = await request(baseUrl, "POST", "/api/auth/register", {
      username: `secC_${suffix}`,
      email: `secc_${suffix}@test.com`,
      password: "Password123!",
    });
    assert.strictEqual(r1.status, 201);
    assert.strictEqual(r2.status, 201);
    assert.strictEqual(r3.status, 201);
    const u1 = r1.body;
    const u2 = r2.body;
    const u3 = r3.body;
    createdIds.push(u1.user.id, u2.user.id, u3.user.id);

    await test("Helmet security headers are present on API responses", async () => {
      const res = await request(baseUrl, "GET", "/api/users", null, {
        Authorization: `Bearer ${u1.token}`,
      });
      assert.strictEqual(res.headers["x-content-type-options"], "nosniff");
    });

    await test("Disallowed CORS origin is rejected with 403", async () => {
      const res = await request(baseUrl, "GET", "/api/users", null, {
        Origin: "https://evil-attacker.com",
        Authorization: `Bearer ${u1.token}`,
      });
      assert.strictEqual(res.status, 403);
    });

    await test("Password and refreshTokenHash never leak in /api/users or /api/users/search", async () => {
      const res = await request(baseUrl, "GET", `/api/users/search?q=secB_${suffix}`, null, {
        Authorization: `Bearer ${u1.token}`,
      });
      assert.strictEqual(res.status, 200);
      const serialized = JSON.stringify(res.body);
      assert(!serialized.includes("password"), "password field leaked");
      assert(!serialized.includes("refreshTokenHash"), "refreshTokenHash leaked");
    });

    await test("Auth middleware rejects guest token on protected user routes (type !== 'access')", async () => {
      const g = await request(baseUrl, "POST", "/api/auth/guest", { name: "GuestTest" });
      assert.strictEqual(g.status, 200);
      const res = await request(baseUrl, "GET", "/api/users", null, {
        Authorization: `Bearer ${g.body.token}`,
      });
      assert.strictEqual(res.status, 401, `Expected 401 for guest token on /api/users, got ${res.status}`);
    });

    await test("Auth middleware rejects call-decline scoped token on protected user routes", async () => {
      const declineToken = jwt.sign(
        { purpose: "call-decline", roomCode: "ABCD12", from: u1.user.id },
        process.env.JWT_SECRET,
        { expiresIn: "5m" }
      );
      const res = await request(baseUrl, "GET", "/api/users", null, {
        Authorization: `Bearer ${declineToken}`,
      });
      assert.strictEqual(res.status, 401, `Expected 401 for call-decline token, got ${res.status}`);
    });

    await test("Avatar upload rejects non-image file (e.g., text/html or .exe)", async () => {
      const boundary = "----PeerlyTestBoundary123";
      const body =
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="avatar"; filename="evil.html"\r\n` +
        `Content-Type: text/html\r\n\r\n` +
        `<script>alert(1)</script>\r\n` +
        `--${boundary}--\r\n`;
      const res = await request(baseUrl, "POST", "/api/users/me/avatar", body, {
        Authorization: `Bearer ${u1.token}`,
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
      });
      assert.strictEqual(res.status, 400, `Expected 400 rejecting HTML avatar upload, got ${res.status}`);
    });

    await test("NoSQL injection in /api/auth/login ($gt object) returns 400", async () => {
      const res = await request(baseUrl, "POST", "/api/auth/login", {
        email: { $gt: "" },
        password: { $gt: "" },
      });
      assert.strictEqual(res.status, 400);
    });

    await test("Socket: invalid room code emits room-error", async () => {
      const s1 = Client(baseUrl, { auth: { token: u1.token }, transports: ["polling"] });
      sockets.push(s1);
      await new Promise((res) => s1.on("connect", res));
      const errPromise = new Promise((res) => s1.once("room-error", res));
      s1.emit("join-room", { roomCode: "BAD_ROOM!", username: "Tester" });
      const err = await errPromise;
      assert(err.message.toLowerCase().includes("invalid"), `Unexpected message: ${err.message}`);
    });

    await test("Socket: 7th participant joining full room receives room-error", async () => {
      const roomCode = `FULL${suffix.slice(-4)}`;
      const roomSockets = [];
      for (let i = 0; i < 6; i++) {
        const g = await request(baseUrl, "POST", "/api/auth/guest", { name: `P${i + 1}` });
        const sc = Client(baseUrl, { auth: { token: g.body.token }, transports: ["polling"] });
        roomSockets.push(sc);
        sockets.push(sc);
        await new Promise((res) => sc.on("connect", res));
        const joined = new Promise((res) => sc.once("existing-participants", res));
        sc.emit("join-room", { roomCode, username: `P${i + 1}` });
        await joined;
      }
      const g7 = await request(baseUrl, "POST", "/api/auth/guest", { name: "P7" });
      const s7 = Client(baseUrl, { auth: { token: g7.body.token }, transports: ["polling"] });
      sockets.push(s7);
      await new Promise((res) => s7.on("connect", res));
      const fullErr = new Promise((res) => s7.once("room-error", res));
      s7.emit("join-room", { roomCode, username: "P7" });
      const err = await fullErr;
      assert(err.message.toLowerCase().includes("full"), `Expected room full, got: ${err.message}`);
      roomSockets.forEach((sc) => sc.disconnect());
      s7.disconnect();
    });

    await test("Socket: non-friend send-message is blocked with message-error", async () => {
      const s1 = Client(baseUrl, { auth: { token: u1.token }, transports: ["polling"] });
      sockets.push(s1);
      await new Promise((res) => s1.on("connect", res));
      const errPromise = new Promise((res) => s1.once("message-error", res));
      s1.emit("send-message", { receiverId: u3.user.id, text: "Hello stranger" });
      const err = await errPromise;
      assert(err.message.includes("friends"));
    });

    await test("Socket: 3rd-party user cannot spoof call-invite-response for another user's pending call", async () => {
      // Make u1 and u2 friends first
      const fr = await request(baseUrl, "POST", `/api/friends/request/${u2.user.id}`, null, {
        Authorization: `Bearer ${u1.token}`,
      });
      await request(baseUrl, "POST", `/api/friends/accept/${fr.body._id}`, null, {
        Authorization: `Bearer ${u2.token}`,
      });

      const s1 = Client(baseUrl, { auth: { token: u1.token }, transports: ["polling"] });
      const s2 = Client(baseUrl, { auth: { token: u2.token }, transports: ["polling"] });
      const s3 = Client(baseUrl, { auth: { token: u3.token }, transports: ["polling"] });
      sockets.push(s1, s2, s3);
      await Promise.all([
        new Promise((res) => s1.on("connect", res)),
        new Promise((res) => s2.on("connect", res)),
        new Promise((res) => s3.on("connect", res)),
      ]);

      const invitePromise = new Promise((res) => s2.once("call-invite", res));
      s1.emit("call-invite", { to: u2.user.id, roomCode: "SPOOF1" });
      await invitePromise;

      let s1GotSpoofed = false;
      s1.once("call-invite-response", () => {
        s1GotSpoofed = true;
      });
      s3.emit("call-invite-response", { to: u1.user.id, roomCode: "SPOOF1", accepted: false });
      await new Promise((r) => setTimeout(r, 400));
      assert.strictEqual(s1GotSpoofed, false, "3rd party user was able to spoof call-invite-response!");
    });

    console.log(`\nSecurity & Edge Tests: ${passed} passed, ${failed} failed`);
    if (failed > 0) process.exitCode = 1;
  } finally {
    sockets.forEach((s) => s.disconnect());
    if (createdIds.length) {
      await User.deleteMany({ _id: { $in: createdIds } });
      await FriendRequest.deleteMany({ $or: [{ sender: { $in: createdIds } }, { receiver: { $in: createdIds } }] });
      await Message.deleteMany({ $or: [{ sender: { $in: createdIds } }, { receiver: { $in: createdIds } }] });
    }
    io.close();
    server.close();
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

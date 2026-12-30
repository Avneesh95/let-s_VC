const express = require("express");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const User = require("../models/User");
const FriendRequest = require("../models/FriendRequest");
const protect = require("../middleware/auth");
const { storage } = require("../config/cloudinary");

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, GIF, and WebP images are allowed"));
    }
  },
});

const handleAvatarUpload = (req, res, next) => {
  upload.single("avatar")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message || "Avatar upload failed" });
    }
    next();
  });
};

const router = express.Router();

// @route  GET /api/users
// @desc   Get contacts (friends and pending request users)
router.get("/", protect, async (req, res) => {
  try {
    const [me, pendingRequests] = await Promise.all([
      User.findById(req.userId).select("friends"),
      FriendRequest.find({ $or: [{ sender: req.userId }, { receiver: req.userId }] }),
    ]);

    if (!me) {
      return res.status(404).json({ message: "User not found" });
    }

    const relevantUserIds = new Set([
      ...(me.friends || []).map((id) => id.toString()),
      ...pendingRequests.map((r) => r.sender.toString()),
      ...pendingRequests.map((r) => r.receiver.toString()),
    ]);
    relevantUserIds.delete(req.userId);

    const users = await User.find({ _id: { $in: Array.from(relevantUserIds) } }).select(
      "username avatarColor avatarUrl"
    );

    const result = users.map((u) => {
      const uid = u._id.toString();

      if ((me.friends || []).some((id) => id.toString() === uid)) {
        return { ...u.toObject(), friendStatus: "friends" };
      }

      const sent = pendingRequests.find(
        (r) => r.sender.toString() === req.userId && r.receiver.toString() === uid
      );
      if (sent) return { ...u.toObject(), friendStatus: "request-sent", requestId: sent._id };

      const received = pendingRequests.find(
        (r) => r.receiver.toString() === req.userId && r.sender.toString() === uid
      );
      if (received) {
        return { ...u.toObject(), friendStatus: "request-received", requestId: received._id };
      }

      return { ...u.toObject(), friendStatus: "none" };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// @route  GET /api/users/search
// @desc   Search users by username or email
router.get("/search", protect, async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (!q) {
      return res.json([]);
    }

    const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const [me, users, pendingRequests] = await Promise.all([
      User.findById(req.userId).select("friends"),
      User.find({
        _id: { $ne: req.userId },
        $or: [
          { username: { $regex: escapedQ, $options: "i" } },
          { email: { $regex: escapedQ, $options: "i" } },
        ],
      })
        .select("username avatarColor avatarUrl")
        .limit(25),
      FriendRequest.find({ $or: [{ sender: req.userId }, { receiver: req.userId }] }),
    ]);

    if (!me) {
      return res.status(404).json({ message: "User not found" });
    }

    const result = users.map((u) => {
      const uid = u._id.toString();
      let friendStatus = "none";
      let requestId = undefined;

      if (me.friends.some((id) => id.toString() === uid)) {
        friendStatus = "friends";
      } else {
        const sent = pendingRequests.find(
          (r) => r.sender.toString() === req.userId && r.receiver.toString() === uid
        );
        if (sent) {
          friendStatus = "request-sent";
          requestId = sent._id;
        } else {
          const received = pendingRequests.find(
            (r) => r.receiver.toString() === req.userId && r.sender.toString() === uid
          );
          if (received) {
            friendStatus = "request-received";
            requestId = received._id;
          }
        }
      }

      return {
        _id: u._id,
        username: u.username,
        avatarColor: u.avatarColor,
        avatarUrl: u.avatarUrl,
        friendStatus,
        requestId,
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// @route  PUT /api/users/me
// @desc   Update your own username
router.put("/me", protect, async (req, res) => {
  try {
    const { username } = req.body;
    if (typeof username !== "string" || !username.trim()) {
      return res.status(400).json({ message: "Username is required" });
    }
    const cleanUsername = username.trim();
    if (cleanUsername.length < 2 || cleanUsername.length > 30) {
      return res.status(400).json({ message: "Username must be between 2 and 30 characters" });
    }

    const existing = await User.findOne({ username: cleanUsername, _id: { $ne: req.userId } });
    if (existing) {
      return res.status(400).json({ message: "That username is already taken" });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { username: cleanUsername },
      { new: true }
    ).select("username email avatarColor avatarUrl");

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// @route  PUT /api/users/me/password
// @desc   Change your own password — requires the current password
router.put("/me/password", protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current and new password are required" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.userId);
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: "Password updated" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// @route  POST /api/users/me/avatar
// @desc   Upload a profile picture (same Cloudinary pipeline as chat images)
router.post("/me/avatar", protect, handleAvatarUpload, async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const user = await User.findByIdAndUpdate(
      req.userId,
      { avatarUrl: req.file.path },
      { new: true }
    ).select("username email avatarColor avatarUrl");

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// @route  DELETE /api/users/me/avatar
// @desc   Remove avatar photo and revert to initial
router.delete("/me/avatar", protect, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { $unset: { avatarUrl: 1 } },
      { new: true }
    ).select("username email avatarColor avatarUrl");

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// @route  POST /api/users/me/push-subscription
// @desc   Register a Web Push subscription for this device, so incoming
//         calls can still surface a notification when the app is fully
//         closed (not just backgrounded). A user can have several — one
//         per device/browser they've enabled this on.
router.post("/me/push-subscription", protect, async (req, res) => {
  try {
    const { subscription } = req.body;
    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return res.status(400).json({ message: "Invalid push subscription" });
    }

    await User.findByIdAndUpdate(req.userId, {
      $pull: { pushSubscriptions: { endpoint: subscription.endpoint } },
    });
    await User.findByIdAndUpdate(req.userId, {
      $push: { pushSubscriptions: subscription },
    });

    res.status(201).json({ message: "Subscribed" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// @route  DELETE /api/users/me/push-subscription
// @desc   Remove a push subscription (e.g. user turned the toggle off)
router.delete("/me/push-subscription", protect, async (req, res) => {
  try {
    const { endpoint } = req.body;
    if (!endpoint) return res.status(400).json({ message: "endpoint is required" });

    await User.findByIdAndUpdate(req.userId, { $pull: { pushSubscriptions: { endpoint } } });
    res.json({ message: "Unsubscribed" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;

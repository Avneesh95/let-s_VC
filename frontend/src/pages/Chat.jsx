import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useCallInvite } from "../context/CallInviteContext";
import { useToast } from "../components/ui/Toast";
import { requestNotificationPermission, showNotification } from "../utils/notifications";
import { playSendSound, playReceiveSound } from "../utils/soundEffects";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";

export default function Chat() {
  const { user, logout } = useAuth();
  const { socket, onlineUsers } = useSocket();
  const { callFriend } = useCallInvite();
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [activeUser, setActiveUser] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [messages, setMessages] = useState([]);
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  // Per-sender unread counts, shown as a badge in the sidebar — the part
  // that was missing entirely before: a message for a contact you weren't
  // currently looking at just silently landed with nothing to tell you it
  // arrived.
  const [unreadCounts, setUnreadCounts] = useState({});
  // Mirrors activeUser/document focus into a ref so the socket listener
  // (registered once per activeUser change) always reads the *current*
  // tab-visibility at the moment a message arrives, not whatever it was
  // when the listener was attached.
  const activeUserRef = useRef(activeUser);
  useEffect(() => {
    activeUserRef.current = activeUser;
  }, [activeUser]);

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  // Load contact list, reusable so friend actions can refresh it
  const refreshUsers = useCallback(() => {
    return api
      .get("/users")
      .then((res) => setUsers(res.data))
      .catch((err) => {
        console.error("Failed to load users:", err.response?.data || err.message);
        setUsers([]);
      });
  }, []);

  // Clear the unread badge and refresh contacts when tab regains focus
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        refreshUsers();
        const current = activeUserRef.current;
        if (current) {
          setUnreadCounts((prev) => {
            if (!prev[current._id]) return prev;
            const next = { ...prev };
            delete next[current._id];
            return next;
          });
        }
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [refreshUsers]);

  useEffect(() => {
    refreshUsers();
  }, [refreshUsers]);

  // Tapping a "new message" push notification lands here as
  // /chat?with=<userId> (see sw.js) — once the contact list is loaded,
  // open that conversation and drop the query param so it doesn't linger
  // in the URL or re-fire on a later re-render.
  useEffect(() => {
    const withId = searchParams.get("with");
    if (!withId || users.length === 0) return;
    const target = users.find((u) => u._id === withId && u.friendStatus === "friends");
    if (target) setActiveUser(target);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("with");
      return next;
    }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users]);

  // Keep the currently-open chat's friend status in sync after any
  // friend-list refresh (e.g. right after accepting their request)
  useEffect(() => {
    if (!activeUser) return;
    const updated = users.find((u) => u._id === activeUser._id);
    if (updated) setActiveUser(updated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users]);

  // Load conversation history whenever the active chat changes
  useEffect(() => {
    if (!activeUser) return;
    setMessages([]);
    setIsOtherTyping(false);
    api
      .get(`/messages/${activeUser._id}`)
      .then((res) => setMessages(res.data))
      .catch((err) => {
        console.error("Failed to load messages:", err.response?.data || err.message);
        setMessages([]);
      });
  }, [activeUser]);

  // --- Chat message socket listeners ---
  useEffect(() => {
    if (!socket) return;

    const handleReceive = (message) => {
      const isOpenConversation = activeUser && message.sender === activeUser._id;
      // "Open" isn't enough on its own — if the tab is backgrounded/
      // minimized the person still hasn't actually seen it, so it should
      // count as unread and still notify, same as a message from someone
      // else entirely.
      const isSeen = isOpenConversation && document.visibilityState === "visible";

      setMessages((prev) => {
        if (
          activeUser &&
          (message.sender === activeUser._id || message.receiver === activeUser._id)
        ) {
          return [...prev, message];
        }
        return prev;
      });

      if (!isSeen && message.sender !== user.id) {
        setUnreadCounts((prev) => ({ ...prev, [message.sender]: (prev[message.sender] || 0) + 1 }));
        playReceiveSound();
        if (document.visibilityState !== "visible") {
          const senderUser = users.find((u) => u._id === message.sender);
          const notif = showNotification(`${senderUser?.username || "New message"}`, {
            body: message.type === "image" ? "Sent a photo" : message.text,
            tag: `chat-${message.sender}`,
          });
          if (notif) {
            notif.onclick = () => {
              window.focus();
              notif.close();
            };
          }
        }
      }
    };
    const handleSent = (message) => {
      // Guard like handleReceive does — without this, a "message-sent"
      // echo that arrives after the user has already switched to a
      // different contact (a real race: switching chats is instant, the
      // server round-trip isn't) got appended to whichever conversation
      // happened to be open when it landed, not the one it was actually
      // sent in.
      setMessages((prev) => {
        if (
          activeUser &&
          (message.sender === activeUser._id || message.receiver === activeUser._id)
        ) {
          return [...prev, message];
        }
        return prev;
      });
    };
    const handleMessageError = ({ message }) => showToast(message, "error");
    const handleReactionUpdated = ({ messageId, reactions }) => {
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, reactions } : m)));
    };
    const handleTyping = ({ senderId }) => {
      if (activeUser && senderId === activeUser._id) setIsOtherTyping(true);
    };
    const handleStopTyping = ({ senderId }) => {
      if (activeUser && senderId === activeUser._id) setIsOtherTyping(false);
    };
    const handleFriendUpdated = () => {
      refreshUsers();
    };

    socket.on("receive-message", handleReceive);
    socket.on("message-sent", handleSent);
    socket.on("message-error", handleMessageError);
    socket.on("message-reaction-updated", handleReactionUpdated);
    socket.on("typing", handleTyping);
    socket.on("stop-typing", handleStopTyping);
    socket.on("friend-list-updated", handleFriendUpdated);

    return () => {
      socket.off("receive-message", handleReceive);
      socket.off("message-sent", handleSent);
      socket.off("message-error", handleMessageError);
      socket.off("message-reaction-updated", handleReactionUpdated);
      socket.off("typing", handleTyping);
      socket.off("stop-typing", handleStopTyping);
      socket.off("friend-list-updated", handleFriendUpdated);
    };
  }, [socket, activeUser, users, user.id, refreshUsers]);

  const handleAddFriend = async (userId) => {
    try {
      await api.post(`/friends/request/${userId}`);
      refreshUsers();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to send request", "error");
    }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      await api.post(`/friends/accept/${requestId}`);
      refreshUsers();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to accept request", "error");
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      await api.post(`/friends/reject/${requestId}`);
      refreshUsers();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to reject request", "error");
    }
  };

  const sendMessage = useCallback(
    (text) => {
      if (!socket || !activeUser) return;
      playSendSound();
      socket.emit("send-message", { receiverId: activeUser._id, text, type: "text" });
    },
    [socket, activeUser]
  );

  const sendImage = useCallback(
    (mediaUrl) => {
      if (!socket || !activeUser) return;
      playSendSound();
      socket.emit("send-message", { receiverId: activeUser._id, type: "image", mediaUrl });
    },
    [socket, activeUser]
  );

  const reactToMessage = useCallback(
    (messageId, emoji) => {
      if (!socket || !activeUser) return;
      socket.emit("react-message", { messageId, emoji, otherUserId: activeUser._id });
    },
    [socket, activeUser]
  );

  const handleTyping = () => {
    if (socket && activeUser) socket.emit("typing", { receiverId: activeUser._id });
  };
  const handleStopTyping = () => {
    if (socket && activeUser) socket.emit("stop-typing", { receiverId: activeUser._id });
  };

  return (
    <div className="flex w-full h-dvh max-h-dvh overflow-hidden bg-paper text-ink">
      {/* min-h-0 on both panes: a flex item's default min-height is "auto",
          not 0, which means it refuses to shrink below its own content's
          natural height even though it's inside a height-constrained flex
          row. Without this, a long contact list or long conversation just
          grows the whole pane past the viewport instead of scrolling
          inside it — the outer page scrolls (or nothing does, and content
          gets clipped) instead of the intended inner scroll area. This
          happens identically on mobile and desktop; it's a CSS flexbox
          default, not a mobile-only quirk. */}
      <div className={`${activeUser ? "hidden md:flex" : "flex"} w-full md:w-auto min-h-0`}>
        <Sidebar
          users={users}
          activeUser={activeUser}
          unreadCounts={unreadCounts}
          onSelect={(u) => {
            setActiveUser(u);
            setUnreadCounts((prev) => {
              if (!prev[u._id]) return prev;
              const next = { ...prev };
              delete next[u._id];
              return next;
            });
          }}
          onlineUsers={onlineUsers}
          currentUser={user}
          onLogout={logout}
          onAddFriend={handleAddFriend}
          onAcceptRequest={handleAcceptRequest}
          onRejectRequest={handleRejectRequest}
        />
      </div>
      <div className={`${activeUser ? "flex" : "hidden md:flex"} flex-1 min-h-0`}>
        <ChatWindow
          activeUser={activeUser}
          messages={messages}
          currentUserId={user.id}
          onSend={sendMessage}
          onSendImage={sendImage}
          onReact={reactToMessage}
          onTyping={handleTyping}
          onStopTyping={handleStopTyping}
          isOtherTyping={isOtherTyping}
          onStartCall={() => callFriend(activeUser)}
          isUserOnline={activeUser ? onlineUsers.includes(activeUser._id) : false}
          onBack={() => setActiveUser(null)}
        />
      </div>
    </div>
  );
}

const WebSocket = require("ws");
const onlineUsers = require("../services/onlineUsers");
const getFriendIds = require("../utils/users");
const { notifyOnline, notifyOffline } = require("../services/presenceService");
const { handleIncomingMessage } = require("../services/messageService");

/*
============================================================================
CÁCH MỚI — PRODUCTION MINDSET
============================================================================
*/

const handleWebSocket = async (socket, wss, request) => {
  // Lấy từ server.on("upgrade") sau khi verify token
  const currentUserId = request.userId;

  // SAVE ONLINE USER
  onlineUsers.set(currentUserId, socket);

  // LOAD FRIEND IDS
  const friendIds = await getFriendIds(currentUserId);

  // ONLINE EVENT
  notifyOnline(friendIds, currentUserId);

  // MESSAGE EVENT
  socket.on("message", (message) => {
    handleIncomingMessage(socket, message, currentUserId);
  });

  // =========================
  // SOCKET ERROR
  // =========================
  socket.on("error", (err) => {
    console.error(`Socket error user ${currentUserId}:`, err.message);
  });
  socket.on("close", () => {
    const currentSocket = onlineUsers.get(currentUserId);

    // chỉ xoá nếu đúng socket hiện tại
    if (currentSocket === socket) {
      onlineUsers.delete(currentUserId);

      console.log(`User ${currentUserId} offline.`);

      // notify friends offline only after the connection closes
      notifyOffline(friendIds, currentUserId);
    }
  });
};

/*
============================================================================
CÁCH CŨ — BASIC REALTIME CHAT
============================================================================
*/
const handleWebSocketBefore = (socket, wss) => {
  console.log("Current online users:", onlineUsers);

  // Lắng nghe dữ liệu từ client
  socket.on("message", (message) => {
    const data = JSON.parse(message);

    console.log("Received message:", data);
    // ======= AUTH ===========
    if (data.type === "auth") {
      onlineUsers.set(data.userId, socket);

      console.log(`User ${data.userId} connected`);

      return;
    }
    // ==== CHAT REAL TIME ====
    if (data.type === "chat") {
      const receiverSocket = onlineUsers.get(data.toId);

      if (receiverSocket && receiverSocket.readyState === 1) {
        // Server chủ động push realtime xuống client.
        receiverSocket.send(
          JSON.stringify({
            type: "chat",
            fromId: data.fromId,
            content: data.content,
            timestamp: new Date().toISOString(),
          }),
        );
      }
    }
  });

  socket.on("close", () => {
    for (const [userId, clientSocket] of onlineUsers.entries()) {
      if (clientSocket === socket) {
        onlineUsers.delete(userId);

        console.log(`User ${userId} disconnected`);

        break;
      }
    }
  });
};
module.exports = handleWebSocket;

/*
============================================================================
HẠN CHẾ KỸ THUẬT CỦA WEBSOCKET
============================================================================

WebSocket browser API:
- không hỗ trợ custom headers

Nghĩa là:
- không thể:
    Authorization: Bearer xxx

giống axios/fetch thông thường.

----------------------------------------------------------------------------

Nên thường có 2 cách:

1. URL params
    ws://localhost:5000?token=abc

2. Auth message sau khi connect
    socket.send({
      type: "auth"
    })

----------------------------------------------------------------------------

Production thực tế:
- thường verify JWT
- attach user vào socket/request
============================================================================
*/

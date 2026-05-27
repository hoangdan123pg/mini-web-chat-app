const WebSocket = require("ws");
const onlineUsers = require("./onlineUsers");

/**
 * Message Service
 * Xử lý luồng định dạng, định tuyến và gửi nhận tin nhắn WebSocket.
 */

const handleIncomingMessage = (socket, message, currentUserId) => {
  try {
    const data = JSON.parse(message);
    //======= CHAT =============
    if (data.type === "chat") {
      const receiverSocket = onlineUsers.get(Number(data.toId));
      if (receiverSocket && receiverSocket.readyState === WebSocket.OPEN) {
        try {
          receiverSocket.send(
            JSON.stringify({
              type: "chat",
              fromId: currentUserId,
              content: data.content,
              timestamp: data.timestamp,
            }),
          );
        } catch (err) {
          console.error("Send failed:", err.message);
        }
      }
    }
  } catch (error) {
    console.error("Lỗi định dạng tin nhắn:", error.message);
  }
};

module.exports = {
  handleIncomingMessage,
};

const WebSocket = require("ws");
const onlineUsers = require("./onlineUsers");

/**
 * Presence Service
 * Quản lý trạng thái trực tuyến/ngoại tuyến của người dùng và thông báo cho bạn bè.
 */

// NOTIFY FRIENDS
const notifyFriendsPresence = (friendIds, payload) => {
  friendIds.forEach((friendId) => {
    const friendSocket = onlineUsers.get(Number(friendId));

    if (friendSocket && friendSocket.readyState === WebSocket.OPEN) {
      friendSocket.send(JSON.stringify(payload));
    }
  });
};

// ONLINE EVENT SENDER
const notifyOnline = (friendIds, currentUserId) => {
  notifyFriendsPresence(friendIds, {
    type: "presence",
    userId: currentUserId,
    isOnline: true,
  });
};

// OFFLINE EVENT SENDER
const notifyOffline = (friendIds, currentUserId) => {
  notifyFriendsPresence(friendIds, {
    type: "presence",
    userId: currentUserId,
    isOnline: false,
  });
};

module.exports = {
  notifyFriendsPresence,
  notifyOnline,
  notifyOffline,
};

import { useEffect, useRef } from "react";
import { connectWebSocket } from "../config/websocket";

export const useChatWebSocket = (
  user,
  setFriends,
  setMessages,
  setIsConnected,
  setActiveFriend,
) => {
  const socketRef = useRef(null);

  useEffect(() => {
    console.log("useEffect websocket");
    if (!user || user === null) return;
    console.log("WebSocket connecting...", user.id);
    const ws = connectWebSocket(user.id, setIsConnected);
    socketRef.current = ws;

    // Lắng nghe dữ liệu realtime đổ về từ server
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log("WebSocket message received:", data.type);
        if (data.type === "chat") {
          // CHỈ HIỂN THỊ LÊN MÀN HÌNH nếu tin nhắn đó là của người bạn ĐANG CHAT CÙNG gửi tới
          // Hoặc nếu hệ thống của bạn tự gửi/nhận lại tin của chính mình qua broadcast
          setActiveFriend((currentActive) => {
            if (
              currentActive &&
              Number(data.fromId) === Number(currentActive.id)
            ) {
              setMessages((prev) => [...prev, data]);
            }
            return currentActive;
          });
        }
        if (data.type === "presence") {
          setFriends((prevFriends) =>
            prevFriends.map((friend) =>
              Number(friend.id) === Number(data.userId)
                ? { ...friend, isOnline: data.isOnline }
                : friend,
            ),
          );
        }
      } catch (err) {
        console.error("Lỗi parse tin nhắn từ Socket:", err);
      }
    };

    // Clean up on component unmount
    return () => {
      ws.close(); // QUAN TRỌNG
    };
  }, [user]);

  return socketRef;
};

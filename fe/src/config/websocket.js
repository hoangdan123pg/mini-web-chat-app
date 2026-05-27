// src/config/websocket.js

export const connectWebSocket = (userId, setIsConnected) => {
  if (!userId) {
    console.error("Không thể kết nối WebSocket vì thiếu userId!");
    return null;
  }

  // Khởi tạo kết nối và truyền userId lên URL đúng như Backend mong đợi
  const socket = new WebSocket(`ws://localhost:5000?userId=${userId}`);

  socket.onopen = () => {
    setIsConnected(true);
    console.log(`[WebSocket] Đã kết nối thành công với UserId: ${userId}`);
  };

  socket.onerror = (error) => {
    console.error("[WebSocket] Gặp lỗi trong quá trình truyền thông:", error);
  };
  socket.onclose = (event) => {
    setIsConnected(false);
    console.log("[WebSocket] Đã ngắt kết nối", event);
  };

  return socket;
};

/*
socket.onopen = () => {
    console.log(`[WebSocket] Đã kết nối thành công với UserId: ${userId}`);

    // Gửi ping mỗi 25 giây để giữ kết nối khi đổi tab
    heartbeatInterval = setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "ping" }));
        console.log("[WebSocket] Đã gửi ping");
      }
    }, 25000);
  };

  socket.onerror = (error) => {
    console.error("[WebSocket] Gặp lỗi:", error);
  };

  socket.onclose = (event) => {
    console.log("[WebSocket] Đã ngắt kết nối", event);
    clearInterval(heartbeatInterval); // ← dọn interval khi đóng
  };

  return socket;
};
=================================
=================================
Và phía backend cần xử lý ping, nếu không server nhận được message lạ sẽ báo lỗi:
javascript// WebSocket.Controller.js
if (data.type === "ping") {
  socket.send(JSON.stringify({ type: "pong" }));
  return;
}



*/

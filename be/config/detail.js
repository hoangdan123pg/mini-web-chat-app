const WebSocket = require("ws");
const handleWebSocket = require("../controller/WebSocket.Controller");

/* 
===========================================================
CÁCH 1 — AUTO MODE
===========================================================

NOTE:
- Đây là cách đơn giản nhất để học WebSocket.
- Package `ws` sẽ tự:
  + lắng nghe event "upgrade"
  + tự upgrade HTTP → WebSocket
  + tự emit event "connection"

ƯU ĐIỂM:
- Code ngắn gọn
- Dễ học
- Dễ debug
- Phù hợp mini project

NHƯỢC ĐIỂM:
- Khó custom auth trước khi connect
- Khó chia nhiều websocket routes
- Khó mở rộng production-level architecture

FLOW:
Browser
   ↓
HTTP Upgrade Request
   ↓
ws package tự handle
   ↓
wss.on("connection")
   ↓
WebSocket connected
===========================================================
*/

const configureWebSocketBefore = (server) => {
  /*
  Tạo WebSocket server và attach trực tiếp vào HTTP server.

  Nghĩa là:
  - Express và WebSocket dùng chung port
  - ws package sẽ tự xử lý:
      + server.on("upgrade")
      + handleUpgrade()
      + emit("connection")
  */
  const wss = new WebSocket.Server({ server });

  console.log("Websocket initialized");

  /*
  Event "connection":
  - Chạy mỗi khi frontend:
      new WebSocket(...)
  - Mỗi user connect sẽ tạo ra:
      1 socket riêng
  */
  wss.on("connection", (socket) => {
    /*
    socket đại diện cho:
    - 1 kết nối realtime của 1 client

    Có thể dùng:
    - socket.send() // server chủ động gửi dữ liệu realtime xuống client
    - socket.on("message") //  lắng nghe dữ liệu client gửi lên server realtime
    - socket.close() // lắng nghe sự kiện ngắt kết nối
    */
    console.log("Client connected");

    /*
    Chuyển socket sang controller để xử lý:
    - chat realtime
    - online users
    - private message
    */
    handleWebSocket(socket, wss); // socket controller
    // socket : 1 kết nối realtime của 1 client
    // wss: WebSocket server đại diện cho WebSocket server tổng

    /*
    Event "close":
    - Chạy khi:
        + đóng tab
        + mất mạng
        + socket.close()
    */
    socket.on("close", () => {
      console.log("Client disconnected");
    });
  });
};

/* 
===========================================================
CÁCH 2 — MANUAL UPGRADE MODE
===========================================================

NOTE:
- Đây là cách production-level thường dùng.
- Tự kiểm soát toàn bộ websocket lifecycle.

ƯU ĐIỂM:
- Có thể auth trước khi connect
- Có thể reject connection
- Hỗ trợ nhiều websocket routes:
    /chat
    /admin
    /notification
- Dễ scale architecture

NHƯỢC ĐIỂM:
- Khó hiểu hơn
- Nhiều code hơn
- Phải tự handle upgrade

FLOW:
Browser
   ↓
HTTP Upgrade Request
   ↓
server.on("upgrade")
   ↓
Tự kiểm tra:
   - token ?
   - userId ?
   - route nào ?
   - reject hay accept ?
   ↓
handleUpgrade()
   ↓
emit("connection")
   ↓
wss.on("connection")
   ↓
WebSocket connected
===========================================================
*/

const configureWebSocket = (server) => {
  /*
  noServer: true

  Nghĩa là:
  - ws package KHÔNG tự attach 'gán' vào HTTP server
  - KHÔNG tự handle upgrade
  - Mọi thứ sẽ tự xử lý bằng tay
  */
  const wss = new WebSocket.Server({ noServer: true });

  /*
  Event "upgrade":

  Đây là HTTP server event.

  Chạy khi browser gửi:
      Upgrade: websocket

  Mục tiêu:
  - Decide:
      + cho connect ?
      + từ chối ?
      + route websocket nào ?
  */
  server.on("upgrade", (request, socket, head) => {
    /*
    request.url ví dụ:
      ws://localhost:5000?userId=1

    Bóc tách query params:
      -> lấy userId
    */
    const url = new URL(request.url, `http://${request.headers.host}`);
    /*
      request.url = "/?userId=1" - KHÔNG phải full URL. - Chỉ là path + query
      request.headers.host = "localhost:5000"
      - Ghép lại: 
        new URL(
        "/?userId=1",
        "http://localhost:5000"
        );
      - Kết quả: 
        "http://localhost:5000/?userId=1"
      --> Sau đó mới query được 
    */
    const userId = url.searchParams.get("userId");

    /*
    Nếu không có userId:
    - từ chối websocket connection
    */
    if (!userId) {
      socket.write("HTTP/1.1 400 Bad Request\r\n\r\n");

      socket.destroy();

      return;
    }

    /*
    Giả lập authenticate thành công.

    Production thực tế thường:
    - verify JWT
    - decode token
    - attach user vào request
    */
    request.userId = Number(userId);

    /*
    handleUpgrade():
    - Thực hiện:
        HTTP → WebSocket

    Sau bước này:
    - connection đã trở thành websocket thật
    */
    wss.handleUpgrade(request, socket, head, (ws) => {
      /*
      emit("connection"):

      Tự kích hoạt event "connection".

      Vì:
      - dùng noServer: true
      - ws package KHÔNG tự emit nữa

      Nên phải tự gọi:
          wss.emit("connection")
      */
      wss.emit("connection", ws, request);
    });
  });

  /*
  Event "connection":
  - Chỉ chạy sau khi:
      + handleUpgrade()
      + emit("connection")
  */
  wss.on("connection", (socket, request) => {
    console.log(`User ${request.userId} đã kết nối vào hệ thống.`);

    /*
    Chuyển socket sang controller:
    - xử lý chat realtime
    - online users
    - private message
    */
    handleWebSocket(socket, wss, request);
  });
};

module.exports = configureWebSocket;

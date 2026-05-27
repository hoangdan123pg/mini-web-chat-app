const WebSocket = require("ws");
const handleWebSocket = require("../controller/WebSocket.Controller");

/* 
===========================================================
CÁCH 2 — MANUAL UPGRADE MODE
===========================================================
*/

const configureWebSocket = (server) => {
  // noServer: true - mọi thứ cần tự xử lý bằng tay
  const wss = new WebSocket.Server({ noServer: true });

  /* Đây là HTTP server event. 
  Chạy khi browser gửi:
  Upgrade: websocket */
  server.on("upgrade", (request, socket, head) => {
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

    if (!userId) {
      socket.write("HTTP/1.1 400 Bad Request\r\n\r\n");
      socket.destroy();
      return;
    }

    // Xác thực thành công gán userId vào request
    request.userId = Number(userId);

    // handleUpgrade(...) thực hiện -> `HTTP → WebSocket`
    wss.handleUpgrade(request, socket, head, (ws) => {
      // emit("connection") - sự kiện tự kích hoạt connection
      wss.emit("connection", ws, request);
      // truyền request là cách mang identity-(userId) xuống realtime layer.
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

    handleWebSocket(socket, wss, request); // Chuyển sang socket controller để xử lý
    // socket : 1 kết nối realtime của 1 client
    // wss: WebSocket server đại diện cho WebSocket server tổng
    // request : truyền thông tin từ tầng HTTP sang tầng realtime/WebSocket.
  });
};

module.exports = configureWebSocket;

/* 
===========================================================
CÁCH 1 — AUTO MODE
===========================================================
*/

const configureWebSocketBefore = (server) => {
  //configureWebSocketBefore = (server) => { // server và attach trực tiếp vào HTTP server.
  const wss = new WebSocket.Server({ server });

  console.log("Websocket initialized");

  // wss.on("connection" : chạy mỗi khi fe khởi tạo  new Websocket(...) -> 1 socket riêng
  wss.on("connection", (socket) => {
    console.log("Client connected");

    handleWebSocket(socket, wss); // Chuyển sang socket controller để xử lý
    // socket : 1 kết nối realtime của 1 client
    // wss: WebSocket server đại diện cho WebSocket server tổng

    socket.on("close", () => {
      console.log("Client disconnected");
    });
  });
};

/*
============================================================================
onlineUsers
============================================================================

Map dùng để quản lý:
- user nào đang online
- user đó đang giữ socket nào

Cấu trúc:
    key   = userId
    value = socket

Ví dụ:
    1 => socketA
    2 => socketB

Mục tiêu:
- gửi realtime đúng người
- private message
- online/offline tracking

----------------------------------------------------------------------------

Vì sao dùng Map thay vì object ?

ƯU ĐIỂM:
- get/set/delete nhanh
- phù hợp cho realtime lookup
- dễ loop entries()
- key có thể là number

----------------------------------------------------------------------------

Ví dụ:
onlineUsers.get(2)
→ lấy socket của userId = 2
============================================================================
*/
const onlineUsers = new Map();

/*
============================================================================
CÁCH CŨ — BASIC REALTIME CHAT
============================================================================

NOTE:
- Đây là version học websocket cơ bản.
- Frontend tự gửi:
    fromId
    toId

Server:
- trust dữ liệu frontend gửi lên

----------------------------------------------------------------------------

ƯU ĐIỂM:
- Dễ học
- Dễ test
- Hiểu realtime architecture nhanh

----------------------------------------------------------------------------

NHƯỢC ĐIỂM:
- Không an toàn
- Có thể fake fromId
- Chưa có JWT auth
- Chưa phải production architecture

----------------------------------------------------------------------------

FLOW:
1. FE connect websocket
2. FE gửi:
      { type: "auth", userId }
3. Server:
      onlineUsers.set(userId, socket)
4. FE gửi chat:
      fromId + toId
5. Server tìm socket người nhận
6. Server push realtime
============================================================================
*/

const handleWebSocketBefore = (socket, wss) => {
  console.log("Current online users:", onlineUsers);

  /*
  socket.on("message")

  Mục tiêu:
  - luôn lắng nghe dữ liệu realtime từ client gửi lên

  Ví dụ:
  - auth socket
  - gửi chat
  - typing
  - notification
  */
  socket.on("message", (message) => {
    /*
    message:
    - dữ liệu raw từ websocket
    - thường ở dạng string

    Ví dụ:
      '{"type":"chat"}'
    */
    const data = JSON.parse(message);

    console.log("Received message:", data);

    /*
    Ví dụ dữ liệu chat:

    {
      "type": "chat",
      "fromId": 1,
      "toId": 2,
      "content": "Hello"
    }
    */

    // ============================================================
    // USER AUTH / CONNECT
    // ============================================================

    /*
    Sau khi websocket connect:
    FE gửi:
      {
        type: "auth",
        userId: 1
      }

    Mục tiêu:
    - mapping userId -> socket
    */
    if (data.type === "auth") {
      /*
      onlineUsers.set()

      Lưu:
        userId => socket

      Ví dụ:
        1 => socketA
      */
      onlineUsers.set(data.userId, socket);

      console.log(`User ${data.userId} connected`);

      return;
    }

    // ============================================================
    // CHAT REALTIME
    // ============================================================

    if (data.type === "chat") {
      /*
      Tìm socket của người nhận.

      Ví dụ:
        toId = 2
        → lấy socket user 2
      */
      const receiverSocket = onlineUsers.get(data.toId);

      /*
      readyState === 1

      Nghĩa là:
      - websocket đang OPEN
      - có thể gửi dữ liệu realtime
      */
      if (receiverSocket && receiverSocket.readyState === 1) {
        /*
        receiverSocket.send()

        Server chủ động push realtime xuống client.
        */
        receiverSocket.send(
          JSON.stringify({
            type: "chat",

            /*
            Version cũ:
            - trust fromId từ frontend
            - chưa an toàn
            */
            fromId: data.fromId,

            content: data.content,
          }),
        );
      }
    }
  });

  /*
  socket.on("close")

  Chạy khi:
  - đóng tab
  - mất mạng
  - websocket disconnect
  */
  socket.on("close", () => {
    /*
    Vì đang lưu:
      userId => socket

    Nên cần loop tìm socket tương ứng để xóa khỏi Map.
    */
    for (const [userId, clientSocket] of onlineUsers.entries()) {
      /*
      Nếu tìm thấy socket hiện tại:
      → remove khỏi danh sách online
      */
      if (clientSocket === socket) {
        onlineUsers.delete(userId);

        console.log(`User ${userId} disconnected`);

        break;
      }
    }
  });
};

/*
============================================================================
CÁCH MỚI — PRODUCTION MINDSET
============================================================================

NOTE:
- Đây là architecture gần production hơn.
- Server KHÔNG trust fromId từ frontend nữa.

----------------------------------------------------------------------------

Production flow thường là:

1. Connect socket
2. Authenticate socket bằng JWT
3. Server decode JWT
4. request.userId = decoded.id
5. Mapping userId -> socket
6. Client gửi chat
7. Server tự lấy currentUserId
8. Server tìm toId
9. Push realtime

----------------------------------------------------------------------------

ƯU ĐIỂM:
- An toàn hơn
- Không fake fromId được
- Gần production architecture
- Stateful authenticated realtime

----------------------------------------------------------------------------

NHƯỢC ĐIỂM:
- Khó hiểu hơn
- Cần auth websocket
- Cần quản lý connection identity
============================================================================
*/

const handleWebSocket = (socket, wss, request) => {
  /*
  request.userId

  Được attach từ:
    server.on("upgrade")

  Sau khi:
    verify token
    authenticate thành công
  */
  const currentUserId = request.userId;

  /*
  Mapping userId -> socket ngay khi connect thành công.

  Ví dụ:
    1 => socketA
  */
  onlineUsers.set(currentUserId, socket);

  /*
  Lắng nghe dữ liệu realtime từ client.
  */
  socket.on("message", (message) => {
    try {
      /*
      Parse dữ liệu JSON từ client.
      */
      const data = JSON.parse(message);

      // ============================================================
      // CHAT REALTIME
      // ============================================================

      if (data.type === "chat") {
        /*
        Lấy socket người nhận.

        Ví dụ:
          data.toId = 2
        */
        const receiverSocket = onlineUsers.get(Number(data.toId));

        /*
        Nếu người nhận đang online:
        → push realtime
        */
        if (receiverSocket && receiverSocket.readyState === 1) {
          receiverSocket.send(
            JSON.stringify({
              type: "chat",

              /*
              Production mindset:

              KHÔNG lấy:
                data.fromId

              Mà server tự xác định:
                currentUserId
              */
              fromId: currentUserId,

              content: data.content,
            }),
          );
        }
      }
    } catch (error) {
      /*
      JSON.parse lỗi
      → dữ liệu gửi lên không hợp lệ
      */
      console.error("Lỗi định dạng tin nhắn:", error.message);
    }
  });

  /*
  Khi websocket disconnect:
  → remove user khỏi danh sách online
  */
  socket.on("close", () => {
    onlineUsers.delete(currentUserId);

    console.log(`User ${currentUserId} offline.`);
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

/*
============================================================================
CÁCH CŨ NHẤT — BROADCAST TOÀN BỘ
============================================================================

Mục tiêu:
- gửi realtime cho tất cả clients đang connect

----------------------------------------------------------------------------

NHƯỢC ĐIỂM:
- không private message
- tất cả user đều nhận
- không phù hợp chat thật

----------------------------------------------------------------------------

FLOW:
1 user gửi message
      ↓
server nhận
      ↓
loop toàn bộ wss.clients
      ↓
broadcast cho tất cả
============================================================================

wss.clients.forEach((client) => {
  // Danh sách tất cả websocket connections đang mở

  if (client.readyState === 1) {
    client.send(message.toString());
  }
});
*/

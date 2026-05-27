const express = require("express");
const http = require("http");
const cors = require("cors");
const configureWebSocket = require("./config/Websocket.Config");
const {
  login,
  getFriends,
  saveMessage,
  getMessages,
} = require("./controller/User.Controller");
const app = express();
const port = 5000;

// middleware
app.use(cors());
app.use(express.json());

// websocket
const server = http.createServer(app);
configureWebSocket(server);
// api
app.post("/api/login", login);
app.get("/api/get-friends/:id", getFriends);
app.post("/api/save-message", saveMessage);
app.post("/api/get-messages", getMessages);
// Start the server
server.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});
/*
================================
React FE         -> port 5173
Express BE       -> port 5000
json-server DB   -> port 3000
*/
/*
===== note =======
http.createServer(app)
  - Vì: Express chỉ là request handler
  - Còn: WebSocket cần attach vào HTTP server thật
  - Nghĩa là: 
  Browser
   ↓
  HTTP Server
    ├── Express xử lý API
    └── WS xử lý realtime
   ↓
  const server = http.createServer(app);
*/
/*
====== Đây là logic realtime đầu tiên ======
Flow:
1 client gửi message
        ↓
server nhận
        ↓
server broadcast cho tất cả client
*/

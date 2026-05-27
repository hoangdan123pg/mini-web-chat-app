# Backend Architecture - WebSocket Refactor

This folder contains the backend node/express codebase of the realtime chat application. It has been structured cleanly to make it highly readable and beginner-friendly.

## Directory Structure

```text
be/
├── config/
│   └── Websocket.Config.js   # Manual upgrade HTTP -> WS connection setup & server config
├── controller/
│   ├── User.Controller.js    # Standard Express handlers for HTTP APIs (login, friends list, storage)
│   └── WebSocket.Controller.js# WebSocket connection entry point & route distributor
├── services/
│   ├── messageService.js     # Extracts WebSocket message formatting and forwarding flows
│   ├── onlineUsers.js        # Active WebSocket client connection registry (Map instance)
│   └── presenceService.js    # Presence change (online/offline) friend broadcasts
├── utils/
│   └── users.js              # Database helper (JSON Server fetch user friends)
└── index.js                  # Main server entrypoint (Express HTTP & route setup)
```

## WebSocket Lifecycle Flow

1. **Upgrade**: HTTP server intercepts standard requests at `/` containing query parameters. If `userId` query parameter is present, server upgrades connection using standard HTTP upgrade sequence to WebSocket.
2. **Authentication**: Authentication validates presence of the user identifier (`userId`) on the client query parameters. Successful handshake assigns the ID directly to the request header context.
3. **Connection**: Triggered inside `Websocket.Config.js` when the upgraded client handshakes. It delegates connection sockets over to `WebSocket.Controller.js`.
4. **Presence Online Notification**: On establish, the connection socket gets registered into the `onlineUsers` registry Map. Simultaneously, it fetches user's friends list and issues immediate `{ type: "presence", userId, isOnline: true }` frame updates to active friend sockets.
5. **Message Propagation**: When the socket receives a `{ type: "chat" }` event, `messageService` locates the destination socket using the Map registry, verifies that the connection's state is `OPEN`, and pushes the formatted frame instantly.
6. **Presence Offline & Disconnection**: Upon connection close or network failures, the socket is dropped from the active memory Map and friends are notified via `{ type: "presence", userId, isOnline: false }` frames.

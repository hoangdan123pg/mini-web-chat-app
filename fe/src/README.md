# Frontend Architecture - React WebSocket Refactor

This directory contains the React-based frontend structure, cleanly modularized to enforce strict separation of concerns between presentation layouts, WebSocket streams, and backend API interactions.

## Directory Structure

```text
fe/src/
├── config/
│   └── websocket.js          # Core connection establishing function (`connectWebSocket`)
├── hooks/
│   └── useChatWebSocket.js   # Custom React hook driving connection lifecycles & message/presence listener logic
├── page/
│   ├── home.css              # Styling rules for Home layout
│   ├── home.jsx              # Main home component presenting sidebars, friend list, and message feeds
│   ├── login.css             # Styling rules for Login form
│   └── login.jsx             # User login page
├── services/
│   └── api.js                # Centralized backend HTTP REST query helpers
├── App.css                   # Global app stylesheet
├── App.jsx                   # React routes and basic protected routing context
└── main.jsx                  # React DOM entrypoint
```

## Data and Event Propagation Flow

1. **User Connection**: Upon logging in or component mounting, `useChatWebSocket` initializes a standard client-side `new WebSocket(...)` mapping over to backend ports, listening directly to events:
   - `onopen`: Prompts connection status updates (`setIsConnected(true)`).
   - `onclose`: Prompts disconnected alerts (`setIsConnected(false)`).
2. **Presence Updates**: When a friend goes online or offline, the server broadcasts `{ type: "presence", userId, isOnline }` down to active sockets. `useChatWebSocket` listens to it and issues a functional `setFriends` mapping updater, instantly refreshing the green/gray badge in the Sidebar without closing the connection.
3. **Chat Message Delivery**:
   - **Sending**: Clicking "Send" dispatches `{ type: "chat", toId, content, timestamp }` directly over the active websocket connection, immediately followed by an asynchronous HTTP query (`saveMessage`) persisting it into JSON database collections.
   - **Receiving**: Server forwards incoming chats to the recipient client socket. The client hook listens to `onmessage` and maps incoming payloads directly onto local state streams if and only if the message belongs to the current `activeFriend`.

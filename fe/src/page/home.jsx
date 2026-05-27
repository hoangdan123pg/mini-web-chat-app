import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "./home.css";
import { getFriends, getMessages, saveMessage } from "../services/api";
import { useChatWebSocket } from "../hooks/useChatWebSocket";

const sortMessagesByTimestamp = (messageList) =>
  [...messageList].sort(
    (a, b) => new Date(a.timestamp) - new Date(b.timestamp),
  );

const Home = () => {
  console.log("Home render");
  const [user, setUser] = useState(null);
  const [friends, setFriends] = useState([]);
  const [activeFriend, setActiveFriend] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [isConnected, setIsConnected] = useState(false);

  const messagesEndRef = useRef(null);

  const navigate = useNavigate();

  // 1. Authenticate
  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (!savedUser || savedUser === "undefined" || savedUser === "null") {
      navigate("/login");
      return;
    }
    const parsedUser = JSON.parse(savedUser);
    setUser(parsedUser);

    const fetchFriends = async () => {
      try {
        const data = await getFriends(parsedUser.id);
        console.log("friend", data);
        setFriends(data);
      } catch (error) {
        console.error("Error fetching friends:", error);
      }
    };
    fetchFriends();
  }, [navigate]);

  // 2. Fetch history
  useEffect(() => {
    if (!user || !activeFriend) return;
    const fetchHistory = async () => {
      try {
        const data = await getMessages(user.id, activeFriend.id);
        setMessages(sortMessagesByTimestamp(data));
      } catch (error) {
        console.error("Error fetching chat history:", error);
      }
    };
    fetchHistory();
  }, [activeFriend, user]);

  // 3. Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 4. WebSocket Custom Hook
  const socketRef = useChatWebSocket(
    user,
    setFriends,
    setMessages,
    setIsConnected,
    setActiveFriend,
  );

  // 5. Send message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !activeFriend || !socketRef.current) return;
    console.log("socketRef state", socketRef.current.readyState);
    if (socketRef.current.readyState !== WebSocket.OPEN) {
      alert("Mất kết nối. Đang thử kết nối lại...");
      return;
    }
    console.log("time", new Date().toISOString());
    const messageData = {
      type: "chat",
      toId: activeFriend.id,
      content: inputText,
      timestamp: new Date().toISOString(),
    };
    console.log("messageData", messageData);
    // Send message bằng socket --> sau đó bằng axios lưu với db
    socketRef.current.send(JSON.stringify(messageData));

    setMessages((prev) => [
      ...prev,
      {
        fromId: user.id,
        toId: activeFriend.id,
        content: inputText,
        timestamp: new Date().toISOString(),
      },
    ]);
    setInputText("");

    try {
      await saveMessage(user.id, activeFriend.id, messageData.content);
    } catch (error) {
      console.error("Không thể lưu tin nhắn:", error);
    }
  };

  // 6. Logout
  const handleLogout = () => {
    if (socketRef.current) socketRef.current.close();
    localStorage.removeItem("user");
    navigate("/login");
  };

  if (!user) return <div className="loading-screen">Đang tải cấu hình...</div>;

  return (
    <div className="home-container">
      {/* Sidebar: Friends and Profile */}
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="user-profile">
            <div
              className="avatar"
              style={{ backgroundColor: user.avatarColor || "#aa3bff" }}
            >
              {user.name ? user.name[0].toUpperCase() : "U"}
            </div>
            <div className="user-info">
              <h3>{user.name}</h3>
              <div className="connection-status">
                <span
                  className={`status-dot ${isConnected ? "online" : "offline"}`}
                ></span>
                <span className="status-text">
                  {isConnected ? "Sẵn sàng (WS Live)" : "Mất kết nối..."}
                </span>
              </div>
            </div>
          </div>
          <button
            className="btn-logout"
            onClick={handleLogout}
            title="Đăng xuất"
          >
            🚪
          </button>
        </div>

        <div className="sidebar-content">
          <h2>Bạn Bè ({friends.length})</h2>
          <div className="friends-list">
            {friends.map((friend) => (
              <div
                key={friend.id}
                className={`friend-item ${activeFriend?.id === friend.id ? "active" : ""}`}
                onClick={() => setActiveFriend(friend)}
              >
                <div
                  className="friend-avatar"
                  style={{ backgroundColor: friend.avatarColor || "#64748b" }}
                >
                  {friend.name[0].toUpperCase()}
                </div>
                <div className="friend-details">
                  <h4>{friend.name}</h4>
                  <p>{friend.email}</p>
                </div>
                <span>{String(friend.isOnline)}</span>
                <span
                  className={
                    friend.isOnline ? "online-badge-dot" : "offline-badge-dot"
                  }
                ></span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="chat-area">
        {activeFriend ? (
          <>
            {/* Chat Area Header */}
            <div className="chat-header">
              <div
                className="friend-avatar"
                style={{
                  backgroundColor: activeFriend.avatarColor || "#64748b",
                }}
              >
                {activeFriend.name[0].toUpperCase()}
              </div>
              <div className="active-friend-info">
                <h3>{activeFriend.name}</h3>
                <p>Đang nhắn tin trực tuyến</p>
              </div>
            </div>

            {/* Messages Feed */}
            <div className="messages-feed">
              {messages.length === 0 ? (
                <div className="empty-chat-state">
                  <p>Chưa có tin nhắn nào. Hãy gửi lời chào đầu tiên! 👋</p>
                </div>
              ) : (
                messages.map((msg, id) => {
                  const isSentByMe = Number(msg.fromId) === Number(user.id);
                  const formattedTime = new Date(
                    msg.timestamp,
                  ).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <div
                      key={id}
                      className={`message-bubble-wrapper ${isSentByMe ? "sent" : "received"}`}
                    >
                      {!isSentByMe && (
                        <div
                          className="msg-avatar"
                          style={{
                            backgroundColor:
                              activeFriend.avatarColor || "#64748b",
                          }}
                        >
                          {activeFriend.name[0].toUpperCase()}
                        </div>
                      )}
                      <div className="message-bubble-content">
                        <div className="bubble">
                          <p>{msg.content}</p>
                        </div>
                        <span className="msg-time">{formattedTime}</span>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>
            {/* Message Input Footer */}
            <form className="chat-input-footer" onSubmit={handleSendMessage}>
              <input
                type="text"
                placeholder={`Nhắn tin cho ${activeFriend.name}...`}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                required
              />
              <button
                type="submit"
                className="btn-send"
                disabled={!isConnected}
              >
                Gửi ➔
              </button>
            </form>
          </>
        ) : (
          <div className="chat-placeholder">
            <div className="placeholder-content">
              <div className="placeholder-icon">💬</div>
              <h2>Chào mừng bạn, {user.name}!</h2>
              <p>
                Chọn một người bạn từ thanh bên để bắt đầu cuộc trò chuyện thời
                gian thực qua WebSockets.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;

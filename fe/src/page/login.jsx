import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../services/api";
import "./login.css";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Vui lòng nhập đầy đủ thông tin!");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const users = await loginUser(email, password);
      // Save user to localStorage
      localStorage.setItem("user", JSON.stringify(users));

      // Redirect to home screen
      navigate("/");
    } catch (err) {
      console.error("Login failed:", err);

      setError(
        err?.response?.data?.message ||
          "Có lỗi xảy ra khi kết nối tới máy chủ!",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card animate-fade-in">
        <div className="login-header">
          <div className="logo-badge">💬</div>
          <h2>Chào mừng quay trở lại!</h2>
          <p className="subtitle">Học lập trình WebSocket Realtime Chat</p>
        </div>

        {error && <div className="error-alert">{error}</div>}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              placeholder="Nhập email của bạn (Ví dụ: alice@example.com)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Mật khẩu</label>
            <input
              type="password"
              id="password"
              placeholder="Nhập mật khẩu (Ví dụ: 123456)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? "Đang đăng nhập..." : "Đăng Nhập"}
          </button>
        </form>

        <div className="login-footer">
          <p>Tài khoản gợi ý để test:</p>
          <div className="suggested-accounts">
            <code>alice@example.com / a123456</code>
            <code>bob@example.com / a123456</code>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

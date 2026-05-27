const axios = require("axios");
const onlineUsers = require("../services/onlineUsers");
const BASE_URL = "http://localhost:3999";

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const response = await axios.get(
      `${BASE_URL}/users?email=${email}&password=${password}`,
    );

    const users = response.data;

    if (users.length === 0) {
      return res.status(401).json({
        message: "Email hoặc password không đúng",
      });
    }
    return res.json(users[0]);
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};
const getFriends = async (req, res) => {
  try {
    const userId = Number(req.params.id);

    // lấy user hiện tại
    const userResponse = await axios.get(`${BASE_URL}/users/${userId}`);
    const user = userResponse.data;

    // lấy toàn bộ users
    const allUsersResponse = await axios.get(`${BASE_URL}/users`);
    const allUsers = allUsersResponse.data;

    // filter friends
    const friends = allUsers
      .filter((u) => user.friends.includes(Number(u.id)))
      .map((friend) => ({
        ...friend,
        isOnline: onlineUsers.has(Number(friend.id)),
      }));

    res.json(friends);
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};
const saveMessage = async (req, res) => {
  try {
    const { fromId, toId, content } = req.body;
    const newMessage = {
      fromId: Number(fromId),
      toId: Number(toId),
      content,
      timestamp: new Date().toISOString(),
    };

    const response = await axios.post(`${BASE_URL}/messages`, newMessage);
    console.log("save ok");
    return res.json(response.data);
  } catch (error) {
    return res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

const getMessages = async (req, res) => {
  try {
    const fromId = Number(req.body.fromId);
    const toId = Number(req.body.toId);

    const response = await axios.get(`${BASE_URL}/messages`);

    const messages = response.data;

    const chatHistory = messages.filter(
      (msg) =>
        (msg.fromId === fromId && msg.toId === toId) ||
        (msg.fromId === toId && msg.toId === fromId),
    );

    res.json(chatHistory);
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  login,
  getFriends,
  saveMessage,
  getMessages,
};

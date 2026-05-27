import axios from "axios";

const BASE_URL = "http://localhost:5000/api";

// 1. Authenticate user login
export const loginUser = async (email, password) => {
  const response = await axios.post(`${BASE_URL}/login`, {
    email,
    password,
  });
  return response.data;
};

// 2. Fetch list of friends and their online status
export const getFriends = async (userId) => {
  const response = await axios.get(`${BASE_URL}/get-friends/${userId}`);
  return response.data;
};

// 3. Save a sent message to the database
export const saveMessage = async (fromId, toId, content) => {
  const response = await axios.post(`${BASE_URL}/save-message`, {
    fromId,
    toId,
    content,
  });
  return response.data;
};

// 4. Retrieve chat history between user and active friend
export const getMessages = async (fromId, toId) => {
  const response = await axios.post(`${BASE_URL}/get-messages`, {
    fromId,
    toId,
  });
  return response.data;
};

const axios = require("axios");

const BASE_URL = "http://localhost:3999";

const getFriendIds = async (userId) => {
  const response = await axios.get(`${BASE_URL}/users/${userId}`);

  return response.data.friends || [];
};

module.exports = getFriendIds;

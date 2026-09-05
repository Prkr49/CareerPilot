import API from "../utils/api";

// Create a new chat
export const createChat = async () => {
  const res = await API.post("/chat");
  return res.data;
};

// Get all chats
export const getChats = async () => {
  const res = await API.get("/chat");
  return res.data;
};

// Get one chat
export const getChat = async (id) => {
  const res = await API.get(`/chat/${id}`);
  return res.data;
};

// Delete chat
export const deleteChat = async (id) => {
  const res = await API.delete(`/chat/${id}`);
  return res.data;
};
export const addMessage = async (chatId, sender, text) => {
  const res = await API.post(`/chat/${chatId}/message`, {
    sender,
    text,
  });

  return res.data;
};

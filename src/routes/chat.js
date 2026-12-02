import express from "express";
const chatRouter = express.Router();
import { Chat } from "../models/chat.js";
import { userAuth } from "../middlewares/auth.js";
chatRouter.get("/chat/:userId", userAuth, async (req, res) => {
  const { userId } = req.params;
  const roomId = req.user._id;
  try {
    let chat = await Chat.findOne({
      participants: { $all: [roomId, userId] },
    }).populate({
      path: "messages.sender",
      select: "firstName lastName profilePic",
    });
    if (!chat) {
      chat = new Chat({
        participants: [roomId, userId],
        messages: [],
      });
      await chat.save();
    }
    return res.json(chat);
  } catch (error) {
    console.error(error);
  }
});
export default chatRouter;

import { Server } from "socket.io";
import crypto from "crypto";
import { Chat } from "../models/chat.js"; // Ensure .js extension if using ES modules
import { ConnectionRequest } from "../models/connectionRequest.js";
const getSecretRoomId = (roomId, userId) => {
  const secretKey = crypto
    .createHash("sha256")
    .update([roomId, userId].sort().join("_"))
    .digest("hex");
  return secretKey;
};
const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });
  io.on("connection", (socket) => {
    socket.on("joinchat", ({ firstName, roomId, userId }) => {
      // Fixed: Pass arguments separately instead of as an object { roomId, userId }
      const room = getSecretRoomId(roomId,userId );
      console.log(firstName + " joined room: " + room);
      socket.join(room);
    });
    socket.on("disconnect", () => {
      console.log("A user disconnected");
    });
    socket.on(
      "sendMessage",
      async ({ firstName,lastName, roomId, userId, text: newMessage }) => {
        try {
          // Fixed: Pass arguments separately
          const room = getSecretRoomId(roomId, userId);
          
          // Save message to database
          let chat = await Chat.findOne({
            participants: { $all: [roomId, userId] },
          });
          if (!chat) {
            chat = new Chat({
              participants: [roomId, userId],
              messages: [],
            });
          }
          chat.messages.push({
            sender: userId,
            text: newMessage,
          });
          await chat.save();
          io.to(room).emit("receiveMessage", {
            firstName,lastName,
            text: newMessage,
          });
        } catch (error) {
          console.error("Error saving message:", error);
        }
      },
    );
  });
};

export default initializeSocket;

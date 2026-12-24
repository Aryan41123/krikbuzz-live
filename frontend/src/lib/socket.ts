import { io } from "socket.io-client";

export const createMatchSocket = () => {
  return io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000", {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
  });
};

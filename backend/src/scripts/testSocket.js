import { io } from "socket.io-client";

const socket = io("http://localhost:5000");

socket.on("connect", () => {
  console.log("Connected:", socket.id);

  socket.emit(
    "match:join",
    {
      matchId: "demo",
      since: 0,
    },
    (response) => {
      console.log("Catch-up response:", response);
    }
  );
});

socket.on("ball", (ball) => {
  console.log("New live delivery:", ball);
});

socket.on("connect_error", (error) => {
  console.error("Connection error:", error.message);
});
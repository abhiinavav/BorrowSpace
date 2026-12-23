import { io } from "socket.io-client";
import { getToken } from "./api";
// Sockets go straight to the API server; the token is read again on every (re)connect.
export const connectSocket = () =>
  io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000", {
    auth: (cb) => cb({ token: getToken() }),
  });

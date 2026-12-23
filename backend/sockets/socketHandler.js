import { Server } from "socket.io";
import { origins } from "../app.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { verifyAccessToken } from "../utils/generateToken.js";

let io;
const online = new Map(); // user id -> open connections
// Presence is only shared with people the user has exchanged messages with.
const peersOf = async (uid) => {
  const [a, b] = await Promise.all([
    Message.distinct("recipient", { sender: uid }),
    Message.distinct("sender", { recipient: uid }),
  ]);
  return [...new Set([...a, ...b].map(String))];
};
const announce = async (uid, isOnline) => {
  try {
    for (const p of await peersOf(uid))
      io.to(`user:${p}`).emit("presence", { user: uid, online: isOnline });
  } catch (e) {
    console.error(e.message);
  }
};

export function initSocket(server) {
  io = new Server(server, { cors: { origin: origins, credentials: true } });
  io.use(async (socket, next) => {
    try {
      const uid = verifyAccessToken(
        String(socket.handshake.auth?.token ?? ""),
      ).sub;
      if ((await User.findById(uid, "status"))?.status !== "active")
        throw new Error("suspended or unknown");
      socket.data.uid = uid;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });
  io.on("connection", (socket) => {
    const uid = socket.data.uid;
    socket.join(`user:${uid}`);
    online.set(uid, (online.get(uid) ?? 0) + 1);
    if (online.get(uid) === 1) announce(uid, true);
    socket.on("disconnect", () => {
      const n = (online.get(uid) ?? 1) - 1;
      if (n > 0) return online.set(uid, n);
      online.delete(uid);
      announce(uid, false);
    });
    socket.on("typing", (to) => {
      if (/^[a-f0-9]{24}$/.test(String(to)))
        io.to(`user:${to}`).emit("typing", { from: uid });
    });
    socket.on("presence:query", async (ids, cb) => {
      if (!Array.isArray(ids) || typeof cb !== "function") return;
      const peers = new Set(await peersOf(uid));
      cb(ids.map(String).filter((id) => peers.has(id) && online.has(id)));
    });
  });
  return io;
}
// Ends every open connection for a user, e.g. when an admin suspends them.
export const disconnectUser = (uid) =>
  io?.in(`user:${uid}`).disconnectSockets(true);
export const emitTo = (uid, event, payload) =>
  io?.to(`user:${uid}`).emit(event, payload);

import Notification from "../models/Notification.js";
import { emitTo } from "../sockets/socketHandler.js";

// Saves the notification, then pushes it live. A failure here never breaks the action that caused it.
export async function notify(user, type, text, link = "/dashboard") {
  try {
    const n = await Notification.create({ user, type, text, link });
    emitTo(String(user), "notification", n);
  } catch (e) {
    console.error("notify failed:", e.message);
  }
}

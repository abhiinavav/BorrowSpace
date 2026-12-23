import "dotenv/config";
import http from "http";
import connectDB from "./config/database.js";
import app from "./app.js";
import { initSocket } from "./sockets/socketHandler.js";

for (const key of ["MONGO_URI", "JWT_SECRET"]) {
  if (!process.env[key]) {
    console.error(`Missing environment variable ${key}. See .env.example`);
    process.exit(1);
  }
}
if (process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters");
  process.exit(1);
}

await connectDB();
const server = http.createServer(app);
initSocket(server);
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

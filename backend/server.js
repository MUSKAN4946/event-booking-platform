import "dotenv/config";
import http from "http";
import { Server } from "socket.io";
import app, { allowedOrigins } from "./app.js";
import connectDB from "./config/db.js";
import { initSockets, startPendingCleanup } from "./sockets/seatLocks.js";

connectDB();

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: allowedOrigins },
});
app.set("io", io);
initSockets(io);
startPendingCleanup(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
